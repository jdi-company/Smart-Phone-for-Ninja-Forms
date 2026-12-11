<?php
/**
 * Smart Phone Addon for Ninja Forms
 *
 * @link              https://github.com/jdi-company/
 * @since             1.0.0
 * @package           Ninja_Forms_Spn_Addon
 *
 * @wordpress-plugin
 * Plugin Name:       Smart Phone Addon for Ninja Forms
 * Plugin URI:        https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms
 * Description:       Adds the Smart Phone field to Ninja Forms: a searchable list of countries with flags, an example number as the placeholder, formatting while typing and validation of international phone numbers.
 * Version:           1.4.0
 * Author:            JAST DEVELOP InT OÜ
 * Author URI:        https://github.com/jdi-company/
 * License:           GPL-2.0+
 * License URI:       http://www.gnu.org/licenses/gpl-2.0.txt
 * Text Domain:       smart-phone-addon-for-ninja-forms
 * Domain Path:       /languages
 * Requires at least: 6.5
 * Requires PHP:      7.4
 * Requires Plugins:  ninja-forms
 */

/*
Smart Phone Addon for Ninja Forms is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 2 of the License, or
any later version.

Smart Phone Addon for Ninja Forms is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with Smart Phone Addon for Ninja Forms. If not, see http://www.gnu.org/licenses/gpl-2.0.txt.
*/

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Version of the plugin. Use SemVer - https://semver.org
 */
define( 'NINJA_FORMS_SPN_ADDON_VERSION', '1.4.0' );

require_once plugin_dir_path( __FILE__ ) . 'includes/class-ninja-forms-spn-addon.php';

// WordPress itself checks the PHP version and that Ninja Forms is active:
// see "Requires PHP" and "Requires Plugins" above. All the plugin does is
// hooked to Ninja Forms, so without it nothing runs.
( new Ninja_Forms_Spn_Addon( __FILE__ ) )->register();
