<?php
/**
 * Template of the "spn-choices" setting in the form builder of Ninja Forms: a
 * few choices, any number of which can be ticked ("Valid Number Types").
 *
 * Every checkbox is a ".setting": Ninja Forms asks what to save when one of
 * them changes, and admin/js/index.ts answers with the list of the ticked ones.
 *
 * @package Ninja_Forms_Spn_Addon
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
?>
<script id="tmpl-nf-edit-setting-spn-choices" type="text/template">
	<fieldset id="{{{ data.name }}}" class="spn-choices">
		<legend class="spn-choices__label">{{{ data.label }}} {{{ data.renderTooltip() }}}</legend>
		<div class="spn-choices__list">
			<#
			// The value is an array, a comma separated string or an empty string.
			var selected = _.isArray( data.value ) ? data.value : String( data.value || '' ).split( ',' );

			_.each( data.options, function( option ) {
				#>
				<label class="spn-choices__choice">
					<input type="checkbox" class="setting spn-choices__input" value="{{{ _.escape( option.value ) }}}" {{{ _.contains( selected, option.value ) ? 'checked="checked"' : '' }}}>
					<span>{{{ option.label }}}</span>
				</label>
				<#
			} );
			#>
		</div>
	</fieldset>
</script>
