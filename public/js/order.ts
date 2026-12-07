/**
 * The order of the countries in the list of a field.
 */

/**
 * The countries in the order the list shows them: the preferred ones
 * ("Country Order") first, the rest by their names in the language of the page.
 *
 * The library sorts the names itself, but by the rules of the language of the
 * browser: on a Swedish page read in an English browser "Åland" would stand
 * next to "Albanien", not after "Österrike" where a Swede looks for it. Given
 * every country, the library keeps the order as it is.
 *
 * @param codes     The countries the field offers.
 * @param preferred The countries to show first, in their order.
 * @param locale    The locale the countries are named in.
 * @param bundled   The names that come with the texts of the library, for a
 *   language the browsers may have no names in: the library shows them first.
 * @param language  The language of these names, to sort them by.
 * @returns The order, or only the preferred countries when the browser can't
 *   name the countries: the library then sorts the rest as it can.
 */
export function orderByName<Code extends string> (
  codes: readonly Code[],
  preferred: readonly Code[],
  locale: string,
  bundled: Partial<Record<string, string>> = {},
  language: string | null = null
): Code[] {
  const first = preferred.filter(code => codes.includes(code))

  try {
    const names = new Intl.DisplayNames([locale], { type: 'region' })
    const collator = new Intl.Collator(Object.keys(bundled).length > 0 && language ? [language, locale] : locale)
    // The name the library shows: the code itself when the browser has none.
    const nameOf = (code: Code): string => bundled[code] || (names.of(code.toUpperCase()) ?? '')
    const rest = codes
      .filter(code => !first.includes(code))
      .map(code => ({ code, name: nameOf(code) }))
      .sort((a, b) => collator.compare(a.name, b.name))

    return [...first, ...rest.map(country => country.code)]
  } catch {
    // The browser does not know the locale or a code.
    return [...preferred]
  }
}
