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
 * - "national": "050 123 4567";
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
   * phone library. Empty for the other formats and when the library could
   * not format what is typed.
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

  if (format !== 'digits') {
    return display || number
  }

  // Keep the number as it was typed, only without the formatting and the dial code.
  if (!value.startsWith('+')) {
    return value.replace(/\D/g, '')
  }

  return dialCode && number.startsWith('+' + dialCode) ? number.slice(dialCode.length + 1) : number
}
