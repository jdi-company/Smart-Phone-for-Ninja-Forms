/**
 * The phone number a Smart Phone field submits.
 *
 * Kept apart from the field and the phone library, so the rules can be
 * tested on their own: tests/unit/number.test.mjs.
 */

/**
 * The setting "Number Format": how the number is submitted.
 *
 * - "e164": "+380501234567";
 * - "international": "+380 50 123 4567";
 * - "national": "050 123 4567". A number the phone library does not know is
 *   left as it was typed, digits only (see NumberParts.display), or whole
 *   ("+380101234567") when it was typed with the country code. The country
 *   is not a part of this format, so only the numbers of the "Default
 *   Country" are national: a number of another country keeps its country
 *   code, "+48 512 345 678" (see NumberParts.foreign);
 * - "digits": the digits as they were typed, without the country code:
 *   "0501234567". Until 2.0.0 it was the setting "Exclude country code from
 *   the submission".
 */
export type NumberFormat = 'e164' | 'international' | 'national' | 'digits'

const FORMATS: readonly string[] = ['e164', 'international', 'national', 'digits']

/** The format a setting names: E.164 when it is unknown. */
export function toNumberFormat (value: string | undefined): NumberFormat {
  return FORMATS.includes(value ?? '') ? value as NumberFormat : 'e164'
}

/**
 * The digits of the Arabic and the Persian keyboards as the ASCII ones. The
 * phone library accepts them and gives the number back in the same digits;
 * what is submitted has the ASCII ones, as the other systems expect.
 */
export function toAsciiDigits (text: string): string {
  return text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, digit => {
    const code = digit.charCodeAt(0)

    return String(code - (code >= 0x06F0 ? 0x06F0 : 0x0660))
  })
}

/**
 * What to put back into the input after the phone library has formatted a
 * number that was typed before its utilities were loaded.
 *
 * Next to a separate dial code the library shows a national number as an
 * international one without that code: "0501234567" becomes "50 123 4567".
 * A national number it does not know loses the prefix the same way. The
 * visitor has typed the prefix, and the number with it is what is typed
 * when the utilities are already there, so it is kept.
 *
 * @param before   The input before the library has formatted it.
 * @param after    The input now.
 * @param national `before` in the national format of the library.
 * @returns The value for the input, or null when the library has lost nothing.
 */
export function keepNationalPrefix (before: string, after: string, national: string): string | null {
  const digits = (text: string): string => toAsciiDigits(text).replace(/\D/g, '')
  const typed = digits(before)
  const left = digits(after)

  // Only the beginning of the number is gone: a number cut to the longest
  // one of the country ("Strict Mode") is not what this is about.
  if (before.trim().startsWith('+') || left === '' || left === typed || !typed.endsWith(left)) {
    return null
  }

  return digits(national) === typed ? national : before
}

/** What the number is built from. */
export interface NumberParts {
  /** What is typed in the input. */
  typed: string
  /** Dial code of the selected country, without the plus. */
  dialCode?: string | undefined
  /**
   * The international number ("+380501234567") built by the phone library,
   * empty when the library could not format what is typed. Null while the
   * utilities of the library are not loaded.
   */
  formatted: string | null
  /** The setting "Number Format". */
  format: NumberFormat
  /**
   * The number in the "international" or "national" format, built by the
   * phone library. Empty for the other formats, when the library could not
   * format what is typed, and for a national number the library does not
   * know: it has no format for one and gives only its digits without the
   * national prefix ("101234567" for "0101234567").
   */
  display: string
  /** The setting "Show Selected Dial Code": the dial code is next to the input, not typed. */
  separateDialCode: boolean
  /**
   * The number is of another country than the "Default Country" of the
   * field: the "national" format would lose its country, so it is submitted
   * as the "international" one. Never set for a field without a default country.
   */
  foreign?: boolean
}

/**
 * Build the number to submit.
 *
 * The international number comes from the library itself, so a dial code
 * typed by the visitor (or put there by the browser autofill) is never added
 * a second time.
 *
 * @returns The number, or null when it can't be built: Ninja Forms then
 *   submits what is typed.
 */
export function buildNumber (parts: NumberParts): string | null {
  const { dialCode, separateDialCode } = parts
  const format = parts.format === 'national' && parts.foreign ? 'international' : parts.format
  const value = toAsciiDigits(parts.typed).trim()
  const formatted = parts.formatted === null ? null : toAsciiDigits(parts.formatted)
  const display = toAsciiDigits(parts.display)

  if (value === '') {
    return ''
  }

  if (formatted === null) {
    // The dial code is shown next to the input, not typed: without it the
    // submitted international number would lose its country.
    const separate = separateDialCode && (format === 'e164' || format === 'international') && !value.startsWith('+')

    return separate && dialCode ? '+' + dialCode + value.replace(/\D/g, '') : null
  }

  let number = formatted

  if (!number) {
    // The library could not format the number.
    const digits = value.replace(/[^\d+]/g, '')

    number = digits.startsWith('+') || !dialCode ? digits : '+' + dialCode + digits
  }

  if (format === 'e164' || format === 'international') {
    return display || number
  }

  if (format === 'national' && display) {
    return display
  }

  // "Digits", and a national number the library has no format for: keep the
  // number as it was typed, only without the formatting.
  if (!value.startsWith('+')) {
    return value.replace(/\D/g, '')
  }

  // Typed with the country code. What is left without it is not a national
  // number: the national prefix ("0") is not there. So the national format
  // keeps the number whole.
  if (format === 'national') {
    return number
  }

  return dialCode && number.startsWith('+' + dialCode) ? number.slice(dialCode.length + 1) : number
}

/** What is known of a country: a part of the data of the phone library. */
export interface NumberCountry {
  iso2: string
  /** The name in English. */
  name: string
  /** Country code of the phone numbers, without the plus. */
  dialCode: string
  /** 0 for the main country of the ones that share a dial code. */
  priority: number
  /** How the numbers of a country that shares its dial code begin. */
  areaCodes: readonly string[] | null
}

/**
 * The toll-free codes of the North American plan: they belong to no country.
 * The list of the phone library (its "regionlessNanpAreaCodes"), which is not
 * exported: compare them when the library is updated.
 */
const REGIONLESS_NANP = /^1(?:800|822|833|844|855|866|877|88\d)/

/**
 * The country of a number the field does not accept, or null. Such a number
 * is correct, but the form refuses it:
 *
 * - no country the field offers has its country code ("Only Countries",
 *   "Exclude Countries"). The phone library selects no country for it;
 * - or it is a number of an excluded country that shares its country code
 *   with an offered one ("+1", "+7", "+44"). The phone library takes it for
 *   a number of the offered country. The number is of the country its area
 *   code names, or of the main one: the data of the library decides, so an
 *   area code it does not know yet goes to the main country. When the
 *   country can't be told, the number is not refused.
 *
 * Only "Exclude Countries" names the countries not to accept: a country that
 * "Only Countries" leaves out is not refused while it shares the country
 * code with an offered one, as it was before 2.0.0.
 *
 * Only a number written with its country code tells its country.
 *
 * The server checks the same: Ninja_Forms_Spn_Addon_Countries::refused().
 *
 * @param number    The number: international, as the phone library builds it.
 * @param countries Every country the phone library knows.
 * @param offered   ISO2 codes of the countries the field offers.
 * @param excluded  ISO2 codes of "Exclude Countries".
 */
export function refusedCountry (number: string, countries: readonly NumberCountry[], offered: readonly string[], excluded: readonly string[]): NumberCountry | null {
  const text = toAsciiDigits(number).trim()
  const digits = text.replace(/\D/g, '')
  // No dial code is the beginning of another one. The main country is the first.
  const sharing = text.startsWith('+')
    ? countries.filter(country => digits.startsWith(country.dialCode)).sort((a, b) => a.priority - b.priority)
    : []
  const isOffered = (country: NumberCountry): boolean => offered.includes(country.iso2)

  // Also not a country code at all, which is another error.
  if (sharing.every(isOffered)) {
    return null
  }

  const national = digits.slice(sharing[0]?.dialCode.length ?? 0)
  // The countries the area code of the number names.
  const named = sharing.filter(country => country.areaCodes?.some(code => national.startsWith(code)))

  if (!sharing.some(isOffered)) {
    return named[0] ?? sharing[0]
  }

  // Some countries of this dial code are offered and some are not. A country
  // is offered in spite of being excluded when the settings leave no other.
  const isExcluded = (country: NumberCountry): boolean => excluded.includes(country.iso2) && !isOffered(country)
  const main = sharing.find(country => country.priority === 0)
  const others = sharing.filter(country => country !== main)
  const longest = Math.max(...sharing.flatMap(country => country.areaCodes ?? []).map(code => code.length))

  // The main country is every number that is not of the other ones, so each
  // of them has to be known by its area codes, and the number has to have
  // enough digits for an area code.
  if (!main || !sharing.some(isExcluded) || REGIONLESS_NANP.test(digits) || others.some(country => !country.areaCodes?.length) || national.length < longest) {
    return null
  }

  if (named.length > 0) {
    return named.every(isExcluded) ? named[0] ?? null : null
  }

  return isExcluded(main) ? main : null
}
