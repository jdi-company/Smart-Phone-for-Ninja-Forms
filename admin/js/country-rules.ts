/**
 * How the country settings of a Smart Phone field depend on each other.
 *
 * Only what the settings mean is here, nothing about the form builder, so
 * the rules are the same as on the front end (public/js/countries.ts).
 */

import { EUROPEAN_COUNTRIES } from '../../public/js/european-countries'

/** "Only Countries": every country. */
export const ALL = 'all'
/** "Only Countries": the European ones. */
export const EUROPEAN = 'european'

/** The country settings of a field. */
export interface CountrySettings {
  only: string[]
  exclude: string[]
  preferred: string[]
}

/**
 * A setting with a list of countries is saved as an array, as a comma
 * separated string or as an empty string. The codes are in lower case: a
 * form made by code or imported can have them in upper case, which the form
 * on the site reads the same way (Ninja_Forms_Spn_Addon_Countries::to_list()).
 */
export function toList (value: unknown): string[] {
  const items: unknown[] = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : []

  return items.map(item => String(item).trim().toLowerCase()).filter(Boolean)
}

/**
 * "Only Countries" after the administrator has changed it.
 *
 * "All" and a list of countries exclude each other: the choice made last
 * wins. Nothing selected means "All". The European countries one by one add
 * nothing to "European countries".
 */
export function normalizeOnly (only: readonly string[], before: readonly string[]): string[] {
  const hadAll = before.length === 0 || before.includes(ALL)

  if (only.length === 0 || (only.includes(ALL) && !hadAll)) {
    return [ALL]
  }

  const european: readonly string[] = EUROPEAN_COUNTRIES
  const withoutAll = only.filter(code => code !== ALL)

  if (withoutAll.length === 0) {
    return [ALL]
  }

  return withoutAll.includes(EUROPEAN) ? withoutAll.filter(code => !european.includes(code)) : withoutAll
}

/**
 * Does "Only Countries" leave the country in the list of the field?
 */
export function isListed (only: readonly string[], code: string): boolean {
  if (only.length === 0 || only.includes(ALL)) {
    return true
  }

  const european: readonly string[] = EUROPEAN_COUNTRIES

  return only.includes(code) || (only.includes(EUROPEAN) && european.includes(code))
}

/**
 * Remove the choices that mean nothing with the other settings: a country
 * that is not in "Only Countries" can't be excluded or preferred, an
 * excluded country can't be preferred.
 */
export function resolve (settings: CountrySettings): CountrySettings {
  const exclude = settings.exclude.filter(code => isListed(settings.only, code))
  const preferred = settings.preferred.filter(code => isListed(settings.only, code) && !exclude.includes(code))

  return { only: settings.only, exclude, preferred }
}

/** Why a country can't be chosen in a setting with the current settings. */
export type Blocked = 'unlisted' | 'excluded' | 'covered'

/** Is "Only Countries" without the country, or is the country excluded? */
function notOffered (settings: CountrySettings, code: string): Blocked | null {
  if (!isListed(settings.only, code)) {
    return 'unlisted'
  }

  return settings.exclude.includes(code) ? 'excluded' : null
}

/**
 * Why the choice of a setting is pointless with the current settings, or
 * null when it is not.
 */
export const blocked = {
  only: (settings: CountrySettings, code: string): Blocked | null => {
    const european: readonly string[] = EUROPEAN_COUNTRIES

    return settings.only.includes(EUROPEAN) && european.includes(code) ? 'covered' : null
  },
  exclude: (settings: CountrySettings, code: string): Blocked | null => isListed(settings.only, code) ? null : 'unlisted',
  preferred: notOffered,
  // "Default Country" keeps its value: only new conflicts are prevented.
  default: notOffered
}
