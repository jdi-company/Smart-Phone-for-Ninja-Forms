<?php
/**
 * Template of the "spn-country-order" setting in the form builder of Ninja
 * Forms: a list of countries that can be put in order.
 *
 * The value is the hidden input: the country codes separated by commas. The
 * list and the buttons are filled in by the script of the builder. A country
 * is added with a button, not when it is selected: a select reports every
 * country the keyboard passes on the way to the wanted one. The script
 * (admin/js/country-order.ts).
 *
 * @package Ninja_Forms_Spn_Addon
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
?>
<script id="tmpl-nf-edit-setting-spn-country-order" type="text/template">
	<div class="spn-country-order"
		data-label-up="<?php esc_attr_e( 'Move up', 'smart-phone-addon-for-ninja-forms' ); ?>"
		data-label-down="<?php esc_attr_e( 'Move down', 'smart-phone-addon-for-ninja-forms' ); ?>"
		data-label-remove="<?php esc_attr_e( 'Remove', 'smart-phone-addon-for-ninja-forms' ); ?>"
		<?php /* translators: read by a screen reader. 1: name of a country, 2: its place in the list, 3: number of the countries in the list. */ ?>
		data-text-added="<?php esc_attr_e( '%1$s added, position %2$d of %3$d', 'smart-phone-addon-for-ninja-forms' ); ?>"
		<?php /* translators: read by a screen reader. 1: name of a country, 2: its new place in the list, 3: number of the countries in the list. */ ?>
		data-text-moved="<?php esc_attr_e( '%1$s moved to position %2$d of %3$d', 'smart-phone-addon-for-ninja-forms' ); ?>"
		<?php /* translators: read by a screen reader. %1$s: name of a country. */ ?>
		data-text-removed="<?php esc_attr_e( '%1$s removed', 'smart-phone-addon-for-ninja-forms' ); ?>"
	>
		<label for="{{{ data.name }}}-add">{{{ data.label }}} {{{ data.renderTooltip() }}}</label>
		<input type="hidden" id="{{{ data.name }}}" class="setting" value="{{{ _.escape( _.isArray( data.value ) ? data.value.join( ',' ) : ( data.value || '' ) ) }}}">
		<ol class="spn-country-order__list" role="list"></ol>
		<div class="spn-country-order__new">
			<select id="{{{ data.name }}}-add" class="spn-country-order__add">
				<option value=""><?php esc_html_e( 'Add a country…', 'smart-phone-addon-for-ninja-forms' ); ?></option>
				<# _.each( data.options, function( option ) { #>
					<option value="{{{ option.value }}}">{{{ option.label }}}</option>
				<# } ); #>
			</select>
			<button type="button" class="button spn-country-order__confirm"><?php esc_html_e( 'Add', 'smart-phone-addon-for-ninja-forms' ); ?></button>
		</div>
	</div>
</script>
