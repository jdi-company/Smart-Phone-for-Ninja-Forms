'use strict'

/**
 * Helpers of the end-to-end tests: how to open a demo page, find a Smart
 * Phone field on it, read its state and submit the form.
 */

const { expect } = require('@playwright/test')
const { default: countryData } = require('intl-tel-input/dist/js/data.mjs')

/** ISO2 codes of all the countries the library knows. */
const ALL_COUNTRIES = countryData.map(country => country.iso2)

/**
 * Countries of the "European countries" choice of the "Only Countries"
 * setting. Kept here as a copy on purpose: the tests must notice when the
 * list in the plugin changes.
 */
const EUROPEAN_COUNTRIES = [
  'al', 'ad', 'at', 'by', 'be', 'ba', 'bg', 'hr', 'cz', 'dk',
  'ee', 'fo', 'fi', 'fr', 'de', 'gi', 'gr', 'va', 'hu', 'is',
  'ie', 'it', 'lv', 'li', 'lt', 'lu', 'mk', 'mt', 'md', 'mc',
  'me', 'nl', 'no', 'pl', 'pt', 'ro', 'ru', 'sm', 'rs', 'sk',
  'si', 'es', 'se', 'ch', 'ua', 'gb'
]

/**
 * Phone numbers to type, by country.
 * - national / e164: a valid mobile number in both formats.
 * - possibleNational / possibleE164: a number of a correct length that does
 *   not exist. "Practical" validation accepts it, "precise" one rejects it.
 */
const SAMPLES = {
  ua: { dialCode: '380', national: '0501234567', e164: '+380501234567', possibleNational: '0111234567', possibleE164: '+380111234567' },
  gb: { dialCode: '44', national: '07400123456', e164: '+447400123456', possibleNational: '07000000000', possibleE164: '+447000000000' },
  us: { dialCode: '1', national: '2015550123', e164: '+12015550123', possibleNational: '2001234567', possibleE164: '+12001234567' },
  de: { dialCode: '49', national: '015123456789', e164: '+4915123456789', possibleNational: '01111111111', possibleE164: '+491111111111' },
  pl: { dialCode: '48', national: '512345678', e164: '+48512345678', possibleNational: '112345678', possibleE164: '+48112345678' },
  fr: { dialCode: '33', national: '0612345678', e164: '+33612345678', possibleNational: '0112345678', possibleE164: '+33112345678' }
}

/** How the plugin signs its console messages. */
const PLUGIN_NAME = 'Smart Phone Addon for Ninja Forms'

/** Country the mocked IP lookup returns unless a test asks for another one. */
const IP_COUNTRY = 'pl'

/**
 * A setting with a list of countries is saved as an array, a comma separated
 * string or an empty string.
 *
 * @param {Array|string} value Setting value.
 * @returns {string[]}
 */
function toList (value) {
  return [].concat(value ?? []).join(',').split(',').filter(Boolean)
}

/**
 * What a field with the given settings is expected to do. Written from the
 * meaning of the settings, not from the code of the plugin.
 *
 * @param {Object} settings  Field settings.
 * @param {string} ipCountry Country the IP lookup returns.
 * @returns {{allowed: string[], preferred: string[], country: string|null}}
 *   `country` is the country selected at first, null when none is.
 */
function expectedState (settings, ipCountry = IP_COUNTRY) {
  const only = toList(settings.only_countries)
  const exclude = toList(settings.exclude_countries)
  const listed = only.length > 0 && !only.includes('all')
  let allowed = ALL_COUNTRIES

  if (listed) {
    allowed = [...new Set(only.flatMap(code => code === 'european' ? EUROPEAN_COUNTRIES : [code]))]
  }

  allowed = allowed.filter(code => !exclude.includes(code))

  // "Country Order"; a field saved before 2.0.0 has "Preferred Countries" instead.
  const order = toList(settings.country_order)
  const preferred = (order.length ? order : toList(settings.preffered_countries)).filter(code => allowed.includes(code))
  let country = settings.default_country

  if (!allowed.includes(country)) {
    // The first preferred country, then the first of the "Only Countries".
    // Among all the countries there is no good guess: none is selected.
    country = preferred[0] ?? (listed ? allowed[0] : null)
  }

  if (Number(settings.allow_ip_lookup) && ipCountry && allowed.includes(ipCountry)) {
    country = ipCountry
  }

  return { allowed, preferred, country }
}

/**
 * Open a demo page and wait until its forms are rendered.
 *
 * Collects everything that went wrong in the browser: uncaught errors,
 * console errors and the warnings of this plugin. ipinfo.io is never called for real: the
 * request is answered with `ipCountry`, or fails when it is null.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} slug Page slug.
 * @param {{ipCountry?: string|null, ipDelay?: number, query?: string}} options `ipDelay`: milliseconds the
 *   lookup takes. `query`: what to add to the address of the page ("?spn_locale=uk").
 * @returns {Promise<{problems: string[], lookups: string[], submits: string[]}>}
 */
async function openPage (page, slug, { ipCountry = IP_COUNTRY, ipDelay = 0, query = '' } = {}) {
  const problems = []
  const lookups = []
  const submits = []

  page.on('pageerror', error => problems.push(`uncaught: ${error.message}`))
  page.on('console', message => {
    // Warnings of WordPress, the theme or other plugins are not our problems.
    const ours = message.type() === 'warning' && message.text().includes(PLUGIN_NAME)

    if (message.type() === 'error' || ours) {
      problems.push(`console ${message.type()}: ${message.text()}`)
    }
  })
  page.on('request', request => {
    if (isSubmit(request)) {
      submits.push(request.postData())
    }
  })

  await page.route(/^https?:\/\/ipinfo\.io(?:\/|$)/, async route => {
    const url = new URL(route.request().url())

    lookups.push(url.search)

    if (ipDelay) {
      await new Promise(resolve => setTimeout(resolve, ipDelay))
    }

    if (!ipCountry) {
      return route.abort()
    }

    return route.fulfill({
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ country: ipCountry.toUpperCase() })
    })
  })

  await page.goto(`/${slug}/${query}`)
  await expect(page.locator('.nf-form-cont .submit-container').first()).toBeAttached()

  return { problems, lookups, submits }
}

/**
 * Is it the request Ninja Forms submits a form with?
 *
 * @param {import('@playwright/test').Request} request
 * @returns {boolean}
 */
function isSubmit (request) {
  return request.method() === 'POST' && request.url().includes('admin-ajax.php') && (request.postData() ?? '').includes('nf_ajax_submit')
}

/**
 * A Smart Phone field on the page.
 */
class PhoneField {
  /**
   * @param {import('@playwright/test').Locator} container The `.spn-container` of the field.
   */
  constructor (container) {
    this.container = container
    this.input = container.locator('input[type="tel"]')
    this.selected = container.locator('.iti__selected-country')
    this.dialCode = container.locator('.iti__selected-dial-code')
    this.error = container.locator('.nf-error-msg')
  }

  /** ID of the field in Ninja Forms. */
  async id () {
    return (await this.input.getAttribute('id')).replace('nf-field-', '')
  }

  /** ISO2 code of the selected country, or null when no country is selected. */
  async country () {
    const flag = this.selected.locator('.iti__flag')

    if (await flag.count() === 0) {
      return null
    }

    const match = (await flag.getAttribute('class')).match(/iti__([a-z]{2})(\s|$)/)

    return match ? match[1] : null
  }

  /** ISO2 codes of the countries in the dropdown, in their order. */
  async countries () {
    return this.container.locator('.iti__country').evaluateAll(items => items.map(item => item.dataset.iso2))
  }

  /** Select a country in the dropdown. */
  async selectCountry (iso2) {
    if (await this.country() === iso2) {
      return
    }

    await this.selected.click()
    await this.container.locator(`.iti__country[data-iso2="${iso2}"]`).click()
    await expect.poll(() => this.country()).toBe(iso2)
  }

  /**
   * Type a number the way a visitor does: key by key, then leave the field.
   *
   * @param {string} number
   * @param {{leave?: boolean}} [options] `leave: false` keeps the focus in
   *   the field: its number is checked when it is left.
   */
  async type (number, { leave = true } = {}) {
    await this.input.click()
    await this.input.fill('')
    await this.input.pressSequentially(number)

    if (leave) {
      await this.input.blur()
    }
  }
}

/**
 * The Smart Phone fields of the page (or of a part of it), in their order.
 *
 * @param {import('@playwright/test').Page|import('@playwright/test').Locator} scope
 * @param {number} index Index of the field.
 * @returns {PhoneField}
 */
function phoneField (scope, index = 0) {
  return new PhoneField(scope.locator('.nf-field-container.spn-container').nth(index))
}

/**
 * Submit a form and return what was sent and what Ninja Forms answered.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} [scope] Form container, when the page has several forms.
 * @returns {Promise<{values: Object<string, *>, response: Object}>} Sent values by field ID.
 */
async function submitForm (page, scope = page) {
  const [request] = await Promise.all([
    page.waitForRequest(isSubmit, { timeout: 10000 }),
    scope.locator('.submit-container .nf-element').click()
  ])
  const response = await (await request.response()).json()
  const data = JSON.parse(new URLSearchParams(request.postData()).get('formData'))
  const values = {}

  for (const [id, field] of Object.entries(data.fields)) {
    values[id] = field.value
  }

  return { values, response }
}

/**
 * Submit a form that must be stopped by the validation: nothing is sent.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string[]} submits The list of submit requests from openPage().
 * @param {import('@playwright/test').Locator} [scope] Form container.
 */
async function submitInvalid (page, submits, scope = page) {
  const before = submits.length

  // Ninja Forms disables the button while an error is shown: the one of a
  // number appears when its field is left. The visitor can press it all the same.
  await scope.locator('.submit-container .nf-element').click({ force: true })
  await expect(scope.locator('.nf-error-msg').first()).toBeVisible()
  // Give a wrongly allowed request time to leave.
  await page.waitForTimeout(500)

  expect(submits.length, 'the form must not be submitted').toBe(before)
}

/**
 * What to type into a field for a number of the given country: the national
 * format, or the international one when the field asks for it.
 *
 * @param {Object} settings Field settings.
 * @param {string} country  ISO2 code.
 * @param {'valid'|'possible'} kind Which sample to use.
 * @returns {string}
 */
function numberToType (settings, country, kind = 'valid') {
  const sample = SAMPLES[country]
  const national = Number(settings.national_mode) || Number(settings.show_selected_dial_code)

  if (kind === 'possible') {
    return national ? sample.possibleNational : sample.possibleE164
  }

  return national ? sample.national : sample.e164
}

/**
 * The "Number Format" of a field. A field saved before 2.0.0 has the toggle
 * "Exclude country code from the submission" instead.
 *
 * @param {Object} settings Field settings.
 * @returns {'e164'|'international'|'national'|'digits'}
 */
function numberFormat (settings) {
  return Number(settings.exclude_country_code_from_submission) ? 'digits' : settings.number_format ?? 'e164'
}

/**
 * Check the value that was submitted for a typed number.
 *
 * @param {*}      value    What was submitted.
 * @param {Object} settings Field settings.
 * @param {string} country  ISO2 code.
 * @param {string} typed    What was typed.
 * @param {'valid'|'possible'} kind Which sample was typed.
 */
function expectSubmitted (value, settings, country, typed, kind = 'valid') {
  const sample = SAMPLES[country]
  const e164 = kind === 'possible' ? sample.possibleE164 : sample.e164
  const national = kind === 'possible' ? sample.possibleNational : sample.national
  const digits = text => String(text).replace(/\D/g, '')
  // The national format is for the numbers of the "Default Country", when
  // the field offers it: a number of another country keeps its country code.
  const home = expectedState({ ...settings, allow_ip_lookup: 0 }).allowed.includes(settings.default_country) ? settings.default_country : null
  const format = numberFormat(settings)

  switch (format === 'national' && home && country !== home ? 'international' : format) {
    case 'digits':
      // Without the country code the number stays as it was typed.
      expect(value).toBe(typed.startsWith('+') ? e164.slice(sample.dialCode.length + 1) : typed)
      break
    case 'international':
      // "+380 50 123 4567": the same digits, in groups.
      expect(value).toMatch(/^\+\d+([ -]\d+)+$/)
      expect(digits(value)).toBe(digits(e164))
      break
    case 'national':
      // "050 123 4567" or "(201) 555-0123": no country code.
      expect(value).toMatch(kind === 'possible' ? /^\+?[\d() -]+$/ : /^[\d() -]+$/)

      if (kind === 'possible') {
        // The library formats such a number when it knows its range (of
        // another kind of numbers). It has no format for the other ones:
        // they stay as they were typed, and whole when they were typed with
        // the country code. Either way no digit of the number is lost.
        expect(typed.startsWith('+') ? [digits(national), digits(e164)] : [typed]).toContain(digits(value))
      } else {
        expect(digits(value)).toBe(digits(national))
      }
      break
    default:
      expect(value).toBe(e164)
  }
}

/**
 * Do what makes the page load the phone utilities (open it, bring a field
 * into view) and wait until the fields have used them: the example number of
 * a placeholder is there only after that.
 */
async function withUtils (page, action) {
  const loaded = page.waitForResponse(/\/dist\/utils\.js/)
  const result = await action()

  await (await loaded).finished()
  // The fields are told right after the file has run.
  await page.waitForTimeout(200)

  return result
}

/**
 * Wait until the fields have the phone utilities, whenever the page has
 * loaded them: before the visitor touched a field or because of it.
 *
 * @param {import('@playwright/test').Page} page
 */
async function utilsLoaded (page) {
  await page.waitForFunction(() => window.performance.getEntriesByType('resource')
    .some(entry => /\/dist\/utils\.js/.test(entry.name) && entry.responseEnd > 0))
  // The fields are told right after the file has run.
  await page.waitForTimeout(200)
}

/**
 * Log in as the default administrator of wp-env, if the browser is not logged in yet.
 *
 * @param {import('@playwright/test').Page} page
 */
async function signIn (page) {
  const signedIn = (await page.context().cookies()).some(cookie => cookie.name.startsWith('wordpress_logged_in'))

  if (signedIn) {
    return
  }

  // Not through the form of the login page: its script empties the password
  // 200 ms after the page is loaded, which can be after the test has typed it.
  const response = await page.request.post('/wp-login.php', {
    form: {
      log: process.env.WP_USERNAME || 'admin',
      pwd: process.env.WP_PASSWORD || 'password'
    },
    // The dashboard it leads to is not needed.
    maxRedirects: 0
  })

  // A refused login is the login page again, not a redirect.
  expect(response.status(), 'the administrator is logged in').toBe(302)
}

module.exports = {
  utilsLoaded,
  withUtils,
  signIn,
  ALL_COUNTRIES,
  EUROPEAN_COUNTRIES,
  SAMPLES,
  IP_COUNTRY,
  toList,
  expectedState,
  openPage,
  isSubmit,
  PhoneField,
  phoneField,
  submitForm,
  submitInvalid,
  numberToType,
  numberFormat,
  expectSubmitted
}
