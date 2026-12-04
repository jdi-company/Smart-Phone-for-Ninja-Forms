<?php
/**
 * The Smart Phone field of Ninja Forms and its settings in the form builder.
 *
 * The type of the field ("spn") and the keys of its settings are saved in the
 * forms: they must not be renamed without a migration, typos included.
 *
 * @since   1.0.0
 * @package Ninja_Forms_Spn_Addon
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The Smart Phone field: the phone field of Ninja Forms with a country selector.
 *
 * The names of the properties are the ones Ninja Forms reads.
 *
 * @since 1.0.0
 */
class SPN_Field extends NF_Fields_Phone {

	/**
	 * Type of the field, as it is saved in the forms.
	 *
	 * @var string
	 */
	protected $_name = 'spn';

	/**
	 * Section of the form builder the field is listed in.
	 *
	 * @var string
	 */
	protected $_section = 'userinfo';

	/**
	 * Type of the field for Ninja Forms: it is handled as a phone field.
	 *
	 * @var string
	 */
	protected $_type = 'phone';

	/**
	 * Template of the field: public/ninja-forms-fields/templates/fields-spn.html.
	 *
	 * @var string
	 */
	protected $_templates = 'spn';

	/**
	 * Icon of the field in the form builder.
	 *
	 * @var string
	 */
	protected $_icon = 'phone';

	/**
	 * Settings of the phone field this field does not have.
	 *
	 * @var string[]
	 */
	protected $_settings_exclude = array( 'mask' );

	/**
	 * Set up the field and its settings.
	 *
	 * @since 1.0.0
	 */
	public function __construct() {
		parent::__construct();

		$this->_nicename = __( 'Smart Phone', 'ninja-forms-spn-addon' );

		$this->add_options();

		$this->_settings['personally_identifiable']['value'] = '1';
	}

	/**
	 * Check the submitted value on the server.
	 *
	 * The browser validates the number against the rules of its country. A
	 * request that is sent without the browser skips that, so the server
	 * checks that the value at least looks like a phone number.
	 *
	 * @since 2.0.0
	 *
	 * @param array<string, mixed> $field Settings of the field with the submitted value.
	 * @param array<string, mixed> $data  Data of the submitted form.
	 * @return array<string, string> Empty, or the error of the field.
	 */
	public function validate( $field, $data ) {
		// The "required" check of Ninja Forms.
		$errors = parent::validate( $field, $data );

		if ( ! empty( $errors ) ) {
			return $errors;
		}

		$value = isset( $field['value'] ) ? $field['value'] : '';

		// An empty field is fine: it is either not required or already reported.
		if ( is_scalar( $value ) && '' === trim( (string) $value ) ) {
			return $errors;
		}

		$valid = is_scalar( $value ) && self::looks_like_phone_number( (string) $value );

		/**
		 * Filters whether a submitted value of the Smart Phone field is accepted.
		 *
		 * @since 2.0.0
		 *
		 * @param bool  $valid Whether the value looks like a phone number.
		 * @param mixed $value The submitted value.
		 * @param array<string, mixed> $field Settings of the field.
		 */
		if ( ! apply_filters( 'ninja_forms_spn_addon_is_valid_number', $valid, $value, $field ) ) {
			return array(
				// The script of the field removes the error with this slug when the number is changed.
				'slug'    => 'spn-field-error',
				// The same text as the error of the browser validation.
				'message' => esc_html__( 'Invalid number', 'ninja-forms-spn-addon' ),
			);
		}

		return $errors;
	}

	/**
	 * Does the value look like a phone number?
	 *
	 * The field submits "+380501234567". It is a national number ("0501234567")
	 * with "Exclude country code from the submission", and what the visitor has
	 * typed ("050 123-45-67") when the phone library did not load. So digits
	 * are counted and the usual separators are allowed, nothing more precise:
	 * the rules of the countries are known only to the library in the browser.
	 *
	 * @since 2.0.0
	 *
	 * @param string $value Submitted value.
	 * @return bool
	 */
	public static function looks_like_phone_number( $value ) {
		$value = trim( $value );

		// A plus only at the start, then digits (of any script) and separators.
		// Not valid UTF-8 does not match either.
		if ( 1 !== preg_match( '/^\+?[\p{Nd}\s().\/-]+$/u', $value ) ) {
			return false;
		}

		$digits = preg_match_all( '/\p{Nd}/u', $value );

		// E.164: up to 15 digits. The shortest international numbers have 7
		// of them, the shortest national ones have 4.
		$shortest = '+' === $value[0] ? 7 : 4;

		return $digits >= $shortest && $digits <= 15;
	}

	/**
	 * Add the settings of the field.
	 *
	 * @since 1.0.0
	 * @return void
	 */
	protected function add_options() {

		$country_selection_options = Ninja_Forms_Spn_Addon_Countries::options();

		/**
		 * Add toggle Allow IP Lookup
		 * Automatically select the user's current country using an IP lookup.
		 *
		 * @since    1.0.0
		 */
		$this->_settings['allow_ip_lookup'] = array(
			'name'  => 'allow_ip_lookup',
			'type'  => 'toggle',
			'label' => esc_html__( 'Allow IP Lookup', 'ninja-forms-spn-addon' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => esc_html__( 'Automatically select the user\'s current country using an IP lookup.', 'ninja-forms-spn-addon' ),
			'value' => false,
		);

		/**
		 * Add API key from ipinfo.io for IP lookup
		 * Automatically select the user's current country using an IP lookup.
		 *
		 * @since    1.4.0
		 */
		$this->_settings['ip_lookup_api_key'] = array(
			'name'  => 'ip_lookup_api_key',
			'type'  => 'textbox',
			'label' => esc_html__( 'IP Lookup API Key', 'ninja-forms-spn-addon' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => wp_kses_post( __( '<a href="https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/wiki/Increase-limit-of-the-IP-Lookup" target="_blank" rel="noopener">Increase limit of the IP Lookup</a>', 'ninja-forms-spn-addon' ) ),
			'value' => '',
			'deps'  => array(
				'allow_ip_lookup' => 1,
			),
		);

		/**
		 * Add toggle Show Selected Dial Code
		 * Display the country dial code next to the selected flag so it's not part of the typed number.
		 * Note that this will disable nationalMode because technically we are dealing with international numbers, but with the dial code separated.
		 *
		 * @since    1.0.0
		 */
		$this->_settings['show_selected_dial_code'] = array(
			'name'  => 'show_selected_dial_code',
			'type'  => 'toggle',
			'label' => esc_html__( 'Show Selected Dial Code', 'ninja-forms-spn-addon' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => wp_kses_post( __( 'Display the country dial code next to the selected flag. Play with this option on <a href="https://intl-tel-input.com/storybook/?path=/docs/intltelinput--separateDialCode" target="_blank" rel="noopener">Storybook</a> (using the React component).', 'ninja-forms-spn-addon' ) ),
			'value' => false,
		);

		/**
		 * Add select Default Country
		 *
		 * @since    1.0.0
		 */
		$this->_settings['default_country'] = array(
			'name'    => 'default_country',
			'type'    => 'select',
			'label'   => esc_html__( 'Default Country', 'ninja-forms-spn-addon' ),
			'width'   => 'full',
			'group'   => 'restrictions',
			'options' => $country_selection_options,
			'help'    => esc_html__( 'Set the initial country selection by specifying its country code.', 'ninja-forms-spn-addon' ),
			'value'   => 'gb',
		);

		/**
		 * Add multiple select Preferred Countries
		 *
		 * @since    1.0.0
		 */
		$this->_settings['preffered_countries'] = array(
			'name'    => 'preffered_countries',
			'type'    => 'select-multiple',
			'label'   => esc_html__( 'Preferred Countries', 'ninja-forms-spn-addon' ),
			'width'   => 'full',
			'group'   => 'restrictions',
			'options' => $country_selection_options,
			'help'    => esc_html__( 'Specify the countries to appear at the top of the list.', 'ninja-forms-spn-addon' ),
			'value'   => '',
		);

		/**
		 * Add multiple select Only Countries
		 *
		 * @since    1.0.0
		 */
		$custom_options = array(
			array(
				'label' => esc_html__( 'All', 'ninja-forms-spn-addon' ),
				'value' => 'all',
			),
			array(
				'label' => esc_html__( 'European countries', 'ninja-forms-spn-addon' ),
				'value' => 'european',
			),
		);

		$this->_settings['only_countries'] = array(
			'name'    => 'only_countries',
			'type'    => 'select-multiple',
			'label'   => esc_html__( 'Only Countries', 'ninja-forms-spn-addon' ),
			'width'   => 'full',
			'group'   => 'restrictions',
			'options' => array_merge( $custom_options, $country_selection_options ),
			'help'    => esc_html__( 'In the dropdown, display only the countries you specify', 'ninja-forms-spn-addon' ),
			'value'   => 'all',
		);

		/**
		 * Add allowDropdown
		 *
		 * @since    1.0.0
		 */
		$this->_settings['allow_dropdown'] = array(
			'name'  => 'allow_dropdown',
			'type'  => 'toggle',
			'label' => esc_html__( 'Allow Dropdown', 'ninja-forms-spn-addon' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => esc_html__( 'Whether or not to allow the dropdown', 'ninja-forms-spn-addon' ),
			'value' => true,
		);

		/**
		 * Add nationalMode
		 *
		 * @since    1.0.0
		 */
		$this->_settings['national_mode'] = array(
			'name'  => 'national_mode',
			'type'  => 'toggle',
			'label' => esc_html__( 'National Mode', 'ninja-forms-spn-addon' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => esc_html__( 'Allow users to enter national numbers (and not have to think about international dial codes).', 'ninja-forms-spn-addon' ),
			'value' => true,
		);

		// "Auto Hide Dial Code" was here until 2.0.0. The phone library has no
		// such option any more, so the setting did nothing and was removed from
		// the builder. Forms keep the saved value, it is not used.

		/**
		 * Add excludeCountries
		 *
		 * @since    1.0.0
		 */
		$this->_settings['exclude_countries'] = array(
			'name'    => 'exclude_countries',
			'type'    => 'select-multiple',
			'label'   => esc_html__( 'Exclude Countries', 'ninja-forms-spn-addon' ),
			'width'   => 'full',
			'group'   => 'restrictions',
			'options' => $country_selection_options,
			'help'    => esc_html__( 'In the dropdown, display all countries except the ones you specify here', 'ninja-forms-spn-addon' ),
			'value'   => '',
		);

		/**
		 * Add Format On Display
		 *
		 * @since    1.0.0
		 */
		$this->_settings['format_on_display'] = array(
			'name'  => 'format_on_display',
			'type'  => 'toggle',
			'label' => esc_html__( 'Format On Display', 'ninja-forms-spn-addon' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => esc_html__( 'Show a number that is already in the field (a default value) with spaces. Without National Mode only. A number is always formatted as the visitor types it.', 'ninja-forms-spn-addon' ),
			'value' => true,
		);

		/**
		 * Add Validation Type
		 *
		 * @since    1.3.0
		 */
		$validation_options = array(
			array(
				'label' => esc_html__( 'Practical (default)', 'ninja-forms-spn-addon' ),
				'value' => 'practical',
			),
			array(
				'label' => esc_html__( 'Precise (updates every month)', 'ninja-forms-spn-addon' ),
				'value' => 'precise',
			),
		);

		$validation_help = __(
			'- Practical: Check if the current number is valid based on its length<br>
            - Precise: Check if the current number is valid using precise matching rules for each country/area code.
            Note that these rules change each month for various countries around the world, so you need to be careful to keep the plugin up-to-date else you will start rejecting valid numbers.<br><br>
            <a href="https://intl-tel-input.com/examples/validation.html" target="_blank" rel="noopener">Click to open example</a>',
			'ninja-forms-spn-addon'
		);

		$this->_settings['validation_type'] = array(
			'name'    => 'validation_type',
			'type'    => 'select',
			'label'   => esc_html__( 'Validation Type', 'ninja-forms-spn-addon' ),
			'width'   => 'full',
			'group'   => 'restrictions',
			'options' => $validation_options,
			'help'    => wp_kses_post( $validation_help ),
		);

		/**
		 * Add Exclude country code from the submission
		 *
		 * @since    1.3.1
		 */
		$this->_settings['exclude_country_code_from_submission'] = array(
			'name'  => 'exclude_country_code_from_submission',
			'type'  => 'toggle',
			'label' => esc_html__( 'Exclude country code from the submission', 'ninja-forms-spn-addon' ),
			'width' => 'full',
			'group' => 'advanced',
			'help'  => esc_html__( 'Enable if you want the country code to be removed from the submission', 'ninja-forms-spn-addon' ),
			'value' => false,
		);
	}
}
