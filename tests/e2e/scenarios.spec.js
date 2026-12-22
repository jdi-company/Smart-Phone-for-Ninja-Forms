'use strict'

/**
 * Scenarios: what a combination of settings can't express. Other field types
 * next to ours, several fields and forms on one page, hidden containers,
 * conflicting settings, the IP lookup, a form that stays after the submission.
 */

const { test, expect } = require('@playwright/test')
const { forms } = require('../../dev/matrix.js')
const { translation } = require('../../dev/po.js')
const {
  ALL_COUNTRIES,
  EUROPEAN_COUNTRIES,
  SAMPLES,
  isSubmit,
  openPage,
  phoneField,
  submitForm,
  submitInvalid,
  utilsLoaded,
  withUtils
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
 * How many pixels of the separate dial code the typed number covers
 * (zero or less: the number starts after the dial code).
 *
 * @param {import('./helpers.js').PhoneField} field
 * @returns {Promise<number>}
 */
async function dialCodeOverlap (field) {
  const input = await field.input.boundingBox()
  const dialCode = await field.dialCode.boundingBox()
  const padding = await field.input.evaluate(element => parseFloat(window.getComputedStyle(element).paddingLeft))

  return Math.round(dialCode.x + dialCode.width - (input.x + padding))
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

test.describe('script that is loaded late', () => {
  test('picks up the fields that are already rendered', async ({ page }) => {
    // What an optimization plugin does when it delays the scripts.
    let script

    await page.route(/smart-phone-addon-for-ninja-forms\/dist\/public\.js/, route => {
      script = route.request().url()

      return route.abort()
    })

    await page.goto('/spn-default/')

    const field = phoneField(page)

    await expect(field.input).toBeVisible()
    await expect(page.locator('.iti')).toHaveCount(0)

    await page.unroute(/smart-phone-addon-for-ninja-forms\/dist\/public\.js/)
    await page.addScriptTag({ url: script })

    await expect(field.container.locator('.iti')).toBeVisible()
    await expect.poll(() => field.country()).toBe('gb')

    await page.locator('.textbox-container input').first().fill('John')
    await field.type(SAMPLES.gb.national)

    const { values } = await submitForm(page)

    expect(values[await field.id()]).toBe(SAMPLES.gb.e164)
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

    await expect(phoneField(page, 1).error).toHaveText('The number is too short')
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
    // The mask of Ninja Forms places the caret itself, a moment after the
    // focus and after every key: typed too early or too fast, the digits get mixed.
    await input('phone_4').focus()
    await page.waitForTimeout(200)
    await input('phone_4').pressSequentially('2015550123', { delay: 40 })
    await phoneField(page).type(SAMPLES.ua.national)
    // The same mask script as in the phone field above.
    await input('textbox_6').focus()
    await page.waitForTimeout(200)
    await input('textbox_6').pressSequentially('12ab', { delay: 40 })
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
    await openPage(page, 'spn-display-settings')

    await expect(phoneField(page, 5).input).toHaveClass(/spn-test-element/)
  })

  test('the key of the IP lookup is not printed while the lookup is off', async ({ page }) => {
    await openPage(page, 'spn-display-settings')

    const input = phoneField(page, 10).input

    await expect(input).toBeVisible()
    await expect(input).not.toHaveAttribute('data-ip-lookup-api-key')
    await expect(input).not.toHaveAttribute('data-allow-ip-lookup')
    await expect(input).not.toHaveAttribute('data-separate-dial-code')
  })

  test('a setting with quotes in it stays inside its attribute', async ({ page }) => {
    const { problems } = await openPage(page, 'spn-display-settings')
    const field = phoneField(page, 9)

    await expect(field.container.locator('.iti')).toBeAttached()
    await expect(field.input).not.toHaveAttribute('data-injected')
    // A text is kept as it is, a key loses what a key can't have.
    await expect(field.input).toHaveAttribute('data-ip-lookup-api-key', 'key" data-injected="1')
    await expect(field.input).toHaveAttribute('data-validation-type', /^[\w-]*$/)
    expect(problems).toEqual([])
  })

  test('the disabled input is disabled', async ({ page }) => {
    await openPage(page, 'spn-display-settings')

    await expect(phoneField(page, 7).input).toBeDisabled()
  })

  test('the number does not cover the separate dial code', async ({ page }) => {
    await openPage(page, 'spn-display-settings')

    const field = phoneField(page, 8)

    await expect(field.dialCode).toHaveText('+1')
    // The styles of the form can arrive after the field is initialized.
    await expect.poll(() => dialCodeOverlap(field)).toBeLessThanOrEqual(0)
  })
})

test.describe('conflicting settings', () => {
  const withoutUs = ALL_COUNTRIES.filter(code => !['us', 'ca'].includes(code))

  /**
   * What every field of the form must do. `country` is the country selected
   * at first (null: any of `allowed`), `first` is the first country of the list.
   */
  const cases = [
    // No good guess among all the other countries: nothing is selected.
    { name: 'default country is excluded', allowed: withoutUs, country: null },
    { name: 'default country is not in the only countries', allowed: ['ua', 'pl'], country: 'ua' },
    { name: 'preferred country is excluded', allowed: ALL_COUNTRIES.filter(code => code !== 'us'), country: 'ua', first: 'ua' },
    { name: 'preferred country is not in the only countries', allowed: ['ua', 'pl'], country: 'ua', first: 'ua' },
    // Nothing is left to choose from: the exclusion is ignored.
    { name: 'all the only countries are excluded', allowed: ['ua', 'pl'], country: 'ua' },
    { name: '"All" together with single countries', allowed: ALL_COUNTRIES, country: 'ua' },
    { name: '"European" together with the US', allowed: [...EUROPEAN_COUNTRIES, 'us'], country: 'us' },
    // Nothing is selected and nothing can be: an international number still works.
    { name: 'no dropdown and the default country is excluded', allowed: null, country: null },
    { name: 'default value of another country', allowed: ALL_COUNTRIES, country: 'ua', value: SAMPLES.ua.e164 },
    // The number belongs to none of the allowed countries: none is selected,
    // the visitor picks one or types another number.
    { name: 'default value of a country that is not allowed', allowed: ['pl', 'de'], country: null, pick: 'pl' },
    { name: 'countries saved as a string', allowed: ['ua', 'pl'], country: 'ua', first: 'pl' }
  ]

  for (const [index, item] of cases.entries()) {
    test(`field stays usable: ${item.name}`, async ({ page }) => {
      await openPage(page, 'spn-conflicts')

      const field = phoneField(page, index)

      await expect(field.container.locator('.iti')).toBeVisible()
      await expect.poll(() => field.country()).toBe(item.country)

      if (item.allowed) {
        const countries = await field.countries()

        expect([...countries].sort()).toEqual([...item.allowed].sort())

        if (item.first) {
          expect(countries[0]).toBe(item.first)
        }
      }

      if (item.value) {
        expect(await hiddenValue(field)).toBe(item.value)
        return
      }

      if (item.country) {
        await field.type(SAMPLES[item.country].national)
        await expect.poll(() => hiddenValue(field)).toBe(SAMPLES[item.country].e164)
        return
      }

      if (item.pick) {
        await field.selectCountry(item.pick)
        await field.type(SAMPLES[item.pick].national)
        await expect.poll(() => hiddenValue(field)).toBe(SAMPLES[item.pick].e164)
        return
      }

      // Without a country an international number sets it.
      await field.type(SAMPLES.ua.e164)
      await expect.poll(() => field.country()).toBe('ua')
      await expect.poll(() => hiddenValue(field)).toBe(SAMPLES.ua.e164)
    })
  }

  test('the page has no errors', async ({ page }) => {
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
    const { problems, lookups } = await openPage(page, 'spn-ip-lookup', { ipCountry: 'pl' })

    await expect.poll(() => phoneField(page, 1).country()).toBe('pl')
    await expect.poll(() => phoneField(page, 2).country()).toBe('pl')
    await expect.poll(() => phoneField(page, 0).country()).toBe('de')
    // One request for the fields without an API key and one for the field with it.
    expect([...lookups].sort()).toEqual(['', '?token=test-token'])
    expect(problems).toEqual([])
  })

  test('does not override the country the visitor has selected', async ({ page }) => {
    await openPage(page, 'spn-ip-lookup', { ipCountry: 'pl', ipDelay: 1500 })

    const chosen = phoneField(page, 1)
    const untouched = phoneField(page, 2)

    await chosen.selectCountry('fr')

    // The lookup comes back: only the field the visitor did not touch follows it.
    await expect.poll(() => untouched.country()).toBe('pl')
    expect(await chosen.country()).toBe('fr')
  })

  test('keeps the default country when the lookup fails', async ({ page }) => {
    const slug = Object.keys(forms).find(key => {
      const settings = forms[key].fields[0]

      return forms[key].group === 'matrix' && settings.allow_ip_lookup && settings.only_countries === 'all' && !settings.exclude_countries
    })
    const settings = forms[slug].fields[0]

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
    await expect.poll(() => dialCodeOverlap(field)).toBeLessThanOrEqual(0)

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

test.describe('library that fails to start', () => {
  test('leaves a regular phone input that still can be submitted', async ({ page }) => {
    // The first thing the library does with the input is this class.
    await page.addInitScript(() => {
      const add = DOMTokenList.prototype.add

      DOMTokenList.prototype.add = function (...tokens) {
        if (tokens.includes('iti__tel-input')) {
          throw new Error('The library is broken')
        }

        return add.apply(this, tokens)
      }
    })

    const { problems } = await openPage(page, 'spn-default')
    const field = phoneField(page)

    await expect(field.input).toBeVisible()
    await expect(page.locator('.iti')).toHaveCount(0)

    await page.locator('.textbox-container input').first().fill('John')
    await field.type(SAMPLES.gb.e164)

    const { values } = await submitForm(page)

    expect(values[await field.id()]).toBe(SAMPLES.gb.e164)
    expect(problems.length).toBeGreaterThan(0)
    expect(problems.every(problem => problem.includes('failed to initialize the phone field'))).toBe(true)
  })
})

test.describe('phone utilities (formatting and validation)', () => {
  const UTILS = /smart-phone-addon-for-ninja-forms\/dist\/utils\.js/

  test('are loaded only when a field comes into view', async ({ page }) => {
    const requests = []

    page.on('request', request => {
      if (UTILS.test(request.url())) {
        requests.push(request.url())
      }
    })

    // The field is far below the visible part of the page.
    await page.setViewportSize({ width: 1280, height: 300 })
    await openPage(page, 'spn-default')
    await page.waitForLoadState('load')

    const field = phoneField(page)

    await expect(field.container.locator('.iti')).toBeAttached()
    await page.waitForTimeout(700)
    expect(requests).toEqual([])
    await expect(field.input).not.toHaveAttribute('placeholder', /\d/)

    await field.input.scrollIntoViewIfNeeded()
    await expect.poll(() => requests.length).toBe(1)
    // An example number of the country is the placeholder.
    await expect(field.input).toHaveAttribute('placeholder', /\d/)

    await page.locator('.textbox-container input').first().fill('John')
    await field.type(SAMPLES.gb.national)

    const { values } = await submitForm(page)

    expect(values[await field.id()]).toBe(SAMPLES.gb.e164)
    expect(requests.length).toBe(1)
  })

  test('a form submitted before they arrive sends the number as it is typed', async ({ page }) => {
    await page.route(UTILS, async route => {
      await new Promise(resolve => setTimeout(resolve, 4000))
      await route.continue()
    })

    const { problems } = await openPage(page, 'spn-default')
    const field = phoneField(page)

    await page.locator('.textbox-container input').first().fill('John')
    await field.type(SAMPLES.gb.national)

    const { values, response } = await submitForm(page)

    expect(values[await field.id()]).toBe(SAMPLES.gb.national)
    expect(response.errors ?? []).toEqual([])
    expect(problems).toEqual([])
  })

  test('a number typed before they arrive stays as it was typed', async ({ page }) => {
    let release
    const held = new Promise(resolve => { release = resolve })

    await page.route(UTILS, async route => {
      await held
      await route.continue()
    })

    // The dial code is next to the input, the number is saved as its digits.
    await openPage(page, 'spn-matrix-10')

    const field = phoneField(page)

    await expect(field.dialCode).toHaveText('+380')
    await field.type(SAMPLES.ua.national)

    // The visitor has left the field when the utilities arrive. The library
    // then formats the number as an international one without the shown dial
    // code, "50 123 4567": the national prefix must not be lost with it.
    const loaded = page.waitForResponse(UTILS)

    release()
    await (await loaded).finished()
    await expect.poll(async () => (await field.input.inputValue()).replace(/\D/g, '')).toBe(SAMPLES.ua.national)
    // Formatted as the number is while it is typed with the utilities.
    await expect(field.input).toHaveValue(/\d \d/)

    const { values, response } = await submitForm(page)

    expect(values[await field.id()]).toBe(SAMPLES.ua.national)
    expect(response.errors ?? []).toEqual([])
  })

  test('a separate dial code is still submitted without them', async ({ page }) => {
    await page.route(UTILS, route => route.abort())
    await openPage(page, 'spn-display-settings')

    // This field shows the dial code of the US next to the input.
    const field = phoneField(page, 8)

    await expect(field.dialCode).toHaveText('+1')
    await field.type(SAMPLES.us.national)

    const { values } = await submitForm(page)

    expect(values[await field.id()]).toBe(SAMPLES.us.e164)
  })

  test('the address of the plugin files comes from WordPress', async ({ page }) => {
    await openPage(page, 'spn-default')

    const url = await page.evaluate(() => window.nfSpnAddonDistUrl)

    expect(url).toMatch(/\/smart-phone-addon-for-ninja-forms\/dist\/$/)
  })

  test('a field works as a plain input with countries when they fail to load', async ({ page }) => {
    await page.route(UTILS, route => route.abort())

    const { problems } = await openPage(page, 'spn-default')
    const field = phoneField(page)

    await expect.poll(() => field.country()).toBe('gb')
    await page.locator('.textbox-container input').first().fill('John')
    await field.type(SAMPLES.gb.national)

    const { values } = await submitForm(page)

    expect(values[await field.id()]).toBe(SAMPLES.gb.national)
    // The failed request and our warning about it, nothing else.
    expect(problems.filter(problem => !/utilities|Failed to load resource|ChunkLoadError|Loading chunk/.test(problem))).toEqual([])
    expect(problems.some(problem => problem.includes('failed to load the phone number utilities'))).toBe(true)
  })
})

test.describe('validation on the server', () => {
  const ERROR = { slug: 'spn-field-error', message: 'Invalid number' }

  /**
   * The body of a submit request with another value of a field.
   *
   * @param {string} body  Body of a request Ninja Forms has sent.
   * @param {string} id    ID of the field.
   * @param {*}      value The value to send.
   * @returns {string}
   */
  function withValue (body, id, value) {
    const params = new URLSearchParams(body)
    const data = JSON.parse(params.get('formData'))

    data.fields[id].value = value
    params.set('formData', JSON.stringify(data))

    return params.toString()
  }

  test('a value that is not a phone number comes back as the error of the field', async ({ page }) => {
    const { problems } = await openPage(page, 'spn-default')
    const field = phoneField(page)
    const id = await field.id()

    await page.locator('.textbox-container input').first().fill('John')
    await field.type(SAMPLES.gb.national)

    // The browser has checked the number: change it on the way to the server.
    await page.route(/admin-ajax\.php/, route => {
      const request = route.request()

      return isSubmit(request) ? route.continue({ postData: withValue(request.postData(), id, 'call me <b>later</b>') }) : route.continue()
    })

    const rejected = await submitForm(page)

    expect(rejected.response.errors.fields[id]).toEqual(ERROR)
    await expect(field.error).toHaveText(ERROR.message)

    // The form is still there and can be submitted.
    await page.unroute(/admin-ajax\.php/)

    const accepted = await submitForm(page)

    expect(accepted.response.errors).toEqual([])
    expect(accepted.values[id]).toBe(SAMPLES.gb.e164)
    expect(problems).toEqual([])
  })

  test('accepts what the field can submit and nothing else', async ({ page }) => {
    // The fields of this form are not required.
    const { submits } = await openPage(page, 'spn-several-fields')
    const id = await phoneField(page).id()

    await phoneField(page).type(SAMPLES.ua.national)
    await submitForm(page)

    const send = async value => {
      const response = await page.request.post('/wp-admin/admin-ajax.php', {
        headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        data: withValue(submits[0], id, value)
      })

      return (await response.json()).errors?.fields?.[id] ?? null
    }

    const accepted = [
      // An empty field that is not required.
      '',
      '   ',
      SAMPLES.ua.e164,
      // "Exclude country code from the submission".
      SAMPLES.ua.national,
      '501234567',
      // Typed by the visitor when the phone library did not load.
      '050 123-45-67',
      '+1 (201) 555-0123',
      '٠٥٠١٢٣٤٥٦٧',
      // The shortest numbers: Saint Helena.
      '+29022158',
      '22158',
      // A number sent as a JSON number.
      380501234567
    ]
    const rejected = [
      'call me',
      SAMPLES.ua.e164 + ' <script>alert(1)</script>',
      '+',
      '---',
      '+12',
      '123',
      '+1234567890123456',
      '050+1234567',
      ['+380501234567'],
      { number: '+380501234567' }
    ]

    for (const value of accepted) {
      expect(await send(value), `accepted: ${JSON.stringify(value)}`).toBeNull()
    }

    for (const value of rejected) {
      expect(await send(value), `rejected: ${JSON.stringify(value)}`).toEqual(ERROR)
    }
  })

  test('a number of a country the field does not accept is refused by the server too', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-server-countries')
    /** The fields of the form, by their order in dev/matrix.js. */
    const FIELDS = { excluded: 0, only: 1, european: 2, legacy: 3 }
    const ids = []

    for (const index of Object.values(FIELDS)) {
      ids.push(await phoneField(page, index).id())
    }

    await phoneField(page, FIELDS.excluded).type('+18765550123')
    await submitForm(page)

    const send = async (index, value) => {
      const response = await page.request.post('/wp-admin/admin-ajax.php', {
        headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8' },
        data: withValue(submits[0], ids[index], value)
      })

      return (await response.json()).errors?.fields?.[ids[index]]?.message ?? null
    }
    const refusal = country => `Numbers of this country are not accepted: ${country}`

    const cases = [
      // "Exclude Countries": the US and Germany.
      [FIELDS.excluded, SAMPLES.de.e164, refusal('Germany (Deutschland)')],
      [FIELDS.excluded, '+49 1512 3456789', refusal('Germany (Deutschland)')],
      [FIELDS.excluded, '+۴۹۱۵۱۲۳۴۵۶۷۸۹', refusal('Germany (Deutschland)')],
      [FIELDS.excluded, SAMPLES.us.e164, refusal('United States')],
      [FIELDS.excluded, '+1 (201) 555-0123', refusal('United States')],
      // Manitoba, Jamaica, a toll-free number of the whole plan.
      [FIELDS.excluded, '+12045550123', null],
      [FIELDS.excluded, '+18765550123', null],
      [FIELDS.excluded, '+18005550123', null],
      [FIELDS.excluded, SAMPLES.ua.e164, null],
      // Without the country code the country is not known.
      [FIELDS.excluded, SAMPLES.us.national, null],
      [FIELDS.excluded, '4915123456789', null],
      // "Only Countries": the US. The texts of the form.
      [FIELDS.only, SAMPLES.ua.e164, 'Not from Ukraine (Україна) &lt;b&gt;please&lt;/b&gt;'],
      [FIELDS.only, SAMPLES.us.e164, null],
      // A country that shares the country code is not refused, as before 2.0.0.
      [FIELDS.only, '+12045550123', null],
      // "European countries" without Poland.
      [FIELDS.european, SAMPLES.de.e164, null],
      [FIELDS.european, SAMPLES.pl.e164, refusal('Poland (Polska)')],
      [FIELDS.european, SAMPLES.us.e164, refusal('United States')],
      // Saved by 1.4.0: the countries are a text.
      [FIELDS.legacy, SAMPLES.pl.e164, null],
      [FIELDS.legacy, SAMPLES.de.e164, refusal('Germany (Deutschland)')]
    ]

    for (const [index, value, message] of cases) {
      expect(await send(index, value), `field ${index}: ${value}`).toBe(message)
    }
  })
})

test.describe('when the visitor leaves the field', () => {
  /** The fields of the "spn-options" form, by their order in dev/matrix.js. */
  const FIELDS = { errors: 0, notStrict: 6 }
  const UTILS = /smart-phone-addon-for-ninja-forms\/dist\/utils\.js/

  /** Type into the field and stay in it. */
  const typeAndStay = (field, number) => field.type(number, { leave: false })

  test('the error of the number is shown without submitting the form', async ({ page }) => {
    const { submits, problems } = await openPage(page, 'spn-options')
    const field = phoneField(page, FIELDS.notStrict)
    const custom = phoneField(page, FIELDS.errors)

    await field.type('12')
    await expect(field.error).toHaveText('The number is too short')

    // Without "Strict Mode" more digits than a number has can be typed.
    await field.type(SAMPLES.ua.national + '1234')
    await expect(field.error).toHaveText('The number is too long')

    // The texts of the form: a number that does not exist, an excluded country.
    await custom.type(SAMPLES.ua.possibleNational)
    await expect(custom.error).toHaveText('Such a number does not exist')
    await custom.type(SAMPLES.de.e164)
    await expect(custom.error).toHaveText('We call only <b>some</b> countries')

    await field.type(SAMPLES.ua.national)
    await expect(field.error).toHaveCount(0)

    expect(submits).toEqual([])
    expect(problems).toEqual([])
  })

  test('there is no error while the number is typed, and it goes when the number is right', async ({ page }) => {
    await openPage(page, 'spn-options')

    const field = phoneField(page, FIELDS.notStrict)

    await typeAndStay(field, '0501')
    await utilsLoaded(page)
    await expect(field.input).toBeFocused()
    await expect(field.error).toHaveCount(0)

    await field.input.blur()
    await expect(field.error).toHaveText('The number is too short')

    // The visitor comes back and types the rest: the error stays until the number is right.
    await field.input.click()
    await field.input.press('End')
    await field.input.pressSequentially('234')
    await expect(field.error).toHaveText('The number is too short')
    await field.input.pressSequentially('567')
    await expect(field.input).toBeFocused()
    await expect(field.error).toHaveCount(0)
  })

  test('an empty field that is not required has no error', async ({ page }) => {
    await openPage(page, 'spn-options')

    const field = phoneField(page, FIELDS.notStrict)

    await field.input.click()
    await utilsLoaded(page)
    await field.input.blur()
    await field.type('12')
    await expect(field.error).toHaveCount(1)
    await field.type('')
    await expect(field.error).toHaveCount(0)
  })

  test('the list of countries is a part of the field', async ({ page }) => {
    await openPage(page, 'spn-options')

    const field = phoneField(page, FIELDS.notStrict)
    const list = field.container.locator('.iti__country-list')

    await typeAndStay(field, '0501')
    await utilsLoaded(page)

    // From the input to the list and back with a country: the field is not left.
    await field.selected.click()
    await expect(list).toBeVisible()
    await expect(field.error).toHaveCount(0)
    await field.container.locator('.iti__country[data-iso2="pl"]').click()
    await expect(field.input).toBeFocused()
    await expect(field.error).toHaveCount(0)

    // The list is closed by a click out of the field: the field is left.
    await field.selected.click()
    await expect(list).toBeVisible()
    await page.locator('body').click({ position: { x: 2, y: 2 } })
    await expect(list).toBeHidden()
    await expect(field.error).toHaveText('The number is too short')
  })

  test('a press on the flag of a field without the list of countries leaves the input', async ({ page }) => {
    // The dial code is shown next to the input, the list is off.
    await openPage(page, 'spn-matrix-10')

    const field = phoneField(page)

    await typeAndStay(field, '12')
    await utilsLoaded(page)
    await expect(field.error).toHaveCount(0)
    await field.selected.click({ force: true })
    await expect(field.input).not.toBeFocused()
    await expect(field.error).toHaveText('The number is too short')
  })

  test('a number typed before the phone utilities arrive is checked when they do', async ({ page }) => {
    let release
    const held = new Promise(resolve => { release = resolve })

    await page.route(UTILS, async route => {
      await held
      await route.continue()
    })
    await openPage(page, 'spn-options')

    const field = phoneField(page, FIELDS.notStrict)
    const other = phoneField(page, FIELDS.errors)

    await field.type('12')
    // The visitor is already in another field, with nothing wrong so far.
    await typeAndStay(other, '12')
    await expect(field.error).toHaveCount(0)

    release()
    await expect(field.error).toHaveText('The number is too short')
    await expect(other.input).toBeFocused()
    await expect(other.error).toHaveCount(0)
  })

  test('the button pressed right from the field is still clicked', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-options')
    const field = phoneField(page, FIELDS.notStrict)

    await typeAndStay(field, '12')
    await utilsLoaded(page)
    // The error moves the button down: it appears when the button is released.
    await page.locator('.submit-container .nf-element').hover()
    await page.mouse.down()
    await expect(field.input).not.toBeFocused()
    await page.waitForTimeout(300)
    await expect(field.error).toHaveCount(0)
    await page.mouse.up()
    await expect(field.error).toHaveText('The number is too short')
    await expect(page.locator('.nf-form-errors .nf-error-msg')).toBeVisible()
    expect(submits).toEqual([])
  })
})

test.describe('fields saved by 1.4.0', () => {
  test('"Preferred Countries" are at the top of the list, in their order', async ({ page }) => {
    const { problems } = await openPage(page, 'spn-legacy')

    expect((await phoneField(page, 0).countries()).slice(0, 2)).toEqual(['pl', 'de'])
    expect(problems).toEqual([])
  })

  test('"Exclude country code from the submission" still submits the digits as they were typed', async ({ page }) => {
    await openPage(page, 'spn-legacy')

    await phoneField(page, 1).type(SAMPLES.ua.national)
    await phoneField(page, 2).type(SAMPLES.ua.national)

    const { values, response } = await submitForm(page)

    expect(response.errors).toEqual([])
    expect(values[await phoneField(page, 1).id()]).toBe(SAMPLES.ua.national)
    expect(values[await phoneField(page, 2).id()]).toBe(SAMPLES.ua.e164)
  })

  test('work as before: strict typing, an example number, the general kinds of numbers', async ({ page }) => {
    await openPage(page, 'spn-legacy')

    const field = phoneField(page, 2)

    // The example is there when the field has been in view.
    await field.input.scrollIntoViewIfNeeded()
    await expect(field.input).toHaveAttribute('placeholder', /\d{3}/)
    await expect(field.input).toHaveAttribute('data-number-types', 'mobile,fixed_line')
    await field.type('5x0y1')
    await expect(field.input).toHaveValue(/^[\d ()+-]+$/)
  })
})

test.describe('options added in 2.0.0', () => {
  /** The fields of the "spn-options" form, by their order in dev/matrix.js. */
  const FIELDS = { errors: 0, tollFree: 1, anyKind: 2, defaultKinds: 3, international: 4, national: 5, notStrict: 6, noPlaceholder: 7 }
  const US_TOLL_FREE = '8002345678'

  test('the form has its own texts of the errors', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-options')
    const field = phoneField(page, FIELDS.errors)

    await field.type('12')
    await submitInvalid(page, submits)
    // The text is shown as it is written, not as HTML.
    await expect(field.error).toHaveText('Add <b>more</b> digits')
    await expect(field.error.locator('b')).toHaveCount(0)

    // A number of a correct length that does not exist ("precise" validation).
    await field.type(SAMPLES.ua.possibleNational)
    await submitInvalid(page, submits)
    await expect(field.error).toHaveText('Such a number does not exist')
  })

  test('the default texts name what is wrong with the number', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-options')
    const field = phoneField(page, FIELDS.notStrict)

    await field.type('12')
    await submitInvalid(page, submits)
    await expect(field.error).toHaveText('The number is too short')

    // Without "Strict Mode" more digits than a number has can be typed.
    await field.type(SAMPLES.ua.national + '1234')
    await submitInvalid(page, submits)
    await expect(field.error).toHaveText('The number is too long')
  })

  test('the national format keeps the country code of a number of another country', async ({ page }) => {
    /** Submit a number typed into the field of the national format. */
    const submitted = async (number, country) => {
      await openPage(page, 'spn-options')

      const field = phoneField(page, FIELDS.national)

      if (country) {
        await field.selectCountry(country)
      }

      await field.type(number)

      const { values, response } = await submitForm(page)

      // The server accepts both.
      expect(response.errors).toEqual([])

      return values[await field.id()]
    }

    // The default country: Ukraine.
    expect(await submitted(SAMPLES.ua.national)).toBe('050 123 4567')
    expect(await submitted(SAMPLES.pl.national, 'pl')).toBe('+48 512 345 678')
    // Typed with the country code: the library selects the country.
    expect(await submitted(SAMPLES.pl.e164)).toBe('+48 512 345 678')
    // A number the library has no format for.
    expect((await submitted(SAMPLES.pl.possibleNational, 'pl')).replace(/ /g, '')).toBe(SAMPLES.pl.possibleE164)
  })

  test('a number of an excluded country is not accepted, with the text of the form', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-options')
    const field = phoneField(page, FIELDS.errors)

    // Germany is excluded: the number itself is correct.
    await field.type(SAMPLES.de.e164)
    await submitInvalid(page, submits)
    await expect(field.error).toHaveText('We call only <b>some</b> countries')
    await expect(field.error.locator('b')).toHaveCount(0)

    // A number of a country that is not excluded is accepted.
    await field.type(SAMPLES.pl.e164)
    await expect(field.error).toHaveCount(0)
    await expect.poll(() => field.country()).toBe('pl')
  })

  test('a number of a country the field does not offer is not accepted', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-conflicts')
    // "Exclude Countries": the US and Canada, which share "+1" with other countries.
    const excluded = phoneField(page, 0)
    // "Only Countries": Poland and Germany, the default value is Ukrainian.
    const only = phoneField(page, 9)

    await excluded.type(SAMPLES.us.e164)
    await submitInvalid(page, submits)
    await expect(excluded.error).toHaveText('Numbers of this country are not accepted: United States')

    // Manitoba.
    await excluded.type('+12045550123')
    await submitInvalid(page, submits)
    await expect(excluded.error).toHaveText('Numbers of this country are not accepted: Canada')

    // Jamaica has the same country code and is not excluded.
    await excluded.type('+18765550123')
    await submitInvalid(page, submits)
    await expect(excluded.error).toHaveCount(0)
    // The field that was not touched is checked when the form is submitted.
    await expect(only.error).toHaveText('Numbers of this country are not accepted: Ukraine')

    // A national number of the selected country.
    await excluded.selectCountry('jm')
    await excluded.type('8765550123')
    await submitInvalid(page, submits)
    await expect(excluded.error).toHaveCount(0)

    // The area code of New Jersey under the flag of Jamaica: the text names the country.
    await excluded.type(SAMPLES.us.national)
    await submitInvalid(page, submits)
    await expect(excluded.error).toHaveText('Numbers of this country are not accepted: United States')
  })

  test('the text of the error follows the number when only the country is changed', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-options')
    const field = phoneField(page, FIELDS.notStrict)

    await field.type('0501234')
    await submitInvalid(page, submits)
    await expect(field.error).toHaveText('The number is too short')

    // The Falkland Islands have numbers of five digits. The input is not touched.
    await field.selectCountry('fk')
    await expect(field.error).toHaveCount(0)
    await submitInvalid(page, submits)
    await expect(field.error).toHaveText('The number is too long')
  })

  test('"Valid Number Types" decide which kinds of numbers are accepted', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-options')

    // A toll free number is not a mobile or a fixed line one.
    await phoneField(page, FIELDS.defaultKinds).type(US_TOLL_FREE)
    await submitInvalid(page, submits)
    await expect(phoneField(page, FIELDS.defaultKinds).error).toHaveText('Invalid number')
    await phoneField(page, FIELDS.defaultKinds).type('')

    // And the other way round.
    await phoneField(page, FIELDS.tollFree).type(SAMPLES.us.national)
    await submitInvalid(page, submits)
    await expect(phoneField(page, FIELDS.tollFree).error).toHaveText('Invalid number')

    await phoneField(page, FIELDS.tollFree).type(US_TOLL_FREE)
    await phoneField(page, FIELDS.anyKind).type(US_TOLL_FREE)

    const { values, response } = await submitForm(page)

    expect(response.errors).toEqual([])
    expect(values[await phoneField(page, FIELDS.tollFree).id()]).toBe('+1' + US_TOLL_FREE)
    expect(values[await phoneField(page, FIELDS.anyKind).id()]).toBe('+1' + US_TOLL_FREE)
  })

  test('"Number Format" decides how the number is submitted', async ({ page }) => {
    await openPage(page, 'spn-options')

    await phoneField(page, FIELDS.international).type(SAMPLES.ua.national)
    await phoneField(page, FIELDS.national).type(SAMPLES.ua.e164)

    const { values, response } = await submitForm(page)

    // The server accepts the formatted numbers too.
    expect(response.errors).toEqual([])
    expect(values[await phoneField(page, FIELDS.international).id()]).toBe('+380 50 123 4567')
    expect(values[await phoneField(page, FIELDS.national).id()]).toBe('050 123 4567')
  })

  test('a national number the phone library does not know is submitted as it was typed', async ({ page }) => {
    await openPage(page, 'spn-options')

    // A number of a correct length that is in no range the library knows. It
    // has no format for one: only the digits without the national prefix "0".
    await phoneField(page, FIELDS.national).type(SAMPLES.ua.possibleNational)

    const { values, response } = await submitForm(page)

    expect(response.errors).toEqual([])
    expect(values[await phoneField(page, FIELDS.national).id()]).toBe(SAMPLES.ua.possibleNational)
  })

  test('"No placeholder" removes the placeholder of the field too', async ({ page }) => {
    // An example number would appear when the phone utilities are loaded.
    await withUtils(page, async () => {
      await openPage(page, 'spn-options')
      await phoneField(page, FIELDS.noPlaceholder).input.scrollIntoViewIfNeeded()
    })

    await expect(phoneField(page, FIELDS.noPlaceholder).container.locator('.iti')).toBeVisible()
    await expect(phoneField(page, FIELDS.noPlaceholder).input).not.toHaveAttribute('placeholder')
  })

  test('a number with an extension is not accepted without Strict Mode', async ({ page }) => {
    const { submits } = await openPage(page, 'spn-options')
    const field = phoneField(page, FIELDS.notStrict)

    // The library itself refuses only an extension written with letters.
    await field.type(SAMPLES.ua.national + ' #12')
    await submitInvalid(page, submits)
    await expect(field.error).toHaveText('Invalid number')
  })
})

test.describe('language of the country list', () => {
  /** The files with the texts of the country list that the page has asked for. */
  function watchTexts (page) {
    const files = []

    page.on('request', request => {
      const match = request.url().match(/\/dist\/locale\/([\w-]+)\.js/)

      if (match) {
        files.push(match[1])
      }
    })

    return files
  }

  test('an English page loads no texts', async ({ page }) => {
    const files = watchTexts(page)

    await openPage(page, 'spn-default')

    const field = phoneField(page)

    await field.selected.click()
    await expect(field.container.locator('.iti__country[data-iso2="ua"] .iti__country-name')).toContainText('Ukraine')
    expect(files).toEqual([])
  })

  test('the countries and the search are in the language of the page', async ({ page }) => {
    const files = watchTexts(page)
    const { problems } = await openPage(page, 'spn-default', { query: '?spn_locale=uk' })
    const field = phoneField(page)

    await expect(field.container.locator('.iti')).toBeVisible()
    await field.selected.click()

    const search = field.container.locator('.iti__search-input')

    await expect(search).toHaveAttribute('placeholder', 'Шукати')
    await expect(field.container.locator('.iti__country[data-iso2="de"] .iti__country-name')).toContainText('Німеччина')

    // The search looks in the names the visitor sees.
    await search.fill('Польща')
    await expect(field.container.locator('.iti__country:visible')).toHaveCount(1)
    await field.container.locator('.iti__country:visible').click()
    await expect.poll(() => field.country()).toBe('pl')

    await field.type(SAMPLES.pl.national)

    const { values, response } = await submitForm(page)

    expect(response.errors).toEqual([])
    expect(values[await field.id()]).toBe(SAMPLES.pl.e164)
    expect(files).toEqual(['uk'])
    expect(problems).toEqual([])
  })

  test('a regional locale uses the texts of its language', async ({ page }) => {
    const files = watchTexts(page)

    await openPage(page, 'spn-default', { query: '?spn_locale=de-AT' })

    const field = phoneField(page)

    await field.selected.click()
    await expect(field.container.locator('.iti__country[data-iso2="de"] .iti__country-name')).toContainText('Deutschland')
    await expect(field.container.locator('.iti__search-input')).toHaveAttribute('placeholder', 'Suchen')
    expect(files).toEqual(['de'])
  })

  test('the countries are sorted as the language of the page does it, not the one of the browser', async ({ page }) => {
    await openPage(page, 'spn-default', { query: '?spn_locale=sv-SE' })

    const field = phoneField(page)

    await expect(field.container.locator('.iti')).toBeVisible()

    // Swedish: "Å" and "Ö" come after "Z". The browser of the tests is English.
    const order = await field.countries()
    const place = code => order.indexOf(code)

    expect(place('al')).toBeLessThan(place('zm'))
    expect(place('zm')).toBeLessThan(place('ax'))
    expect(place('ax')).toBeLessThan(place('at'))
    expect(order).toHaveLength(new Set(order).size)
  })

  test('a page written from right to left by its styles has the list of a right-to-left page', async ({ page }) => {
    // The direction comes from the styles, there is no "dir" attribute.
    await page.addInitScript(() => {
      const add = () => {
        if (!document.documentElement || document.getElementById('spn-test-rtl')) {
          return
        }

        const style = document.createElement('style')

        style.id = 'spn-test-rtl'
        style.textContent = 'body { direction: rtl; }'
        document.documentElement.append(style)
      }

      new MutationObserver(add).observe(document, { childList: true })
      add()
    })

    await openPage(page, 'spn-default')

    const field = phoneField(page)

    await expect(field.container.locator('.iti')).toBeVisible()
    await expect(page.locator('html')).not.toHaveAttribute('dir', 'rtl')
    // The library keeps the number itself from left to right on such a page.
    await expect(field.container.locator('.iti')).toHaveAttribute('dir', 'ltr')
    await field.selected.click()
    await expect(field.container.locator('.iti__country-selector')).toHaveAttribute('dir', 'rtl')
  })

  test('a field rendered again while the texts load is the one that works', async ({ page }) => {
    let release
    const held = new Promise(resolve => { release = resolve })

    await page.route(/\/dist\/locale\/uk\.js/, async route => {
      await held
      await route.continue()
    })

    // Not the whole page: it is not loaded until the texts arrive.
    const asked = page.waitForRequest(/\/dist\/locale\/uk\.js/)

    await page.goto('/spn-default/?spn_locale=uk', { waitUntil: 'domcontentloaded' })
    await asked

    // What Conditional Logic does: Ninja Forms renders a field that is shown
    // again into a new element.
    await page.evaluate(() => {
      const model = window.nfRadio.channel('app').request('get:forms').models[0].get('fields').models.find(field => field.get('type') === 'spn')

      model.set('visible', false)
      model.set('visible', true)
    })
    release()

    const field = phoneField(page)

    await expect(field.container.locator('.iti')).toBeVisible()
    await field.type(SAMPLES.gb.national)

    const { values, response } = await submitForm(page)

    expect(response.errors).toEqual([])
    expect(values[await field.id()]).toBe(SAMPLES.gb.e164)
  })

  test('a visitor who types while the texts load keeps the focus', async ({ page }) => {
    let release
    const held = new Promise(resolve => { release = resolve })

    await page.route(/\/dist\/locale\/uk\.js/, async route => {
      await held
      await route.continue()
    })

    // Not the whole page: it is not loaded until the texts arrive.
    const asked = page.waitForRequest(/\/dist\/locale\/uk\.js/)

    await page.goto('/spn-default/?spn_locale=uk', { waitUntil: 'domcontentloaded' })
    await asked

    const input = page.locator('.nf-form-cont input[type="tel"]')

    await input.click()
    await page.keyboard.type('0740')
    release()
    await expect(page.locator('.nf-form-cont .iti')).toBeVisible()
    await expect(input).toBeFocused()
    await page.keyboard.type('0')
    await expect(input).toHaveValue(/^0740 ?0$/)
  })

  test('a form that is out of the page while the texts load still gets its fields', async ({ page }) => {
    // A popup script: takes the form out of the page as soon as it is
    // rendered and puts it back when the texts have arrived and were handled.
    await page.addInitScript(() => {
      const rendered = new MutationObserver(() => {
        const form = document.querySelector('.nf-form-cont')

        if (!form?.querySelector('input[type="tel"]')) {
          return
        }

        rendered.disconnect()

        const parent = form.parentNode
        const next = form.nextSibling

        form.remove()

        new PerformanceObserver((list, loaded) => {
          if (list.getEntries().some(entry => entry.name.includes('/dist/locale/'))) {
            loaded.disconnect()
            setTimeout(() => {
              parent.insertBefore(form, next)
              window.spnTestFormWasOut = true
            }, 300)
          }
        }).observe({ type: 'resource', buffered: true })
      })

      rendered.observe(document, { childList: true, subtree: true })
    })

    const { submits } = await openPage(page, 'spn-default', { query: '?spn_locale=uk' })
    const field = phoneField(page)

    await expect.poll(() => page.evaluate(() => window.spnTestFormWasOut)).toBe(true)
    await expect(field.container.locator('.iti')).toBeVisible()
    // And the number is validated in the browser.
    await field.type('12')
    await submitInvalid(page, submits)
    await expect(field.error).toHaveText('The number is too short')
  })

  test('a field works in English when the texts fail to load or the locale is unknown', async ({ page }) => {
    await page.route(/\/dist\/locale\//, route => route.abort())
    await openPage(page, 'spn-default', { query: '?spn_locale=uk' })

    const field = phoneField(page)

    await expect(field.container.locator('.iti')).toBeVisible()
    await field.selected.click()
    await expect(field.container.locator('.iti__search-input')).toHaveAttribute('placeholder', 'Search')
    // The names do not need the file: the browser knows them.
    await expect(field.container.locator('.iti__country[data-iso2="de"] .iti__country-name')).toContainText('Німеччина')

    await openPage(page, 'spn-default', { query: '?spn_locale=not%20a%20locale' })
    await expect(phoneField(page).container.locator('.iti')).toBeVisible()
    await phoneField(page).type(SAMPLES.gb.national)

    const { response } = await submitForm(page)

    expect(response.errors).toEqual([])
  })
})

test.describe('the language of the site', () => {
  test('the errors of the field are in the language of the site', async ({ page }) => {
    const { submits, problems } = await openPage(page, 'spn-default', { query: '?spn_site_locale=uk' })
    const field = phoneField(page)

    await field.type('12')
    await submitInvalid(page, submits)
    await expect(field.error).toHaveText(translation('uk', 'The number is too short'))
    expect(problems).toEqual([])
  })

  test('a text with a placeholder is in the language of the site too', async ({ page }) => {
    const { problems } = await openPage(page, 'spn-server-countries', { query: '?spn_site_locale=de_DE' })
    const text = await page.evaluate(() => window.nfForms.flatMap(form => form.fields).find(field => field.type === 'spn').error_country_not_accepted)

    // The first field of the form has no text of its own.
    expect(text).toBe(translation('de_DE', 'Numbers of this country are not accepted: {country}'))
    expect(problems).toEqual([])
  })

  for (const locale of ['ar', 'he_IL']) {
    test(`a page written from right to left (${locale}) keeps the number readable`, async ({ page }, testInfo) => {
      const { submits, problems } = await openPage(page, 'spn-default', { query: `?spn_site_locale=${locale}` })
      const field = phoneField(page)
      const wrapper = field.container.locator('.iti')

      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
      await expect(wrapper).toBeVisible()
      // A phone number is read from left to right in every language.
      await expect(wrapper).toHaveAttribute('dir', 'ltr')

      await field.type(SAMPLES.ua.e164)
      await expect.poll(() => field.country()).toBe('ua')

      // The flag stays before the number, inside the field.
      const flag = await field.selected.boundingBox()
      const input = await field.input.boundingBox()

      expect(flag.x).toBeGreaterThanOrEqual(input.x - 1)
      expect(flag.x + flag.width).toBeLessThan(input.x + input.width / 2)

      await field.selected.click()

      const list = field.container.locator('.iti__country-selector')
      const row = list.locator('.iti__country[data-iso2="ua"]')

      await expect(list).toHaveAttribute('dir', 'rtl')
      await expect(row).toBeVisible()

      // In the list the flag is at the right, the name follows it to the left,
      // and the country code keeps its plus in front.
      const rowFlag = await row.locator('.iti__flag').boundingBox()
      const rowName = await row.locator('.iti__country-name').boundingBox()

      expect(rowFlag.x).toBeGreaterThan(rowName.x)
      await expect(row.locator('.iti__dial-code')).toHaveAttribute('dir', 'ltr')
      await expect(row.locator('.iti__dial-code')).toHaveText('(+380)')

      // The list does not go out of the page.
      const box = await list.boundingBox()

      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width)

      await testInfo.attach(`rtl-list-${locale}`, { body: await page.screenshot(), contentType: 'image/png' })
      await page.keyboard.press('Escape')

      await field.type('12')
      await submitInvalid(page, submits)
      await expect(field.error).toHaveText(translation(locale, 'The number is too short'))
      await testInfo.attach(`rtl-error-${locale}`, { body: await page.screenshot(), contentType: 'image/png' })
      expect(problems).toEqual([])
    })
  }
})

test('the list of the countries stays inside its box', async ({ page }) => {
  const { problems } = await openPage(page, 'spn-default')
  const field = phoneField(page)

  await field.selected.click()

  const list = field.container.locator('.iti__country-list')

  await expect(list).toBeVisible()

  // The library measures the box outside the form, where the search box is
  // lower than in the form.
  const box = await field.container.locator('.iti__country-selector').boundingBox()
  const inner = await list.boundingBox()

  expect(inner.y + inner.height).toBeLessThanOrEqual(box.y + box.height)
  // The list still shows several countries and scrolls.
  expect(inner.height).toBeGreaterThan(100)
  expect(await list.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true)

  // With a few countries found the box keeps its height.
  await field.container.locator('.iti__search-input').fill('ukr')
  await expect(field.container.locator('.iti__country:visible')).toHaveCount(1)
  expect((await field.container.locator('.iti__country-selector').boundingBox()).height).toBeCloseTo(box.height, 1)

  // The box is still closed by the library, which hides it with a class.
  await page.keyboard.press('Escape')
  await expect(list).toBeHidden()
  expect(problems).toEqual([])
})

/**
 * Ninja Forms Conditional Logic drops a condition of an action with an empty
 * value unless the field is one of the text inputs it knows, so "the phone is
 * empty" was always true. It trims the values it compares: a space says the
 * same and is kept. The add-on is paid, so the test reads what it would get.
 */
test('the conditions of the actions on an empty Smart Phone field reach Conditional Logic', async ({ request }) => {
  const response = await request.get('/?spn_dev_conditions=1')
  const [withConditions, withoutConditions] = await response.json()
  const values = withConditions.settings.conditions.when.map(when => `${when.key} ${when.comparator} "${when.value}"`)

  expect(values).toEqual([
    'phone equal " "',
    'phone notequal " "',
    // "Contains nothing" is true for every value: it is left as it is.
    'phone contains ""',
    'phone equal "+380"',
    // The fields of the other types are not ours to change.
    'text equal ""'
  ])
  expect(withoutConditions).toEqual({ settings: { active: 1 } })
})
