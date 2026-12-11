<?php
/**
 * The plugin: what it adds to Ninja Forms.
 *
 * @package Ninja_Forms_Spn_Addon
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Registers the Smart Phone field in Ninja Forms and loads its scripts.
 *
 * @since 1.0.0
 */
class Ninja_Forms_Spn_Addon {

	/**
	 * Handle of the scripts and the styles of the plugin.
	 */
	const HANDLE = 'ninja-forms-spn-addon';

	/**
	 * How to add the field to a form and what its settings do.
	 */
	const DOCS_URL = 'https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms#readme';

	/**
	 * Issues of the plugin on GitHub: where its bugs and questions are answered.
	 */
	const SUPPORT_URL = 'https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues';

	/**
	 * Reviews of the plugin on WordPress.org, with the form to add one.
	 */
	const REVIEWS_URL = 'https://wordpress.org/support/plugin/smart-phone-addon-for-ninja-forms/reviews/#new-post';

	/**
	 * Main file of the plugin.
	 *
	 * @var string
	 */
	private $file;

	/**
	 * Set up the plugin.
	 *
	 * @param string $file Main file of the plugin.
	 */
	public function __construct( $file ) {
		$this->file = $file;
	}

	/**
	 * Add the hooks. Everything the plugin does starts from Ninja Forms.
	 *
	 * @since 2.0.0
	 * @return void
	 */
	public function register() {
		// Before Ninja Forms creates the fields (init, priority 5): their labels are translated.
		add_action( 'init', array( $this, 'load_textdomain' ), 0 );

		// The field and its templates.
		add_filter( 'ninja_forms_register_fields', array( $this, 'register_fields' ) );
		add_filter( 'ninja_forms_field_template_file_paths', array( $this, 'register_template_path' ) );
		add_filter( 'ninja_forms_localize_field_settings_spn', array( $this, 'prepare_field_settings' ) );
		add_action( 'ninja_forms_builder_templates', array( $this, 'print_builder_templates' ) );

		// The form: Ninja Forms runs this action only on the pages with a form,
		// after it has loaded its own scripts.
		add_action( 'ninja_forms_enqueue_scripts', array( $this, 'enqueue_form_assets' ) );

		// The form builder.
		add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_builder_script' ) );
		add_action( 'admin_notices', array( $this, 'missing_build_notice' ) );

		// Before Conditional Logic reads the conditions of the actions (priority 10).
		add_filter( 'ninja_forms_submission_actions', array( $this, 'keep_empty_conditions' ), 9, 3 );
		add_filter( 'ninja_forms_submission_actions_preview', array( $this, 'keep_empty_conditions' ), 9, 2 );

		// The row of the plugin on the "Plugins" page.
		add_filter( 'plugin_action_links_' . plugin_basename( $this->file ), array( $this, 'add_action_links' ) );
		add_filter( 'network_admin_plugin_action_links_' . plugin_basename( $this->file ), array( $this, 'add_action_links' ) );
		add_filter( 'plugin_row_meta', array( $this, 'add_row_meta' ), 10, 2 );
	}

	/**
	 * Load the translations kept in the languages folder of the plugin.
	 *
	 * @since 2.0.0
	 * @return void
	 */
	public function load_textdomain() {
		load_plugin_textdomain( 'smart-phone-addon-for-ninja-forms', false, dirname( plugin_basename( $this->file ) ) . '/languages/' );
	}

	/**
	 * Register the Smart Phone field.
	 *
	 * @since 1.0.0
	 * @param array<string, object> $fields Fields of Ninja Forms by their type.
	 * @return array<string, object>
	 */
	public function register_fields( $fields ) {
		// The field extends the phone field of Ninja Forms, which exists only now.
		require_once $this->path( 'includes/class-ninja-forms-spn-addon-countries.php' );
		require_once $this->path( 'admin/ninja-forms-fields/class-ninja-forms-spn-addon-field.php' );

		// Ninja Forms before 3.8.21 creates the fields earlier than "init":
		// without this the labels of the settings stay in English.
		if ( ! did_action( 'init' ) ) {
			$this->load_textdomain();
		}

		$fields['spn'] = new Ninja_Forms_Spn_Addon_Field();

		return $fields;
	}

	/**
	 * Tell Ninja Forms where the template of the field is.
	 *
	 * @since 1.1.0
	 * @param string[] $paths Folders with field templates.
	 * @return string[]
	 */
	public function register_template_path( $paths ) {
		$paths[] = $this->path( 'public/ninja-forms-fields/templates/' );

		return $paths;
	}

	/**
	 * Prepare the settings of a Smart Phone field for the form on the site.
	 *
	 * @since 2.0.0
	 * @param array<string, mixed> $settings Settings of the field.
	 * @return array<string, mixed>
	 */
	public function prepare_field_settings( $settings ) {
		// The class of the field is loaded when Ninja Forms registers its fields.
		return class_exists( 'Ninja_Forms_Spn_Addon_Field' ) ? Ninja_Forms_Spn_Addon_Field::settings_for_display( $settings ) : $settings;
	}

	/**
	 * Print the templates of the "spn-choices" and "spn-countries" settings
	 * in the form builder: Ninja Forms has no setting to select several
	 * options, to search among them or to put them in order.
	 *
	 * @since 1.0.0
	 * @return void
	 */
	public function print_builder_templates() {
		require_once $this->path( 'admin/ninja-forms-builder-templates/templates/choices.html.php' );
		require_once $this->path( 'admin/ninja-forms-builder-templates/templates/countries.html.php' );
	}

	/**
	 * Load the script and the styles of the field on a page with a form.
	 *
	 * @since 2.0.0
	 * @return void
	 */
	public function enqueue_form_assets() {
		// Ninja Forms runs the action for every form of the page.
		if ( wp_script_is( self::HANDLE, 'enqueued' ) ) {
			return;
		}

		$asset = $this->asset( 'public' );

		if ( ! $asset ) {
			return;
		}

		$dist_url = plugin_dir_url( $this->file ) . 'dist/';

		wp_enqueue_style( self::HANDLE, $dist_url . 'public.css', array(), $asset['version'] );
		wp_enqueue_script( self::HANDLE, $dist_url . 'public.js', array_merge( array( 'nf-front-end' ), $asset['dependencies'] ), $asset['version'], true );

		// The script loads dist/utils.js later, when a field needs it. It finds
		// the folder by its own address, which is wrong when an optimization
		// plugin combines the scripts into one file.
		wp_add_inline_script( self::HANDLE, 'window.nfSpnAddonDistUrl = ' . wp_json_encode( $dist_url ) . ';', 'before' );
	}

	/**
	 * Load the script of the form builder.
	 *
	 * @since 2.0.0
	 * @param string $hook_suffix The current admin page.
	 * @return void
	 */
	public function enqueue_builder_script( $hook_suffix = '' ) {
		// The script only keeps the country settings of the field consistent in
		// the builder. The list of the forms has the same page hook, the builder
		// is opened with a form.
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- Only checks which page is opened.
		if ( 'toplevel_page_ninja-forms' !== $hook_suffix || ! isset( $_GET['form_id'] ) ) {
			return;
		}

		$asset = $this->asset( 'admin' );

		if ( ! $asset ) {
			return;
		}

		$dist_url = plugin_dir_url( $this->file ) . 'dist/';

		wp_enqueue_style( self::HANDLE, $dist_url . 'admin.css', array(), $asset['version'] );
		// The country settings tell a screen reader what was found, added, moved or removed.
		wp_enqueue_script( self::HANDLE, $dist_url . 'admin.js', array_merge( array( 'wp-a11y' ), $asset['dependencies'] ), $asset['version'], true );
	}

	/**
	 * Tell the administrator that the plugin was installed without its build files.
	 *
	 * The dist/ folder is not kept in the repository: a copy taken from git has to be built,
	 * otherwise the field stays a regular phone input.
	 *
	 * @since 2.0.0
	 * @return void
	 */
	public function missing_build_notice() {
		if ( $this->asset( 'public' ) || ! current_user_can( 'activate_plugins' ) ) {
			return;
		}

		printf(
			'<div class="notice notice-error"><p>%s</p></div>',
			esc_html__( 'Smart Phone Addon for Ninja Forms: the build files are missing, so the phone field works as a regular input. Install the plugin from WordPress.org or run "npm ci && npm run build" in the plugin folder.', 'smart-phone-addon-for-ninja-forms' )
		);
	}

	/**
	 * Keep the conditions "the Smart Phone field is empty" and "is not empty"
	 * of the actions of a form (Ninja Forms Conditional Logic).
	 *
	 * Conditional Logic drops a condition with an empty value unless the field
	 * is of a type it knows as a text input, and the Smart Phone field is not
	 * in its list: the action then ran whatever the field had. The add-on trims
	 * both sides of "equal" and "not equal", so a space compares as the empty
	 * value does and is not dropped.
	 *
	 * @since 2.0.0
	 * @param mixed $actions    Actions of the submitted form.
	 * @param mixed $form_cache Form as Ninja Forms has cached it.
	 * @param mixed $form_data  Submitted form.
	 * @return mixed
	 */
	public function keep_empty_conditions( $actions, $form_cache = array(), $form_data = array() ) {
		if ( ! is_array( $actions ) ) {
			return $actions;
		}

		$keys = array();

		foreach ( array( $form_cache, $form_data ) as $form ) {
			$fields = is_array( $form ) && isset( $form['fields'] ) && is_array( $form['fields'] ) ? $form['fields'] : array();

			foreach ( $fields as $field ) {
				$settings = is_array( $field ) && isset( $field['settings'] ) && is_array( $field['settings'] ) ? $field['settings'] : $field;

				if ( is_array( $settings ) && isset( $settings['type'], $settings['key'] ) && 'spn' === $settings['type'] && is_scalar( $settings['key'] ) ) {
					$keys[] = (string) $settings['key'];
				}
			}
		}

		if ( ! $keys ) {
			return $actions;
		}

		foreach ( $actions as $index => $action ) {
			if ( ! is_array( $action ) ) {
				continue;
			}

			$settings   = isset( $action['settings'] ) && is_array( $action['settings'] ) ? $action['settings'] : array();
			$conditions = isset( $settings['conditions'] ) && is_array( $settings['conditions'] ) ? $settings['conditions'] : array();
			$whens      = isset( $conditions['when'] ) && is_array( $conditions['when'] ) ? $conditions['when'] : array();
			$changed    = false;

			foreach ( $whens as $number => $when ) {
				if ( ! is_array( $when ) || ! isset( $when['key'], $when['comparator'] ) || ! is_scalar( $when['key'] ) ) {
					continue;
				}

				$is_empty = ! isset( $when['value'] ) || '' === $when['value'];
				$is_field = ! isset( $when['type'] ) || 'field' === $when['type'];

				if ( $is_empty && $is_field && in_array( $when['comparator'], array( 'equal', 'notequal' ), true ) && in_array( (string) $when['key'], $keys, true ) ) {
					$when['value']    = ' ';
					$whens[ $number ] = $when;
					$changed          = true;
				}
			}

			if ( $changed ) {
				$conditions['when']     = $whens;
				$settings['conditions'] = $conditions;
				$action['settings']     = $settings;
				$actions[ $index ]      = $action;
			}
		}

		return $actions;
	}

	/**
	 * Add the link to the documentation next to "Deactivate" on the "Plugins"
	 * page, of a site and of the network.
	 *
	 * @since 2.0.0
	 * @param array<int|string, string> $links Links of the plugin.
	 * @return array<int|string, string>
	 */
	public function add_action_links( $links ) {
		$links['spn-how-to-use'] = $this->link( self::DOCS_URL, __( 'How to use?', 'smart-phone-addon-for-ninja-forms' ) );

		return $links;
	}

	/**
	 * Add the links to the issues on GitHub and to the reviews to the row of the
	 * plugin on the "Plugins" page, after its version and author. Both lead
	 * away from the site and open in a new tab.
	 *
	 * @since 2.0.0
	 * @param array<int|string, string> $links Links of a plugin.
	 * @param string                    $file  Main file of that plugin, relative to the plugins folder.
	 * @return array<int|string, string>
	 */
	public function add_row_meta( $links, $file ) {
		if ( plugin_basename( $this->file ) !== $file ) {
			return $links;
		}

		$links['spn-support']    = $this->link( self::SUPPORT_URL, __( 'Support', 'smart-phone-addon-for-ninja-forms' ), true );
		$links['spn-support-us'] = $this->link( self::REVIEWS_URL, __( 'Support us', 'smart-phone-addon-for-ninja-forms' ), true );

		return $links;
	}

	/**
	 * A link of the row of the plugin.
	 *
	 * @param string $url     Address of the page.
	 * @param string $text    Text of the link.
	 * @param bool   $new_tab Whether the link opens in a new tab. A screen reader is told so.
	 * @return string
	 */
	private function link( $url, $text, $new_tab = false ) {
		if ( ! $new_tab ) {
			return sprintf( '<a href="%s">%s</a>', esc_url( $url ), esc_html( $text ) );
		}

		return sprintf(
			'<a href="%1$s" target="_blank" rel="noopener noreferrer">%2$s<span class="screen-reader-text"> %3$s</span></a>',
			esc_url( $url ),
			esc_html( $text ),
			/* translators: Hidden text of a link, read by a screen reader after the text of the link. */
			esc_html__( '(opens in a new tab)', 'smart-phone-addon-for-ninja-forms' )
		);
	}

	/**
	 * What the build says about a script: its dependencies and version.
	 *
	 * @param string $name Name of the script in dist/.
	 * @return array{dependencies: array<non-empty-string>, version: string}|null Null when the plugin is not built.
	 */
	private function asset( $name ) {
		$file = $this->path( 'dist/' . $name . '.asset.php' );

		return file_exists( $file ) ? require $file : null;
	}

	/**
	 * Full path of a file of the plugin.
	 *
	 * @param string $relative Path inside the plugin folder.
	 * @return string
	 */
	private function path( $relative ) {
		return plugin_dir_path( $this->file ) . $relative;
	}
}
