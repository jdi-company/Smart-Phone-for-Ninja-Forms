/**
 * One Smart Phone field on the page.
 *
 * Wraps the input of the field with intl-tel-input, remembers what the
 * visitor has chosen and builds the phone number to submit.
 */

import intlTelInput from 'intl-tel-input'
import type { Iti } from 'intl-tel-input'
import type { Iso2 } from 'intl-tel-input/data'
import { allowedCountries, initialCountry, knownCountries, onlyKnown, parseList } from './countries'
import { lookupCountry } from './ip-lookup'
import { loadUtils, utilsReady, whenNeeded } from './utils-loader'
import type { FieldModel } from './types'

/**
 * What a field keeps between its renders. Ninja Forms renders a field again
 * when it is shown by Conditional Logic or when a part of a Multi-Part form
 * is opened: the input is new every time, the choice of the visitor is not.
 */
export interface FieldState {
  /** Country the visitor has selected. */
  country?: string
  /** Number to submit while the field is not on the page. */
  number?: string
}

/** Result of the validation of a field. */
export type Validity = 'valid' | 'invalid' | 'unknown'

/** A setting rendered into a data attribute: "1", "true", "0", "false" or nothing. */
function isOn (value: string | undefined): boolean {
  return value !== undefined && !['', '0', 'false'].includes(value)
}

export class PhoneField {
  private iti: Iti | null = null
  /** Stops waiting for the moment the phone utilities are needed. */
  private stopWaiting: (() => void) | null = null
  /** The visitor has typed or selected a country: the IP lookup must not override it. */
  private touched = false
  private destroyed = false
  private wasOnPage = false

  constructor (
    private readonly model: FieldModel,
    readonly input: HTMLInputElement,
    /** Mirrors the number to submit, for scripts that read it from the page. */
    readonly hidden: HTMLInputElement | null,
    private readonly state: FieldState,
    /** Called when the phone utilities are loaded: the number can be built now. */
    private readonly onReady: () => void = () => {}
  ) {}

  /**
   * Turn the input into a phone field with countries.
   *
   * If the library fails, a regular phone input is left, so the form still
   * can be submitted.
   */
  init (): void {
    const data = this.input.dataset
    const allowed = allowedCountries(parseList(data.onlyCountries), parseList(data.excludeCountries))
    const preferred = onlyKnown(parseList(data.countryOrder))
    const country = initialCountry(this.state.country ?? data.defaultCountry, allowed, preferred)

    try {
      this.iti = intlTelInput(this.input, {
        initialCountry: country,
        countryOrder: preferred,
        // "Exclude Countries" is already applied to the list.
        onlyCountries: allowed.codes.length < knownCountries().length ? allowed.codes : [],
        countrySelectorMode: isOn(data.allowDropdown) ? 'AUTO' : 'OFF',
        // A number that is already in the field: national, international
        // with spaces, or international as it is ("Format On Display" is off).
        numberDisplayFormat: isOn(data.nationalMode) ? 'NATIONAL' : isOn(data.formatOnDisplay) ? 'INTERNATIONAL' : 'E164',
        separateDialCode: isOn(data.separateDialCode),
        // Only digits and a leading plus can be typed, up to the longest number of the country.
        strictMode: true
      })
    } catch (error) {
      console.warn('Smart Phone Addon for Ninja Forms: failed to initialize the phone field.', error)
      this.iti = null

      return
    }

    // The library reports only a change: the visitor has selected a country,
    // typed a number of another one, or the IP lookup has found it.
    this.input.addEventListener('countrychange', () => {
      this.touched = true
      this.state.country = this.country()
    })
    this.input.addEventListener('input', () => {
      this.touched = true
    })

    this.useUtils()

    if (isOn(data.allowIpLookup) && !this.state.country && this.input.value.trim() === '') {
      this.applyIpLookup(data.ipLookupApiKey ?? '', allowed.codes)
    }
  }

  /** ISO2 code of the selected country. */
  country (): string | undefined {
    return this.iti?.getSelectedCountry()?.iso2
  }

  /**
   * Was the input on the page and is not any more? Ninja Forms has removed
   * it: the form was cleared after the submission or the field was hidden.
   */
  isGone (): boolean {
    if (this.input.isConnected) {
      this.wasOnPage = true

      return false
    }

    return this.wasOnPage
  }

  isDestroyed (): boolean {
    return this.destroyed
  }

  /** Is the field on the page now and handled by the library? */
  isActive (): boolean {
    return this.iti !== null && !this.destroyed && this.input.isConnected
  }

  /**
   * The phone number to submit.
   *
   * It is built by the library itself, so a dial code typed by the visitor
   * (or put there by the browser autofill) is never added a second time.
   *
   * @returns The number, or null when it can't be built: the library is not
   *   initialized or its utilities are not loaded. Ninja Forms then submits
   *   what is typed.
   */
  number (): string | null {
    const value = this.input.value.trim()

    if (value === '') {
      return ''
    }

    if (!this.iti) {
      return null
    }

    const dialCode = this.iti.getSelectedCountry()?.dialCode
    const withoutCode = isOn(this.input.dataset.excludeCountryCodeFromSubmission)

    if (!utilsReady()) {
      // The dial code is shown next to the input, not typed: without it the
      // submitted number would lose its country.
      const separate = isOn(this.input.dataset.separateDialCode) && !withoutCode && !value.startsWith('+')

      return separate && dialCode ? '+' + dialCode + value.replace(/\D/g, '') : null
    }

    let number = this.iti.getNumber()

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

  /**
   * Check the typed number as the "Validation Type" setting says.
   *
   * An empty field is valid here: Ninja Forms itself checks "required".
   */
  validity (): Validity {
    // Without the utilities a number can't be checked: it does not block the form.
    if (!this.isActive() || !this.iti || !utilsReady()) {
      return 'unknown'
    }

    if (this.input.value.trim() === '') {
      return 'valid'
    }

    const valid = this.input.dataset.validationType === 'precise'
      ? this.iti.isValidNumberPrecise()
      : this.iti.isValidNumber()

    return valid ? 'valid' : 'invalid'
  }

  /** Forget the input: it was removed from the page or rendered again. */
  destroy (): void {
    this.destroyed = true
    this.stopWaiting?.()
    this.stopWaiting = null

    try {
      this.iti?.destroy()
    } catch (error) {
      // The input is already out of the page: nothing to clean up.
    }

    this.iti = null
  }

  /**
   * Load the phone utilities when the field needs them: at once when it has
   * a value, otherwise when it comes into view or the visitor touches it.
   */
  private useUtils (): void {
    const ready = (): void => {
      if (this.destroyed) {
        return
      }

      this.restoreDefaultValue()
      this.onReady()
    }
    const load = (): void => {
      void loadUtils().then(loaded => {
        if (loaded) {
          ready()
        }
      })
    }

    if (utilsReady()) {
      ready()
    } else if (this.input.value.trim() !== '') {
      load()
    } else {
      this.stopWaiting = whenNeeded(this.input, this.input.closest<HTMLElement>('.iti') ?? this.input, load)
    }
  }

  /**
   * Ninja Forms turns a "Default Value" that looks like a number into a
   * number, so "+380501234567" arrives as "380501234567". Put the plus back
   * when this is the only way to read the value as a phone number.
   */
  private restoreDefaultValue (): void {
    const utils = intlTelInput.utils
    const digits = this.input.value.replace(/\D/g, '')
    const country = this.country()

    if (!utils || !this.iti || this.touched || this.input.value.includes('+')) {
      return
    }

    if (!/^\d{7,15}$/.test(digits) || digits !== String(this.model.get('default') ?? '')) {
      return
    }

    if (!utils.isValidNumber(digits, country) && utils.isValidNumber('+' + digits, country)) {
      this.iti.setNumber('+' + digits)
    }
  }

  /**
   * Select the country of the visitor, unless the visitor was faster.
   */
  private applyIpLookup (token: string, allowed: readonly Iso2[]): void {
    void lookupCountry(token).then(country => {
      const iso2 = allowed.find(code => code === country)

      if (!iso2 || this.touched || !this.isActive() || this.input.value.trim() !== '') {
        return
      }

      this.iti?.setSelectedCountry(iso2)
    })
  }
}
