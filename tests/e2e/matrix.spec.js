'use strict'

/**
 * The settings matrix: every "SPN matrix NN" form of dev/matrix.js has one
 * Smart Phone field, and together they cover every pair of values of the
 * field settings. The same checks run for each of them.
 */

const { test, expect } = require('@playwright/test')
const { forms } = require('../../dev/matrix.js')
const { knownBugs } = require('./known-bugs.js')
const {
  SAMPLES,
  expectedState,
  openPage,
  phoneField,
  submitForm,
  submitInvalid,
  numberToType,
  expectSubmitted,
  withUtils
} = require('./helpers.js')

/**
 * Select the country to type a number of: the selected one when we have a
 * sample number for it, otherwise the first allowed country with a sample.
 *
 * @param {import('./helpers.js').PhoneField} field
 * @param {Object} settings Field settings.
 * @returns {Promise<string>} ISO2 code.
 */
async function pickCountry (field, settings) {
  const { allowed } = expectedState(settings)
  const current = await field.country()

  if (SAMPLES[current] && allowed.includes(current)) {
    return current
  }

  const country = Object.keys(SAMPLES).find(code => allowed.includes(code))

  await field.selectCountry(country)

  return country
}

for (const [slug, form] of Object.entries(forms)) {
  if (form.group !== 'matrix') {
    continue
  }

  const settings = form.fields[0]
  const state = expectedState(settings)

  test.describe(`${slug} (${form.intro})`, () => {
    test.beforeEach(async ({}, testInfo) => { // eslint-disable-line no-empty-pattern
      const bug = knownBugs(settings).find(item => item.tests.some(name => testInfo.title.startsWith(name)))

      // A test of a known bug must fail. When the bug is fixed, the test
      // passes, Playwright reports it and the entry has to be removed.
      test.fail(Boolean(bug), bug ? bug.reason : '')
    })

    /**
     * Open the page and wait for the phone utilities before a number is typed.
     * When they load after the visitor has left the field, the library formats
     * what was typed: next to a separate dial code "0501234567" becomes
     * "50 123 4567", and the submitted digits depend on which came first.
     */
    const openWithUtils = (page, field) => withUtils(page, async () => {
      const opened = await openPage(page, slug)

      await field.input.scrollIntoViewIfNeeded()

      return opened
    })

    test('initializes without errors', async ({ page }) => {
      const { problems } = await openPage(page, slug)
      const field = phoneField(page)

      await expect(field.container.locator('.iti')).toBeVisible()
      await expect.poll(() => field.country()).toBe(state.country)
      expect(problems).toEqual([])
    })

    test('lists the allowed countries', async ({ page }) => {
      await openPage(page, slug)

      const field = phoneField(page)

      if (!Number(settings.allow_dropdown)) {
        await expect(field.container.locator('button.iti__selected-country')).toHaveCount(0)
        return
      }

      const countries = await field.countries()

      expect([...countries].sort()).toEqual([...state.allowed].sort())
      expect(countries.slice(0, state.preferred.length)).toEqual(state.preferred)
    })

    test('shows the dial code as the settings say', async ({ page }) => {
      await openPage(page, slug)

      const field = phoneField(page)

      if (Number(settings.show_selected_dial_code)) {
        await expect(field.dialCode).toHaveText(state.country ? '+' + SAMPLES[state.country].dialCode : '')
      } else {
        await expect(field.dialCode).toHaveCount(0)
      }
    })

    test('renders the input attributes', async ({ page }) => {
      const field = phoneField(page)

      // An example number appears when the phone utilities are loaded, which
      // waits for the field to be in view: a check that there is none has to
      // wait for them too.
      await withUtils(page, async () => {
        await openPage(page, slug)
        await field.input.scrollIntoViewIfNeeded()
      })

      if (settings.placeholder_type === 'none') {
        await expect(field.input).not.toHaveAttribute('placeholder')
      } else if (settings.placeholder) {
        await expect(field.input).toHaveAttribute('placeholder', settings.placeholder)
      } else if (settings.placeholder_type === 'custom') {
        // Only the own text is shown, and there is none.
        await expect(field.input).not.toHaveAttribute('placeholder', /\d/)
      } else {
        // An example number of the selected country. It is there when the
        // phone utilities are loaded, which waits for the field to be in view:
        // the menu of the theme can be long enough to push it out.
        await field.input.scrollIntoViewIfNeeded()
        await expect(field.input).toHaveAttribute('placeholder', /\d{3}/)
      }

      await expect(field.input).toHaveAttribute('name', settings.custom_name_attribute)
      await expect(field.input).toHaveAttribute('autocomplete', Number(settings.disable_browser_autocomplete) ? 'off' : 'tel')
    })

    test('submits a valid number', async ({ page }) => {
      const field = phoneField(page)

      await openWithUtils(page, field)

      const country = await pickCountry(field, settings)
      const typed = numberToType(settings, country)

      await field.type(typed)

      const { values, response } = await submitForm(page)

      expect(response.errors).toEqual([])
      expectSubmitted(values[await field.id()], settings, country, typed)
      await expect(page.locator('.nf-response-msg')).toContainText('Submitted')
    })

    test('limits what can be typed as "Strict Mode" says', async ({ page }) => {
      await openPage(page, slug)

      const field = phoneField(page)

      await pickCountry(field, settings)
      await field.type('5x0y1')

      if (Number(settings.strict_mode)) {
        await expect(field.input).toHaveValue(/^[\d ()+-]+$/)
      } else {
        await expect(field.input).toHaveValue(/x.*y/)
      }
    })

    test('rejects an invalid number', async ({ page }) => {
      const { submits } = await openPage(page, slug)
      const field = phoneField(page)

      await pickCountry(field, settings)
      await field.type('12')
      await submitInvalid(page, submits)

      await expect(field.error).toHaveText('The number is too short')
    })

    test('handles an empty field as the "required" setting says', async ({ page }) => {
      const { submits } = await openPage(page, slug)
      const field = phoneField(page)

      if (Number(settings.required)) {
        await submitInvalid(page, submits)
        await expect(field.error).toContainText('required')
        return
      }

      const { values, response } = await submitForm(page)

      expect(response.errors).toEqual([])
      expect(values[await field.id()]).toBe('')
    })

    test('validates a number that does not exist as the validation type says', async ({ page }) => {
      const field = phoneField(page)
      const { submits } = await openWithUtils(page, field)
      const country = await pickCountry(field, settings)
      const typed = numberToType(settings, country, 'possible')

      await field.type(typed)

      if (settings.validation_type === 'precise') {
        await submitInvalid(page, submits)
        await expect(field.error).toHaveText('Invalid number')
        return
      }

      const { values, response } = await submitForm(page)

      expect(response.errors).toEqual([])
      expectSubmitted(values[await field.id()], settings, country, typed, 'possible')
    })
  })
}
