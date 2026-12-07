/**
 * The number a Smart Phone field submits: public/js/number.ts.
 *
 * Run by "npm run test:unit" on Node.js itself, without a browser and
 * without the phone library: what the library returns is given to the function.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildNumber, toAsciiDigits, toNumberFormat } from '../../public/js/number.ts'

/** A Ukrainian number typed in the national format, formatted by the library. */
const typed = {
  typed: '050 123 45 67',
  dialCode: '380',
  formatted: '+380501234567',
  format: 'e164',
  display: '',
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
      assert.equal(buildNumber({ ...typed, typed: value, format: 'digits' }), '')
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

describe('the "international" and "national" formats', () => {
  const international = { ...typed, format: 'international', display: '+380 50 123 4567' }
  const national = { ...typed, format: 'national', display: '050 123 4567' }

  test('the number is submitted as the library formats it', () => {
    assert.equal(buildNumber(international), '+380 50 123 4567')
    assert.equal(buildNumber(national), '050 123 4567')
  })

  test('an international number the library could not format is submitted without the spaces', () => {
    assert.equal(buildNumber({ ...international, display: '' }), '+380501234567')
    assert.equal(buildNumber({ ...international, typed: '050 123', formatted: '', display: '' }), '+380050123')
  })

  test('a national number the library does not know stays as it was typed, digits only', () => {
    // The library would give "101234567": without the national prefix.
    const unknown = { ...national, typed: '010 123 45 67', formatted: '+380101234567', display: '' }

    assert.equal(buildNumber(unknown), '0101234567')
    assert.equal(buildNumber({ ...unknown, typed: '(010) 123-45-67' }), '0101234567')
    // Typed with the dial code: without it the national prefix would be
    // missing, so the number stays whole.
    assert.equal(buildNumber({ ...unknown, typed: '+380 10 123 45 67' }), '+380101234567')
    assert.equal(buildNumber({ ...national, typed: '050 123', formatted: '', display: '' }), '050123')
  })

  test('without the utilities the dial code next to the input is added only to an international number', () => {
    const separate = { typed: '50 123 45 67', formatted: null, display: '', separateDialCode: true }

    assert.equal(buildNumber({ ...international, ...separate }), '+380501234567')
    assert.equal(buildNumber({ ...national, ...separate }), null)
  })
})

describe('the "digits" format: the number without the country code', () => {
  const digits = { ...typed, format: 'digits' }

  test('a national number is submitted as it was typed, digits only', () => {
    assert.equal(buildNumber(digits), '0501234567')
    assert.equal(buildNumber({ ...digits, typed: '(050) 123-45-67' }), '0501234567')
  })

  test('the dial code is cut from a number typed with it', () => {
    assert.equal(buildNumber({ ...digits, typed: '+380 50 123 45 67' }), '501234567')
  })

  test('the dial code shown next to the input is not added', () => {
    assert.equal(buildNumber({ ...digits, typed: '50 123 45 67', separateDialCode: true }), '501234567')
  })

  test('a number of another country keeps its dial code', () => {
    assert.equal(buildNumber({ ...digits, typed: '+1 201 555 0123', formatted: '+12015550123' }), '+12015550123')
  })

  test('digits that only start like the dial code are not cut', () => {
    // A national number that begins with "380", in a field of Ukraine.
    assert.equal(buildNumber({ ...digits, typed: '380 123 45 67', formatted: '+3803801234567' }), '3801234567')
  })

  test('a number the library could not format', () => {
    assert.equal(buildNumber({ ...digits, typed: '050 123', formatted: '' }), '050123')
    assert.equal(buildNumber({ ...digits, typed: '+380 50 123', formatted: '' }), '50123')
    assert.equal(buildNumber({ ...digits, typed: '+380 50 123', dialCode: undefined, formatted: '' }), '+38050123')
  })
})

describe('the utilities of the library are not loaded', () => {
  const notLoaded = { ...typed, formatted: null }

  test('the number can not be built: Ninja Forms submits what is typed', () => {
    assert.equal(buildNumber(notLoaded), null)
    assert.equal(buildNumber({ ...notLoaded, typed: '+380 50 123 45 67' }), null)
    assert.equal(buildNumber({ ...notLoaded, format: 'digits' }), null)
  })

  test('the dial code shown next to the input is still added', () => {
    assert.equal(buildNumber({ ...notLoaded, typed: '50 123 45 67', separateDialCode: true }), '+380501234567')
  })

  test('but not to a number typed with a plus, not without a country, not when the code is excluded', () => {
    const separate = { ...notLoaded, typed: '50 123 45 67', separateDialCode: true }

    assert.equal(buildNumber({ ...separate, typed: '+380 50 123 45 67' }), null)
    assert.equal(buildNumber({ ...separate, dialCode: undefined }), null)
    assert.equal(buildNumber({ ...separate, format: 'digits' }), null)
  })
})

describe('the "Number Format" setting', () => {
  test('a known format is kept, anything else is E.164', () => {
    assert.equal(toNumberFormat('national'), 'national')
    assert.equal(toNumberFormat('digits'), 'digits')
    assert.equal(toNumberFormat(undefined), 'e164')
    assert.equal(toNumberFormat(''), 'e164')
    assert.equal(toNumberFormat('NATIONAL'), 'e164')
  })
})

describe('digits of other scripts', () => {
  const base = { dialCode: '380', separateDialCode: false }

  test('are turned into the ASCII ones', () => {
    assert.equal(toAsciiDigits('٠٥٠ ١٢٣ ٤٥٦٧'), '050 123 4567')
    assert.equal(toAsciiDigits('+۳۸۰۵۰۱۲۳۴۵۶۷'), '+380501234567')
    assert.equal(toAsciiDigits('050 123'), '050 123')
  })

  test('a number typed in them is submitted in every format', () => {
    // The library gives the number back in the digits it was typed in.
    const typed = { ...base, typed: '٠٥٠١٢٣٤٥٦٧', formatted: '+٣٨٠٥٠١٢٣٤٥٦٧' }

    assert.equal(buildNumber({ ...typed, format: 'e164', display: '' }), '+380501234567')
    assert.equal(buildNumber({ ...typed, format: 'digits', display: '' }), '0501234567')
    assert.equal(buildNumber({ ...typed, format: 'national', display: '٠٥٠ ١٢٣ ٤٥٦٧' }), '050 123 4567')
    assert.equal(buildNumber({ ...typed, format: 'national', display: '' }), '0501234567')
    assert.equal(buildNumber({ ...typed, format: 'international', display: '+٣٨٠ ٥٠ ١٢٣ ٤٥٦٧' }), '+380 50 123 4567')
    assert.equal(buildNumber({ ...typed, typed: '۰۵۰۱۲۳۴۵۶۷', formatted: null, format: 'e164', display: '', separateDialCode: true }), '+3800501234567')
  })
})
