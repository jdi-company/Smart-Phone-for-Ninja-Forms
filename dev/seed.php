<?php
/**
 * Development seed: demo forms and pages for the Smart Phone field.
 *
 * Creates a few Ninja Forms forms with differently configured Smart Phone
 * fields and a page for each of them, so the plugin can be tested right after
 * `npm run env:start`. Safe to run many times: existing demo content is kept.
 *
 * Usage: npm run env:seed
 *
 * @package Ninja_Forms_Spn_Addon
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) {
	exit;
}

if ( ! function_exists( 'Ninja_Forms' ) ) {
	WP_CLI::error( 'Ninja Forms is not active.' );
}

/**
 * Build a Smart Phone field with the plugin defaults, overridden by $settings.
 *
 * @param string $label    Field label.
 * @param array  $settings Settings to override.
 * @return array
 */
function spn_dev_phone_field( $label, $settings = array() ) {
	return array_merge(
		array(
			'type'                                 => 'spn',
			'label'                                => $label,
			'label_pos'                            => 'above',
			'required'                             => 0,
			'allow_ip_lookup'                      => 0,
			'ip_lookup_api_key'                    => '',
			'show_selected_dial_code'              => 0,
			'default_country'                      => 'gb',
			'preffered_countries'                  => '',
			'only_countries'                       => 'all',
			'allow_dropdown'                       => 1,
			'national_mode'                        => 1,
			'auto_hide_dial_code'                  => 1,
			'exclude_countries'                    => '',
			'format_on_display'                    => 1,
			'validation_type'                      => 'practical',
			'exclude_country_code_from_submission' => 0,
		),
		$settings
	);
}

$spn_dev_forms = array(
	'spn-default'      => array(
		'title'  => 'SPN: Default field',
		'intro'  => 'One required Smart Phone field with the default settings.',
		'fields' => array(
			array(
				'type'     => 'textbox',
				'label'    => 'Name',
				'required' => 0,
			),
			spn_dev_phone_field( 'Phone', array( 'required' => 1 ) ),
		),
	),
	'spn-optional'     => array(
		'title'  => 'SPN: Optional and several fields',
		'intro'  => 'Two fields in one form. Both are optional: the form must submit with both empty, and each field must keep its own number.',
		'fields' => array(
			spn_dev_phone_field( 'Mobile phone (Ukraine by default)', array( 'default_country' => 'ua' ) ),
			spn_dev_phone_field( 'Work phone (Germany by default)', array( 'default_country' => 'de' ) ),
		),
	),
	'spn-dial-code'    => array(
		'title'  => 'SPN: Dial code options',
		'intro'  => 'Separate dial code, and the "Exclude country code from the submission" option.',
		'fields' => array(
			spn_dev_phone_field(
				'Separate dial code',
				array(
					'default_country'         => 'us',
					'show_selected_dial_code' => 1,
				)
			),
			spn_dev_phone_field(
				'Country code excluded from the submission',
				array(
					'default_country'                      => 'ua',
					'exclude_country_code_from_submission' => 1,
				)
			),
			spn_dev_phone_field(
				'International mode (national mode is off)',
				array(
					'default_country' => 'fr',
					'national_mode'   => 0,
				)
			),
		),
	),
	'spn-restrictions' => array(
		'title'  => 'SPN: Country restrictions and validation',
		'intro'  => 'Only/excluded/preferred countries, a field without the dropdown and precise validation.',
		'fields' => array(
			spn_dev_phone_field(
				'Only Ukraine, Poland and Germany',
				array(
					'default_country' => 'pl',
					'only_countries'  => array( 'ua', 'pl', 'de' ),
				)
			),
			spn_dev_phone_field(
				'Only European countries',
				array(
					'default_country' => 'es',
					'only_countries'  => 'european',
				)
			),
			spn_dev_phone_field(
				'All countries except the US and Canada, Ukraine and Poland first',
				array(
					'default_country'     => 'ua',
					'exclude_countries'   => array( 'us', 'ca' ),
					'preffered_countries' => array( 'ua', 'pl' ),
				)
			),
			spn_dev_phone_field(
				'No dropdown, precise validation',
				array(
					'default_country' => 'gb',
					'allow_dropdown'  => 0,
					'validation_type' => 'precise',
				)
			),
		),
	),
);

$spn_dev_seeded = get_option( 'spn_dev_seed', array() );
$spn_dev_links  = array();

foreach ( $spn_dev_forms as $spn_dev_slug => $spn_dev_form ) {
	$spn_dev_form_id = isset( $spn_dev_seeded[ $spn_dev_slug ]['form'] ) ? (int) $spn_dev_seeded[ $spn_dev_slug ]['form'] : 0;
	$spn_dev_page_id = isset( $spn_dev_seeded[ $spn_dev_slug ]['page'] ) ? (int) $spn_dev_seeded[ $spn_dev_slug ]['page'] : 0;

	if ( $spn_dev_form_id && Ninja_Forms()->form( $spn_dev_form_id )->get()->get_setting( 'title' ) ) {
		WP_CLI::log( "Form \"{$spn_dev_form['title']}\" already exists (#{$spn_dev_form_id})." );
	} else {
		$spn_dev_fields = $spn_dev_form['fields'];

		$spn_dev_fields[] = array(
			'type'             => 'submit',
			'label'            => 'Submit',
			'processing_label' => 'Processing',
		);

		foreach ( $spn_dev_fields as $spn_dev_index => $spn_dev_field ) {
			$spn_dev_fields[ $spn_dev_index ]['order'] = $spn_dev_index + 1;
			$spn_dev_fields[ $spn_dev_index ]['key']   = $spn_dev_field['type'] . '_' . ( $spn_dev_index + 1 );
		}

		$spn_dev_form_id = Ninja_Forms()->form()->import_form(
			array(
				'settings' => array(
					'title'             => $spn_dev_form['title'],
					'show_title'        => 0,
					'clear_complete'    => 1,
					'hide_complete'     => 1,
					'default_label_pos' => 'above',
				),
				'fields'   => $spn_dev_fields,
				'actions'  => array(
					array(
						'type'   => 'save',
						'label'  => 'Store Submission',
						'active' => 1,
					),
					array(
						'type'    => 'successmessage',
						'label'   => 'Success Message',
						'active'  => 1,
						'success_msg' => '<p>Submitted. Check the value in Ninja Forms &gt; Submissions.</p>',
					),
				),
			)
		);

		if ( ! $spn_dev_form_id ) {
			WP_CLI::warning( "Could not create the form \"{$spn_dev_form['title']}\"." );
			continue;
		}

		WP_CLI::log( "Created the form \"{$spn_dev_form['title']}\" (#{$spn_dev_form_id})." );
	}

	if ( ! $spn_dev_page_id || 'publish' !== get_post_status( $spn_dev_page_id ) ) {
		$spn_dev_page_id = wp_insert_post(
			array(
				'post_type'    => 'page',
				'post_status'  => 'publish',
				'post_name'    => $spn_dev_slug,
				'post_title'   => $spn_dev_form['title'],
				'post_content' => '<!-- wp:paragraph --><p>' . esc_html( $spn_dev_form['intro'] ) . '</p><!-- /wp:paragraph -->' . "\n" . '<!-- wp:shortcode -->[ninja_form id=' . $spn_dev_form_id . ']<!-- /wp:shortcode -->',
			)
		);
	}

	$spn_dev_seeded[ $spn_dev_slug ] = array(
		'form' => $spn_dev_form_id,
		'page' => $spn_dev_page_id,
	);

	$spn_dev_links[] = '<!-- wp:paragraph --><p><a href="' . esc_url( get_permalink( $spn_dev_page_id ) ) . '">' . esc_html( $spn_dev_form['title'] ) . '</a>: ' . esc_html( $spn_dev_form['intro'] ) . '</p><!-- /wp:paragraph -->';
}

update_option( 'spn_dev_seed', $spn_dev_seeded, false );

// Ninja Forms ships its form styles as an opt-in setting, which is empty on a
// fresh install: without it the forms are rendered with bare browser styles.
if ( ! Ninja_Forms()->get_setting( 'opinionated_styles' ) ) {
	Ninja_Forms()->update_setting( 'opinionated_styles', 'light' );
}

// Front page with links to all the demo forms.
$spn_dev_home_id = (int) get_option( 'spn_dev_seed_home' );
$spn_dev_home    = array(
	'post_type'    => 'page',
	'post_status'  => 'publish',
	'post_name'    => 'smart-phone-demo',
	'post_title'   => 'Smart Phone field demo',
	'post_content' => implode( "\n", $spn_dev_links ),
);

if ( $spn_dev_home_id && 'publish' === get_post_status( $spn_dev_home_id ) ) {
	$spn_dev_home['ID'] = $spn_dev_home_id;
}

$spn_dev_home_id = wp_insert_post( $spn_dev_home );

update_option( 'spn_dev_seed_home', $spn_dev_home_id, false );
update_option( 'show_on_front', 'page' );
update_option( 'page_on_front', $spn_dev_home_id );

// Pretty permalinks, so the demo pages have readable URLs.
global $wp_rewrite;
$wp_rewrite->set_permalink_structure( '/%postname%/' );
$wp_rewrite->flush_rules();

WP_CLI::success( 'Demo content is ready: ' . home_url( '/' ) );
