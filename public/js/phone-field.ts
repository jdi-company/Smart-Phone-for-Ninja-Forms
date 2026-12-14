/**
 * One Smart Phone field on the page.
 *
 * Wraps the input of the field with intl-tel-input, remembers what the
 * visitor has chosen and builds the phone number to submit.
 */

import intlTelInput from 'intl-tel-input'
import type { Iti, NumberType, SomeOptions } from 'intl-tel-input'
import type { Iso2 } from 'intl-tel-input/data'
import { allowedCountries, initialCountry, knownCountries, onlyKnown, parseList } from './countries'
import { lookupCountry } from './ip-lookup'
import { countryNameLocale, languageOf, textsOf } from './locale'
import { buildNumber, keepNationalPrefix, refusedCountry, toNumberFormat } from './number'
import { orderByName } from './order'
import type { NumberCountry, NumberFormat } from './number'
import { beforeUtilsAreUsed, loadUtils, utilsReady, whenNeeded } from './utils-loader'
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

/** A validation error the form can have its own text for. */
export type ErrorKind = 'invalid' | 'tooShort' | 'tooLong' | 'countryCode' | 'countryNotAccepted'

/** The text of an error when the page gives none. */
const ERROR_FALLBACK = 'Invalid number'

/** The kinds of numbers "Valid Number Types" can name, as the library calls them. */
const NUMBER_TYPES: readonly NumberType[] = [
  'MOBILE', 'FIXED_LINE', 'TOLL_FREE', 'PREMIUM_RATE', 'SHARED_COST', 'VOIP', 'PERSONAL_NUMBER', 'PAGER', 'UAN', 'VOICEMAIL'
]

/** A setting rendered into a data attribute: "1", "true", "0", "false" or nothing. */
function isOn (value: string | undefined): boolean {
  return value !== undefined && !['', '0', 'false'].includes(value)
}

/**
 * What the settings "Placeholder" and "Valid Number Types" mean for the library.
 *
 * A field rendered without one of them (a page cached before the update)
 * works as the library does by default, which is how it worked before.
 */
function placeholderAndTypes (data: DOMStringMap): SomeOptions {
  const options: SomeOptions = {}

  if (data.placeholderType === 'custom' || data.placeholderType === 'none') {
    options.placeholderNumberPolicy = 'OFF'
  }

  if (data.numberTypes === undefined) {
    return options
  }

  const named = parseList(data.numberTypes).map(type => type.toUpperCase())
  const types = NUMBER_TYPES.filter(type => named.includes(type))

  // Nothing selected: a number of any kind is valid.
  options.allowedNumberTypes = types.length > 0 ? types : null

  // The example in the placeholder has to be a number the field accepts.
  const [first] = types

  if (types.length > 0 && !types.includes('MOBILE')) {
    options.placeholderNumberType = first
  }

  return options
}

/**
 * Tell the library that the field is on a page written from right to left.
 *
 * The library looks for it once, when the field is created, and only in the
 * "dir" attributes above the input. It finds none when the direction is set
 * by the styles of the theme, or when Ninja Forms renders the field before it
 * puts the form on the page (a popup, a form loaded later): the attribute is
 * then given to the element of the field itself.
 */
function markDirection (input: HTMLInputElement): void {
  const parent = input.parentElement

  if (!parent || input.closest('[dir=rtl]')) {
    return
  }

  // Out of the page an element has no direction of its own yet: unless it
  // is given one, it gets the direction of the page.
  const from = input.isConnected ? parent : input.closest('[dir]') ? null : (document.body as HTMLElement | null) ?? document.documentElement

  if (from && getComputedStyle(from).direction === 'rtl') {
    parent.setAttribute('dir', 'rtl')
  }
}

/** Is a mouse button or a finger pressed now? */
let pointerDown = false
/** What waits for the release. */
const afterRelease = new Set<() => void>()

function released (): void {
  const callbacks = [...afterRelease]

  pointerDown = false
  afterRelease.clear()

  if (callbacks.length > 0) {
    // The click comes right after the release.
    setTimeout(() => {
      for (const callback of callbacks) {
        callback()
      }
    }, 0)
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', () => { pointerDown = true }, true)

  // A menu or another window can take the release away from the page.
  for (const event of ['pointerup', 'pointercancel', 'contextmenu', 'dragend']) {
    document.addEventListener(event, released, true)
  }

  window.addEventListener('blur', released)
}

/**
 * Call `callback` when nothing is pressed any more. An error that appears
 * under the field moves what is below it: a button that the visitor has
 * pressed would slip from under the pointer and would not be clicked.
 */
function afterPointer (callback: () => void): void {
  if (pointerDown) {
    afterRelease.add(callback)
  } else {
    callback()
  }
}

export class PhoneField {
  private iti: Iti | null = null
  /** Stops watching the visitor leave the field. */
  private stopWatching: (() => void) | null = null
  /** The visitor has left the field and has not come back to it. */
  private left = false
  /** Stops waiting for the moment the phone utilities are needed. */
  private stopWaiting: (() => void) | null = null
  /** Forgets to note the input before the phone utilities are used. */
  private stopNoting: (() => void) | null = null
  /** What the input held right before the library got its utilities. */
  private typedBeforeUtils: string | null = null
  /** The visitor has typed or selected a country: the IP lookup must not override it. */
  private touched = false
  private destroyed = false
  private wasOnPage = false
  /** The countries the field offers. */
  private offered: readonly Iso2[] = []
  /** "Exclude Countries". */
  private excluded: readonly string[] = []
  /** "Default Country", when the field offers it: the country of the national numbers. */
  private home: string | undefined

  constructor (
    private readonly model: FieldModel,
    readonly input: HTMLInputElement,
    /** Mirrors the number to submit, for scripts that read it from the page. */
    readonly hidden: HTMLInputElement | null,
    private readonly state: FieldState,
    /** Called when the phone utilities are loaded: the number can be built now. */
    private readonly onReady: () => void = () => {},
    /** Called when the visitor has left the field: the number can be checked now. */
    private readonly onLeave: () => void = () => {}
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
    const texts = textsOf(data.locale)
    const nameLocale = countryNameLocale(data.locale)

    this.offered = allowed.codes
    this.excluded = parseList(data.excludeCountries)
    this.home = allowed.codes.find(code => code === data.defaultCountry?.trim().toLowerCase())

    if (data.placeholderType === 'none') {
      this.input.removeAttribute('placeholder')
    }

    try {
      markDirection(this.input)

      this.iti = intlTelInput(this.input, {
        initialCountry: country,
        // Every country: the names are sorted as the language of the page does it.
        countryOrder: orderByName(allowed.codes, preferred, nameLocale, texts?.countryNames, languageOf(data.locale)),
        // "Exclude Countries" is already applied to the list.
        onlyCountries: allowed.codes.length < knownCountries().length ? allowed.codes : [],
        countrySelectorMode: isOn(data.allowDropdown) ? 'AUTO' : 'OFF',
        // A number that is already in the field: national, international
        // with spaces, or international as it is ("Format On Display" is off).
        numberDisplayFormat: isOn(data.nationalMode) ? 'NATIONAL' : isOn(data.formatOnDisplay) ? 'INTERNATIONAL' : 'E164',
        separateDialCode: isOn(data.separateDialCode),
        // Only digits and a leading plus can be typed, up to the longest number of the country.
        strictMode: data.strictMode === undefined || isOn(data.strictMode),
        // The names of the countries, which the search looks in, and the texts of the list.
        countryNameLocale: nameLocale,
        ...(texts ? { uiTranslations: texts } : {}),
        ...placeholderAndTypes(data)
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

    this.watchLeaving()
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
   * The phone number to submit: see buildNumber().
   *
   * @returns The number, or null when it can't be built: the library is not
   *   initialized or its utilities are not loaded. Ninja Forms then submits
   *   what is typed.
   */
  number (): string | null {
    if (this.input.value.trim() === '') {
      return ''
    }

    if (!this.iti) {
      return null
    }

    // A page cached before 2.0.0 has the setting that "digits" has replaced.
    const format = isOn(this.input.dataset.excludeCountryCodeFromSubmission) ? 'digits' : toNumberFormat(this.input.dataset.numberFormat)
    const ready = utilsReady()
    const country = this.country()
    // The national format does not tell the country: a number of another
    // country than the default one keeps its country code.
    const foreign = format === 'national' && this.home !== undefined && country !== undefined && country !== this.home

    return buildNumber({
      typed: this.input.value,
      dialCode: this.iti.getSelectedCountry()?.dialCode,
      formatted: ready ? this.iti.getNumber() : null,
      format,
      display: this.display(foreign ? 'international' : format),
      separateDialCode: isOn(this.input.dataset.separateDialCode),
      foreign
    })
  }

  /**
   * The typed number as the "international" or the "national" format of the
   * field shows it. Empty for the other formats and without the utilities.
   *
   * The library has a national format only for a number it knows. Of another
   * one, a new range that the "Practical" validation lets through, it gives
   * the digits without the national prefix: "101234567" for "0101234567".
   * That is not the number any more, so it is not used: see buildNumber().
   */
  private display (format: NumberFormat): string {
    const utils = intlTelInput.utils

    if (!this.iti || !utils) {
      return ''
    }

    if (format === 'international') {
      return this.iti.getNumber('INTERNATIONAL')
    }

    if (format !== 'national') {
      return ''
    }

    // A number of any kind: "Valid Number Types" is a matter of the validation.
    return utils.isValidNumberPrecise(this.iti.getNumber(), this.country()) ? this.iti.getNumber('NATIONAL') : ''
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

    // An extension ("#12", ";3") is not a part of a phone number the field
    // submits. It can be typed without "Strict Mode" only, and the library
    // refuses only the ones written with letters ("ext. 12").
    // The utilities give nothing for a number without one, whatever the types say.
    const extension: unknown = this.iti.getExtension()

    if (typeof extension === 'string' && extension !== '') {
      return 'invalid'
    }

    // A correct number of a country the form does not accept. The library
    // refuses it only when no offered country has the same country code.
    if (this.refusedCountry()) {
      return 'invalid'
    }

    const valid = this.input.dataset.validationType === 'precise'
      ? this.iti.isValidNumberPrecise()
      : this.iti.isValidNumber()

    return valid ? 'valid' : 'invalid'
  }

  /**
   * The text of the error of an invalid number: the one of the form, or the
   * default one in the language of the site.
   */
  errorMessage (): string {
    const data = this.input.dataset
    const texts: Record<ErrorKind, string | undefined> = {
      invalid: data.errorInvalid,
      tooShort: data.errorTooShort,
      tooLong: data.errorTooLong,
      countryCode: data.errorCountryCode,
      countryNotAccepted: data.errorCountryNotAccepted
    }

    const text = texts[this.errorKind()] || texts.invalid || ERROR_FALLBACK
    const refused = this.refusedCountry()

    // The library shows the flag of the first offered country that has the
    // country code of a refused number: the text says which country is meant.
    return refused ? text.replace(/\{country\}/g, () => this.nameOf(refused)) : text
  }

  /** The name of a country in the language of the page. */
  private nameOf (country: NumberCountry): string {
    // The name the list shows: the texts of some languages bring their own.
    const bundled = textsOf(this.input.dataset.locale)?.countryNames as Partial<Record<string, string>> | undefined
    const name = bundled?.[country.iso2]

    if (name) {
      return name
    }

    try {
      const names = new Intl.DisplayNames([countryNameLocale(this.input.dataset.locale)], { type: 'region' })

      return names.of(country.iso2.toUpperCase()) ?? country.name
    } catch {
      // The browser does not know the code.
      return country.name
    }
  }

  /** What is wrong with the typed number. */
  private errorKind (): ErrorKind {
    if (this.refusedCountry()) {
      return 'countryNotAccepted'
    }

    let error: string | null = null

    try {
      error = this.iti && utilsReady() ? this.iti.getValidationError() : null
    } catch {
      // The reason is unknown: the general text is shown.
    }

    switch (error) {
      case 'TOO_SHORT':
      case 'IS_POSSIBLE_LOCAL_ONLY':
        return 'tooShort'
      case 'TOO_LONG':
        return 'tooLong'
      case 'INVALID_COUNTRY_CODE':
        // Without a selected country the library says the same of a number
        // typed with no country code at all.
        return this.input.value.trim().startsWith('+') ? 'countryCode' : 'invalid'
      default:
        return 'invalid'
    }
  }

  /**
   * The country of the typed number when the field does not accept it
   * ("Exclude Countries", "Only Countries"): see refusedCountry().
   *
   * The whole number is checked, as the server does it: a national number
   * with the area code of an excluded country ("201…" typed under the flag
   * of Canada) is a number of that country.
   */
  private refusedCountry (): NumberCountry | null {
    if (!this.iti || !utilsReady() || this.offered.length === knownCountries().length) {
      return null
    }

    return refusedCountry(this.iti.getNumber(), intlTelInput.getAllCountries(), this.offered, this.excluded)
  }

  /** Forget the input: it was removed from the page or rendered again. */
  destroy (): void {
    this.destroyed = true
    this.stopWaiting?.()
    this.stopWaiting = null
    this.stopNoting?.()
    this.stopNoting = null
    this.stopWatching?.()
    this.stopWatching = null

    try {
      this.iti?.destroy()
    } catch {
      // The input is already out of the page: nothing to clean up.
    }

    this.iti = null
  }

  /**
   * Tell when the visitor leaves the field: the input and the list of
   * countries together. Going from the input to the list is not leaving.
   */
  private watchLeaving (): void {
    const wrapper = this.input.closest<HTMLElement>('.iti')

    if (!wrapper) {
      return
    }

    const controller = new AbortController()
    const { signal } = controller

    const inside = (node: unknown): boolean => node instanceof Node && wrapper.contains(node)
    // On a phone the list is a popup out of the field.
    const listOpen = (): boolean => wrapper.querySelector('.iti__selected-country[aria-expanded="true"]') !== null
    // A press on the flag takes the focus from the input before it opens the
    // list, and not every browser gives the focus to what is pressed: where
    // the visitor is, is known when the press is over. The focus that stays
    // in the field means that the window has lost it, the field has not.
    const leave = (): void => {
      afterPointer(() => {
        if (signal.aborted || inside(document.activeElement) || listOpen()) {
          return
        }

        this.left = true
        this.onLeave()
      })
    }

    wrapper.addEventListener('focusin', () => {
      this.left = false
    }, { signal })
    wrapper.addEventListener('focusout', event => {
      if (!inside(event.relatedTarget)) {
        leave()
      }
    }, { signal })
    // The list was closed without a country selected: by a click out of it.
    this.input.addEventListener('close:countryselector', () => {
      setTimeout(leave, 0)
    }, { signal })

    this.stopWatching = () => { controller.abort() }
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

      this.keepTypedNumber()
      this.restoreDefaultValue()
      this.onReady()

      // The field was left before its number could be checked.
      if (this.left) {
        this.onLeave()
      }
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

      return
    }

    this.stopNoting = beforeUtilsAreUsed(() => {
      this.typedBeforeUtils = this.input.value
    })

    if (this.input.value.trim() !== '') {
      load()
    } else {
      this.stopWaiting = whenNeeded(this.input, this.input.closest<HTMLElement>('.iti') ?? this.input, load)
    }
  }

  /**
   * The library has just got its utilities and has formatted the number that
   * was in the input. Put the national prefix back if that has removed it:
   * see keepNationalPrefix().
   */
  private keepTypedNumber (): void {
    const before = this.typedBeforeUtils
    const utils = intlTelInput.utils

    this.typedBeforeUtils = null
    this.stopNoting = null

    if (before === null || !utils || !this.iti || before === this.input.value) {
      return
    }

    let national = before

    try {
      national = utils.formatNumber(before, this.country(), 'NATIONAL')
    } catch {
      // Not a number the library can format: it is put back as it was typed.
    }

    const kept = keepNationalPrefix(before, this.input.value, national)

    if (kept !== null) {
      this.input.value = kept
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

    const byDefault = this.model.get('default')
    const saved = typeof byDefault === 'string' || typeof byDefault === 'number' ? String(byDefault) : ''

    if (!/^\d{7,15}$/.test(digits) || digits !== saved) {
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
