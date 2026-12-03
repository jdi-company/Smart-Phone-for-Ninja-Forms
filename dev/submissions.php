<?php
/**
 * Development helper: print the latest submissions of the demo forms.
 *
 * Usage: npm run env:subs
 *
 * @package Ninja_Forms_Spn_Addon
 */

if ( ! defined( 'WP_CLI' ) || ! WP_CLI ) {
	exit;
}

foreach ( get_option( 'spn_dev_seed', array() ) as $spn_dev_slug => $spn_dev_ids ) {
	// Pages with their own content have no form of their own.
	if ( empty( $spn_dev_ids['form'] ) ) {
		continue;
	}

	$spn_dev_subs = Ninja_Forms()->form( $spn_dev_ids['form'] )->get_subs();

	WP_CLI::log( "{$spn_dev_slug} (form #{$spn_dev_ids['form']}): " . count( $spn_dev_subs ) . ' submission(s)' );

	foreach ( array_slice( $spn_dev_subs, 0, 5, true ) as $spn_dev_sub ) {
		$spn_dev_values = array();

		foreach ( Ninja_Forms()->form( $spn_dev_ids['form'] )->get_fields() as $spn_dev_field ) {
			if ( 'submit' !== $spn_dev_field->get_setting( 'type' ) ) {
				$spn_dev_values[] = wp_json_encode( $spn_dev_sub->get_field_value( $spn_dev_field->get_id() ) );
			}
		}

		WP_CLI::log( '  #' . $spn_dev_sub->get_id() . ': ' . implode( ' | ', $spn_dev_values ) );
	}
}
