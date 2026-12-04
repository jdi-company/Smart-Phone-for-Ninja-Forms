/**
 * The number a Smart Phone field submits: public/js/number.ts.
 *
 * Run by "npm run test:unit" on Node.js itself, without a browser and
 * without the phone library: what the library returns is given to the function.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildNumber } from '../../public/js/number.ts'

/** A Ukrainian number typed in the national format, formatted by the library. */
const typed = {
  typed: '050 123 45 67',
  dialCode: '380',
  formatted: '+380501234567',
  withoutCode: false,
  separateDialCode: false
}

describe('the number is international', () => {
  test('a national number gets the dial code of the selected country', () => {
    assert.equal(buildNumber(typed), '+380501234567')
  })

  test('a typed dial code is not added a second time', () => {
    assert.equal(buildNumber({ ...typed, typed: '+380 50 123 45 67' }), '+380501234567')
    // The browser autofill puts the full number into a field with the dial code next to it.
    assert.equal(buildNumber({ ...typed, typed: '+380501234567', separateDialCode: true }), '+380501234567')
  })

  test('the dial code shown next to the input is added', () => {
    assert.equal(buildNumber({ ...typed, typed: '50 123 45 67', separateDialCode: true }), '+380501234567')
  })

  test('spaces around the number do not matter', () => {
    assert.equal(buildNumber({ ...typed, typed: '  050 123 45 67  ' }), '+380501234567')
  })
})

describe('an empty field', () => {
  for (const value of ['', '   ', '\t']) {
    test(`${JSON.stringify(value)} is submitted as an empty value`, () => {
      assert.equal(buildNumber({ ...typed, typed: value }), '')
      assert.equal(buildNumber({ ...typed, typed: value, formatted: null }), '')
      assert.equal(buildNumber({ ...typed, typed: value, withoutCode: true }), '')
      assert.equal(buildNumber({ ...typed, typed: value, separateDialCode: true, formatted: null }), '')
    })
  }
})

describe('the library could not format the number', () => {
  test('the digits get the dial code of the selected country', () => {
    assert.equal(buildNumber({ ...typed, typed: '050 123-45', formatted: '' }), '+38005012345')
  })

  test('a number typed with a plus is kept as it is', () => {
    assert.equal(buildNumber({ ...typed, typed: '+1 (201) 555', formatted: '' }), '+1201555')
  })

  test('without a selected country only the digits are left', () => {
    assert.equal(buildNumber({ ...typed, typed: '050 123-45', dialCode: undefined, formatted: '' }), '05012345')
  })
})

describe('"Exclude country code from the submission"', () => {
  const withoutCode = { ...typed, withoutCode: true }

  test('a national number is submitted as it was typed, digits only', () => {
    assert.equal(buildNumber(withoutCode), '0501234567')
    assert.equal(buildNumber({ ...withoutCode, typed: '(050) 123-45-67' }), '0501234567')
  })

  test('the dial code is cut from a number typed with it', () => {
    assert.equal(buildNumber({ ...withoutCode, typed: '+380 50 123 45 67' }), '501234567')
  })

  test('the dial code shown next to the input is not added', () => {
    assert.equal(buildNumber({ ...withoutCode, typed: '50 123 45 67', separateDialCode: true }), '501234567')
  })

  test('a number of another country keeps its dial code', () => {
    assert.equal(buildNumber({ ...withoutCode, typed: '+1 201 555 0123', formatted: '+12015550123' }), '+12015550123')
  })

  test('digits that only start like the dial code are not cut', () => {
    // A national number that begins with "380", in a field of Ukraine.
    assert.equal(buildNumber({ ...withoutCode, typed: '380 123 45 67', formatted: '+3803801234567' }), '3801234567')
  })

  test('a number the library could not format', () => {
    assert.equal(buildNumber({ ...withoutCode, typed: '050 123', formatted: '' }), '050123')
    assert.equal(buildNumber({ ...withoutCode, typed: '+380 50 123', formatted: '' }), '50123')
    assert.equal(buildNumber({ ...withoutCode, typed: '+380 50 123', dialCode: undefined, formatted: '' }), '+38050123')
  })
})

describe('the utilities of the library are not loaded', () => {
  const notLoaded = { ...typed, formatted: null }

  test('the number can not be built: Ninja Forms submits what is typed', () => {
    assert.equal(buildNumber(notLoaded), null)
    assert.equal(buildNumber({ ...notLoaded, typed: '+380 50 123 45 67' }), null)
    assert.equal(buildNumber({ ...notLoaded, withoutCode: true }), null)
  })

  test('the dial code shown next to the input is still added', () => {
    assert.equal(buildNumber({ ...notLoaded, typed: '50 123 45 67', separateDialCode: true }), '+380501234567')
  })

  test('but not to a number typed with a plus, not without a country, not when the code is excluded', () => {
    const separate = { ...notLoaded, typed: '50 123 45 67', separateDialCode: true }

    assert.equal(buildNumber({ ...separate, typed: '+380 50 123 45 67' }), null)
    assert.equal(buildNumber({ ...separate, dialCode: undefined }), null)
    assert.equal(buildNumber({ ...separate, withoutCode: true }), null)
  })
})
