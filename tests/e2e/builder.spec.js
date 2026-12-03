'use strict'

/**
 * The form builder of Ninja Forms: the settings of the Smart Phone field are
 * there, and what is saved in the builder works on the front end.
 */

const { test, expect } = require('@playwright/test')
const { openPage, phoneField } = require('./helpers.js')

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
  'auto_hide_dial_code',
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
  await page.locator('.nf-field-wrap.spn').click()
  // Our settings are in the "Restrictions" group, which is collapsed.
  await page.locator('#nf-drawer h3', { hasText: 'Restrictions' }).click()
  await expect(page.locator('#nf-drawer #default_country')).toBeVisible()

  return errors
}

test('the field settings are in the builder', async ({ page }) => {
  const errors = await openBuilder(page)

  for (const setting of SETTINGS) {
    await expect(page.locator(`#nf-drawer #${setting}`), setting).toBeAttached()
  }

  // The API key is asked only when the lookup is on.
  await expect(page.locator('#nf-drawer #ip_lookup_api_key')).toBeHidden()
  await page.locator('#nf-drawer #allow_ip_lookup').evaluate(input => input.click())
  await expect(page.locator('#nf-drawer #ip_lookup_api_key')).toBeVisible()

  expect(errors).toEqual([])
})

test('settings saved in the builder work on the front end', async ({ page }) => {
  await openBuilder(page)

  const select = page.locator('#nf-drawer #default_country')
  // Always change something: the form keeps what the previous run has saved.
  const country = await select.inputValue() === 'ua' ? 'pl' : 'ua'

  await select.selectOption(country)
  await page.locator('#nf-drawer #only_countries').selectOption([country, 'de'])
  await page.locator('#nf-drawer #preffered_countries').selectOption(['de'])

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
