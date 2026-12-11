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
  const setting = page.locator('#nf-drawer #default_country-search')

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

/**
 * Click what can be at the bottom of the drawer. The "Full screen" link of
 * the builder lies over that corner, and a click that was stopped by it is
 * tried again with the page scrolled sideways, which uncovers the menu of
 * the builder. So the element is put in the middle of the drawer first.
 *
 * @param {import('@playwright/test').Locator} locator
 */
async function clickInDrawer (locator) {
  await locator.evaluate(element => element.scrollIntoView({ block: 'center', inline: 'nearest' }))
  await locator.click()
}

/**
 * A setting with a list of countries in the drawer: "Only Countries",
 * "Exclude Countries" or "Country Order".
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} name Key of the setting.
 */
function countries (page, name) {
  const root = page.locator(`#nf-drawer .spn-countries:has(#${name})`)
  const search = root.locator('.spn-countries__input')
  /** A found choice in the list under the search box. */
  const option = code => root.locator(`[role="option"][data-code="${code}"]`)
  const button = (code, action) => root.locator(`.spn-countries__item[data-code="${code}"] button[data-action="${action}"]`)

  const setting = {
    root,
    search,
    option,
    button,
    /** The "Add" button next to the search box. */
    confirm: root.locator('.spn-countries__add'),
    /** The found choices, as the list under the search box shows them. */
    found: () => root.locator('[role="option"]').evaluateAll(options => options.map(element => element.dataset.code)),
    /** The countries of the setting, in their order. */
    codes: async () => (await root.locator(`#${name}`).inputValue()).split(',').filter(Boolean),
    /** The countries as the list shows them. */
    shown: () => root.locator('.spn-countries__item').evaluateAll(items => items.map(item => item.dataset.code)),
    /** Find a choice by its code and add it with a click. */
    async add (code) {
      await search.evaluate(element => element.scrollIntoView({ block: 'center', inline: 'nearest' }))
      await search.fill(code)
      await option(code).click()
      await expect(option(code)).toHaveCount(0)
    },
    press: (code, action) => clickInDrawer(button(code, action)),
    /** Why a choice can't be added: the text next to it. Null when it can be. */
    async blocked (code) {
      await search.fill(code)
      await expect(option(code)).toBeVisible()

      const reason = await option(code).getAttribute('aria-disabled') === 'true' ? await option(code).locator('.spn-countries__reason').textContent() : null

      await search.fill('')
      await search.press('Escape')
      await expect(option(code)).toHaveCount(0)

      return reason
    },
    canAdd: async code => await setting.blocked(code) === null,
    /** Replace the countries of the setting. */
    async set (codes) {
      for (const code of await setting.shown()) {
        // "All" of "Only Countries" has no button: a country replaces it.
        if (await button(code, 'remove').count()) {
          await setting.press(code, 'remove')
        }
      }

      for (const code of codes) {
        if (!(await setting.codes()).includes(code)) {
          await setting.add(code)
        }
      }

      await expect.poll(() => setting.codes()).toEqual(codes)
    }
  }

  return setting
}

/** What the field that is open in the drawer has in a setting. */
function saved (page, name, index = 0) {
  return page.evaluate(([name, index]) => window.Backbone.Radio.channel('fields').request('get:collection').where({ type: 'spn' })[index].get(name), [name, index])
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
  const byDefault = countries(page, 'default_country')

  await byDefault.search.click()

  const offered = await byDefault.found()

  await byDefault.search.press('Escape')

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

/**
 * A setting with a group of checkboxes in the open drawer ("Valid Number Types").
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} name Name of the setting.
 */
function choices (page, name) {
  const boxes = page.locator(`#nf-drawer #${name} input[type="checkbox"]`)

  return {
    /** The values of the ticked checkboxes. */
    ticked: () => boxes.evaluateAll(inputs => inputs.filter(input => input.checked).map(input => input.value)),

    /** Tick exactly these, by clicking: as a user does. */
    async set (values) {
      for (const box of await boxes.all()) {
        await box.setChecked(values.includes(await box.getAttribute('value')))
      }
    }
  }
}

test('the country settings keep each other consistent', async ({ page }) => {
  const errors = await openBuilder(page)
  const only = countries(page, 'only_countries')
  const exclude = countries(page, 'exclude_countries')
  const order = countries(page, 'country_order')
  const byDefault = countries(page, 'default_country')

  // Start from a known state: the form keeps what the previous run has saved.
  await only.set(['all'])
  await exclude.set([])
  await order.set([])

  // "All" is only "All": it stays until a country replaces it.
  expect(await only.shown()).toEqual(['all'])
  await expect(only.button('all', 'remove')).toHaveCount(0)
  expect(await exclude.canAdd('pl')).toBe(true)

  // A country added to "All" replaces it, and "All" replaces the countries.
  await only.add('ua')
  await expect.poll(() => only.shown()).toEqual(['ua'])
  expect(await saved(page, 'only_countries')).toEqual(['ua'])
  await only.add('all')
  await expect.poll(() => only.shown()).toEqual(['all'])
  expect(await saved(page, 'only_countries')).toEqual(['all'])

  // Nothing chosen is "All" too.
  await only.add('ua')
  await only.press('ua', 'remove')
  await expect.poll(() => only.shown()).toEqual(['all'])

  // Only the listed countries can be excluded, preferred or set as the default one.
  await only.set(['de', 'ua', 'pl'])

  for (const setting of [exclude, order]) {
    expect(await setting.blocked('us')).toBe('Not in “Only Countries”')
    expect(await setting.canAdd('ua')).toBe(true)
  }

  expect(await byDefault.blocked('us')).toBe('Not in “Only Countries”')
  expect(await byDefault.canAdd('ua')).toBe(true)

  // An excluded country can't be in the order or the default one.
  await order.set(['de', 'ua'])
  await exclude.add('de')
  await expect.poll(() => order.codes()).toEqual(['ua'])
  expect(await order.shown()).toEqual(['ua'])
  expect(await order.blocked('de')).toBe('Already in “Exclude Countries”')
  expect(await byDefault.blocked('de')).toBe('Already in “Exclude Countries”')
  expect(await order.canAdd('pl')).toBe(true)
  // A country that is in a setting already can't be added again.
  expect(await order.blocked('ua')).toBe('Already added')
  expect(await exclude.blocked('de')).toBe('Already added')

  // A narrower list removes the choices that are not in it any more.
  await only.press('de', 'remove')
  await expect.poll(() => exclude.codes()).toEqual([])
  await only.press('ua', 'remove')
  await expect.poll(() => order.codes()).toEqual([])
  expect(await only.shown()).toEqual(['pl'])

  // "European countries" covers the European countries one by one.
  await only.set(['fr', 'us'])
  await only.add('european')
  await expect.poll(() => only.shown()).toEqual(['us', 'european'])
  expect(await only.blocked('fr')).toBe('Already in “European countries”')
  expect(await only.canAdd('ca')).toBe(true)
  expect(await exclude.canAdd('fr')).toBe(true)
  expect(await exclude.canAdd('us')).toBe(true)
  expect(await exclude.canAdd('ca')).toBe(false)

  // The settings are shown the same way when the field is opened again.
  await exclude.add('fr')
  await closeDrawer(page)
  await expect(only.root).toBeHidden()
  await openFieldSettings(page)

  expect(await only.shown()).toEqual(['us', 'european'])
  expect(await exclude.shown()).toEqual(['fr'])
  expect(await order.canAdd('fr')).toBe(false)
  expect(await order.canAdd('ca')).toBe(false)
  expect(await order.canAdd('it')).toBe(true)

  expect(errors).toEqual([])
})

test('a country is found by its name, its code or its dial code and added from the keyboard', async ({ page }) => {
  const errors = await openBuilder(page)
  const only = countries(page, 'only_countries')
  const exclude = countries(page, 'exclude_countries')
  const spoken = page.locator('#a11y-speak-polite')

  await only.set(['all'])
  await exclude.set([])

  // The search box is the one the label of the setting names.
  await expect(page.getByRole('combobox', { name: /^Exclude Countries/ })).toHaveId('exclude_countries-search')
  await expect(page.getByRole('listbox', { name: /^Exclude Countries/ })).toHaveCount(0)
  await expect(exclude.search).toHaveAttribute('aria-expanded', 'false')
  await expect(exclude.confirm).toBeDisabled()

  // A part of the name, in any case and without the accents; the name in
  // the language of the country too.
  await exclude.search.pressSequentially('UKR')
  expect(await exclude.found()).toEqual(['ua'])
  await expect(exclude.search).toHaveAttribute('aria-expanded', 'true')
  await expect(exclude.option('ua')).toContainText('+380')
  await expect(spoken).toContainText('Countries found: 1')
  await exclude.search.fill('osterreich')
  expect(await exclude.found()).toEqual(['at'])
  await exclude.search.fill('укра')
  expect(await exclude.found()).toEqual(['ua'])
  // A word in the middle of the name.
  await exclude.search.fill('kingdom')
  expect(await exclude.found()).toEqual(['gb'])

  // The two-letter code comes before the names that start with it.
  await exclude.search.fill('de')
  expect((await exclude.found()).slice(0, 2)).toEqual(['de', 'dk'])

  // The dial code, with the plus or without it: the main country of the code first.
  await exclude.search.fill('+44')
  expect(await exclude.found()).toEqual(['gb', 'gg', 'im', 'je'])
  await exclude.search.fill('380')
  expect(await exclude.found()).toEqual(['ua'])

  // Nothing found is said, not shown as an empty list.
  await exclude.search.fill('qqq')
  await expect(exclude.root.locator('.spn-countries__empty')).toBeVisible()
  await expect(exclude.root.locator('.spn-countries__empty')).toHaveText('No countries found')
  await expect(exclude.search).toHaveAttribute('aria-expanded', 'false')
  await expect(exclude.confirm).toBeDisabled()
  await expect(spoken).toContainText('No countries found')

  // Escape closes the list of the found countries, not the settings of the field.
  await exclude.search.fill('pol')
  await expect(exclude.option('pl')).toBeVisible()
  await exclude.search.press('Escape')
  await expect(exclude.option('pl')).toHaveCount(0)
  expect(await drawerIsOpen(page)).toBe(true)
  await expect(exclude.search).toHaveValue('pol')

  // The arrows open the list again and walk through it; Enter adds the highlighted country.
  await exclude.search.press('ArrowDown')
  await expect(exclude.option('pl')).toHaveAttribute('aria-selected', 'true')
  await expect(exclude.search).toHaveAttribute('aria-activedescendant', await exclude.option('pl').getAttribute('id'))
  await exclude.search.press('ArrowDown')
  await expect(exclude.option('pf')).toHaveAttribute('aria-selected', 'true')
  await exclude.search.press('ArrowUp')
  await expect(exclude.option('pl')).toHaveAttribute('aria-selected', 'true')
  await exclude.search.press('Enter')
  await expect.poll(() => exclude.shown()).toEqual(['pl'])
  await expect(spoken).toContainText(/Poland.* added/)
  // The next country is typed at once.
  await expect(exclude.search).toBeFocused()
  await expect(exclude.search).toHaveValue('')
  await expect(exclude.option('pl')).toHaveCount(0)

  // The "Add" button adds the highlighted country too, with the keyboard as well.
  await exclude.search.pressSequentially('germ')
  await expect(exclude.confirm).toBeEnabled()
  await exclude.search.press('Tab')
  await expect(exclude.confirm).toBeFocused()
  await page.keyboard.press('Enter')
  await expect.poll(() => exclude.shown()).toEqual(['pl', 'de'])

  // A click on the button adds the country too, and the next one is typed at once.
  await exclude.search.pressSequentially('ital')
  await exclude.confirm.click()
  await expect.poll(() => exclude.shown()).toEqual(['pl', 'de', 'it'])
  await expect(exclude.search).toBeFocused()
  await exclude.press('it', 'remove')

  // Enter that accepts the text of an input method (Japanese, Chinese,
  // Korean) is not for the list.
  await exclude.search.fill('fran')
  await exclude.search.dispatchEvent('keydown', { key: 'Enter', isComposing: true })
  expect(await exclude.codes()).toEqual(['pl', 'de'])
  await expect(exclude.option('fr')).toBeVisible()

  // A country that is added already is found, but it can't be added again.
  await exclude.search.fill('poland')
  await expect(exclude.option('pl')).toHaveAttribute('aria-disabled', 'true')
  await expect(exclude.confirm).toBeDisabled()
  await exclude.search.press('Enter')
  expect(await exclude.codes()).toEqual(['pl', 'de'])
  await exclude.search.fill('')
  await exclude.search.press('Escape')

  // The list goes away when the search is left.
  await exclude.search.fill('fr')
  await expect(exclude.option('fr')).toBeVisible()
  await countries(page, 'default_country').search.focus()
  await expect(exclude.option('fr')).toHaveCount(0)

  // Every chosen country has its own button to remove it; the keyboard
  // stays in the list.
  await expect(exclude.button('pl', 'remove')).toHaveAccessibleName(/^Remove: Poland/)
  await exclude.press('pl', 'remove')
  await expect.poll(() => exclude.shown()).toEqual(['de'])
  await expect(spoken).toContainText(/Poland.* removed/)
  await expect(exclude.button('de', 'remove')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect.poll(() => exclude.shown()).toEqual([])
  await expect(exclude.search).toBeFocused()

  // Only "Country Order" has the buttons that move a country.
  await expect(exclude.root.locator('button[data-action="up"]')).toHaveCount(0)

  expect(errors).toEqual([])
})

test('"Default Country" shows its country and is changed by a search', async ({ page }) => {
  const errors = await openBuilder(page)
  const only = countries(page, 'only_countries')
  const byDefault = countries(page, 'default_country')
  const box = byDefault.search

  await only.set(['all'])
  await countries(page, 'exclude_countries').set([])
  await byDefault.add('gb')

  // One country and nothing to add or to remove: the box names it.
  await expect(page.getByRole('combobox', { name: /^Default Country/ })).toHaveId('default_country-search')
  await expect(box).toHaveValue(/^United Kingdom/)
  await expect(byDefault.confirm).toHaveCount(0)
  await expect(byDefault.root.locator('.spn-countries__item')).toHaveCount(0)

  // A click offers every country, with the current one highlighted.
  await box.click()
  expect((await byDefault.found()).length).toBe(ALL_COUNTRIES.length)
  await expect(byDefault.option('gb')).toHaveAttribute('aria-selected', 'true')
  await expect(byDefault.option('gb')).toBeInViewport()

  // The wheel scrolls the list of the countries, not the settings around it.
  const dropdown = byDefault.root.locator('.spn-countries__dropdown')
  const scrolled = () => dropdown.evaluate(element => [element.scrollTop, element.closest('#nf-drawer').scrollTop])
  const [listBefore, drawerBefore] = await scrolled()

  await dropdown.hover()
  await page.mouse.wheel(0, -120)
  await expect.poll(async () => (await scrolled())[0]).toBeLessThan(listBefore)
  expect((await scrolled())[1]).toBe(drawerBefore)
  await box.click()

  // What is typed replaces the name and is searched for: by the dial code,
  await page.keyboard.type('+380')
  await expect(box).toHaveValue('+380')
  expect(await byDefault.found()).toEqual(['ua'])
  // and Escape brings the country back without closing the settings.
  await page.keyboard.press('Escape')
  await expect(box).toHaveValue(/^United Kingdom/)
  expect(await drawerIsOpen(page)).toBe(true)
  expect(await saved(page, 'default_country')).toBe('gb')

  // by a part of the name, chosen with Enter.
  await page.keyboard.type('ukr')
  await expect(byDefault.option('ua')).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('Enter')
  await expect(box).toHaveValue(/^Ukraine/)
  await expect(box).toBeFocused()
  await expect(page.locator('#a11y-speak-polite')).toContainText(/^Ukraine/)
  await expect(byDefault.option('ua')).toHaveCount(0)
  // The code of the country is saved, as the select this setting was before saved it.
  expect(await saved(page, 'default_country')).toBe('ua')
  expect(await byDefault.codes()).toEqual(['ua'])

  // A text that was typed and left is not a choice.
  await box.fill('zzz')
  await expect(byDefault.root.locator('.spn-countries__empty')).toBeVisible()
  await box.press('Enter')
  await only.search.focus()
  await expect(box).toHaveValue(/^Ukraine/)
  await box.fill('')
  await only.search.focus()
  await expect(box).toHaveValue(/^Ukraine/)
  expect(await saved(page, 'default_country')).toBe('ua')

  // The country is the same when the field is opened again, and after undo.
  await closeDrawer(page)
  await openFieldSettings(page)
  await expect(box).toHaveValue(/^Ukraine/)

  // A country the field does not offer can't become the default one; the
  // current one stays as it is.
  await only.set(['pl', 'de'])
  await expect(box).toHaveValue(/^Ukraine/)
  expect(await byDefault.blocked('fr')).toBe('Not in “Only Countries”')
  await box.fill('fr')
  await box.press('Enter')
  expect(await saved(page, 'default_country')).toBe('ua')
  await box.press('Escape')
  await byDefault.add('pl')
  await expect(box).toHaveValue(/^Poland/)

  // Leave the form as the other tests expect it.
  await only.set(['all'])
  await publish(page)
  await openPage(page, 'spn-builder')
  await expect.poll(() => phoneField(page).country()).toBe('pl')

  expect(errors).toEqual([])
})

test('settings saved in the builder work on the front end', async ({ page }) => {
  await openBuilder(page)

  const byDefault = countries(page, 'default_country')
  const only = countries(page, 'only_countries')
  const exclude = countries(page, 'exclude_countries')
  // Always change something: the form keeps what the previous run has saved.
  const country = (await byDefault.codes())[0] === 'ua' ? 'pl' : 'ua'

  await exclude.set([])
  // The number typed below is a mobile one: another test changes the kinds.
  await choices(page, 'valid_number_types').set(['mobile', 'fixed_line'])
  await only.set([country, 'de', 'fr'])
  await byDefault.add(country)
  expect(await saved(page, 'default_country')).toBe(country)
  await countries(page, 'country_order').set(['de'])
  await exclude.set(['fr'])

  await publish(page)

  const { problems } = await openPage(page, 'spn-builder')
  const field = phoneField(page)

  await expect.poll(() => field.country()).toBe(country)
  expect(await field.countries()).toEqual(['de', country])

  expect(problems).toEqual([])

  // The values are saved as before the settings got their search: "Only
  // Countries" and "Exclude Countries" as lists, the order as a text.
  await openBuilder(page)
  expect(await saved(page, 'only_countries')).toEqual([country, 'de', 'fr'])
  expect(await saved(page, 'exclude_countries')).toEqual(['fr'])
  expect(await saved(page, 'country_order')).toBe('de')
})

test('"Country Order" is put in order in the builder and kept on the front end', async ({ page }) => {
  const errors = await openBuilder(page)
  const order = countries(page, 'country_order')

  await countries(page, 'only_countries').set(['all'])
  await countries(page, 'exclude_countries').set([])
  await order.set(['ua', 'pl', 'de'])
  expect(await order.shown()).toEqual(['ua', 'pl', 'de'])

  // The first country can't go up, the last one can't go down.
  await expect(order.button('ua', 'up')).toBeDisabled()
  await expect(order.button('de', 'down')).toBeDisabled()

  // A screen reader is told what has changed: the list itself is rendered again.
  const spoken = page.locator('#a11y-speak-polite')

  await order.press('de', 'up')
  await expect.poll(() => order.codes()).toEqual(['ua', 'de', 'pl'])
  await expect(spoken).toContainText(/Germany.* moved to position 2 of 3/)
  // The keyboard stays on the button that was pressed.
  await expect(order.button('de', 'up')).toBeFocused()
  await order.press('ua', 'down')
  await expect.poll(() => order.codes()).toEqual(['de', 'ua', 'pl'])
  await expect(spoken).toContainText(/Ukraine.* moved to position 2 of 3/)
  await order.press('ua', 'remove')
  await expect.poll(() => order.codes()).toEqual(['de', 'pl'])
  await expect(spoken).toContainText(/Ukraine.* removed/)
  await order.add('fr')
  await expect.poll(() => order.shown()).toEqual(['de', 'pl', 'fr'])
  await expect(spoken).toContainText(/France.* added, position 3 of 3/)
  expect(await saved(page, 'country_order')).toBe('de,pl,fr')

  // The order is the same when the field is opened again.
  await closeDrawer(page)
  await openFieldSettings(page)
  expect(await order.shown()).toEqual(['de', 'pl', 'fr'])

  await publish(page)
  await openPage(page, 'spn-builder')
  expect((await phoneField(page).countries()).slice(0, 3)).toEqual(['de', 'pl', 'fr'])
  expect(errors).toEqual([])
})

test('"Valid Number Types" with nothing selected stays empty: a number of any kind', async ({ page }) => {
  const errors = await openBuilder(page)
  const types = choices(page, 'valid_number_types')

  // A group with a name, under which the checkboxes are: not a list to Ctrl-click in.
  await expect(page.getByRole('group', { name: 'Valid Number Types' })).toBeVisible()
  const tollFree = page.getByRole('checkbox', { name: 'Toll free' })

  await tollFree.focus()
  await page.keyboard.press('Space')
  expect(await types.ticked()).toContain('toll_free')
  // The keyboard stays where it was: the next kind is one Tab away.
  await expect(tollFree).toBeFocused()

  await types.set(['toll_free'])
  await publish(page)
  await openPage(page, 'spn-builder')
  await expect(phoneField(page).input).toHaveAttribute('data-number-types', 'toll_free')

  await openBuilder(page)
  expect(await types.ticked()).toEqual(['toll_free'])
  // A list is saved, as the multiple select this setting was before saved it.
  expect(await saved(page, 'valid_number_types')).toEqual(['toll_free'])
  await types.set([])
  await publish(page)
  await openPage(page, 'spn-builder')
  // Not the default kinds again.
  await expect(phoneField(page).input).toHaveAttribute('data-number-types', '')

  await openBuilder(page)
  expect(await types.ticked()).toEqual([])

  // Leave the form as the other tests expect it.
  await types.set(['mobile', 'fixed_line'])
  await publish(page)

  expect(errors).toEqual([])
})

test('the settings of a field saved by 1.4.0 are moved to the new ones', async ({ page }) => {
  // "Preferred Countries" of the first field of the form.
  const errors = await openBuilder(page, 'spn-legacy', 0)

  expect(await countries(page, 'country_order').shown()).toEqual(['pl', 'de'])
  await expect(page.locator('#nf-drawer #strict_mode')).toBeChecked()
  await expect(page.locator('#nf-drawer #placeholder_type')).toHaveValue('example')
  expect(await choices(page, 'valid_number_types').ticked()).toEqual(['mobile', 'fixed_line'])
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
  expect(await countries(page, 'country_order').shown()).toEqual(['pl', 'de'])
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

  await expect(page.locator('#nf-drawer label[for="default_country-search"]')).toContainText(translation('uk', 'Default Country'))
  const order = countries(page, 'country_order')

  await expect(order.root.locator('label')).toContainText(translation('uk', 'Country Order'))
  await expect(order.confirm).toHaveText(translation('uk', 'Add'))
  await expect(order.search).toHaveAttribute('placeholder', translation('uk', 'Add a country…'))
  // What the search says: nothing found, and why a country can't be added.
  await order.search.fill('qqq')
  await expect(order.root.locator('.spn-countries__empty')).toHaveText(translation('uk', 'No countries found'))
  await countries(page, 'only_countries').set(['all'])
  await countries(page, 'exclude_countries').set(['fr'])
  expect(await order.blocked('fr')).toBe(translation('uk', 'Already in “%s”').replace('%s', translation('uk', 'Exclude Countries')))
  await countries(page, 'exclude_countries').set([])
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
