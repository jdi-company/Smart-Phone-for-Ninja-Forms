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
class Ninja_Forms_Spn_Addon_Field extends NF_Fields_Phone {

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

		$this->_nicename = __( 'Smart Phone', 'smart-phone-addon-for-ninja-forms' );

		$this->add_options();

		$this->_settings['personally_identifiable']['value'] = '1';
	}

	/**
	 * Check the submitted value on the server.
	 *
	 * The browser validates the number against the rules of its country. A
	 * request that is sent without the browser skips that, so the server
	 * checks that the value at least looks like a phone number and that it is
	 * not a number of a country the field does not accept.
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

		$settings = self::with_current_settings( $field );
		$valid    = is_scalar( $value ) && self::looks_like_phone_number( (string) $value );
		// A number of an excluded country, when it is written with its country code.
		$refused = $valid ? Ninja_Forms_Spn_Addon_Countries::refused(
			(string) $value,
			isset( $settings['only_countries'] ) ? $settings['only_countries'] : '',
			isset( $settings['exclude_countries'] ) ? $settings['exclude_countries'] : ''
		) : null;
		$valid   = $valid && null === $refused;

		/**
		 * Filters whether a submitted value of the Smart Phone field is accepted.
		 *
		 * @since 2.0.0
		 *
		 * @param bool  $valid Whether the value looks like a phone number of a
		 *                     country the field accepts.
		 * @param mixed $value The submitted value.
		 * @param array<string, mixed> $field Settings of the field, the ones of a
		 *                                    field saved by an older version as
		 *                                    the current version reads them.
		 */
		if ( ! apply_filters( 'ninja_forms_spn_addon_is_valid_number', $valid, $value, $settings ) ) {
			$messages = self::messages( $field );

			return array(
				// The script of the field removes the error with this slug when the number is changed.
				'slug'    => 'spn-field-error',
				// The same texts as the errors of the browser validation.
				'message' => null === $refused
					? $messages['error_invalid']
					: str_replace( '{country}', esc_html( Ninja_Forms_Spn_Addon_Countries::name( $refused ) ), $messages['error_country_not_accepted'] ),
			);
		}

		return $errors;
	}

	/**
	 * Does the value look like a phone number?
	 *
	 * The field submits what its "Number Format" says: "+380501234567",
	 * "+380 50 123 4567", a national number ("050 123 4567", "(201) 555-0123")
	 * or its digits ("0501234567"). When the phone library did not load, it is
	 * what the visitor has typed ("050 123-45-67"). So digits are counted and
	 * the usual separators are allowed, nothing more precise: the rules of the
	 * countries are known only to the library in the browser.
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
	 * The texts of the validation errors when the form does not set its own.
	 *
	 * @since 2.0.0
	 *
	 * @return array<string, string> Texts by the key of their setting.
	 */
	public static function default_messages() {
		return array(
			'error_invalid'              => __( 'Invalid number', 'smart-phone-addon-for-ninja-forms' ),
			'error_too_short'            => __( 'The number is too short', 'smart-phone-addon-for-ninja-forms' ),
			'error_too_long'             => __( 'The number is too long', 'smart-phone-addon-for-ninja-forms' ),
			'error_country_code'         => __( 'Invalid country code', 'smart-phone-addon-for-ninja-forms' ),
			/* translators: {country} is replaced with the name of the country: keep it as it is. */
			'error_country_not_accepted' => __( 'Numbers of this country are not accepted: {country}', 'smart-phone-addon-for-ninja-forms' ),
		);
	}

	/**
	 * The texts of the validation errors of a field, ready to be printed.
	 *
	 * Ninja Forms prints an error as HTML, so the texts are escaped here.
	 *
	 * @since 2.0.0
	 *
	 * @param array<string, mixed> $settings Settings of the field.
	 * @return array<string, string> Texts by the key of their setting.
	 */
	public static function messages( $settings ) {
		$messages = array();

		foreach ( self::default_messages() as $key => $text ) {
			$own              = isset( $settings[ $key ] ) && is_scalar( $settings[ $key ] ) ? trim( (string) $settings[ $key ] ) : '';
			$messages[ $key ] = esc_html( '' !== $own ? $own : $text );
		}

		return $messages;
	}

	/**
	 * Read the settings of a field that was saved by an older version.
	 *
	 * "Preferred Countries" became "Country Order" and "Exclude country code
	 * from the submission" became a choice of "Number Format". The old keys
	 * stay in the saved forms until a form is saved in the builder, which moves
	 * their values to the new settings and empties them (admin/js/index.ts).
	 * Until then they are read here by the same rules: the old countries are
	 * used while "Country Order" is empty, and the old toggle, while it is on,
	 * decides the format. The settings a saved field does not have yet get the
	 * value that keeps the field working as before.
	 *
	 * @since 2.0.0
	 *
	 * @param array<string, mixed> $settings Settings of the field.
	 * @return array<string, mixed>
	 */
	public static function with_current_settings( $settings ) {
		$order = isset( $settings['country_order'] ) ? $settings['country_order'] : '';

		if ( empty( $order ) && ! empty( $settings['preffered_countries'] ) ) {
			$order = $settings['preffered_countries'];
		}

		$settings['country_order'] = is_array( $order ) ? implode( ',', array_filter( $order, 'is_scalar' ) ) : $order;

		if ( isset( $settings['exclude_country_code_from_submission'] ) && self::is_on( $settings['exclude_country_code_from_submission'] ) ) {
			$settings['number_format'] = 'digits';
		}

		$defaults = array(
			'number_format'      => 'e164',
			'strict_mode'        => 1,
			'placeholder_type'   => 'example',
			'valid_number_types' => 'mobile,fixed_line',
		);

		foreach ( $defaults as $key => $value ) {
			if ( ! isset( $settings[ $key ] ) ) {
				$settings[ $key ] = $value;
			}
		}

		return $settings;
	}

	/**
	 * Is a toggle of the builder on?
	 *
	 * It is saved as 1 or 0. A form made by code or imported can have a text,
	 * which is read as the script of the field always did: "false" is off.
	 * The builder script reads it the same way (admin/js/index.ts).
	 *
	 * @since 2.0.0
	 *
	 * @param mixed $value Value of the setting.
	 * @return bool
	 */
	public static function is_on( $value ) {
		if ( is_string( $value ) ) {
			return ! in_array( strtolower( trim( $value ) ), array( '', '0', 'false' ), true );
		}

		return ! empty( $value );
	}

	/**
	 * Prepare the settings of a field for the form on the site.
	 *
	 * @since 2.0.0
	 *
	 * @param array<string, mixed> $settings Settings of the field.
	 * @return array<string, mixed>
	 */
	public static function settings_for_display( $settings ) {
		$settings = self::with_current_settings( $settings );
		$settings = array_merge( $settings, self::messages( $settings ) );

		/**
		 * Filters the locale of the names of the countries and of the texts
		 * of the country list, as a BCP 47 tag ("uk", "pt-BR").
		 *
		 * @since 2.0.0
		 *
		 * @param string               $locale   The locale of the page.
		 * @param array<string, mixed> $settings Settings of the field.
		 */
		$locale = apply_filters( 'ninja_forms_spn_addon_locale', str_replace( '_', '-', determine_locale() ), $settings );

		$settings['spn_locale'] = $locale;

		// The template of the field prints its settings into attributes as they
		// are, so only what a value of theirs can have is left: codes and keys.
		$keys = array(
			'spn_locale',
			'default_country',
			'country_order',
			'only_countries',
			'exclude_countries',
			'validation_type',
			'number_format',
			'placeholder_type',
			'valid_number_types',
			'allow_ip_lookup',
			'show_selected_dial_code',
			'allow_dropdown',
			'national_mode',
			'format_on_display',
			'strict_mode',
		);

		$toggles = array( 'allow_ip_lookup', 'show_selected_dial_code', 'allow_dropdown', 'national_mode', 'format_on_display', 'strict_mode' );

		foreach ( $keys as $key ) {
			// A field saved by an old version does not have every setting.
			if ( ! isset( $settings[ $key ] ) ) {
				continue;
			}

			$value = $settings[ $key ];

			// A setting with several choices is saved as a list.
			if ( is_array( $value ) ) {
				$value = implode( ',', array_filter( $value, 'is_scalar' ) );
			}

			$value = is_scalar( $value ) ? (string) $value : '';

			// The template prints some attributes only for a setting that is
			// on, and "0" is not empty for it: a toggle that is off is empty.
			if ( in_array( $key, $toggles, true ) && ! self::is_on( $value ) ) {
				$value = '';
			}

			$settings[ $key ] = (string) preg_replace( '/[^A-Za-z0-9_,-]/', '', $value );
		}

		// The key of the IP lookup is a text: its quotes must not end the attribute.
		if ( isset( $settings['ip_lookup_api_key'] ) ) {
			$settings['ip_lookup_api_key'] = is_scalar( $settings['ip_lookup_api_key'] ) ? esc_attr( (string) $settings['ip_lookup_api_key'] ) : '';
		}

		return $settings;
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
			'label' => esc_html__( 'Allow IP Lookup', 'smart-phone-addon-for-ninja-forms' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => esc_html__( 'Automatically select the user\'s current country using an IP lookup.', 'smart-phone-addon-for-ninja-forms' ),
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
			'label' => esc_html__( 'IP Lookup API Key', 'smart-phone-addon-for-ninja-forms' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => wp_kses_post( __( '<a href="https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/wiki/Increase-limit-of-the-IP-Lookup" target="_blank" rel="noopener">Increase limit of the IP Lookup</a>', 'smart-phone-addon-for-ninja-forms' ) ),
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
			'label' => esc_html__( 'Show Selected Dial Code', 'smart-phone-addon-for-ninja-forms' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => wp_kses_post( __( 'Display the country dial code next to the selected flag. Try this option in the <a href="https://intl-tel-input.com/playground" target="_blank" rel="noopener">playground of intl-tel-input</a> (separateDialCode).', 'smart-phone-addon-for-ninja-forms' ) ),
			'value' => false,
		);

		/**
		 * Add Default Country: one country, which is searched for as the
		 * countries of the lists below are. Its value is saved as the select
		 * of the versions before 2.0.0 saved it: the code of the country.
		 *
		 * @since    1.0.0
		 */
		$this->_settings['default_country'] = array(
			'name'       => 'default_country',
			'type'       => 'spn-countries',
			'label'      => esc_html__( 'Default Country', 'smart-phone-addon-for-ninja-forms' ),
			'width'      => 'full',
			'group'      => 'restrictions',
			'options'    => $country_selection_options,
			'spn_single' => true,
			'help'       => esc_html__( 'Set the initial country selection by specifying its country code.', 'smart-phone-addon-for-ninja-forms' ),
			'value'      => 'gb',
		);

		/**
		 * Add Country Order: the countries at the top of the list, in the
		 * given order. Until 2.0.0 it was the unordered "Preferred Countries"
		 * ("preffered_countries"): see with_current_settings().
		 *
		 * @since    2.0.0
		 */
		$this->_settings['country_order'] = array(
			'name'        => 'country_order',
			'type'        => 'spn-countries',
			'label'       => esc_html__( 'Country Order', 'smart-phone-addon-for-ninja-forms' ),
			'width'       => 'full',
			'group'       => 'restrictions',
			'options'     => $country_selection_options,
			// The order is the value: it is saved as a text, not as a list.
			'spn_ordered' => true,
			'help'        => esc_html__( 'The countries at the top of the list, in this order. The other ones follow alphabetically.', 'smart-phone-addon-for-ninja-forms' ),
			'value'       => '',
		);

		/**
		 * Add Only Countries: a list of countries with a search, as Exclude
		 * Countries and Country Order are. Its value is saved as the multiple
		 * select of the versions before 2.0.0 saved it: a list of codes.
		 *
		 * @since    1.0.0
		 */
		// The script of the builder prints the labels as texts, not as HTML.
		$custom_options = array(
			array(
				'label' => __( 'All', 'smart-phone-addon-for-ninja-forms' ),
				'value' => 'all',
			),
			array(
				'label' => __( 'European countries', 'smart-phone-addon-for-ninja-forms' ),
				'value' => 'european',
			),
		);

		$this->_settings['only_countries'] = array(
			'name'    => 'only_countries',
			'type'    => 'spn-countries',
			'label'   => esc_html__( 'Only Countries', 'smart-phone-addon-for-ninja-forms' ),
			'width'   => 'full',
			'group'   => 'restrictions',
			'options' => array_merge( $custom_options, $country_selection_options ),
			'help'    => esc_html__( 'In the dropdown, display only the countries you specify. A number with a country code that none of them has is not accepted.', 'smart-phone-addon-for-ninja-forms' ),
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
			'label' => esc_html__( 'Allow Dropdown', 'smart-phone-addon-for-ninja-forms' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => esc_html__( 'Whether or not to allow the dropdown', 'smart-phone-addon-for-ninja-forms' ),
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
			'label' => esc_html__( 'National Mode', 'smart-phone-addon-for-ninja-forms' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => esc_html__( 'Allow users to enter national numbers (and not have to think about international dial codes).', 'smart-phone-addon-for-ninja-forms' ),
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
			'type'    => 'spn-countries',
			'label'   => esc_html__( 'Exclude Countries', 'smart-phone-addon-for-ninja-forms' ),
			'width'   => 'full',
			'group'   => 'restrictions',
			'options' => $country_selection_options,
			'help'    => esc_html__( 'In the dropdown, display all countries except the ones you specify here. A number of an excluded country is not accepted.', 'smart-phone-addon-for-ninja-forms' ),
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
			'label' => esc_html__( 'Format On Display', 'smart-phone-addon-for-ninja-forms' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => esc_html__( 'Show a number that is already in the field (a default value) with spaces. Without National Mode only. A number is always formatted as the visitor types it.', 'smart-phone-addon-for-ninja-forms' ),
			'value' => true,
		);

		/**
		 * Add Validation Type
		 *
		 * @since    1.3.0
		 */
		$validation_options = array(
			array(
				'label' => esc_html__( 'Practical (default)', 'smart-phone-addon-for-ninja-forms' ),
				'value' => 'practical',
			),
			array(
				'label' => esc_html__( 'Precise (updates every month)', 'smart-phone-addon-for-ninja-forms' ),
				'value' => 'precise',
			),
		);

		$validation_help = __(
			'- Practical: Check if the current number is valid based on its length<br>
            - Precise: Check if the current number is valid using precise matching rules for each country/area code.
            Note that these rules change each month for various countries around the world, so you need to be careful to keep the plugin up-to-date else you will start rejecting valid numbers.<br><br>
            <a href="https://intl-tel-input.com/examples/vanilla-javascript/validation" target="_blank" rel="noopener">Click to open example</a>',
			'smart-phone-addon-for-ninja-forms'
		);

		$this->_settings['validation_type'] = array(
			'name'    => 'validation_type',
			'type'    => 'select',
			'label'   => esc_html__( 'Validation Type', 'smart-phone-addon-for-ninja-forms' ),
			'width'   => 'full',
			'group'   => 'restrictions',
			'options' => $validation_options,
			'help'    => wp_kses_post( $validation_help ),
		);

		/**
		 * Add Strict Mode
		 *
		 * @since    2.0.0
		 */
		$this->_settings['strict_mode'] = array(
			'name'  => 'strict_mode',
			'type'  => 'toggle',
			'label' => esc_html__( 'Strict Mode', 'smart-phone-addon-for-ninja-forms' ),
			'width' => 'full',
			'group' => 'restrictions',
			'help'  => esc_html__( 'Only digits and a plus at the start can be typed, and not more digits than the longest number of the country has.', 'smart-phone-addon-for-ninja-forms' ),
			'value' => true,
		);

		/**
		 * Add Placeholder
		 *
		 * @since    2.0.0
		 */
		$this->_settings['placeholder_type'] = array(
			'name'    => 'placeholder_type',
			'type'    => 'select',
			'label'   => esc_html__( 'Placeholder', 'smart-phone-addon-for-ninja-forms' ),
			'width'   => 'full',
			'group'   => 'restrictions',
			'options' => array(
				array(
					'label' => esc_html__( 'Example number (default)', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'example',
				),
				array(
					'label' => esc_html__( 'Custom text', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'custom',
				),
				array(
					'label' => esc_html__( 'No placeholder', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'none',
				),
			),
			'help'    => wp_kses_post( __( '- Example number: a number of the selected country. The "Placeholder" text of the field, when it is filled in, is shown instead.<br>- Custom text: only the "Placeholder" text of the field.<br>- No placeholder: the field is empty.', 'smart-phone-addon-for-ninja-forms' ) ),
			'value'   => 'example',
		);

		/**
		 * Add Valid Number Types: a group of checkboxes. Its value is saved
		 * as a list of the ticked kinds.
		 *
		 * @since    2.0.0
		 */
		$this->_settings['valid_number_types'] = array(
			'name'    => 'valid_number_types',
			'type'    => 'spn-choices',
			'label'   => esc_html__( 'Valid Number Types', 'smart-phone-addon-for-ninja-forms' ),
			'width'   => 'full',
			'group'   => 'restrictions',
			'options' => array(
				array(
					'label' => esc_html__( 'Mobile', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'mobile',
				),
				array(
					'label' => esc_html__( 'Fixed line', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'fixed_line',
				),
				array(
					'label' => esc_html__( 'Toll free', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'toll_free',
				),
				array(
					'label' => esc_html__( 'Premium rate', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'premium_rate',
				),
				array(
					'label' => esc_html__( 'Shared cost', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'shared_cost',
				),
				array(
					'label' => esc_html__( 'VoIP', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'voip',
				),
				array(
					'label' => esc_html__( 'Personal number', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'personal_number',
				),
				array(
					'label' => esc_html__( 'Pager', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'pager',
				),
				array(
					'label' => esc_html__( 'Universal access number (UAN)', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'uan',
				),
				array(
					'label' => esc_html__( 'Voicemail', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'voicemail',
				),
			),
			'help'    => esc_html__( 'Which kinds of numbers the validation accepts. Mobile and fixed line by default. With nothing selected a number of any kind is accepted. The kinds are told apart by the "Precise" validation: the "Practical" one checks only the length, which is often the same for all of them.', 'smart-phone-addon-for-ninja-forms' ),
			'value'   => 'mobile,fixed_line',
		);

		/**
		 * Add Number Format: how the number is submitted and saved. Until
		 * 2.0.0 there was only the toggle "Exclude country code from the
		 * submission" ("exclude_country_code_from_submission"), which is the
		 * "digits" format now: see with_current_settings().
		 *
		 * @since    2.0.0
		 */
		$this->_settings['number_format'] = array(
			'name'    => 'number_format',
			'type'    => 'select',
			'label'   => esc_html__( 'Number Format', 'smart-phone-addon-for-ninja-forms' ),
			'width'   => 'full',
			'group'   => 'advanced',
			'options' => array(
				array(
					'label' => esc_html__( 'E.164: +380501234567 (default)', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'e164',
				),
				array(
					'label' => esc_html__( 'International: +380 50 123 4567', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'international',
				),
				array(
					'label' => esc_html__( 'National: 050 123 4567', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'national',
				),
				array(
					'label' => esc_html__( 'Without the country code, digits only: 0501234567', 'smart-phone-addon-for-ninja-forms' ),
					'value' => 'digits',
				),
			),
			'help'    => esc_html__( 'How the number is submitted and saved. E.164 is the format other systems (CRM, SMS services) expect. In the national format only the numbers of the Default Country are national: a number of another country keeps its country code (+48 512 345 678). For a form that takes numbers of several countries choose E.164 or the international format: every number then looks the same. The digits do not tell the country of the number: they suit a form for one country.', 'smart-phone-addon-for-ninja-forms' ),
			'value'   => 'e164',
		);

		/**
		 * Add the texts of the validation errors
		 *
		 * @since    2.0.0
		 */
		$error_labels = array(
			'error_invalid'              => __( 'Error: invalid number', 'smart-phone-addon-for-ninja-forms' ),
			'error_too_short'            => __( 'Error: the number is too short', 'smart-phone-addon-for-ninja-forms' ),
			'error_too_long'             => __( 'Error: the number is too long', 'smart-phone-addon-for-ninja-forms' ),
			'error_country_code'         => __( 'Error: invalid country code', 'smart-phone-addon-for-ninja-forms' ),
			'error_country_not_accepted' => __( 'Error: the country is not accepted', 'smart-phone-addon-for-ninja-forms' ),
		);

		foreach ( self::default_messages() as $key => $text ) {
			$this->_settings[ $key ] = array(
				'name'        => $key,
				'type'        => 'textbox',
				'label'       => esc_html( $error_labels[ $key ] ),
				'width'       => 'full',
				'group'       => 'advanced',
				'placeholder' => esc_attr( $text ),
				'help'        => 'error_country_not_accepted' === $key
					? esc_html__( 'The text shown under the field for a number of a country the field does not accept (Exclude Countries, Only Countries). {country} is replaced with the name of the country. Leave it empty to use the default text, which is translated to the language of the site.', 'smart-phone-addon-for-ninja-forms' )
					: esc_html__( 'The text shown under the field. Leave it empty to use the default text, which is translated to the language of the site.', 'smart-phone-addon-for-ninja-forms' ),
				'value'       => '',
			);
		}
	}
}

// The name of the class before 2.0.0: the code of other authors that extends
// the field or checks its type keeps working. Not for new code.
if ( ! class_exists( 'SPN_Field', false ) ) {
	class_alias( 'Ninja_Forms_Spn_Addon_Field', 'SPN_Field' );
}
