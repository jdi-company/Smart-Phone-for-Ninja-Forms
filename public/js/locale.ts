/**
 * The texts of the country list (the search field, the labels for screen
 * readers) in the language of the page.
 *
 * The names of the countries need no files: the browser knows them
 * (Intl.DisplayNames). The texts come with intl-tel-input, a small file per
 * language, and only the one of the page is loaded.
 */

import type { UiTranslations } from 'intl-tel-input'

/**
 * The languages intl-tel-input has texts for, each one a file of its own in
 * dist/locale/. English is built in. Add a line when the library gets a
 * new language.
 */
const FILES = new Map(Object.entries<() => Promise<unknown>>({
  ar: () => import(/* webpackChunkName: "locale/ar" */ 'intl-tel-input/locale/ar'),
  az: () => import(/* webpackChunkName: "locale/az" */ 'intl-tel-input/locale/az'),
  bg: () => import(/* webpackChunkName: "locale/bg" */ 'intl-tel-input/locale/bg'),
  bn: () => import(/* webpackChunkName: "locale/bn" */ 'intl-tel-input/locale/bn'),
  bs: () => import(/* webpackChunkName: "locale/bs" */ 'intl-tel-input/locale/bs'),
  ca: () => import(/* webpackChunkName: "locale/ca" */ 'intl-tel-input/locale/ca'),
  cs: () => import(/* webpackChunkName: "locale/cs" */ 'intl-tel-input/locale/cs'),
  da: () => import(/* webpackChunkName: "locale/da" */ 'intl-tel-input/locale/da'),
  de: () => import(/* webpackChunkName: "locale/de" */ 'intl-tel-input/locale/de'),
  el: () => import(/* webpackChunkName: "locale/el" */ 'intl-tel-input/locale/el'),
  es: () => import(/* webpackChunkName: "locale/es" */ 'intl-tel-input/locale/es'),
  et: () => import(/* webpackChunkName: "locale/et" */ 'intl-tel-input/locale/et'),
  fa: () => import(/* webpackChunkName: "locale/fa" */ 'intl-tel-input/locale/fa'),
  fi: () => import(/* webpackChunkName: "locale/fi" */ 'intl-tel-input/locale/fi'),
  fil: () => import(/* webpackChunkName: "locale/fil" */ 'intl-tel-input/locale/fil'),
  fr: () => import(/* webpackChunkName: "locale/fr" */ 'intl-tel-input/locale/fr'),
  ga: () => import(/* webpackChunkName: "locale/ga" */ 'intl-tel-input/locale/ga'),
  he: () => import(/* webpackChunkName: "locale/he" */ 'intl-tel-input/locale/he'),
  hi: () => import(/* webpackChunkName: "locale/hi" */ 'intl-tel-input/locale/hi'),
  hr: () => import(/* webpackChunkName: "locale/hr" */ 'intl-tel-input/locale/hr'),
  hu: () => import(/* webpackChunkName: "locale/hu" */ 'intl-tel-input/locale/hu'),
  hy: () => import(/* webpackChunkName: "locale/hy" */ 'intl-tel-input/locale/hy'),
  id: () => import(/* webpackChunkName: "locale/id" */ 'intl-tel-input/locale/id'),
  is: () => import(/* webpackChunkName: "locale/is" */ 'intl-tel-input/locale/is'),
  it: () => import(/* webpackChunkName: "locale/it" */ 'intl-tel-input/locale/it'),
  ja: () => import(/* webpackChunkName: "locale/ja" */ 'intl-tel-input/locale/ja'),
  kn: () => import(/* webpackChunkName: "locale/kn" */ 'intl-tel-input/locale/kn'),
  ko: () => import(/* webpackChunkName: "locale/ko" */ 'intl-tel-input/locale/ko'),
  lt: () => import(/* webpackChunkName: "locale/lt" */ 'intl-tel-input/locale/lt'),
  lv: () => import(/* webpackChunkName: "locale/lv" */ 'intl-tel-input/locale/lv'),
  mk: () => import(/* webpackChunkName: "locale/mk" */ 'intl-tel-input/locale/mk'),
  mr: () => import(/* webpackChunkName: "locale/mr" */ 'intl-tel-input/locale/mr'),
  ms: () => import(/* webpackChunkName: "locale/ms" */ 'intl-tel-input/locale/ms'),
  mt: () => import(/* webpackChunkName: "locale/mt" */ 'intl-tel-input/locale/mt'),
  nl: () => import(/* webpackChunkName: "locale/nl" */ 'intl-tel-input/locale/nl'),
  no: () => import(/* webpackChunkName: "locale/no" */ 'intl-tel-input/locale/no'),
  pl: () => import(/* webpackChunkName: "locale/pl" */ 'intl-tel-input/locale/pl'),
  pt: () => import(/* webpackChunkName: "locale/pt" */ 'intl-tel-input/locale/pt'),
  ro: () => import(/* webpackChunkName: "locale/ro" */ 'intl-tel-input/locale/ro'),
  ru: () => import(/* webpackChunkName: "locale/ru" */ 'intl-tel-input/locale/ru'),
  sk: () => import(/* webpackChunkName: "locale/sk" */ 'intl-tel-input/locale/sk'),
  sl: () => import(/* webpackChunkName: "locale/sl" */ 'intl-tel-input/locale/sl'),
  sq: () => import(/* webpackChunkName: "locale/sq" */ 'intl-tel-input/locale/sq'),
  sr: () => import(/* webpackChunkName: "locale/sr" */ 'intl-tel-input/locale/sr'),
  sv: () => import(/* webpackChunkName: "locale/sv" */ 'intl-tel-input/locale/sv'),
  sw: () => import(/* webpackChunkName: "locale/sw" */ 'intl-tel-input/locale/sw'),
  ta: () => import(/* webpackChunkName: "locale/ta" */ 'intl-tel-input/locale/ta'),
  te: () => import(/* webpackChunkName: "locale/te" */ 'intl-tel-input/locale/te'),
  th: () => import(/* webpackChunkName: "locale/th" */ 'intl-tel-input/locale/th'),
  tr: () => import(/* webpackChunkName: "locale/tr" */ 'intl-tel-input/locale/tr'),
  uk: () => import(/* webpackChunkName: "locale/uk" */ 'intl-tel-input/locale/uk'),
  ur: () => import(/* webpackChunkName: "locale/ur" */ 'intl-tel-input/locale/ur'),
  uz: () => import(/* webpackChunkName: "locale/uz" */ 'intl-tel-input/locale/uz'),
  vi: () => import(/* webpackChunkName: "locale/vi" */ 'intl-tel-input/locale/vi'),
  zh: () => import(/* webpackChunkName: "locale/zh" */ 'intl-tel-input/locale/zh'),
  'zh-hk': () => import(/* webpackChunkName: "locale/zh-hk" */ 'intl-tel-input/locale/zh-hk')
}))

/**
 * Norwegian is one language for the library, and its Chinese of Hong Kong is
 * the traditional one, which Taiwan and Macau read too.
 */
const ALIASES = new Map([['nb', 'no'], ['nn', 'no'], ['zh-tw', 'zh-hk'], ['zh-mo', 'zh-hk'], ['zh-hant', 'zh-hk']])

/** What is loaded, by the language. Null: the file failed to load. */
const loaded = new Map<string, UiTranslations | null>()
const requests = new Map<string, Promise<void>>()

/**
 * The language of the library texts for a locale of the page ("uk",
 * "pt-BR", "zh-HK"), or null when the built-in English ones are used.
 */
export function languageOf (locale: string | undefined): string | null {
  const tag = (locale ?? '').trim().toLowerCase().replace(/_/g, '-')
  const language = tag.split('-')[0] ?? ''
  const region = tag.split('-').slice(0, 2).join('-')

  return [tag, region, ALIASES.get(region) ?? '', language, ALIASES.get(language) ?? ''].find(code => FILES.has(code)) ?? null
}

/**
 * The locale to name the countries in: the one of the page when the browser
 * has the names in it, English otherwise.
 */
export function countryNameLocale (locale: string | undefined): string {
  const parts = (locale ?? '').trim().replace(/_/g, '-').split('-')

  // A locale of WordPress can end with what is not a part of a language tag
  // ("pt-PT-ao90"): drop the parts from the end until the browser accepts it.
  for (let length = parts.length; length > 0; length--) {
    try {
      // Throws when the tag is not a language tag. A language the browser
      // has no names for would be replaced with the language of the browser.
      const supported = Intl.DisplayNames.supportedLocalesOf(parts.slice(0, length).join('-'))

      if (supported.length > 0) {
        return supported[0] ?? 'en'
      }
    } catch {
      // Not a language tag: try a shorter one.
    }
  }

  return 'en'
}

/** Are the texts of the locale known: loaded, failed to load or not needed? */
export function textsReady (locale: string | undefined): boolean {
  const language = languageOf(locale)

  return language === null || loaded.has(language)
}

/** The loaded texts of the locale. Undefined: the built-in English ones are used. */
export function textsOf (locale: string | undefined): UiTranslations | undefined {
  return loaded.get(languageOf(locale) ?? '') ?? undefined
}

/**
 * Load the texts of the locale, once for the page.
 *
 * Never rejects: without the file the country list is in English.
 */
export function loadTexts (locale: string | undefined): Promise<void> {
  const language = languageOf(locale)

  if (language === null || loaded.has(language)) {
    return Promise.resolve()
  }

  let request = requests.get(language)

  if (!request) {
    const file = FILES.get(language)?.() ?? Promise.reject(new Error(`No texts for "${language}".`))

    request = file
      .then(module => {
        // The types of the library describe all the languages together, not one file.
        loaded.set(language, (module as { default: UiTranslations }).default)
      })
      .catch((error: unknown) => {
        console.warn('Smart Phone Addon for Ninja Forms: failed to load the texts of the country list.', error)
        loaded.set(language, null)
      })
    requests.set(language, request)
  }

  return request
}
