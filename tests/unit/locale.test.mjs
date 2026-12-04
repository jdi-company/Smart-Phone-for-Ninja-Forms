/**
 * The language of the country list: public/js/locale.ts.
 *
 * Run by "npm run test:unit" on Node.js itself: the files of the texts are
 * only named here, none of them is loaded.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { countryNameLocale, languageOf, textsReady } from '../../public/js/locale.ts'

describe('the texts of the library', () => {
  test('a locale of WordPress names its language', () => {
    assert.equal(languageOf('uk'), 'uk')
    assert.equal(languageOf('pt-BR'), 'pt')
    assert.equal(languageOf('de_DE_formal'), 'de')
  })

  test('Norwegian and traditional Chinese have one file each', () => {
    assert.equal(languageOf('nb-NO'), 'no')
    assert.equal(languageOf('nn-NO'), 'no')
    assert.equal(languageOf('zh-CN'), 'zh')
    assert.equal(languageOf('zh-HK'), 'zh-hk')
    assert.equal(languageOf('zh-TW'), 'zh-hk')
    assert.equal(languageOf('zh-HK-u-nu-latn'), 'zh-hk')
  })

  test('English and an unknown language need no file', () => {
    // "constructor" is a property of every object, not a language.
    for (const locale of ['en-US', 'xx', 'constructor', '', undefined]) {
      assert.equal(languageOf(locale), null)
      assert.equal(textsReady(locale), true)
    }

    assert.equal(textsReady('uk'), false)
  })
})

describe('the names of the countries', () => {
  test('a language tag is used as it is', () => {
    assert.equal(countryNameLocale('uk'), 'uk')
    assert.equal(countryNameLocale('pt_BR'), 'pt-BR')
    assert.equal(countryNameLocale('de-DE-formal'), 'de-DE-formal')
  })

  test('what is not a part of a language tag is dropped', () => {
    assert.equal(countryNameLocale('pt-PT-ao90'), 'pt-PT')
  })

  test('not a locale at all: English', () => {
    assert.equal(countryNameLocale(''), 'en')
    assert.equal(countryNameLocale(undefined), 'en')
    assert.equal(countryNameLocale('!'), 'en')
  })
})
