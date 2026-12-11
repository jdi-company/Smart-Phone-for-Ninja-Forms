'use strict'

/**
 * The admin area. The form builder of Ninja Forms: the settings of the Smart
 * Phone field are there, and what is saved in the builder works on the front
 * end. The row of the plugin on the "Plugins" page.
 */

const { test, expect } = require('@playwright/test')
const { translation } = require('../../dev/po.js')
const { ALL_COUNTRIES, openPage, phoneField, signIn } = require('./helpers.js')

// Both tests edit the same form.
test.describe.configure({ mode: 'serial' })

const SETTINGS = [
  'allow_ip_lookup',
  'show_selected_dial_code',
  'default_country',
  'country_order',
  'only_countries',
  'allow_dropdown',
  'national_mode',
  'exclude_countries',
  'format_on_display',
  'validation_type',
  'strict_mode',
  'placeholder_type',
  'valid_number_types'
]

/** The settings of the field in the "Advanced" group. */
const ADVANCED_SETTINGS = [
  'number_format',
  'error_invalid',
  'error_too_short',
  'error_too_long',
  'error_country_code',
  'error_country_not_accepted'
]

/** Replaced in 2.0.0 by "Country Order" and "Number Format", or removed. */
const REMOVED_SETTINGS = [
  'preffered_countries',
  'exclude_country_code_from_submission',
  'auto_hide_dial_code'
]

/**
 * Log in (the default administrator of wp-env) and open a demo form in the builder.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} slug  Page of the form.
 * @param {number} index Which Smart Phone field of the form to open.
 * @returns {Promise<string[]>} Uncaught errors of the builder page.
 */
async function openBuilder (page, slug = 'spn-builder', index = 0, query = '', restrictions = 'Restrictions') {
  const errors = []

  await page.goto(`/${slug}/`)

  const formId = await page.evaluate(() => window.nfForms[0].id)

  await signIn(page)

  page.on('pageerror', error => errors.push(error.message))

  await page.goto(`/wp-admin/admin.php?page=ninja-forms&form_id=${formId}${query}`)
  await openFieldSettings(page, index, restrictions)

  return errors
}

/**
 * Does the builder consider its drawer open?
 *
 * The drawer slides in and out, and the builder handles a click on "close"
 * only when the drawer has arrived: a click that comes earlier is ignored.
 * So the tests wait for the builder itself, not for what is on the screen.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<boolean>}
 */
function drawerIsOpen (page) {
  return page.evaluate(() => Boolean(window.Backbone.Radio.channel('app').request('get:currentDrawer')))
}

/**
 * Close the drawer with the settings of a field.
 *
 * @param {import('@playwright/test').Page} page
 */
async function closeDrawer (page) {
  await expect.poll(() => drawerIsOpen(page)).toBe(true)
  await page.locator('#nf-drawer .nf-close-drawer').first().click()
  await expect.poll(() => drawerIsOpen(page)).toBe(false)
}

/**
 * Open the settings of the Smart Phone field of the form.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number} index Which Smart Phone field of the form.
 * @param {string|null} restrictions The name of the group of our settings. Null: the builder is not in English.
 */
async function openFieldSettings (page, index = 0, restrictions = 'Restrictions') {
  const setting = page.locator('#nf-drawer #default_country')

  await page.locator('.nf-field-wrap.spn').nth(index).click()
  await expect.poll(() => drawerIsOpen(page)).toBe(true)

  // Our settings are in the "Restrictions" group. It is collapsed at first
  // and stays open when the field is opened again.
  if (restrictions) {
    const group = page.locator('#nf-drawer h3', { hasText: restrictions })

    await expect(group).toBeVisible()

    if (!await setting.isVisible()) {
      await group.click()
    }
  } else {
    // Ninja Forms names the group in the language of the builder: open the
    // groups one by one until the settings are there.
    const groups = page.locator('#nf-drawer h3')

    await expect(groups.first()).toBeVisible()

    for (let number = 0; number < await groups.count() && !await setting.isVisible(); number++) {
      await groups.nth(number).click()
    }
  }

  await expect(setting).toBeVisible()
}

/** Open the "Advanced" group of the settings of the field. */
async function openAdvanced (page) {
  const setting = page.locator('#nf-drawer #number_format')

  if (!await setting.isVisible()) {
    await page.locator('#nf-drawer h3', { hasText: 'Advanced' }).click()
  }

  await expect(setting).toBeVisible()
}

/** The "Country Order" setting in the drawer. */
const order = {
  /** The countries of the setting, in their order. */
  codes: async page => (await page.locator('#nf-drawer #country_order').inputValue()).split(',').filter(Boolean),
  /** The countries as the list shows them. */
  shown: page => page.locator('#nf-drawer .spn-country-order__item').evaluateAll(items => items.map(item => item.dataset.code)),
  add: async (page, code) => {
    await page.locator('#nf-drawer #country_order-add').selectOption(code)
    await page.locator('#nf-drawer .spn-country-order__confirm').click()
  },
  press: (page, code, action) => page.locator(`#nf-drawer .spn-country-order__item[data-code="${code}"] button[data-action="${action}"]`).click(),
  canAdd: (page, code) => page.locator(`#nf-drawer #country_order-add option[value="${code}"]`).evaluate(option => !option.disabled),
  /** Replace the countries of the setting. */
  async set (page, codes) {
    for (const code of await order.codes(page)) {
      await order.press(page, code, 'remove')
    }

    for (const code of codes) {
      await order.add(page, code)
    }

    await expect.poll(() => order.codes(page)).toEqual(codes)
  }
}

/** Save the form that is open in the builder. */
async function publish (page) {
  await closeDrawer(page)

  const [saved] = await Promise.all([
    page.waitForResponse(response => response.url().includes('admin-ajax.php') && (response.request().postData() ?? '').includes('nf_save_form'), { timeout: 20000 }),
    page.locator('.nf-app-buttons .publish').click()
  ])

  expect(saved.ok()).toBe(true)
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

  for (const setting of REMOVED_SETTINGS) {
    await expect(page.locator(`#nf-drawer #${setting}`), setting).toHaveCount(0)
  }

  // The API key is asked only when the lookup is on.
  await expect(page.locator('#nf-drawer #ip_lookup_api_key')).toBeHidden()
  await page.locator('#nf-drawer #allow_ip_lookup').evaluate(input => input.click())
  await expect(page.locator('#nf-drawer #ip_lookup_api_key')).toBeVisible()

  await openAdvanced(page)

  for (const setting of ADVANCED_SETTINGS) {
    await expect(page.locator(`#nf-drawer #${setting}`), setting).toBeVisible()
  }

  // The default text of an error is shown until the form sets its own.
  await expect(page.locator('#nf-drawer #error_too_short')).toHaveAttribute('placeholder', 'The number is too short')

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
  const byDefault = page.locator('#nf-drawer #default_country')

  // Start from a known state: the form keeps what the previous run has saved.
  await only.selectOption(['all'])
  await exclude.selectOption([])
  await order.set(page, [])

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

  for (const select of [exclude, byDefault]) {
    await expect.poll(() => isDisabled(select, 'us')).toBe(true)
    expect(await isDisabled(select, 'ua')).toBe(false)
  }

  await expect.poll(() => order.canAdd(page, 'us')).toBe(false)
  expect(await order.canAdd(page, 'ua')).toBe(true)

  // An excluded country can't be in the order or the default one.
  await order.set(page, ['de', 'ua'])
  await exclude.selectOption(['de'])
  await expect.poll(() => order.codes(page)).toEqual(['ua'])
  expect(await order.shown(page)).toEqual(['ua'])
  expect(await order.canAdd(page, 'de')).toBe(false)
  expect(await isDisabled(byDefault, 'de')).toBe(true)
  expect(await order.canAdd(page, 'pl')).toBe(true)
  // A country that is in the order already can't be added again.
  expect(await order.canAdd(page, 'ua')).toBe(false)

  // A narrower list removes the choices that are not in it any more.
  await only.selectOption(['pl'])
  await expect.poll(() => selectedIn(exclude)).toEqual([])
  expect(await order.codes(page)).toEqual([])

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
  await closeDrawer(page)
  await expect(only).toBeHidden()
  await openFieldSettings(page)

  expect(await selectedIn(only)).toEqual(['european', 'us'])
  expect(await selectedIn(exclude)).toEqual(['fr'])
  expect(await order.canAdd(page, 'fr')).toBe(false)
  expect(await order.canAdd(page, 'ca')).toBe(false)
  expect(await order.canAdd(page, 'it')).toBe(true)

  expect(errors).toEqual([])
})

test('settings saved in the builder work on the front end', async ({ page }) => {
  await openBuilder(page)

  const select = page.locator('#nf-drawer #default_country')
  // Always change something: the form keeps what the previous run has saved.
  const country = await select.inputValue() === 'ua' ? 'pl' : 'ua'

  await page.locator('#nf-drawer #exclude_countries').selectOption([])
  // The number typed below is a mobile one: another test changes the kinds.
  await page.locator('#nf-drawer #valid_number_types').selectOption(['mobile', 'fixed_line'])
  await page.locator('#nf-drawer #only_countries').selectOption([country, 'de', 'fr'])
  await select.selectOption(country)
  await order.set(page, ['de'])
  await page.locator('#nf-drawer #exclude_countries').selectOption(['fr'])

  await publish(page)

  const { problems } = await openPage(page, 'spn-builder')
  const field = phoneField(page)

  await expect.poll(() => field.country()).toBe(country)
  expect(await field.countries()).toEqual(['de', country])
  expect(problems).toEqual([])
})

test('"Country Order" is put in order in the builder and kept on the front end', async ({ page }) => {
  const errors = await openBuilder(page)

  await page.locator('#nf-drawer #only_countries').selectOption(['all'])
  await page.locator('#nf-drawer #exclude_countries').selectOption([])
  await order.set(page, ['ua', 'pl', 'de'])
  expect(await order.shown(page)).toEqual(['ua', 'pl', 'de'])

  // The first country can't go up, the last one can't go down.
  await expect(page.locator('#nf-drawer .spn-country-order__item[data-code="ua"] button[data-action="up"]')).toBeDisabled()
  await expect(page.locator('#nf-drawer .spn-country-order__item[data-code="de"] button[data-action="down"]')).toBeDisabled()

  // A screen reader is told what has changed: the list itself is rendered again.
  const spoken = page.locator('#a11y-speak-polite')

  await order.press(page, 'de', 'up')
  await expect.poll(() => order.codes(page)).toEqual(['ua', 'de', 'pl'])
  await expect(spoken).toContainText(/Germany.* moved to position 2 of 3/)
  await order.press(page, 'ua', 'down')
  await expect.poll(() => order.codes(page)).toEqual(['de', 'ua', 'pl'])
  await expect(spoken).toContainText(/Ukraine.* moved to position 2 of 3/)
  await order.press(page, 'ua', 'remove')
  await expect.poll(() => order.codes(page)).toEqual(['de', 'pl'])
  await expect(spoken).toContainText(/Ukraine.* removed/)
  await order.add(page, 'fr')
  await expect.poll(() => order.shown(page)).toEqual(['de', 'pl', 'fr'])
  await expect(spoken).toContainText(/France.* added, position 3 of 3/)

  // The order is the same when the field is opened again.
  await closeDrawer(page)
  await openFieldSettings(page)
  expect(await order.shown(page)).toEqual(['de', 'pl', 'fr'])

  await publish(page)
  await openPage(page, 'spn-builder')
  expect((await phoneField(page).countries()).slice(0, 3)).toEqual(['de', 'pl', 'fr'])
  expect(errors).toEqual([])
})

test('"Valid Number Types" with nothing selected stays empty: a number of any kind', async ({ page }) => {
  const errors = await openBuilder(page)
  const types = page.locator('#nf-drawer #valid_number_types')
  const selected = () => types.evaluate(select => [...select.selectedOptions].map(option => option.value))

  await types.selectOption(['toll_free'])
  await publish(page)
  await openPage(page, 'spn-builder')
  await expect(phoneField(page).input).toHaveAttribute('data-number-types', 'toll_free')

  await openBuilder(page)
  expect(await selected()).toEqual(['toll_free'])
  await types.selectOption([])
  await publish(page)
  await openPage(page, 'spn-builder')
  // Not the default kinds again.
  await expect(phoneField(page).input).toHaveAttribute('data-number-types', '')

  await openBuilder(page)
  expect(await selected()).toEqual([])

  // Leave the form as the other tests expect it.
  await types.selectOption(['mobile', 'fixed_line'])
  await publish(page)

  expect(errors).toEqual([])
})

test('the settings of a field saved by 1.4.0 are moved to the new ones', async ({ page }) => {
  // "Preferred Countries" of the first field of the form.
  const errors = await openBuilder(page, 'spn-legacy', 0)

  expect(await order.shown(page)).toEqual(['pl', 'de'])
  await expect(page.locator('#nf-drawer #strict_mode')).toBeChecked()
  await expect(page.locator('#nf-drawer #placeholder_type')).toHaveValue('example')
  expect(await selectedIn(page.locator('#nf-drawer #valid_number_types'))).toEqual(['mobile', 'fixed_line'])
  await openAdvanced(page)
  await expect(page.locator('#nf-drawer #number_format')).toHaveValue('e164')

  // "Exclude country code from the submission" of the second one.
  await closeDrawer(page)
  await openFieldSettings(page, 1)
  await openAdvanced(page)
  await expect(page.locator('#nf-drawer #number_format')).toHaveValue('digits')

  expect(errors).toEqual([])
})

test('a form saved by 1.4.0 is published with its settings moved to the new ones', async ({ page }) => {
  // The third field: "Exclude country code from the submission" is on.
  const errors = await openBuilder(page, 'spn-legacy-builder', 2)
  const format = page.locator('#nf-drawer #number_format')

  await openAdvanced(page)

  // The first run finds the old toggle, shown as "digits". Always change
  // something: the form keeps what the previous run has saved.
  const chosen = await format.inputValue() === 'international' ? 'national' : 'international'

  await format.selectOption(chosen)
  await publish(page)
  await openPage(page, 'spn-legacy-builder')

  // "Preferred Countries" of the first field are its "Country Order" now.
  expect((await phoneField(page, 0).countries()).slice(0, 2)).toEqual(['pl', 'de'])
  // The old toggle of the second field is the "digits" format.
  await expect(phoneField(page, 1).input).toHaveAttribute('data-number-format', 'digits')
  // The toggle of the third one is off: it would replace the chosen format.
  await expect(phoneField(page, 2).input).toHaveAttribute('data-number-format', chosen)

  // The values are moved in what is saved, not only read from the old
  // settings every time: those are empty now.
  const saved = await page.evaluate(() => window.nfForms[0].fields.map(field => ({
    order: field.country_order,
    preferred: field.preffered_countries,
    withoutCode: Number(field.exclude_country_code_from_submission) || 0
  })).slice(0, 3))

  expect(saved[0]).toMatchObject({ order: 'pl,de' })
  expect([saved[0].preferred].flat().filter(Boolean)).toEqual([])
  expect(saved.map(field => field.withoutCode)).toEqual([0, 0, 0])

  // The builder shows the saved form the same way.
  await openBuilder(page, 'spn-legacy-builder', 0)
  expect(await order.shown(page)).toEqual(['pl', 'de'])
  await closeDrawer(page)
  await openFieldSettings(page, 1)
  await openAdvanced(page)
  await expect(format).toHaveValue('digits')

  expect(errors).toEqual([])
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

test('the settings of the field are in the language of the site', async ({ page }) => {
  const errors = await openBuilder(page, 'spn-builder', 0, '&spn_site_locale=uk', null)

  await expect(page.locator('#nf-drawer label[for="default_country"]')).toContainText(translation('uk', 'Default Country'))
  await expect(page.locator('#nf-drawer .spn-country-order label').first()).toContainText(translation('uk', 'Country Order'))
  await expect(page.locator('#nf-drawer .spn-country-order__confirm')).toHaveText(translation('uk', 'Add'))
  expect(errors).toEqual([])
})

/**
 * The "Plugins" page. Its tests are in this file, which runs in one worker:
 * two logins of the same user at the same moment can drop the session of
 * one another.
 */
const PLUGIN_SLUG = 'smart-phone-addon-for-ninja-forms'

const NEW_TAB = '(opens in a new tab)'

const ROW_LINKS = [
  { text: 'How to use?', place: '.row-actions', newTab: false, href: /^https:\/\/github\.com\/JDI-company\/Smart-Phone-for-Ninja-Forms#readme$/ },
  { text: 'Support', place: '.plugin-version-author-uri', newTab: true, href: /^https:\/\/github\.com\/JDI-company\/Smart-Phone-for-Ninja-Forms\/issues$/ },
  { text: 'Support us', place: '.plugin-version-author-uri', newTab: true, href: new RegExp(`^https://wordpress\\.org/support/plugin/${PLUGIN_SLUG}/reviews/#new-post$`) }
]

/** The row of the plugin on the "Plugins" page. */
const pluginRow = page => page.locator(`tr[data-slug="${PLUGIN_SLUG}"]`)

/** The name of a link of the row as a screen reader says it, in a language of the site. */
const linkName = ({ text, newTab }, locale) => {
  const say = message => (locale ? translation(locale, message) : message)

  return newTab ? `${say(text)} ${say(NEW_TAB)}` : say(text)
}

test('the row of the plugin has the links to the documentation, the issues and the reviews', async ({ page }) => {
  await signIn(page)
  await page.goto('/wp-admin/plugins.php')

  for (const rowLink of ROW_LINKS) {
    const { text, place, href, newTab } = rowLink
    const link = pluginRow(page).locator(place).getByRole('link', { name: linkName(rowLink), exact: true })

    await expect(link, text).toHaveAttribute('href', href)

    if (newTab) {
      // The links that leave the site open in a new tab, which the name of the link says.
      await expect(link, text).toHaveAttribute('target', '_blank')
      await expect(link, text).toHaveAttribute('rel', /noopener/)
      // The words for a screen reader are not shown.
      await expect(link, text).toHaveText(new RegExp(`^${text}\\s`))
      await expect(link.locator('.screen-reader-text'), text).toHaveCSS('position', 'absolute')
    } else {
      await expect(link, text).not.toHaveAttribute('target')
    }
  }

  // The rows of the other plugins are left as they are.
  await expect(page.locator('#the-list').getByRole('link', { name: linkName(ROW_LINKS[2]), exact: true })).toHaveCount(1)
})

test('the links and the description of the plugin are translated', async ({ page }) => {
  await signIn(page)
  await page.goto('/wp-admin/plugins.php?spn_site_locale=uk')

  for (const rowLink of ROW_LINKS) {
    await expect(pluginRow(page).locator(rowLink.place).getByRole('link', { name: linkName(rowLink, 'uk'), exact: true }), rowLink.text).toBeVisible()
  }

  // The description says what the plugin does, not how it is called.
  await expect(pluginRow(page).locator('.plugin-description')).toContainText('Ninja Forms')
  await expect(pluginRow(page).locator('.plugin-description')).not.toContainText('Smart Phone Addon')
  await expect(pluginRow(page).locator('.plugin-description')).not.toContainText('Adds the')
})

test('the plugin shows no notice in the admin area', async ({ page }) => {
  await signIn(page)

  for (const address of ['/wp-admin/plugins.php', '/wp-admin/index.php', '/wp-admin/admin.php?page=ninja-forms']) {
    await page.goto(address)
    // Not the table of the plugins: WordPress itself tells there about a new
    // version of a plugin.
    await expect(page.locator('.notice:not(#the-list *), .updated:not(#the-list *), .error:not(#the-list *)').filter({ hasText: /Smart Phone/i }), address).toHaveCount(0)
  }
})
