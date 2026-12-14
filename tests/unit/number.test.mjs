/**
 * The number a Smart Phone field submits: public/js/number.ts.
 *
 * Run by "npm run test:unit" on Node.js itself, without a browser. What the
 * phone library returns is given to the functions; only its list of the
 * countries is taken from the library itself.
 */

import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import intlTelInput from 'intl-tel-input'
import { buildNumber, keepNationalPrefix, refusedCountry, toAsciiDigits, toNumberFormat } from '../../public/js/number.ts'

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

describe('the "national" format and a number of another country than the default one', () => {
  /** A Polish number in a field whose default country is Ukraine. */
  const polish = { typed: '512 345 678', dialCode: '48', formatted: '+48512345678', format: 'national', display: '+48 512 345 678', separateDialCode: false, foreign: true }

  test('keeps its country code', () => {
    assert.equal(buildNumber(polish), '+48 512 345 678')
    assert.equal(buildNumber({ ...polish, typed: '+48 512 345 678' }), '+48 512 345 678')
  })

  test('a number the library has no format for is still whole', () => {
    assert.equal(buildNumber({ ...polish, display: '' }), '+48512345678')
    assert.equal(buildNumber({ ...polish, display: '', formatted: '' }), '+48512345678')
  })

  test('a number of the default country is national', () => {
    assert.equal(buildNumber({ ...polish, display: '512 345 678', foreign: false }), '512 345 678')
  })

  test('the other formats do not change', () => {
    assert.equal(buildNumber({ ...polish, format: 'digits', display: '' }), '512345678')
    assert.equal(buildNumber({ ...polish, format: 'e164', display: '' }), '+48512345678')
  })

  test('the dial code next to the input is added while the utilities are not loaded', () => {
    assert.equal(buildNumber({ ...polish, formatted: null, display: '', separateDialCode: true }), '+48512345678')
    assert.equal(buildNumber({ ...polish, formatted: null, display: '', separateDialCode: true, foreign: false }), null)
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

describe('a number of a country the field does not accept', () => {
  // Only the list of the countries is taken from the phone library.
  const countries = intlTelInput.getAllCountries()
  const all = countries.map(country => country.iso2)
  const isOfRefusedCountry = (...args) => refusedCountry(...args) !== null
  /** A field with "Exclude Countries". */
  const excluding = (number, ...codes) => isOfRefusedCountry(number, countries, all.filter(code => !codes.includes(code)), codes)
  /** A field with "Only Countries". */
  const only = (number, ...codes) => isOfRefusedCountry(number, countries, codes, [])

  test('a field with every country refuses nothing', () => {
    assert.equal(excluding('+4930123456'), false)
    assert.equal(excluding('+12015550123'), false)
  })

  test('an excluded country with a country code of its own', () => {
    assert.equal(excluding('+4930123456', 'de'), true)
    assert.equal(excluding('+49 30 123456', 'de'), true)
    assert.equal(excluding('+49', 'de'), true)
    assert.equal(excluding('+380501234567', 'de'), false)
    // The digits of the Persian keyboard.
    assert.equal(excluding('+\u06F4\u06F9\u06F3\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6', 'de'), true)
  })

  test('a country code that none of the "Only Countries" has', () => {
    assert.equal(only('+380501234567', 'pl', 'de'), true)
    assert.equal(only('+48512345678', 'pl', 'de'), false)
  })

  test('only a number with its country code tells the country', () => {
    assert.equal(excluding('030 123456', 'de'), false)
    assert.equal(excluding('4930123456', 'de'), false)
    assert.equal(excluding('', 'de'), false)
  })

  test('a country code that no country has is another error', () => {
    assert.equal(excluding('+999123456', 'de'), false)
  })

  test('the excluded countries of one country code are told apart by the area code', () => {
    // New Jersey, Manitoba.
    assert.equal(excluding('+12015550123', 'us'), true)
    assert.equal(excluding('+12045550123', 'us'), false)
    assert.equal(excluding('+12045550123', 'ca'), true)
    assert.equal(excluding('+12015550123', 'ca'), false)
    assert.equal(excluding('+12015550123', 'us', 'ca'), true)
    assert.equal(excluding('+12045550123', 'us', 'ca'), true)
    // Kazakhstan and Russia.
    assert.equal(excluding('+77011234567', 'kz'), true)
    assert.equal(excluding('+79161234567', 'kz'), false)
    assert.equal(excluding('+79161234567', 'ru'), true)
    // Guernsey and the United Kingdom.
    assert.equal(excluding('+447781123456', 'gg'), true)
    assert.equal(excluding('+447400123456', 'gg'), false)
  })

  test('a number is not refused while its country can not be told', () => {
    // Too few digits for an area code.
    assert.equal(excluding('+1', 'us'), false)
    assert.equal(excluding('+120', 'us'), false)
    // A toll-free number of the whole North American plan.
    assert.equal(excluding('+18005550123', 'us'), false)
    // The mobile numbers of Italy and Vatican begin the same.
    assert.equal(excluding('+393123456789', 'va'), false)
    // Saint Barthelemy has no area codes to know it from Guadeloupe by.
    assert.equal(excluding('+590690123456', 'gp'), false)
  })

  test('"Only Countries" does not refuse a country that shares the country code', () => {
    // Manitoba and Puerto Rico in a field of the US, as before 2.0.0.
    assert.equal(only('+12045550123', 'us'), false)
    assert.equal(only('+17875550123', 'us'), false)
    assert.equal(only('+447781123456', 'gb'), false)
    assert.equal(only('+77011234567', 'ru'), false)
    // Unless it is excluded too.
    assert.equal(isOfRefusedCountry('+12045550123', countries, ['us'], ['ca']), true)
    assert.equal(isOfRefusedCountry('+17875550123', countries, ['us'], ['ca']), false)
  })

  test('an excluded country the field offers all the same is not refused', () => {
    // All the "Only Countries" are excluded: the field offers them.
    assert.equal(isOfRefusedCountry('+12015550123', countries, ['us', 'ca'], ['us', 'ca']), false)
    assert.equal(isOfRefusedCountry('+12045550123', countries, ['us', 'ca'], ['us', 'ca']), false)
  })

  test('the refused country is named', () => {
    const country = (number, offered, excluded) => refusedCountry(number, countries, offered, excluded)?.iso2 ?? null
    const without = (...codes) => all.filter(code => !codes.includes(code))

    assert.equal(country('+4930123456', without('de'), ['de']), 'de')
    assert.equal(country('+380501234567', ['pl', 'de'], []), 'ua')
    assert.equal(country('+12015550123', without('us', 'ca'), ['us', 'ca']), 'us')
    assert.equal(country('+12045550123', without('us', 'ca'), ['us', 'ca']), 'ca')
    assert.equal(country('+77011234567', without('kz'), ['kz']), 'kz')
    // No offered country has the country code: by the area code, or the main one.
    assert.equal(country('+12045550123', ['ua'], []), 'ca')
    assert.equal(country('+18005550123', ['ua'], []), 'us')
    assert.equal(country('+1', ['ua'], []), 'us')
    assert.equal(country('+380501234567', without('de'), ['de']), null)
  })

  test('with no country of the country code offered every such number is refused', () => {
    const nanp = countries.filter(country => country.dialCode === '1').map(country => country.iso2)

    assert.equal(excluding('+18005550123', ...nanp), true)
    assert.equal(excluding('+1', ...nanp), true)
    assert.equal(only('+18005550123', 'ua'), true)
  })
})

describe('a number typed before the phone utilities are loaded', () => {
  test('keeps the national prefix the library removes next to a separate dial code', () => {
    assert.equal(keepNationalPrefix('0501234567', '50 123 4567', '050 123 4567'), '050 123 4567')
    assert.equal(keepNationalPrefix('050 123 45 67', '50 123 4567', '050 123 4567'), '050 123 4567')
  })

  test('a number the library does not know is put back as it was typed', () => {
    // The library has no national format for it: it gives the digits without the prefix.
    assert.equal(keepNationalPrefix('0101234567', '101234567', '101234567'), '0101234567')
  })

  test('is left alone when no digit is lost', () => {
    assert.equal(keepNationalPrefix('0501234567', '050 123 4567', '050 123 4567'), null)
    assert.equal(keepNationalPrefix('2015550123', '(201) 555-0123', '(201) 555-0123'), null)
    assert.equal(keepNationalPrefix('', '', ''), null)
  })

  test('is left alone when it was typed with the country code', () => {
    assert.equal(keepNationalPrefix('+380501234567', '50 123 4567', '050 123 4567'), null)
    assert.equal(keepNationalPrefix(' +380501234567', '501234567', '050 123 4567'), null)
  })

  test('is left alone when the library has cut its end or has emptied the input', () => {
    assert.equal(keepNationalPrefix('050123456789', '050 123 4567', '050123456789'), null)
    assert.equal(keepNationalPrefix('0501234567', '', '050 123 4567'), null)
  })

  test('reads the digits of the Arabic keyboard', () => {
    assert.equal(keepNationalPrefix('٠٥٠١٢٣٤٥٦٧', '50 123 4567', '050 123 4567'), '050 123 4567')
  })
})
