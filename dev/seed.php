<?php
/**
 * Development seed: demo forms and pages for the Smart Phone field.
 *
 * Creates the forms listed in dev/matrix.js (the test matrix of the field
 * settings and the hand-written scenarios) and a page for each of them, so
 * the plugin can be tested right after `npm run env:start`. The end-to-end
 * tests use the same forms.
 *
 * Safe to run many times: a form is created again only when its definition
 * in the matrix was changed.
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

$spn_dev_matrix_file = __DIR__ . '/matrix.json';

if ( ! is_readable( $spn_dev_matrix_file ) ) {
	WP_CLI::error( 'dev/matrix.json is missing. Run "node dev/matrix.js" first (npm run env:seed does it).' );
}

// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- A local file of the development environment.
$spn_dev_matrix = json_decode( file_get_contents( $spn_dev_matrix_file ), true );

if ( empty( $spn_dev_matrix['forms'] ) ) {
	WP_CLI::error( 'dev/matrix.json has no forms.' );
}

/**
 * Create or update a page of the demo content.
 *
 * @param int    $page_id Known page ID or 0.
 * @param string $slug    Page slug.
 * @param string $title   Page title.
 * @param string $content Page content.
 * @return int Page ID.
 */
function spn_dev_save_page( $page_id, $slug, $title, $content ) {
	$page = array(
		'post_type'    => 'page',
		'post_status'  => 'publish',
		'post_name'    => $slug,
		'post_title'   => $title,
		'post_content' => $content,
	);

	if ( $page_id && 'publish' === get_post_status( $page_id ) ) {
		$page['ID'] = $page_id;
	}

	return (int) wp_insert_post( wp_slash( $page ) );
}

/**
 * Block markup of a paragraph.
 *
 * @param string $html Paragraph content.
 * @return string
 */
function spn_dev_paragraph( $html ) {
	return '<!-- wp:paragraph --><p>' . $html . '</p><!-- /wp:paragraph -->';
}

$spn_dev_seeded = get_option( 'spn_dev_seed', array() );
$spn_dev_links  = array();

// Forms.
foreach ( $spn_dev_matrix['forms'] as $spn_dev_slug => $spn_dev_form ) {
	$spn_dev_state   = isset( $spn_dev_seeded[ $spn_dev_slug ] ) ? $spn_dev_seeded[ $spn_dev_slug ] : array();
	$spn_dev_form_id = isset( $spn_dev_state['form'] ) ? (int) $spn_dev_state['form'] : 0;
	$spn_dev_page_id = isset( $spn_dev_state['page'] ) ? (int) $spn_dev_state['page'] : 0;
	$spn_dev_hash    = md5( wp_json_encode( $spn_dev_form ) );
	$spn_dev_exists  = $spn_dev_form_id && Ninja_Forms()->form( $spn_dev_form_id )->get()->get_setting( 'title' );

	if ( $spn_dev_exists && isset( $spn_dev_state['hash'] ) && $spn_dev_state['hash'] === $spn_dev_hash ) {
		WP_CLI::log( "Form \"{$spn_dev_form['title']}\" is up to date (#{$spn_dev_form_id})." );
	} else {
		if ( $spn_dev_exists ) {
			Ninja_Forms()->form( $spn_dev_form_id )->delete();
		}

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
				'settings' => array_merge(
					array(
						'title'             => $spn_dev_form['title'],
						'show_title'        => 0,
						'clear_complete'    => 1,
						'hide_complete'     => 1,
						'default_label_pos' => 'above',
					),
					isset( $spn_dev_form['settings'] ) ? $spn_dev_form['settings'] : array()
				),
				'fields'   => $spn_dev_fields,
				'actions'  => array(
					array(
						'type'   => 'save',
						'label'  => 'Store Submission',
						'active' => 1,
					),
					array(
						'type'        => 'successmessage',
						'label'       => 'Success Message',
						'active'      => 1,
						'success_msg' => '<p>Submitted. Check the value in Ninja Forms &gt; Submissions.</p>',
					),
				),
			)
		);

		if ( ! $spn_dev_form_id ) {
			WP_CLI::warning( "Could not create the form \"{$spn_dev_form['title']}\"." );
			continue;
		}

		WP_CLI::log( ( $spn_dev_exists ? 'Created again (its definition was changed, old submissions are removed)' : 'Created' ) . " the form \"{$spn_dev_form['title']}\" (#{$spn_dev_form_id})." );
	}

	// A form with "page: false" is only used on the pages with their own content.
	if ( isset( $spn_dev_form['page'] ) && false === $spn_dev_form['page'] ) {
		$spn_dev_page_id = 0;
	} else {
		$spn_dev_page_id = spn_dev_save_page(
			$spn_dev_page_id,
			$spn_dev_slug,
			$spn_dev_form['title'],
			spn_dev_paragraph( esc_html( $spn_dev_form['intro'] ) ) . "\n" . '<!-- wp:shortcode -->[ninja_form id=' . $spn_dev_form_id . ']<!-- /wp:shortcode -->'
		);

		$spn_dev_links[ $spn_dev_form['group'] ][] = spn_dev_paragraph( '<a href="' . esc_url( get_permalink( $spn_dev_page_id ) ) . '">' . esc_html( $spn_dev_form['title'] ) . '</a>: ' . esc_html( $spn_dev_form['intro'] ) );
	}

	$spn_dev_seeded[ $spn_dev_slug ] = array(
		'form' => $spn_dev_form_id,
		'page' => $spn_dev_page_id,
		'hash' => $spn_dev_hash,
	);
}

// Pages with their own content: "{form:<slug>}" is replaced by the form shortcode.
$spn_dev_pages = isset( $spn_dev_matrix['pages'] ) ? $spn_dev_matrix['pages'] : array();

foreach ( $spn_dev_pages as $spn_dev_slug => $spn_dev_page ) {
	$spn_dev_content = preg_replace_callback(
		'/\{form:([a-z0-9-]+)\}/',
		function ( $matches ) use ( $spn_dev_seeded ) {
			return isset( $spn_dev_seeded[ $matches[1] ]['form'] ) ? '[ninja_form id=' . $spn_dev_seeded[ $matches[1] ]['form'] . ']' : '';
		},
		$spn_dev_page['content']
	);

	$spn_dev_page_id = spn_dev_save_page(
		isset( $spn_dev_seeded[ 'page:' . $spn_dev_slug ]['page'] ) ? (int) $spn_dev_seeded[ 'page:' . $spn_dev_slug ]['page'] : 0,
		$spn_dev_slug,
		$spn_dev_page['title'],
		spn_dev_paragraph( esc_html( $spn_dev_page['intro'] ) ) . "\n" . '<!-- wp:html -->' . $spn_dev_content . '<!-- /wp:html -->'
	);

	$spn_dev_seeded[ 'page:' . $spn_dev_slug ] = array( 'page' => $spn_dev_page_id );

	$spn_dev_links[ $spn_dev_page['group'] ][] = spn_dev_paragraph( '<a href="' . esc_url( get_permalink( $spn_dev_page_id ) ) . '">' . esc_html( $spn_dev_page['title'] ) . '</a>: ' . esc_html( $spn_dev_page['intro'] ) );
}

// Forms and pages that are not in the matrix any more.
foreach ( $spn_dev_seeded as $spn_dev_slug => $spn_dev_state ) {
	$spn_dev_known = 0 === strpos( $spn_dev_slug, 'page:' )
		? isset( $spn_dev_pages[ substr( $spn_dev_slug, 5 ) ] )
		: isset( $spn_dev_matrix['forms'][ $spn_dev_slug ] );

	if ( $spn_dev_known ) {
		continue;
	}

	if ( ! empty( $spn_dev_state['form'] ) ) {
		Ninja_Forms()->form( (int) $spn_dev_state['form'] )->delete();
	}

	if ( ! empty( $spn_dev_state['page'] ) ) {
		wp_delete_post( (int) $spn_dev_state['page'], true );
	}

	unset( $spn_dev_seeded[ $spn_dev_slug ] );

	WP_CLI::log( "Removed \"{$spn_dev_slug}\": it is not in the matrix any more." );
}

update_option( 'spn_dev_seed', $spn_dev_seeded, false );

// Ninja Forms ships its form styles as an opt-in setting, which is empty on a
// fresh install: without it the forms are rendered with bare browser styles.
if ( ! Ninja_Forms()->get_setting( 'opinionated_styles' ) ) {
	Ninja_Forms()->update_setting( 'opinionated_styles', 'light' );
}

// Front page with links to all the demo forms.
$spn_dev_home = '';

foreach (
	array(
		'showcase' => 'Showcase: what the screenshots of the plugin show',
		'scenario' => 'Scenarios',
		'matrix'   => 'Settings matrix: every value of every setting meets every value of every other setting',
	) as $spn_dev_group => $spn_dev_heading
) {
	if ( ! empty( $spn_dev_links[ $spn_dev_group ] ) ) {
		$spn_dev_home .= '<!-- wp:heading --><h2 class="wp-block-heading">' . esc_html( $spn_dev_heading ) . '</h2><!-- /wp:heading -->' . "\n" . implode( "\n", $spn_dev_links[ $spn_dev_group ] ) . "\n";
	}
}

$spn_dev_home_id = spn_dev_save_page( (int) get_option( 'spn_dev_seed_home' ), 'smart-phone-demo', 'Smart Phone field demo', $spn_dev_home );

update_option( 'spn_dev_seed_home', $spn_dev_home_id, false );
update_option( 'show_on_front', 'page' );
update_option( 'page_on_front', $spn_dev_home_id );

// After a switch to an older WordPress (npm run env:start -- --wp=6.5) the
// active theme can be missing there, and the site shows an empty page.
if ( ! wp_get_theme()->exists() ) {
	$spn_dev_theme = WP_Theme::get_core_default_theme();

	if ( $spn_dev_theme ) {
		switch_theme( $spn_dev_theme->get_stylesheet() );
		WP_CLI::log( 'The active theme is missing, switched to ' . $spn_dev_theme->get( 'Name' ) . '.' );
	}
}

// Pretty permalinks, so the demo pages have readable URLs.
global $wp_rewrite;
$wp_rewrite->set_permalink_structure( '/%postname%/' );
$wp_rewrite->flush_rules();

WP_CLI::success( 'Demo content is ready: ' . home_url( '/' ) );
