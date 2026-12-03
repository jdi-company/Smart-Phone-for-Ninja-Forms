<?php

/**
 * The public-facing functionality of the plugin.
 *
 * @link       https://jdi.company
 * @since      1.0.0
 *
 * @package    Ninja_Forms_Spn_Addon
 * @subpackage Ninja_Forms_Spn_Addon/public
 */

/**
 * The public-facing functionality of the plugin.
 *
 * Defines the plugin name, version, and two examples hooks for how to
 * enqueue the public-facing stylesheet and JavaScript.
 *
 * @package    Ninja_Forms_Spn_Addon
 * @subpackage Ninja_Forms_Spn_Addon/public
 * @author     JDI <yaroslav.borodii@jdi.company>
 */
class Ninja_Forms_Spn_Addon_Public {

	/**
	 * The ID of this plugin.
	 *
	 * @since    1.0.0
	 * @access   private
	 * @var      string    $plugin_name    The ID of this plugin.
	 */
	private $plugin_name;

	/**
	 * The version of this plugin.
	 *
	 * @since    1.0.0
	 * @access   private
	 * @var      string    $version    The current version of this plugin.
	 */
	private $version;

	/**
	 * Initialize the class and set its properties.
	 *
	 * @since    1.0.0
	 * @param      string    $plugin_name       The name of the plugin.
	 * @param      string    $version    The version of this plugin.
	 */
	public function __construct( $plugin_name, $version ) {

		$this->plugin_name = $plugin_name;
		$this->version     = $version;

	}

	/**
	 * Register the stylesheets for the public-facing side of the site.
	 *
	 * @since    1.0.0
	 */
	public function enqueue_styles() {

		$asset_file = plugin_dir_path( dirname( __FILE__ ) ) . 'dist/public.asset.php';

		if ( ! file_exists( $asset_file ) ) {
			return;
		}

		$asset = require $asset_file;

		wp_enqueue_style( $this->plugin_name, plugin_dir_url( dirname( __FILE__ ) ) . 'dist/public.css', array(), $asset['version'], 'all' );
	}

	/**
	 * Register the JavaScript for the public-facing side of the site.
	 *
	 * @since    1.0.0
	 */
	public function enqueue_scripts() {

		// dist/ is built with "npm run build"; it lists the script dependencies.
		$asset_file = plugin_dir_path( dirname( __FILE__ ) ) . 'dist/public.asset.php';

		if ( ! file_exists( $asset_file ) ) {
			return;
		}

		$asset = require $asset_file;

		$dist_url = plugin_dir_url( dirname( __FILE__ ) ) . 'dist/';

		wp_enqueue_script( $this->plugin_name, $dist_url . 'public.js', array_merge( array( 'nf-front-end' ), $asset['dependencies'] ), $asset['version'], true );

		// The script loads dist/utils.js later, when a field needs it. It finds
		// the folder by its own address, which is wrong when an optimization
		// plugin combines the scripts into one file.
		wp_add_inline_script( $this->plugin_name, 'window.nfSpnAddonDistUrl = ' . wp_json_encode( $dist_url ) . ';', 'before' );

	}

	/**
	 * Add templates file path.
	 *
	 * @since    1.1.0
	 */
	public function register_template_path( $paths ) {

		$paths[] = plugin_dir_path( __FILE__ ) . 'ninja-forms-fields/templates/';

		return $paths;

	}

}
