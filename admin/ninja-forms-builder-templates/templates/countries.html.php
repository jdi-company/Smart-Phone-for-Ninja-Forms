<?php
/**
 * Template of the "spn-countries" setting in the form builder of Ninja Forms:
 * a list of countries with a search box to add them ("Only Countries",
 * "Exclude Countries", "Country Order"). A setting with one country ("Default
 * Country", "spn_single") is the search box alone, which shows the country.
 *
 * The value is the hidden input: the country codes separated by commas. The
 * list of the chosen countries, the found ones and the buttons are filled in
 * by the script of the builder (admin/js/country-picker.ts), which also tells
 * Ninja Forms how to save the value: as a list or, for a setting that keeps
 * the order, as the text.
 *
 * @package Ninja_Forms_Spn_Addon
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/* translators: why a country can't be added to a setting. %s: name of another setting or of its choice. */
$ninja_forms_spn_addon_not_in = __( 'Not in “%s”', 'smart-phone-addon-for-ninja-forms' );
/* translators: why a country can't be added to a setting. %s: name of another setting or of its choice. */
$ninja_forms_spn_addon_in = __( 'Already in “%s”', 'smart-phone-addon-for-ninja-forms' );
?>
<script id="tmpl-nf-edit-setting-spn-countries" type="text/template">
	<div class="spn-countries{{{ data.spn_ordered ? ' spn-countries--ordered' : '' }}}{{{ data.spn_single ? ' spn-countries--single' : '' }}}"
		data-label-up="<?php esc_attr_e( 'Move up', 'smart-phone-addon-for-ninja-forms' ); ?>"
		data-label-down="<?php esc_attr_e( 'Move down', 'smart-phone-addon-for-ninja-forms' ); ?>"
		data-label-remove="<?php esc_attr_e( 'Remove', 'smart-phone-addon-for-ninja-forms' ); ?>"
		<?php /* translators: read by a screen reader. %1$s: name of a country. */ ?>
		data-text-added="<?php esc_attr_e( '%1$s added', 'smart-phone-addon-for-ninja-forms' ); ?>"
		<?php /* translators: read by a screen reader. 1: name of a country, 2: its place in the list, 3: number of the countries in the list. */ ?>
		data-text-added-at="<?php esc_attr_e( '%1$s added, position %2$d of %3$d', 'smart-phone-addon-for-ninja-forms' ); ?>"
		<?php /* translators: read by a screen reader. 1: name of a country, 2: its new place in the list, 3: number of the countries in the list. */ ?>
		data-text-moved="<?php esc_attr_e( '%1$s moved to position %2$d of %3$d', 'smart-phone-addon-for-ninja-forms' ); ?>"
		<?php /* translators: read by a screen reader. %1$s: name of a country. */ ?>
		data-text-removed="<?php esc_attr_e( '%1$s removed', 'smart-phone-addon-for-ninja-forms' ); ?>"
		<?php /* translators: read by a screen reader. %d: how many countries the search has found. */ ?>
		data-text-found="<?php esc_attr_e( 'Countries found: %d', 'smart-phone-addon-for-ninja-forms' ); ?>"
		data-text-chosen="<?php esc_attr_e( 'Already added', 'smart-phone-addon-for-ninja-forms' ); ?>"
		data-text-unlisted="<?php echo esc_attr( sprintf( $ninja_forms_spn_addon_not_in, __( 'Only Countries', 'smart-phone-addon-for-ninja-forms' ) ) ); ?>"
		data-text-excluded="<?php echo esc_attr( sprintf( $ninja_forms_spn_addon_in, __( 'Exclude Countries', 'smart-phone-addon-for-ninja-forms' ) ) ); ?>"
		data-text-covered="<?php echo esc_attr( sprintf( $ninja_forms_spn_addon_in, __( 'European countries', 'smart-phone-addon-for-ninja-forms' ) ) ); ?>"
	>
		<label id="{{{ data.name }}}-label" for="{{{ data.name }}}-search">{{{ data.label }}} {{{ data.renderTooltip() }}}</label>
		<input type="hidden" id="{{{ data.name }}}" class="setting" value="{{{ _.escape( _.isArray( data.value ) ? data.value.join( ',' ) : ( data.value || '' ) ) }}}">
		<# if ( data.spn_single ) { #>
		<# } else if ( data.spn_ordered ) { #>
			<ol class="spn-countries__list" role="list" aria-labelledby="{{{ data.name }}}-label"></ol>
		<# } else { #>
			<ul class="spn-countries__list" role="list" aria-labelledby="{{{ data.name }}}-label"></ul>
		<# } #>
		<div class="spn-countries__new">
			<div class="spn-countries__search">
				<input type="text" id="{{{ data.name }}}-search" class="spn-countries__input" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="{{{ data.name }}}-options" aria-describedby="{{{ data.name }}}-hint" autocomplete="off" autocapitalize="off" spellcheck="false" <# if ( ! data.spn_single ) { #>placeholder="<?php esc_attr_e( 'Add a country…', 'smart-phone-addon-for-ninja-forms' ); ?>"<# } #>>
				<div class="spn-countries__dropdown" hidden>
					<ul id="{{{ data.name }}}-options" class="spn-countries__options" role="listbox" aria-labelledby="{{{ data.name }}}-label"></ul>
					<p class="spn-countries__empty" hidden><?php esc_html_e( 'No countries found', 'smart-phone-addon-for-ninja-forms' ); ?></p>
				</div>
			</div>
			<# if ( ! data.spn_single ) { #>
				<button type="button" class="button spn-countries__add" disabled><?php esc_html_e( 'Add', 'smart-phone-addon-for-ninja-forms' ); ?></button>
			<# } #>
		</div>
		<p id="{{{ data.name }}}-hint" class="screen-reader-text"><?php esc_html_e( 'Type a part of the name of a country, its two-letter code or its dial code, then choose the country from the list.', 'smart-phone-addon-for-ninja-forms' ); ?></p>
	</div>
</script>
