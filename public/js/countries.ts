/**
 * Which countries a field offers and which one is selected at first.
 */

import intlTelInput from 'intl-tel-input/intlTelInputWithUtils'
import type { Iso2 } from 'intl-tel-input/data'

/** Every country the library knows. */
export function knownCountries (): Iso2[] {
  return intlTelInput.getCountryData().map(country => country.iso2)
}

/** The "European countries" choice of the "Only Countries" setting. */
export const EUROPEAN_COUNTRIES: readonly Iso2[] = [
  'al', 'ad', 'at', 'by', 'be', 'ba', 'bg', 'hr', 'cz', 'dk',
  'ee', 'fo', 'fi', 'fr', 'de', 'gi', 'gr', 'va', 'hu', 'is',
  'ie', 'it', 'lv', 'li', 'lt', 'lu', 'mk', 'mt', 'md', 'mc',
  'me', 'nl', 'no', 'pl', 'pt', 'ro', 'ru', 'sm', 'rs', 'sk',
  'si', 'es', 'se', 'ch', 'ua', 'gb'
]

/**
 * A setting with a list of countries reaches the input as a comma separated
 * data attribute.
 */
export function parseList (value: string | undefined): string[] {
  return (value ?? '').split(',').map(code => code.trim().toLowerCase()).filter(Boolean)
}

/** A list of countries and whether it is narrowed by "Only Countries". */
export interface CountryList {
  /** Country codes the field offers. */
  codes: Iso2[]
  /** False when the list is "all countries" (maybe without the excluded ones). */
  listed: boolean
}

/** Keep the codes the library knows, in the given order, without duplicates. */
export function onlyKnown (codes: readonly string[]): Iso2[] {
  const known = knownCountries()

  return [...new Set(codes)].flatMap(code => known.find(iso2 => iso2 === code) ?? [])
}

/**
 * The countries a field offers: "Only Countries" without "Exclude Countries".
 *
 * @param only    "Only Countries": country codes, "all" or "european".
 * @param exclude "Exclude Countries".
 */
export function allowedCountries (only: string[], exclude: string[]): CountryList {
  const known = knownCountries()
  const listed = only.length > 0 && !only.includes('all')
  const base = listed
    ? onlyKnown(only.flatMap((code): readonly string[] => code === 'european' ? EUROPEAN_COUNTRIES : [code]))
    : known
  const codes = base.filter(code => !exclude.includes(code))

  // Settings that leave no country at all: the field has to stay usable.
  if (codes.length === 0) {
    return base.length > 0 ? { codes: base, listed } : { codes: known, listed: false }
  }

  return { codes, listed }
}

/**
 * The country to select at first.
 *
 * The wanted one when it is allowed. Otherwise the first preferred country,
 * then the first of the "Only Countries". When the wanted country is simply
 * excluded from all the countries there is no good guess: no country is
 * selected and the visitor chooses one or types an international number.
 */
export function initialCountry (wanted: string | undefined, allowed: CountryList, preferred: readonly Iso2[]): Iso2 | '' {
  const find = (code: string | undefined): Iso2 | undefined => allowed.codes.find(iso2 => iso2 === code)

  return find(wanted) ?? preferred.find(code => allowed.codes.includes(code)) ?? (allowed.listed ? allowed.codes[0] : '')
}
