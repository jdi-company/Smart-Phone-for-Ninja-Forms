/**
 * The search of the country settings in the form builder: which countries
 * a typed text finds. Nothing about the page is here.
 */

/** A choice of a country setting: a country or a group of them ("All"). */
export interface CountryOption {
  /** ISO2 code of the country, or the key of the group. */
  value: string
  /** The name the builder shows. */
  label: string
  /** The dial code of the country, digits only. */
  dial?: string
  /** The place of the country among the ones of its dial code: 0 for the main one. */
  priority?: number
}

/**
 * A text as the search compares it: without the case, the accents ("é") and
 * the invisible marks some names have.
 */
function fold (text: string): string {
  return text.normalize('NFD').replace(/[\p{M}\p{Cf}]/gu, '').toLowerCase().trim()
}

/**
 * How well a choice answers the text: the less the better, null when it
 * does not.
 */
function rank (option: CountryOption, text: string): number | null {
  if (option.value.toLowerCase() === text) {
    return 0
  }

  const name = fold(option.label)

  if (name.startsWith(text)) {
    return 1
  }

  // "Ukraine (Україна)", "United States": every word can be typed.
  if (name.split(/[^\p{L}\p{N}]+/u).some(word => word.startsWith(text))) {
    return 2
  }

  return name.includes(text) ? 3 : null
}

/**
 * The choices a typed text finds, the best ones first: by a part of the
 * name, by the ISO2 code ("ua") or by the dial code ("380", "+380").
 *
 * @param options The choices of the setting.
 * @param query   What is typed. Nothing typed finds everything.
 */
export function searchCountries<Option extends CountryOption> (options: readonly Option[], query: string): Option[] {
  const text = fold(query)

  if (text === '') {
    return [...options]
  }

  // A dial code: a plus, or digits with the spaces and the hyphens they are written with.
  const digits = /^(?:\+|\d)[\d\s-]*$/.test(text) ? text.replace(/\D/g, '') : undefined
  const found: Array<{ option: Option, rank: number }> = []

  for (const option of options) {
    let score: number | null

    if (digits === undefined) {
      score = rank(option, text)
    } else {
      // The shortest dial code that starts with the digits is the closest one.
      score = option.dial?.startsWith(digits) ? option.dial.length - digits.length : null
    }

    if (score !== null) {
      found.push({ option, rank: score })
    }
  }

  // The sort is stable: the choices of one rank keep their order. The found
  // dial codes go by their number ("+43", "+44"), the main country of a
  // dial code first.
  return found
    .sort((a, b) => a.rank - b.rank || (digits === undefined ? 0 : (a.option.dial ?? '').localeCompare(b.option.dial ?? '') || (a.option.priority ?? 0) - (b.option.priority ?? 0)))
    .map(item => item.option)
}
