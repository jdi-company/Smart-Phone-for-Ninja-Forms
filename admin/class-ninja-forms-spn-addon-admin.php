<?php

/**
 * The admin-specific functionality of the plugin.
 *
 * @link       https://jdi.company
 * @since      1.0.0
 *
 * @package    Ninja_Forms_Spn_Addon
 * @subpackage Ninja_Forms_Spn_Addon/admin
 */

/**
 * The admin-specific functionality of the plugin.
 *
 * Defines the plugin name, version, and two examples hooks for how to
 * enqueue the admin-specific stylesheet and JavaScript.
 *
 * @package    Ninja_Forms_Spn_Addon
 * @subpackage Ninja_Forms_Spn_Addon/admin
 * @author     JDI <yaroslav.borodii@jdi.company>
 */
class Ninja_Forms_Spn_Addon_Admin {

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
	 * @param      string    $plugin_name       The name of this plugin.
	 * @param      string    $version    The version of this plugin.
	 */
	public function __construct( $plugin_name, $version ) {

		$this->plugin_name = $plugin_name;
		$this->version     = $version;

	}

	/**
	 * Register the stylesheets for the admin area.
	 *
	 * @since    1.0.0
	 */
	public function enqueue_styles() {

		wp_enqueue_style( $this->plugin_name, plugin_dir_url( __FILE__ ) . 'css/ninja-forms-spn-addon-admin.css', array(), $this->version, 'all' );

	}

	/**
	 * Register the JavaScript for the Ninja Forms builder.
	 *
	 * @since    1.0.0
	 * @param    string $hook_suffix The current admin page.
	 */
	public function enqueue_scripts( $hook_suffix = '' ) {

		// The script only syncs the country settings of the field in the builder.
		if ( 'toplevel_page_ninja-forms' !== $hook_suffix ) {
			return;
		}

		// dist/ is built with "npm run build"; it lists the script dependencies.
		$asset_file = plugin_dir_path( dirname( __FILE__ ) ) . 'dist/admin.asset.php';

		if ( ! file_exists( $asset_file ) ) {
			return;
		}

		$asset = require $asset_file;

		wp_enqueue_script( $this->plugin_name, plugin_dir_url( dirname( __FILE__ ) ) . 'dist/admin.js', array_merge( array( 'jquery' ), $asset['dependencies'] ), $asset['version'], true );

	}

	/**
	 * Tell the administrator that the plugin was installed without its build files.
	 *
	 * dist/ is not kept in the repository: a copy taken from git has to be built,
	 * otherwise the field stays a regular phone input.
	 *
	 * @since    2.0.0
	 */
	public function missing_build_notice() {

		if ( file_exists( plugin_dir_path( dirname( __FILE__ ) ) . 'dist/public.asset.php' ) ) {
			return;
		}

		if ( ! current_user_can( 'activate_plugins' ) ) {
			return;
		}

		printf(
			'<div class="notice notice-error"><p>%s</p></div>',
			esc_html__( 'Smart Phone Addon for Ninja Forms: the build files are missing, so the phone field works as a regular input. Install the plugin from WordPress.org or run "npm ci && npm run build" in the plugin folder.', 'ninja-forms-spn-addon' )
		);

	}

	/**
	 * Register custom fields.
	 *
	 * @since    1.0.0
	 */
	public function register_fields( $actions ) {

		require_once plugin_dir_path( dirname( __FILE__ ) ) . 'admin/ninja-forms-fields/class-spn-field.php';

		$actions['spn'] = new SPN_Field();

		return $actions;

	}

}
