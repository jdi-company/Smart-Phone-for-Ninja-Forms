/**
 * The search of the country settings in the form builder.
 *
 * Run: npm run test:unit
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { searchCountries } from '../../admin/js/country-search.ts'

/** A few choices, in the order of the builder: the groups, then the countries by their English names. */
const OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'european', label: 'European countries' },
  { value: 'al', label: 'Albania (Shqipëri)', dial: '355', priority: 0 },
  { value: 'at', label: 'Austria (Österreich)', dial: '43', priority: 0 },
  { value: 'ca', label: 'Canada', dial: '1', priority: 1 },
  { value: 'ci', label: 'Côte d’Ivoire', dial: '225', priority: 0 },
  { value: 'dk', label: 'Denmark (Danmark)', dial: '45', priority: 0 },
  { value: 'eg', label: 'Egypt (‫مصر‬‎)', dial: '20', priority: 0 },
  { value: 'de', label: 'Germany (Deutschland)', dial: '49', priority: 0 },
  { value: 'gg', label: 'Guernsey', dial: '44', priority: 1 },
  { value: 'pl', label: 'Poland (Polska)', dial: '48', priority: 0 },
  { value: 'ua', label: 'Ukraine (Україна)', dial: '380', priority: 0 },
  { value: 'gb', label: 'United Kingdom', dial: '44', priority: 0 },
  { value: 'us', label: 'United States', dial: '1', priority: 0 }
]

const find = query => searchCountries(OPTIONS, query).map(option => option.value)

describe('a country is found by its name', () => {
  test('nothing typed finds everything, in the order of the setting', () => {
    assert.deepEqual(find(''), OPTIONS.map(option => option.value))
    assert.deepEqual(find('   '), OPTIONS.map(option => option.value))
  })

  test('by the beginning of the name, in any case', () => {
    assert.deepEqual(find('ukr'), ['ua'])
    assert.deepEqual(find('UKR'), ['ua'])
    assert.deepEqual(find(' Pol '), ['pl'])
  })

  test('by any word of the name', () => {
    assert.deepEqual(find('kingdom'), ['gb'])
    assert.deepEqual(find('states'), ['us'])
    assert.deepEqual(find('ivoire'), ['ci'])
  })

  test('by the name in the language of the country', () => {
    assert.deepEqual(find('укра'), ['ua'])
    assert.deepEqual(find('deutsch'), ['de'])
    assert.deepEqual(find('مصر'), ['eg'])
  })

  test('without the accents', () => {
    assert.deepEqual(find('osterreich'), ['at'])
    assert.deepEqual(find('Österreich'), ['at'])
    assert.deepEqual(find('cote'), ['ci'])
  })

  test('the names that start with the text come before the ones that have it inside', () => {
    // Ukraine, United Kingdom and United States, then "European", "Austria", "Deutschland", "Guernsey".
    assert.deepEqual(find('u'), ['ua', 'gb', 'us', 'european', 'at', 'de', 'gg'])
    // "Deutschland" is a word of its name, "Canada" has the text inside.
    assert.deepEqual(find('d'), ['dk', 'ci', 'de', 'ca', 'pl', 'gb', 'us'])
  })

  test('the groups of "Only Countries" are found as the countries are', () => {
    assert.deepEqual(find('europ'), ['european'])
    assert.deepEqual(find('all'), ['all'])
  })

  test('a text no name has finds nothing', () => {
    assert.deepEqual(find('qqq'), [])
  })
})

describe('a country is found by its code', () => {
  test('the two-letter code comes first', () => {
    assert.deepEqual(find('de'), ['de', 'dk'])
    assert.deepEqual(find('DE'), ['de', 'dk'])
    assert.deepEqual(find('ua'), ['ua'])
  })

  test('a code that is no part of the name finds its country', () => {
    assert.deepEqual(find('gb'), ['gb'])
    assert.deepEqual(find('gg'), ['gg'])
  })
})

describe('a country is found by its dial code', () => {
  test('with the plus or without it', () => {
    assert.deepEqual(find('+380'), ['ua'])
    assert.deepEqual(find('380'), ['ua'])
    assert.deepEqual(find('+38'), ['ua'])
  })

  test('the main country of a dial code comes first', () => {
    assert.deepEqual(find('44'), ['gb', 'gg'])
    assert.deepEqual(find('+1'), ['us', 'ca'])
  })

  test('the dial codes that start with the digits go by their number, the exact one first', () => {
    assert.deepEqual(find('4'), ['at', 'gb', 'gg', 'dk', 'pl', 'de'])
    assert.deepEqual(find('2'), ['eg', 'ci'])
  })

  test('a plus alone finds every country by its dial code, not the groups', () => {
    assert.deepEqual(find('+'), ['us', 'ca', 'eg', 'at', 'gb', 'gg', 'dk', 'pl', 'de', 'ci', 'al', 'ua'])
  })

  test('the spaces of a typed code do not matter', () => {
    assert.deepEqual(find('+38 0'), ['ua'])
  })

  test('a text without a digit or a plus is not a dial code', () => {
    assert.deepEqual(find('-'), [])
    assert.deepEqual(find('- -'), [])
  })

  test('digits no dial code starts with find nothing', () => {
    assert.deepEqual(find('999'), [])
  })
})
