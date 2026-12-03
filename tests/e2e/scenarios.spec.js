'use strict'

/**
 * Scenarios: what a combination of settings can't express. Other field types
 * next to ours, several fields and forms on one page, hidden containers,
 * conflicting settings, the IP lookup, a form that stays after the submission.
 *
 * `test.fail()` marks a known bug of the current code: see known-bugs.js for
 * how it works.
 */

const { test, expect } = require('@playwright/test')
const { forms } = require('../../dev/matrix.js')
const {
  ALL_COUNTRIES,
  EUROPEAN_COUNTRIES,
  SAMPLES,
  openPage,
  phoneField,
  submitForm,
  submitInvalid
} = require('./helpers.js')

/**
 * IDs of the fields of the forms on the page, by the field key.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<Object<string, string>>}
 */
async function fieldIds (page) {
  return page.evaluate(() => Object.fromEntries(window.nfForms.flatMap(form => form.fields.map(field => [field.key, String(field.id)]))))
}

/**
 * The value the field is going to submit: the plugin keeps it in a hidden input.
 *
 * @param {import('./helpers.js').PhoneField} field
 * @returns {Promise<string>}
 */
async function hiddenValue (field) {
  return field.container.locator('input[type="hidden"]').inputValue()
}

/**
 * Left padding of the input: the room the library leaves for the flag and
 * the separate dial code.
 *
 * The library measures the dial code once, when the field is initialized.
 * Styles that arrive later (the form styles of Ninja Forms, a web font) can
 * make the dial code wider than the measured room, by up to 17px here, and
 * the typed number then covers a part of it. This depends on the loading
 * order, so the tests only catch a dial code that was not measured at all
 * (the field has the padding of a field without the dial code then) and the
 * bug itself is tracked in the task of the front-end rewrite.
 *
 * @param {import('./helpers.js').PhoneField} field
 * @returns {Promise<number>}
 */
async function inputPadding (field) {
  return field.input.evaluate(element => parseFloat(window.getComputedStyle(element).paddingLeft))
}

test.describe('default field', () => {
  test('submits the number in the international format', async ({ page }) => {
    const { problems } = await openPage(page, 'spn-default')
    const field = phoneField(page)

    await page.locator('.textbox-container input').first().fill('John')
    await field.type(SAMPLES.gb.national)

    const { values, response } = await submitForm(page)

    expect(response.errors).toEqual([])
    expect(values[await field.id()]).toBe(SAMPLES.gb.e164)
    expect(problems).toEqual([])
  })

  test('removes everything but digits and the plus sign while typing', async ({ page }) => {
    await openPage(page, 'spn-default')

    const field = phoneField(page)

    await field.type('0740a0-1b2(3)4 56')

    expect((await field.input.inputValue()).replace(/\s/g, '')).toBe(SAMPLES.gb.national)
  })

  test('switches the country when a number of another country is pasted', async ({ page }) => {
    await openPage(page, 'spn-default')

    const field = phoneField(page)

    await page.locator('.textbox-container input').first().fill('John')
    await field.input.fill('+380 (50) 123-45-67')
    await field.input.blur()

    await expect.poll(() => field.country()).toBe('ua')

    const { values } = await submitForm(page)

    expect(values[await field.id()]).toBe(SAMPLES.ua.e164)
  })

  test('does not add the country code twice when it was typed in the national mode', async ({ page }) => {
    await openPage(page, 'spn-default')

    const field = phoneField(page)

    await page.locator('.textbox-container input').first().fill('John')
    await field.type(SAMPLES.gb.e164)

    const { values } = await submitForm(page)

    expect(values[await field.id()]).toBe(SAMPLES.gb.e164)
  })

  test('keeps the number and the country when the field is hidden and shown again', async ({ page }) => {
    // What the Conditional Logic add-on does: it changes "visible" of the field model.
    test.fail(true, 'A field that is rendered again (Conditional Logic, Multi-Part Forms) goes back to the default country, so a national number gets the wrong country code.')

    const { problems } = await openPage(page, 'spn-default')
    const field = phoneField(page)
    const id = await field.id()
    const setVisible = visible => page.evaluate(([fieldId, value]) => {
      window.nfRadio.channel('fields').request('get:field', fieldId).set('visible', value)
    }, [id, visible])

    await page.locator('.textbox-container input').first().fill('John')
    await field.selectCountry('ua')
    await field.type(SAMPLES.ua.national)

    await setVisible(false)
    await expect(field.input).toBeHidden()

    await setVisible(true)
    await expect(field.container.locator('.iti')).toBeVisible()
    await expect.poll(() => field.country()).toBe('ua')

    const { values } = await submitForm(page)

    expect(values[id]).toBe(SAMPLES.ua.e164)
    expect(problems).toEqual([])
  })
})

test.describe('several fields in one form', () => {
  const countries = ['ua', 'de', 'pl', 'fr']

  test('every field has its own country and settings', async ({ page }) => {
    const { problems } = await openPage(page, 'spn-several-fields')

    for (const [index, country] of countries.entries()) {
      await expect.poll(() => phoneField(page, index).country()).toBe(country)
    }

    await expect(phoneField(page, 0).dialCode).toHaveCount(0)
    await expect(phoneField(page, 1).dialCode).toHaveText('+49')
    await expect(page.locator('.iti')).toHaveCount(4)
    expect(problems).toEqual([])
  })

  test('every field submits its own number', async ({ page }) => {
    await openPage(page, 'spn-several-fields')

    await phoneField(page, 0).type(SAMPLES.ua.national)
    await phoneField(page, 1).type(SAMPLES.de.national)
    await phoneField(page, 2).type(SAMPLES.pl.national)
    await phoneField(page, 3).type(SAMPLES.fr.e164)

    const { values, response } = await submitForm(page)

    expect(response.errors).toEqual([])
    expect(values[await phoneField(page, 0).id()]).toBe(SAMPLES.ua.e164)
    expect(values[await phoneField(page, 1).id()]).toBe(SAMPLES.de.e164)
    // "Exclude country code from the submission".
    expect(values[await phoneField(page, 2).id()]).toBe(SAMPLES.pl.national)
    expect(values[await phoneField(page, 3).id()]).toBe(SAMPLES.fr.e164)
  })

  test('an invalid number in one field does not mark the others', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-several-fields')

    await phoneField(page, 0).type(SAMPLES.ua.national)
    await phoneField(page, 1).type('12')
    await submitInvalid(page, submits)

    await expect(phoneField(page, 1).error).toHaveText('Invalid number')
    await expect(phoneField(page, 0).error).toHaveCount(0)
    await expect(phoneField(page, 2).error).toHaveCount(0)
  })
})

test.describe('next to other field types', () => {
  test('only the Smart Phone field is turned into a phone input with countries', async ({ page }) => {
    const { problems } = await openPage(page, 'spn-other-fields')

    await expect(page.locator('.iti')).toHaveCount(1)
    await expect(page.locator('.spn-container .iti')).toHaveCount(1)
    await expect(page.locator('.spn-foreign-tel')).toBeVisible()
    expect(problems).toEqual([])
  })

  test('other phone inputs keep what was typed', async ({ page }) => {
    await openPage(page, 'spn-other-fields')

    const ids = await fieldIds(page)
    const plain = page.locator(`#nf-field-${ids.phone_3}`)
    const foreign = page.locator('.spn-foreign-tel')

    await plain.pressSequentially('ext. 123 abc')
    await foreign.pressSequentially('abc-123')

    await expect(plain).toHaveValue('ext. 123 abc')
    await expect(foreign).toHaveValue('abc-123')
  })

  test('all the fields submit their values', async ({ page }) => {
    await openPage(page, 'spn-other-fields')

    const ids = await fieldIds(page)
    const input = key => page.locator(`#nf-field-${ids[key]}`)

    await input('firstname_1').fill('John')
    await input('email_2').fill('john@example.com')
    await input('phone_3').fill('555 0100')
    await input('phone_4').pressSequentially('2015550123')
    await phoneField(page).type(SAMPLES.ua.national)
    await input('textbox_6').pressSequentially('12ab')
    await input('number_7').fill('5')
    await input('listselect_9').selectOption('two')
    await input('textarea_12').fill('Hello')
    await input('textarea_12').blur()

    const { values, response } = await submitForm(page)

    expect(response.errors).toEqual([])
    expect(values[ids.firstname_1]).toBe('John')
    expect(values[ids.email_2]).toBe('john@example.com')
    expect(values[ids.phone_3]).toBe('555 0100')
    expect(values[ids.phone_4]).toBe('(201) 555-0123')
    expect(values[ids.spn_5]).toBe(SAMPLES.ua.e164)
    expect(values[ids.textbox_6]).toBe('12-ab')
    expect(String(values[ids.number_7])).toBe('5')
    expect(values[ids.listcountry_8]).toBe('UA')
    expect(values[ids.listselect_9]).toBe('two')
    expect(values[ids.textarea_12]).toBe('Hello')
    expect(values[ids.hidden_13]).toBe('hidden-value')
  })

  test('an empty required Smart Phone field stops the form', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-other-fields')

    await submitInvalid(page, submits)
    await expect(phoneField(page).error).toContainText('required')
  })
})

test.describe('display settings of Ninja Forms', () => {
  const fields = forms['spn-display-settings'].fields

  test('every field is initialized and visible', async ({ page }) => {
    const { problems } = await openPage(page, 'spn-display-settings')

    await expect(page.locator('.iti')).toHaveCount(fields.length)

    for (const index of fields.keys()) {
      const field = phoneField(page, index)
      const box = await field.input.boundingBox()

      await expect(field.input).toBeVisible()
      expect(box.width, `width of the field ${index}`).toBeGreaterThan(120)
    }

    expect(problems).toEqual([])
  })

  for (const [index, position] of ['left', 'right', 'below', 'hidden'].entries()) {
    test(`label position "${position}" is applied`, async ({ page }) => {
      await openPage(page, 'spn-display-settings')

      await expect(phoneField(page, index).container).toHaveClass(new RegExp(`label-${position}`))
    })
  }

  test('help and description texts are shown', async ({ page }) => {
    await openPage(page, 'spn-display-settings')

    const field = phoneField(page, 4)

    await expect(field.container.locator('.nf-field-description')).toContainText('Description of the field.')
    await expect(field.container.locator('.nf-help')).toBeAttached()
  })

  test('the container CSS class is added', async ({ page }) => {
    await openPage(page, 'spn-display-settings')

    await expect(phoneField(page, 5).container).toHaveClass(/spn-test-container/)
  })

  test('the element CSS class is added', async ({ page }) => {
    test.fail(true, 'The "Element" CSS class is ignored: the field template does not render the classes of the element.')

    await openPage(page, 'spn-display-settings')

    await expect(phoneField(page, 5).input).toHaveClass(/spn-test-element/)
  })

  test('the disabled input is disabled', async ({ page }) => {
    test.fail(true, '"Disable Input" is ignored: the field template does not render the "disabled" attribute.')

    await openPage(page, 'spn-display-settings')

    await expect(phoneField(page, 7).input).toBeDisabled()
  })

  test('the separate dial code gets its room with the label on the left', async ({ page }) => {
    await openPage(page, 'spn-display-settings')

    const field = phoneField(page, 8)

    await expect(field.dialCode).toHaveText('+1')
    expect(await inputPadding(field)).toBeGreaterThan(await inputPadding(phoneField(page, 0)))
  })
})

test.describe('conflicting settings', () => {
  const withoutUs = ALL_COUNTRIES.filter(code => !['us', 'ca'].includes(code))

  /**
   * What every field of the form must do. `country` is the country selected
   * at first (null: any of `allowed`), `first` is the first country of the list.
   */
  const cases = [
    { name: 'default country is excluded', allowed: withoutUs, country: null, bug: 'The field is dead when "Default Country" is one of the "Exclude Countries".' },
    { name: 'default country is not in the only countries', allowed: ['ua', 'pl'], country: null, bug: 'The field is dead when "Default Country" is not one of the "Only Countries".' },
    { name: 'preferred country is excluded', allowed: ALL_COUNTRIES.filter(code => code !== 'us'), country: 'ua', first: 'ua' },
    { name: 'preferred country is not in the only countries', allowed: ['ua', 'pl'], country: 'ua', first: 'ua' },
    // Nothing is left to choose from: the field must at least stay usable.
    { name: 'all the only countries are excluded', allowed: null, country: 'ua' },
    { name: '"All" together with single countries', allowed: ALL_COUNTRIES, country: 'ua' },
    { name: '"European" together with the US', allowed: [...EUROPEAN_COUNTRIES, 'us'], country: 'us' },
    { name: 'no dropdown and the default country is excluded', allowed: null, country: null, noDropdown: true, bug: 'The field is dead when "Default Country" is one of the "Exclude Countries".' },
    { name: 'default value of another country', allowed: ALL_COUNTRIES, country: 'ua', value: SAMPLES.ua.e164, bug: 'Ninja Forms removes the leading "+" of the "Default Value", so the number loses its country.' },
    { name: 'default value of a country that is not allowed', allowed: ['pl', 'de'], country: 'pl' },
    { name: 'countries saved as a string', allowed: ['ua', 'pl'], country: 'ua', first: 'pl' }
  ]

  for (const [index, item] of cases.entries()) {
    test(`field stays usable: ${item.name}`, async ({ page }) => {
      test.fail(Boolean(item.bug), item.bug)

      await openPage(page, 'spn-conflicts')

      const field = phoneField(page, index)

      await expect(field.container.locator('.iti')).toBeVisible()

      if (item.country) {
        await expect.poll(() => field.country()).toBe(item.country)
      } else {
        await expect.poll(() => field.country()).not.toBeNull()
      }

      if (item.allowed) {
        const countries = await field.countries()

        expect([...countries].sort()).toEqual([...item.allowed].sort())
        expect(item.allowed).toContain(await field.country())

        if (item.first) {
          expect(countries[0]).toBe(item.first)
        }
      }

      if (item.value) {
        expect(await hiddenValue(field)).toBe(item.value)
        return
      }

      // The field takes a number of the selected country and builds the value to submit.
      const country = await field.country()
      const sample = SAMPLES[country] ?? SAMPLES.ua

      if (!SAMPLES[country] && !item.noDropdown) {
        await field.selectCountry('ua')
      }

      await field.type(sample.national)

      await expect.poll(() => hiddenValue(field)).toBe(sample.e164)
    })
  }

  test('the page has no errors', async ({ page }) => {
    test.fail(true, 'A default country that is not allowed breaks the initialization of the field.')

    const { problems } = await openPage(page, 'spn-conflicts')

    await expect(page.locator('.iti')).toHaveCount(cases.length)
    expect(problems).toEqual([])
  })
})

test.describe('form that stays after the submission', () => {
  test('works for the second submission', async ({ page }) => {
    const { problems } = await openPage(page, 'spn-resubmit')
    const field = phoneField(page)
    const name = page.locator('.textbox-container input').first()

    await name.fill('John')
    await field.type(SAMPLES.ua.national)

    const first = await submitForm(page)

    expect(first.values[await field.id()]).toBe(SAMPLES.ua.e164)
    await expect(page.locator('.nf-response-msg')).toContainText('Submitted')

    // The form is rendered again: one initialized field, the same country.
    await expect(page.locator('.iti')).toHaveCount(1)
    await expect(field.dialCode).toHaveText('+380')

    await name.fill('Jane')
    await field.selectCountry('pl')
    await field.type(SAMPLES.pl.national)

    const second = await submitForm(page)

    expect(second.response.errors).toEqual([])
    expect(second.values[await field.id()]).toBe(SAMPLES.pl.e164)
    expect(problems).toEqual([])
  })
})

test.describe('form that is cleared after the submission', () => {
  test('is empty and works again', async ({ page }) => {
    const { problems, submits } = await openPage(page, 'spn-clear')
    const field = phoneField(page)

    await field.type(SAMPLES.ua.national)

    const first = await submitForm(page)

    expect(first.values[await field.id()]).toBe(SAMPLES.ua.e164)
    await expect(page.locator('.nf-response-msg')).toContainText('Submitted')

    await expect(field.input).toHaveValue('')
    await expect(page.locator('.iti')).toHaveCount(1)
    await expect.poll(() => field.country()).toBe('ua')

    // The old number must not be submitted again.
    await submitInvalid(page, submits)
    await expect(field.error).toContainText('required')

    await field.type(SAMPLES.ua.national.replace('050', '067'))

    const second = await submitForm(page)

    expect(second.values[await field.id()]).toBe(SAMPLES.ua.e164.replace('+38050', '+38067'))
    expect(problems).toEqual([])
  })
})

test.describe('IP lookup', () => {
  test('sets the country only in the fields with the lookup', async ({ page }) => {
    test.fail(true, 'The IP lookup runs only when the first Smart Phone field of the form has it, and its result goes to the first phone field of the page.')

    const { problems, lookups } = await openPage(page, 'spn-ip-lookup', { ipCountry: 'pl' })

    await expect.poll(() => phoneField(page, 1).country()).toBe('pl')
    await expect.poll(() => phoneField(page, 2).country()).toBe('pl')
    await expect.poll(() => phoneField(page, 0).country()).toBe('de')
    expect(lookups.some(query => query.includes('token=test-token'))).toBe(true)
    expect(problems).toEqual([])
  })

  test('keeps the default country when the lookup fails', async ({ page }) => {
    const slug = Object.keys(forms).find(key => {
      const settings = forms[key].fields[0]

      return forms[key].group === 'matrix' && settings.allow_ip_lookup && settings.only_countries === 'all' && !settings.exclude_countries
    })
    const settings = forms[slug].fields[0]

    test.fail(true, 'A failed IP lookup throws "Invalid country code" instead of keeping the default country.')

    const { problems, lookups } = await openPage(page, slug, { ipCountry: null })
    const field = phoneField(page)

    await expect.poll(() => lookups.length).toBeGreaterThan(0)
    await expect.poll(() => field.country()).toBe(settings.default_country)
    // The browser itself reports the blocked request: it is not our error.
    expect(problems.filter(problem => !problem.includes('Failed to load resource'))).toEqual([])
  })
})

test.describe('several forms and hidden containers', () => {
  test('all the forms are initialized', async ({ page }) => {
    const { problems } = await openPage(page, 'spn-hidden-containers')

    await expect(page.locator('.nf-form-cont')).toHaveCount(3)
    await expect(page.locator('.iti')).toHaveCount(3)
    await expect(page.locator('.spn-test-visible .phone-container:not(.spn-container) .iti')).toHaveCount(0)
    expect(problems).toEqual([])
  })

  test('a field in a collapsed block works after the block is opened', async ({ page }) => {
    await openPage(page, 'spn-hidden-containers')

    const block = page.locator('.spn-test-details')
    const field = phoneField(block)

    await expect(field.input).toBeHidden()
    await block.locator('summary').click()
    await expect(field.input).toBeVisible()
    await expect(field.dialCode).toHaveText('+380')

    // The dial code was measured while the block was hidden.
    expect(await inputPadding(field)).toBeGreaterThan(await inputPadding(phoneField(page.locator('.spn-test-visible'))))

    await field.type(SAMPLES.ua.national)

    const { values, response } = await submitForm(page, block)

    expect(response.errors).toEqual([])
    expect(Object.keys(values)).toHaveLength(2)
    expect(values[await field.id()]).toBe(SAMPLES.ua.e164)
  })

  test('a field in a hidden block works after the block is shown', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-hidden-containers')
    const block = page.locator('.spn-test-hidden')
    const field = phoneField(block)

    await expect(field.input).toBeHidden()
    await page.locator('.spn-test-toggle').click()
    await expect(field.input).toBeVisible()
    await expect.poll(() => field.country()).toBe('pl')

    await submitInvalid(page, submits, block)
    await expect(field.error).toContainText('required')
    await expect(page.locator('.spn-test-visible .nf-error-msg')).toHaveCount(0)

    await field.type(SAMPLES.pl.national)

    const { values } = await submitForm(page, block)

    expect(values[await field.id()]).toBe(SAMPLES.pl.e164)
  })

  test('the forms of the page submit independently', async ({ page }) => {
    await openPage(page, 'spn-hidden-containers')

    const block = page.locator('.spn-test-visible')
    const field = phoneField(block)

    await block.locator('.phone-container:not(.spn-container) input').fill('555 0100')
    await field.type(SAMPLES.de.national)

    const { values, response } = await submitForm(page, block)

    expect(response.errors).toEqual([])
    expect(Object.values(values)).toContain('555 0100')
    expect(values[await field.id()]).toBe(SAMPLES.de.e164)
    // The other forms are still on the page and untouched.
    await expect(page.locator('.spn-test-details .nf-form-cont .iti')).toHaveCount(1)
  })
})
