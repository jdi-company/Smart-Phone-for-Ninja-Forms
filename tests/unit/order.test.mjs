/**
 * The order of the countries in the list of a field.
 *
 * Run: npm run test:unit
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { orderByName } from '../../public/js/order.ts'

describe('the countries are sorted as the language of the page does it', () => {
  test('Swedish puts "Å" and "Ö" after "Z"', () => {
    // Albanien, Zambia, Åland, Österrike.
    assert.deepEqual(orderByName(['ax', 'at', 'zm', 'al'], [], 'sv'), ['al', 'zm', 'ax', 'at'])
  })

  test('German puts "Ö" next to "O"', () => {
    // Oman, Österreich, Sambia.
    assert.deepEqual(orderByName(['zm', 'at', 'om'], [], 'de'), ['om', 'at', 'zm'])
  })

  test('Ukrainian names are in the order of the Ukrainian alphabet', () => {
    // Єгипет, Ізраїль, Італія, Україна: "Є" and "І" are not at the end.
    assert.deepEqual(orderByName(['ua', 'it', 'il', 'eg'], [], 'uk'), ['eg', 'il', 'it', 'ua'])
  })
})

describe('"Country Order"', () => {
  test('the preferred countries come first, in their order', () => {
    assert.deepEqual(orderByName(['de', 'fr', 'pl', 'ua'], ['ua', 'pl'], 'en'), ['ua', 'pl', 'fr', 'de'])
  })

  test('a preferred country the field does not offer is left out', () => {
    assert.deepEqual(orderByName(['de', 'fr'], ['us', 'fr'], 'en'), ['fr', 'de'])
  })

  test('every offered country is in the order, once', () => {
    const order = orderByName(['de', 'fr', 'pl'], ['pl'], 'en')

    assert.deepEqual([...order].sort(), ['de', 'fr', 'pl'])
  })

  test('a locale the browser does not know leaves the order to the library', () => {
    assert.deepEqual(orderByName(['de', 'fr'], ['fr'], 'not a locale'), ['fr'])
  })
})

describe('the names that come with the texts of the library', () => {
  test('the countries are sorted by the names the list shows', () => {
    // In English: Austria, Germany, Poland.
    const bundled = { de: 'Alemania', at: 'Zaustria', pl: 'Mpolonia' }

    assert.deepEqual(orderByName(['at', 'de', 'pl'], [], 'en', bundled, 'es'), ['de', 'pl', 'at'])
  })

  test('a country without a bundled name is sorted by the name of the browser', () => {
    assert.deepEqual(orderByName(['pl', 'de', 'fr'], [], 'en', { de: 'Zzz' }, 'en'), ['fr', 'pl', 'de'])
  })

  test('the names are sorted as their language does it', () => {
    assert.deepEqual(orderByName(['ax', 'zm'], [], 'en', { ax: 'Åland', zm: 'Zambia' }, 'sv'), ['zm', 'ax'])
  })
})
