<?php
/**
 * Template of the "spn-country-order" setting in the form builder of Ninja
 * Forms: a list of countries that can be put in order.
 *
 * The value is the hidden input: the country codes separated by commas. The
 * list and the buttons are filled in by the script of the builder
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
		data-label-up="<?php esc_attr_e( 'Move up', 'ninja-forms-spn-addon' ); ?>"
		data-label-down="<?php esc_attr_e( 'Move down', 'ninja-forms-spn-addon' ); ?>"
		data-label-remove="<?php esc_attr_e( 'Remove', 'ninja-forms-spn-addon' ); ?>"
	>
		<label for="{{{ data.name }}}-add">{{{ data.label }}} {{{ data.renderTooltip() }}}</label>
		<input type="hidden" id="{{{ data.name }}}" class="setting" value="{{{ _.escape( _.isArray( data.value ) ? data.value.join( ',' ) : ( data.value || '' ) ) }}}">
		<ol class="spn-country-order__list" role="list"></ol>
		<select id="{{{ data.name }}}-add" class="spn-country-order__add">
			<option value=""><?php esc_html_e( 'Add a country…', 'ninja-forms-spn-addon' ); ?></option>
			<# _.each( data.options, function( option ) { #>
				<option value="{{{ option.value }}}">{{{ option.label }}}</option>
			<# } ); #>
		</select>
	</div>
</script>
