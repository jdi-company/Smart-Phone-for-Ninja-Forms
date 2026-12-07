/**
 * The data of the countries the server uses (includes/phone-countries.php)
 * is the data of the phone library the browser uses.
 */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { FILE, render } from '../../dev/phone-countries.mjs'

test('includes/phone-countries.php is up to date: run "npm run build:countries"', () => {
  assert.equal(readFileSync(FILE, 'utf8'), render())
})
