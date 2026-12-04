<?php
/**
 * Plugin Name: Smart Phone Addon for Ninja Forms: development helpers
 * Description: Loaded only by the local environment (wp-env). Lets the end-to-end tests open a page in another language: /page/?spn_locale=uk.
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
