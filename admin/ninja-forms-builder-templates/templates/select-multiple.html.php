<script id="tmpl-nf-edit-setting-select-multiple" type="text/template">
    <label for="{{{ data.name }}}" class="nf-select-multiple">{{{ data.label }}} {{{ data.renderTooltip() }}}
        <select id="{{{ data.name }}}" class="setting" multiple>
            <#
            // The value is an array, a comma separated string or an empty string.
            var selected = _.isArray( data.value ) ? data.value : String( data.value || '' ).split( ',' );

            _.each( data.options, function( option ) {
                #>
                <option value="{{{ option.value }}}" {{{ _.contains( selected, option.value ) ? 'selected="selected"' : '' }}}>{{{ option.label }}}</option>
                <#
            } );
            #>
        </select>
    </label>
</script>
