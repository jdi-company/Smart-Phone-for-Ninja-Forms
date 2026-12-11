/**
 * The translations of the plugin (languages/*.po and *.mo) follow the
 * template: every string is translated, and what the code puts into a text
 * or prints as HTML is still there.
 *
 * Run: npm run test:unit
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import { describe, test } from 'node:test'
import po from '../../dev/po.js'

/** Not translated: the name of the field, the names and the addresses in the header of the plugin. */
const KEPT = ['Smart Phone', 'Smart Phone Addon for Ninja Forms', 'JAST DEVELOP InT OÜ', 'https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms', 'https://github.com/jdi-company/']

/** What the code replaces in a text, and the HTML the builder prints. */
function marks (text) {
  return [...text.matchAll(/%(?:\d\$)?[sd]|\{[a-z]+\}|<\/?[a-z][^>]*>/g)].map(match => match[0]).sort()
}

const template = po.template()
const locales = po.locales()

test('the plugin is translated into 50 languages at least', () => {
  assert.ok(locales.length >= 50, `${locales.length} languages`)
})

for (const locale of locales) {
  describe(`the translation into ${locale}`, () => {
    const entries = po.readPo(po.fileOf(locale))
    const texts = new Map(entries.map(entry => [entry.id, entry.text]))

    test('has the strings of the template, and only them', () => {
      assert.deepEqual(entries.map(entry => entry.id).sort(), template.map(entry => entry.id).sort())
    })

    test('translates every string', () => {
      const empty = template.filter(entry => !texts.get(entry.id)).map(entry => entry.id)

      assert.deepEqual(empty, [])
    })

    test('keeps the placeholders and the HTML', () => {
      const broken = template
        .filter(entry => marks(entry.id).join() !== marks(texts.get(entry.id) ?? '').join())
        .map(entry => entry.id)

      assert.deepEqual(broken, [])
    })

    test('leaves the names of the field, the plugin and its author as they are', () => {
      for (const id of KEPT) {
        assert.equal(texts.get(id), id)
      }
    })

    test('is compiled, with the same texts: run "npm run make-mo"', () => {
      assert.ok(fs.existsSync(po.fileOf(locale, 'mo')))

      const compiled = po.readMo(po.fileOf(locale, 'mo'))
      const stale = entries.filter(entry => compiled.get(entry.id) !== entry.text).map(entry => entry.id)

      assert.deepEqual(stale, [])
    })
  })
}
