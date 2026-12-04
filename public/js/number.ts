/**
 * The phone number a Smart Phone field submits.
 *
 * Kept apart from the field and the phone library, so the rules can be
 * tested on their own: tests/unit/number.test.mjs.
 */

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
  /** The setting "Exclude country code from the submission". */
  withoutCode: boolean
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
export function buildNumber ({ typed, dialCode, formatted, withoutCode, separateDialCode }: NumberParts): string | null {
  const value = typed.trim()

  if (value === '') {
    return ''
  }

  if (formatted === null) {
    // The dial code is shown next to the input, not typed: without it the
    // submitted number would lose its country.
    const separate = separateDialCode && !withoutCode && !value.startsWith('+')

    return separate && dialCode ? '+' + dialCode + value.replace(/\D/g, '') : null
  }

  let number = formatted

  if (!number) {
    // The library could not format the number.
    const digits = value.replace(/[^\d+]/g, '')

    number = digits.startsWith('+') || !dialCode ? digits : '+' + dialCode + digits
  }

  if (!withoutCode) {
    return number
  }

  // Keep the number as it was typed, only without the formatting and the dial code.
  if (!value.startsWith('+')) {
    return value.replace(/\D/g, '')
  }

  return dialCode && number.startsWith('+' + dialCode) ? number.slice(dialCode.length + 1) : number
}
