<?php
/**
 * The countries of the Smart Phone field.
 *
 * @package Ninja_Forms_Spn_Addon
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * The countries the settings of the field offer in the form builder.
 *
 * The codes are the same as in intl-tel-input (tests/e2e/builder.spec.js
 * compares the lists). The names are shown only in the builder.
 *
 * @since 2.0.0
 */
class Ninja_Forms_Spn_Addon_Countries {

	/**
	 * Country names by ISO 3166-1 alpha-2 code.
	 *
	 * @var array<string, string>
	 */
	const NAMES = array(
		'af' => 'Afghanistan (‫افغانستان‬‎)',
		'al' => 'Albania (Shqipëri)',
		'dz' => 'Algeria (‫الجزائر‬‎)',
		'as' => 'American Samoa',
		'ad' => 'Andorra',
		'ao' => 'Angola',
		'ai' => 'Anguilla',
		'ag' => 'Antigua and Barbuda',
		'ar' => 'Argentina',
		'am' => 'Armenia (Հայաստան)',
		'aw' => 'Aruba',
		'ac' => 'Ascension Island',
		'au' => 'Australia',
		'at' => 'Austria (Österreich)',
		'az' => 'Azerbaijan (Azərbaycan)',
		'bs' => 'Bahamas',
		'bh' => 'Bahrain (‫البحرين‬‎)',
		'bd' => 'Bangladesh (বাংলাদেশ)',
		'bb' => 'Barbados',
		'by' => 'Belarus (Беларусь)',
		'be' => 'Belgium (België)',
		'bz' => 'Belize',
		'bj' => 'Benin (Bénin)',
		'bm' => 'Bermuda',
		'bt' => 'Bhutan (འབྲུག)',
		'bo' => 'Bolivia',
		'ba' => 'Bosnia and Herzegovina (Босна и Херцеговина)',
		'bw' => 'Botswana',
		'br' => 'Brazil (Brasil)',
		'io' => 'British Indian Ocean Territory',
		'vg' => 'British Virgin Islands',
		'bn' => 'Brunei',
		'bg' => 'Bulgaria (България)',
		'bf' => 'Burkina Faso',
		'bi' => 'Burundi (Uburundi)',
		'kh' => 'Cambodia (កម្ពុជា)',
		'cm' => 'Cameroon (Cameroun)',
		'ca' => 'Canada',
		'cv' => 'Cape Verde (Kabu Verdi)',
		'bq' => 'Caribbean Netherlands',
		'ky' => 'Cayman Islands',
		'cf' => 'Central African Republic (République centrafricaine)',
		'td' => 'Chad (Tchad)',
		'cl' => 'Chile',
		'cn' => 'China (中国)',
		'cx' => 'Christmas Island',
		'cc' => 'Cocos (Keeling) Islands',
		'co' => 'Colombia',
		'km' => 'Comoros (‫جزر القمر‬‎)',
		'cd' => 'Congo (DRC) (Jamhuri ya Kidemokrasia ya Kongo)',
		'cg' => 'Congo (Republic) (Congo-Brazzaville)',
		'ck' => 'Cook Islands',
		'cr' => 'Costa Rica',
		'ci' => 'Côte d’Ivoire',
		'hr' => 'Croatia (Hrvatska)',
		'cu' => 'Cuba',
		'cw' => 'Curaçao',
		'cy' => 'Cyprus (Κύπρος)',
		'cz' => 'Czech Republic (Česká republika)',
		'dk' => 'Denmark (Danmark)',
		'dj' => 'Djibouti',
		'dm' => 'Dominica',
		'do' => 'Dominican Republic (República Dominicana)',
		'ec' => 'Ecuador',
		'eg' => 'Egypt (‫مصر‬‎)',
		'sv' => 'El Salvador',
		'gq' => 'Equatorial Guinea (Guinea Ecuatorial)',
		'er' => 'Eritrea',
		'ee' => 'Estonia (Eesti)',
		'sz' => 'Eswatini',
		'et' => 'Ethiopia',
		'fk' => 'Falkland Islands (Islas Malvinas)',
		'fo' => 'Faroe Islands (Føroyar)',
		'fj' => 'Fiji',
		'fi' => 'Finland (Suomi)',
		'fr' => 'France',
		'gf' => 'French Guiana (Guyane française)',
		'pf' => 'French Polynesia (Polynésie française)',
		'ga' => 'Gabon',
		'gm' => 'Gambia',
		'ge' => 'Georgia (საქართველო)',
		'de' => 'Germany (Deutschland)',
		'gh' => 'Ghana (Gaana)',
		'gi' => 'Gibraltar',
		'gr' => 'Greece (Ελλάδα)',
		'gl' => 'Greenland (Kalaallit Nunaat)',
		'gd' => 'Grenada',
		'gp' => 'Guadeloupe',
		'gu' => 'Guam',
		'gt' => 'Guatemala',
		'gg' => 'Guernsey',
		'gn' => 'Guinea (Guinée)',
		'gw' => 'Guinea-Bissau (Guiné Bissau)',
		'gy' => 'Guyana',
		'ht' => 'Haiti',
		'hn' => 'Honduras',
		'hk' => 'Hong Kong (香港)',
		'hu' => 'Hungary (Magyarország)',
		'is' => 'Iceland (Ísland)',
		'in' => 'India (भारत)',
		'id' => 'Indonesia',
		'ir' => 'Iran (‫ایران‬‎)',
		'iq' => 'Iraq (‫العراق‬‎)',
		'ie' => 'Ireland',
		'im' => 'Isle of Man',
		'il' => 'Israel (‫ישראל‬‎)',
		'it' => 'Italy (Italia)',
		'jm' => 'Jamaica',
		'jp' => 'Japan (日本)',
		'je' => 'Jersey',
		'jo' => 'Jordan (‫الأردن‬‎)',
		'kz' => 'Kazakhstan (Казахстан)',
		'ke' => 'Kenya',
		'ki' => 'Kiribati',
		'xk' => 'Kosovo',
		'kw' => 'Kuwait (‫الكويت‬‎)',
		'kg' => 'Kyrgyzstan (Кыргызстан)',
		'la' => 'Laos (ລາວ)',
		'lv' => 'Latvia (Latvija)',
		'lb' => 'Lebanon (‫لبنان‬‎)',
		'ls' => 'Lesotho',
		'lr' => 'Liberia',
		'ly' => 'Libya (‫ليبيا‬‎)',
		'li' => 'Liechtenstein',
		'lt' => 'Lithuania (Lietuva)',
		'lu' => 'Luxembourg',
		'mo' => 'Macau (澳門)',
		'mk' => 'North Macedonia (Македонија)',
		'mg' => 'Madagascar (Madagasikara)',
		'mw' => 'Malawi',
		'my' => 'Malaysia',
		'mv' => 'Maldives',
		'ml' => 'Mali',
		'mt' => 'Malta',
		'mh' => 'Marshall Islands',
		'mq' => 'Martinique',
		'mr' => 'Mauritania (‫موريتانيا‬‎)',
		'mu' => 'Mauritius (Moris)',
		'yt' => 'Mayotte',
		'mx' => 'Mexico (México)',
		'fm' => 'Micronesia',
		'md' => 'Moldova (Republica Moldova)',
		'mc' => 'Monaco',
		'mn' => 'Mongolia (Монгол)',
		'me' => 'Montenegro (Crna Gora)',
		'ms' => 'Montserrat',
		'ma' => 'Morocco (‫المغرب‬‎)',
		'mz' => 'Mozambique (Moçambique)',
		'mm' => 'Myanmar (Burma) (မြန်မာ)',
		'na' => 'Namibia (Namibië)',
		'nr' => 'Nauru',
		'np' => 'Nepal (नेपाल)',
		'nl' => 'Netherlands (Nederland)',
		'nc' => 'New Caledonia (Nouvelle-Calédonie)',
		'nz' => 'New Zealand',
		'ni' => 'Nicaragua',
		'ne' => 'Niger (Nijar)',
		'ng' => 'Nigeria',
		'nu' => 'Niue',
		'nf' => 'Norfolk Island',
		'kp' => 'North Korea (조선 민주주의 인민 공화국)',
		'mp' => 'Northern Mariana Islands',
		'no' => 'Norway (Norge)',
		'om' => 'Oman (‫عُمان‬‎)',
		'pk' => 'Pakistan (‫پاکستان‬‎)',
		'pw' => 'Palau',
		'ps' => 'Palestine (‫فلسطين‬‎)',
		'pa' => 'Panama (Panamá)',
		'pg' => 'Papua New Guinea',
		'py' => 'Paraguay',
		'pe' => 'Peru (Perú)',
		'ph' => 'Philippines',
		'pl' => 'Poland (Polska)',
		'pt' => 'Portugal',
		'pr' => 'Puerto Rico',
		'qa' => 'Qatar (‫قطر‬‎)',
		're' => 'Réunion (La Réunion)',
		'ro' => 'Romania (România)',
		'ru' => 'Russia (Россия)',
		'rw' => 'Rwanda',
		'bl' => 'Saint Barthélemy',
		'sh' => 'Saint Helena',
		'kn' => 'Saint Kitts and Nevis',
		'lc' => 'Saint Lucia',
		'mf' => 'Saint Martin (Saint-Martin (partie française))',
		'pm' => 'Saint Pierre and Miquelon (Saint-Pierre-et-Miquelon)',
		'vc' => 'Saint Vincent and the Grenadines',
		'ws' => 'Samoa',
		'sm' => 'San Marino',
		'st' => 'São Tomé and Príncipe (São Tomé e Príncipe)',
		'sa' => 'Saudi Arabia (‫المملكة العربية السعودية‬‎)',
		'sn' => 'Senegal (Sénégal)',
		'rs' => 'Serbia (Србија)',
		'sc' => 'Seychelles',
		'sl' => 'Sierra Leone',
		'sg' => 'Singapore',
		'sx' => 'Sint Maarten',
		'sk' => 'Slovakia (Slovensko)',
		'si' => 'Slovenia (Slovenija)',
		'sb' => 'Solomon Islands',
		'so' => 'Somalia (Soomaaliya)',
		'za' => 'South Africa',
		'kr' => 'South Korea (대한민국)',
		'ss' => 'South Sudan (‫جنوب السودان‬‎)',
		'es' => 'Spain (España)',
		'lk' => 'Sri Lanka (ශ්‍රී ලංකාව)',
		'sd' => 'Sudan (‫السودان‬‎)',
		'sr' => 'Suriname',
		'sj' => 'Svalbard and Jan Mayen',
		'se' => 'Sweden (Sverige)',
		'ch' => 'Switzerland (Schweiz)',
		'sy' => 'Syria (‫سوريا‬‎)',
		'tw' => 'Taiwan (台灣)',
		'tj' => 'Tajikistan',
		'tz' => 'Tanzania',
		'th' => 'Thailand (ไทย)',
		'tl' => 'Timor-Leste',
		'tg' => 'Togo',
		'tk' => 'Tokelau',
		'to' => 'Tonga',
		'tt' => 'Trinidad and Tobago',
		'tn' => 'Tunisia (‫تونس‬‎)',
		'tr' => 'Turkey (Türkiye)',
		'tm' => 'Turkmenistan',
		'tc' => 'Turks and Caicos Islands',
		'tv' => 'Tuvalu',
		'vi' => 'U.S. Virgin Islands',
		'ug' => 'Uganda',
		'ua' => 'Ukraine (Україна)',
		'ae' => 'United Arab Emirates (‫الإمارات العربية المتحدة‬‎)',
		'gb' => 'United Kingdom',
		'us' => 'United States',
		'uy' => 'Uruguay',
		'uz' => 'Uzbekistan (Oʻzbekiston)',
		'vu' => 'Vanuatu',
		'va' => 'Vatican City (Città del Vaticano)',
		've' => 'Venezuela',
		'vn' => 'Vietnam (Việt Nam)',
		'wf' => 'Wallis and Futuna (Wallis-et-Futuna)',
		'eh' => 'Western Sahara (‫الصحراء الغربية‬‎)',
		'ye' => 'Yemen (‫اليمن‬‎)',
		'zm' => 'Zambia',
		'zw' => 'Zimbabwe',
		'ax' => 'Åland Islands',
	);

	/**
	 * The toll-free codes of the North American plan: they belong to no
	 * country. The same list as in public/js/number.ts.
	 *
	 * @var string
	 */
	const REGIONLESS_NANP = '/^1(?:800|822|833|844|855|866|877|88\d)/';

	/**
	 * The phone numbers of the countries: includes/phone-countries.php.
	 *
	 * @since 2.0.0
	 *
	 * @return array{countries: array<string, array{0: string, 1: int, 2: array<int, string>}>, european: array<int, string>}
	 */
	private static function data() {
		static $data = null;

		if ( null === $data ) {
			$data = require __DIR__ . '/phone-countries.php';
		}

		return $data;
	}

	/**
	 * A setting with a list of countries as lowercase codes. It is saved as
	 * a list or, by an old version, as a comma separated text.
	 *
	 * @since 2.0.0
	 *
	 * @param mixed $value Value of the setting.
	 * @return array<int, string>
	 */
	public static function to_list( $value ) {
		if ( is_scalar( $value ) ) {
			$value = explode( ',', (string) $value );
		}

		$codes = array();

		foreach ( is_array( $value ) ? $value : array() as $code ) {
			$code = is_scalar( $code ) ? strtolower( trim( (string) $code ) ) : '';

			if ( '' !== $code ) {
				$codes[] = $code;
			}
		}

		return $codes;
	}

	/**
	 * The countries a field offers: "Only Countries" without "Exclude
	 * Countries". The same rules as allowedCountries() of public/js/countries.ts.
	 *
	 * @since 2.0.0
	 *
	 * @param array<int, string> $only    "Only Countries": codes, "all" or "european".
	 * @param array<int, string> $exclude "Exclude Countries".
	 * @return array<int, string> ISO2 codes.
	 */
	public static function offered( $only, $exclude ) {
		$data  = self::data();
		$known = array_map( 'strval', array_keys( $data['countries'] ) );
		$base  = $known;

		if ( ! empty( $only ) && ! in_array( 'all', $only, true ) ) {
			$listed = array();

			foreach ( $only as $code ) {
				$listed = array_merge( $listed, 'european' === $code ? $data['european'] : array( $code ) );
			}

			$base = array_values( array_intersect( array_unique( $listed ), $known ) );
		}

		$codes = array_values( array_diff( $base, $exclude ) );

		// Settings that leave no country at all: the field has to stay usable.
		if ( empty( $codes ) ) {
			return empty( $base ) ? $known : $base;
		}

		return $codes;
	}

	/**
	 * The country of a number the field does not accept, or null.
	 *
	 * The same rules as refusedCountry() of public/js/number.ts, which tells
	 * them: a number whose country code no offered country has, or a number
	 * of an excluded country that shares its country code with an offered one.
	 * Only a number written with its country code tells its country.
	 *
	 * @since 2.0.0
	 *
	 * @param string $number  The submitted number.
	 * @param mixed  $only    The setting "Only Countries".
	 * @param mixed  $exclude The setting "Exclude Countries".
	 * @return string|null ISO2 code of the country.
	 */
	public static function refused( $number, $only, $exclude ) {
		$data      = self::data();
		$countries = $data['countries'];
		$exclude   = self::to_list( $exclude );
		$offered   = array_fill_keys( self::offered( self::to_list( $only ), $exclude ), true );

		if ( count( $offered ) === count( $countries ) ) {
			return null;
		}

		// The digits of the Arabic and the Persian keyboards.
		$digits = array( '٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹' );
		$text   = trim( str_replace( $digits, str_split( '01234567890123456789' ), $number ) );

		if ( '' === $text || '+' !== $text[0] ) {
			return null;
		}

		$digits = (string) preg_replace( '/\D/', '', $text );

		// The countries of the country code of the number, the main one first.
		// No country code is the beginning of another one.
		$sharing = array();

		foreach ( $countries as $iso2 => $country ) {
			if ( 0 === strpos( $digits, $country[0] ) ) {
				$sharing[ (string) $iso2 ] = $country[1];
			}
		}

		asort( $sharing );
		$sharing = array_map( 'strval', array_keys( $sharing ) );

		$not_offered = array();

		foreach ( $sharing as $iso2 ) {
			if ( ! isset( $offered[ $iso2 ] ) ) {
				$not_offered[] = $iso2;
			}
		}

		// Also not a country code at all, which is another error.
		if ( empty( $not_offered ) ) {
			return null;
		}

		$national = substr( $digits, strlen( $countries[ $sharing[0] ][0] ) );
		// The countries the area code of the number names.
		$named   = array();
		$longest = 0;

		foreach ( $sharing as $iso2 ) {
			foreach ( $countries[ $iso2 ][2] as $code ) {
				$longest = max( $longest, strlen( $code ) );

				if ( 0 === strpos( $national, $code ) && ! in_array( $iso2, $named, true ) ) {
					$named[] = $iso2;
				}
			}
		}

		if ( count( $not_offered ) === count( $sharing ) ) {
			return empty( $named ) ? $sharing[0] : $named[0];
		}

		// Some countries of this country code are offered and some are not: only
		// the excluded ones are refused. An excluded country is offered when
		// the settings leave no other.
		$excluded = array_values( array_intersect( $not_offered, $exclude ) );
		$main     = 0 === $countries[ $sharing[0] ][1] ? $sharing[0] : null;

		if ( null === $main || empty( $excluded ) || 1 === preg_match( self::REGIONLESS_NANP, $digits ) || strlen( $national ) < $longest ) {
			return null;
		}

		// The main country is every number that is not of the other ones, so
		// each of them has to be known by its area codes.
		foreach ( $sharing as $iso2 ) {
			if ( $iso2 !== $main && empty( $countries[ $iso2 ][2] ) ) {
				return null;
			}
		}

		if ( ! empty( $named ) ) {
			return empty( array_diff( $named, $excluded ) ) ? $named[0] : null;
		}

		return in_array( $main, $excluded, true ) ? $main : null;
	}

	/**
	 * The name of a country, as the form builder shows it.
	 *
	 * @since 2.0.0
	 *
	 * @param string $iso2 ISO2 code.
	 * @return string
	 */
	public static function name( $iso2 ) {
		return isset( self::NAMES[ $iso2 ] ) ? self::NAMES[ $iso2 ] : strtoupper( $iso2 );
	}

	/**
	 * The countries as the options of a setting of the form builder. The
	 * search of a country setting finds a country by its dial code too, the
	 * main country of a dial code (priority 0) first.
	 *
	 * @return array<int, array{label: string, value: string, dial: string, priority: int}>
	 */
	public static function options() {
		$data    = self::data();
		$options = array();

		foreach ( self::NAMES as $code => $name ) {
			$phone = isset( $data['countries'][ $code ] ) ? $data['countries'][ $code ] : array( '', 0 );

			$options[] = array(
				'label'    => $name,
				'value'    => $code,
				'dial'     => $phone[0],
				'priority' => $phone[1],
			);
		}

		return $options;
	}
}
