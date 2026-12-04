'use strict'

/**
 * The form builder of Ninja Forms: the settings of the Smart Phone field are
 * there, and what is saved in the builder works on the front end.
 */

const { test, expect } = require('@playwright/test')
const { ALL_COUNTRIES, openPage, phoneField } = require('./helpers.js')

// Both tests edit the same form.
test.describe.configure({ mode: 'serial' })

const SETTINGS = [
  'allow_ip_lookup',
  'show_selected_dial_code',
  'default_country',
  'preffered_countries',
  'only_countries',
  'allow_dropdown',
  'national_mode',
  'exclude_countries',
  'format_on_display',
  'validation_type'
]

/**
 * Log in (the default administrator of wp-env) and open the demo form in the builder.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<string[]>} Uncaught errors of the builder page.
 */
async function openBuilder (page) {
  const errors = []

  await page.goto('/spn-builder/')

  const formId = await page.evaluate(() => window.nfForms[0].id)

  await page.goto('/wp-login.php')
  await page.locator('#user_login').fill(process.env.WP_USERNAME || 'admin')
  await page.locator('#user_pass').fill(process.env.WP_PASSWORD || 'password')
  await page.locator('#wp-submit').click()
  await page.waitForURL(/wp-admin/)

  page.on('pageerror', error => errors.push(error.message))

  await page.goto(`/wp-admin/admin.php?page=ninja-forms&form_id=${formId}`)
  await openFieldSettings(page)

  return errors
}

/**
 * Open the settings of the Smart Phone field of the form.
 *
 * @param {import('@playwright/test').Page} page
 */
async function openFieldSettings (page) {
  const group = page.locator('#nf-drawer h3', { hasText: 'Restrictions' })
  const setting = page.locator('#nf-drawer #default_country')

  await page.locator('.nf-field-wrap.spn').click()
  await expect(group).toBeVisible()

  // Our settings are in the "Restrictions" group. It is collapsed at first
  // and stays open when the field is opened again.
  if (!await setting.isVisible()) {
    await group.click()
  }

  await expect(setting).toBeVisible()
}

test('the field settings are in the builder', async ({ page }) => {
  const errors = await openBuilder(page)

  for (const setting of SETTINGS) {
    await expect(page.locator(`#nf-drawer #${setting}`), setting).toBeAttached()
  }

  // The builder offers the countries the phone library knows: the list is
  // kept in PHP and has to follow the library.
  const offered = await page.locator('#nf-drawer #default_country option').evaluateAll(options => options.map(option => option.value))

  expect([...offered].sort()).toEqual([...ALL_COUNTRIES].sort())

  // Removed in 2.0.0: the phone library has no such option.
  await expect(page.locator('#nf-drawer #auto_hide_dial_code')).toHaveCount(0)

  // The API key is asked only when the lookup is on.
  await expect(page.locator('#nf-drawer #ip_lookup_api_key')).toBeHidden()
  await page.locator('#nf-drawer #allow_ip_lookup').evaluate(input => input.click())
  await expect(page.locator('#nf-drawer #ip_lookup_api_key')).toBeVisible()

  expect(errors).toEqual([])
})

test('the builder script is loaded only in the builder', async ({ page }) => {
  const scripts = () => page.locator('script[src*="smart-phone-addon-for-ninja-forms/dist/admin.js"]')

  await openBuilder(page)
  await expect(scripts()).toHaveCount(1)

  // The list of the forms is the same admin page without a form.
  for (const url of ['/wp-admin/admin.php?page=ninja-forms', '/wp-admin/index.php']) {
    await page.goto(url)
    await expect(page.locator('#wpadminbar')).toBeVisible()
    await expect(scripts(), url).toHaveCount(0)
  }
})

/** Values of the selected options of a select. */
function selectedIn (select) {
  return select.evaluate(element => [...element.selectedOptions].map(option => option.value))
}

/** Is the option of a select disabled? */
function isDisabled (select, value) {
  return select.locator(`option[value="${value}"]`).evaluate(option => option.disabled)
}

test('the country settings keep each other consistent', async ({ page }) => {
  const errors = await openBuilder(page)
  const only = page.locator('#nf-drawer #only_countries')
  const exclude = page.locator('#nf-drawer #exclude_countries')
  const preferred = page.locator('#nf-drawer #preffered_countries')
  const byDefault = page.locator('#nf-drawer #default_country')

  // Start from a known state: the form keeps what the previous run has saved.
  await only.selectOption(['all'])
  await exclude.selectOption([])
  await preferred.selectOption([])

  // "All" is only "All": Albania ("al") is not selected with it.
  expect(await selectedIn(only)).toEqual(['all'])
  expect(await isDisabled(exclude, 'pl')).toBe(false)

  // A country selected next to "All" replaces it, and "All" replaces the countries.
  await only.selectOption(['all', 'ua'])
  await expect.poll(() => selectedIn(only)).toEqual(['ua'])
  await only.selectOption(['all', 'ua'])
  await expect.poll(() => selectedIn(only)).toEqual(['all'])

  // Nothing selected is "All" too.
  await only.selectOption(['ua'])
  await only.selectOption([])
  await expect.poll(() => selectedIn(only)).toEqual(['all'])

  // Only the listed countries can be excluded, preferred or set as the default one.
  await only.selectOption(['de', 'ua', 'pl'])

  for (const select of [exclude, preferred, byDefault]) {
    await expect.poll(() => isDisabled(select, 'us')).toBe(true)
    expect(await isDisabled(select, 'ua')).toBe(false)
  }

  // An excluded country can't be preferred or the default one.
  await preferred.selectOption(['de', 'ua'])
  await exclude.selectOption(['de'])
  await expect.poll(() => selectedIn(preferred)).toEqual(['ua'])
  expect(await isDisabled(preferred, 'de')).toBe(true)
  expect(await isDisabled(byDefault, 'de')).toBe(true)
  expect(await isDisabled(preferred, 'pl')).toBe(false)

  // A narrower list removes the choices that are not in it any more.
  await only.selectOption(['pl'])
  await expect.poll(() => selectedIn(exclude)).toEqual([])
  expect(await selectedIn(preferred)).toEqual([])

  // "European countries" covers the European countries one by one.
  await only.selectOption(['european', 'fr', 'us'])
  await expect.poll(() => selectedIn(only)).toEqual(['european', 'us'])
  expect(await isDisabled(only, 'fr')).toBe(true)
  expect(await isDisabled(only, 'us')).toBe(false)
  expect(await isDisabled(exclude, 'fr')).toBe(false)
  expect(await isDisabled(exclude, 'us')).toBe(false)
  expect(await isDisabled(exclude, 'ca')).toBe(true)

  // The settings are shown the same way when the field is opened again.
  await exclude.selectOption(['fr'])
  await page.locator('#nf-drawer .nf-close-drawer').first().click()
  await expect(only).toBeHidden()
  await openFieldSettings(page)

  expect(await selectedIn(only)).toEqual(['european', 'us'])
  expect(await selectedIn(exclude)).toEqual(['fr'])
  expect(await isDisabled(preferred, 'fr')).toBe(true)
  expect(await isDisabled(preferred, 'ca')).toBe(true)
  expect(await isDisabled(preferred, 'it')).toBe(false)

  expect(errors).toEqual([])
})

test('settings saved in the builder work on the front end', async ({ page }) => {
  await openBuilder(page)

  const select = page.locator('#nf-drawer #default_country')
  // Always change something: the form keeps what the previous run has saved.
  const country = await select.inputValue() === 'ua' ? 'pl' : 'ua'

  await page.locator('#nf-drawer #exclude_countries').selectOption([])
  await page.locator('#nf-drawer #only_countries').selectOption([country, 'de', 'fr'])
  await select.selectOption(country)
  await page.locator('#nf-drawer #preffered_countries').selectOption(['de'])
  await page.locator('#nf-drawer #exclude_countries').selectOption(['fr'])

  await page.locator('#nf-drawer .nf-close-drawer').first().click()

  const [saved] = await Promise.all([
    page.waitForResponse(response => response.url().includes('admin-ajax.php') && (response.request().postData() ?? '').includes('nf_save_form'), { timeout: 20000 }),
    page.locator('.nf-app-buttons .publish').click()
  ])

  expect(saved.ok()).toBe(true)

  const { problems } = await openPage(page, 'spn-builder')
  const field = phoneField(page)

  await expect.poll(() => field.country()).toBe(country)
  expect(await field.countries()).toEqual(['de', country])
  expect(problems).toEqual([])
})

// The last one: the tests run one after another, and a failure here must not
// stop the tests of the builder itself.
test('the list of the forms works with the plugin', async ({ page }) => {
  const errors = await openBuilder(page)

  await page.goto('/wp-admin/admin.php?page=ninja-forms')
  // The demo forms are in the list.
  await expect(page.getByText('SPN: Default field').first()).toBeVisible({ timeout: 15000 })
  // No PHP messages that name a file of the plugin and no script errors.
  await expect(page.locator('body')).not.toContainText(/(Warning|Notice|Fatal error|Deprecated): .*smart-phone-addon-for-ninja-forms/)
  expect(errors).toEqual([])
})
