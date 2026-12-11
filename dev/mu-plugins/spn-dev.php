<?php
/**
 * Plugin Name: Smart Phone Addon for Ninja Forms: development helpers
 * Description: Loaded only by the local environment (wp-env). Lets the end-to-end tests open a page in another language: /page/?spn_locale=uk for the phone field alone, /page/?spn_site_locale=uk for the whole site.
 *
 * @package Ninja_Forms_Spn_Addon
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

add_filter(
	'ninja_forms_spn_addon_locale',
	static function ( $locale ) {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- A development site, the value only names a language.
		$wanted = isset( $_GET['spn_locale'] ) ? sanitize_text_field( wp_unslash( $_GET['spn_locale'] ) ) : '';

		return '' !== $wanted ? $wanted : $locale;
	}
);

/**
 * The language of the site for one request: /page/?spn_site_locale=ar.
 *
 * @return string The locale ("uk", "pt_BR"), or an empty string.
 */
function spn_dev_site_locale() {
	// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- A development site, the value only names a language.
	$wanted = isset( $_GET['spn_site_locale'] ) ? sanitize_text_field( wp_unslash( $_GET['spn_site_locale'] ) ) : '';

	return preg_match( '/^[A-Za-z_]{2,10}$/', $wanted ) ? $wanted : '';
}

foreach ( array( 'locale', 'pre_determine_locale' ) as $spn_dev_hook ) {
	add_filter(
		$spn_dev_hook,
		static function ( $locale ) {
			$wanted = spn_dev_site_locale();

			return '' !== $wanted ? $wanted : $locale;
		}
	);
}

// The local site has no translations of WordPress itself, which tell it
// that a language is written from right to left.
add_filter(
	'gettext_with_context',
	static function ( $translation, $text, $context ) {
		$rtl = in_array( substr( spn_dev_site_locale(), 0, 2 ), array( 'ar', 'he', 'fa', 'ur' ), true );

		return $rtl && 'ltr' === $text && 'text direction' === $context ? 'rtl' : $translation;
	},
	10,
	3
);

/**
 * What the plugins make of the conditions of the actions of a submitted form,
 * for the test of the conditions on an empty Smart Phone field: the paid
 * Conditional Logic add-on, which reads them next, is not on the test site.
 */
add_action(
	'init',
	static function () {
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended
		if ( ! isset( $_GET['spn_dev_conditions'] ) ) {
			return;
		}

		$when = static function ( $key, $comparator, $value ) {
			return array(
				'key'        => $key,
				'comparator' => $comparator,
				'value'      => $value,
				'type'       => 'field',
			);
		};

		$actions = array(
			array( 'settings' => array( 'conditions' => array( 'when' => array( $when( 'phone', 'equal', '' ), $when( 'phone', 'notequal', '' ), $when( 'phone', 'contains', '' ), $when( 'phone', 'equal', '+380' ), $when( 'text', 'equal', '' ) ) ) ) ),
			array( 'settings' => array( 'active' => 1 ) ),
		);
		$fields  = array(
			array(
				'id'       => 1,
				'settings' => array(
					'type' => 'spn',
					'key'  => 'phone',
				),
			),
			array(
				'id'       => 2,
				'settings' => array(
					'type' => 'textbox',
					'key'  => 'text',
				),
			),
		);

		remove_all_filters( 'ninja_forms_submission_actions', 10 );

		// phpcs:ignore WordPress.NamingConventions.PrefixAllGlobals.NonPrefixedHooknameFound -- The hook of Ninja Forms.
		wp_send_json( apply_filters( 'ninja_forms_submission_actions', $actions, array( 'fields' => $fields ), array() ) );
	},
	99
);
