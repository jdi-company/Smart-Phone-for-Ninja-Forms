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
 *   left as it was typed, digits only: see NumberParts.display;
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
export function buildNumber ({ typed, dialCode, formatted, format, display, separateDialCode }: NumberParts): string | null {
  const value = typed.trim()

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
  // number as it was typed, only without the formatting and the dial code.
  if (!value.startsWith('+')) {
    return value.replace(/\D/g, '')
  }

  return dialCode && number.startsWith('+' + dialCode) ? number.slice(dialCode.length + 1) : number
}
