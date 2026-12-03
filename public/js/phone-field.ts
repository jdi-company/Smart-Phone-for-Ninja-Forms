/**
 * One Smart Phone field on the page.
 *
 * Wraps the input of the field with intl-tel-input, remembers what the
 * visitor has chosen and builds the phone number to submit.
 */

import intlTelInput from 'intl-tel-input/intlTelInputWithUtils'
import type { Iti } from 'intl-tel-input'
import type { Iso2 } from 'intl-tel-input/data'
import { allowedCountries, initialCountry, knownCountries, onlyKnown, parseList } from './countries'
import { lookupCountry } from './ip-lookup'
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

/** The room the library leaves between the selected country and the number. */
const DIAL_CODE_GAP = 6

/** A setting rendered into a data attribute: "1", "true", "0", "false" or nothing. */
function isOn (value: string | undefined): boolean {
  return value !== undefined && !['', '0', 'false'].includes(value)
}

export class PhoneField {
  private iti: Iti | null = null
  private observer: ResizeObserver | null = null
  /** The visitor has typed or selected a country: the IP lookup must not override it. */
  private touched = false
  private destroyed = false
  private wasOnPage = false

  constructor (
    private readonly model: FieldModel,
    readonly input: HTMLInputElement,
    /** Mirrors the number to submit, for scripts that read it from the page. */
    readonly hidden: HTMLInputElement | null,
    private readonly state: FieldState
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
      this.restoreDefaultValue(country)

      this.iti = intlTelInput(this.input, {
        initialCountry: country,
        countryOrder: preferred,
        // "Exclude Countries" is already applied to the list.
        onlyCountries: allowed.codes.length < knownCountries().length ? allowed.codes : [],
        allowDropdown: isOn(data.allowDropdown),
        nationalMode: isOn(data.nationalMode),
        separateDialCode: isOn(data.separateDialCode),
        formatOnDisplay: isOn(data.formatOnDisplay),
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

    this.keepDialCodeRoom()

    if (isOn(data.allowIpLookup) && !this.state.country && this.input.value.trim() === '') {
      this.applyIpLookup(data.ipLookupApiKey ?? '', allowed.codes)
    }
  }

  /** ISO2 code of the selected country. */
  country (): string | undefined {
    return this.iti?.getSelectedCountryData()?.iso2 || undefined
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
   * @returns The number, or null when it can't be built (the library is not initialized).
   */
  number (): string | null {
    const value = this.input.value.trim()

    if (value === '') {
      return ''
    }

    if (!this.iti) {
      return null
    }

    const dialCode = this.iti.getSelectedCountryData()?.dialCode
    let number = this.iti.getNumber()

    if (!number) {
      // The library could not format the number.
      const digits = value.replace(/[^\d+]/g, '')

      number = digits.startsWith('+') || !dialCode ? digits : '+' + dialCode + digits
    }

    if (!isOn(this.input.dataset.excludeCountryCodeFromSubmission)) {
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
    if (!this.isActive() || !this.iti) {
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
    this.observer?.disconnect()

    try {
      this.iti?.destroy()
    } catch (error) {
      // The input is already out of the page: nothing to clean up.
    }

    this.iti = null
  }

  /**
   * Ninja Forms turns a "Default Value" that looks like a number into a
   * number, so "+380501234567" arrives as "380501234567". Put the plus back
   * when this is the only way to read the value as a phone number.
   */
  private restoreDefaultValue (country: Iso2 | ''): void {
    const value = this.input.value.trim()
    const utils = intlTelInput.utils

    if (!utils || !/^\d{7,15}$/.test(value) || value !== String(this.model.get('default') ?? '')) {
      return
    }

    if (!utils.isValidNumber(value, country || undefined) && utils.isValidNumber('+' + value, country || undefined)) {
      this.input.value = '+' + value
    }
  }

  /**
   * The library measures the selected country (flag and separate dial code)
   * once, when it is created, and leaves that much room in the input. The
   * styles of the form can arrive later and a hidden block can be opened
   * later: follow the real width, so the number never covers the dial code.
   */
  private keepDialCodeRoom (): void {
    const selected = this.input.closest('.iti')?.querySelector<HTMLElement>('.iti__selected-country')

    if (!selected || typeof ResizeObserver === 'undefined') {
      return
    }

    this.observer = new ResizeObserver(() => {
      const width = selected.offsetWidth

      if (width > 0) {
        this.input.style.paddingLeft = `${width + DIAL_CODE_GAP}px`
      }
    })
    this.observer.observe(selected)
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

      this.iti?.setCountry(iso2)
    })
  }
}
