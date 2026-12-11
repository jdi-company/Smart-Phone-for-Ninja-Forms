/**
 * Takes the screenshots of the plugin: .wordpress-org/screenshot-*.png, which
 * the plugin page of WordPress.org and README.md show.
 *
 * - The showcase (dev/showcase.js): every example is a real field of a demo
 *   form, photographed alone in the state the example describes. The pictures
 *   of a category are then laid out on one sheet with their captions.
 * - screenshot-1.png is a copy of the banner (banner-1544x500.png).
 * - The admin area: the settings of the field in the form builder and the row
 *   of the plugin on the "Plugins" page.
 *
 * Needs the running local site with the demo content (npm run env:start).
 *
 * Usage: npm run screenshots              all of them
 *        npm run screenshots -- 2 6       only screenshot-2.png and screenshot-6.png
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const require = createRequire(import.meta.url)
const { categories } = require('./showcase.js')

const BASE_URL = process.env.WP_BASE_URL || 'http://localhost:8891'
const OUTPUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.wordpress-org')
// Pixels of the picture per pixel of the page: sharp on a high-density screen.
const SCALE = 2
// A picture of one example, in pixels of the page.
const SHOT_WIDTH = 348
const SHOT_PADDING = 14
// The admin area has more on a screen: its pictures are less dense.
const ADMIN_SCALE = 1.5

const wanted = process.argv.slice(2).map(Number).filter(Boolean)
const isWanted = file => wanted.length === 0 || wanted.includes(Number(file.match(/\d+/)[0]))

/**
 * The form is as wide as the picture from the start: the field measures
 * itself when it is created.
 */
const NARROW = `
  html, body { background: #fff !important; min-height: 1200px; margin: 0 !important; }
  header, footer, #wpadminbar, .wp-block-post-title, .entry-content > p, .wp-block-post-content > p,
  .nf-before-form-content, .nf-after-form-content, .submit-container { display: none !important; }
  .wp-site-blocks, main, .entry-content, .wp-block-post-content, .wp-block-group {
    margin: 0 !important; padding: 0 !important; max-width: none !important;
  }
  .nf-form-cont { position: absolute; top: ${SHOT_PADDING}px; inset-inline-start: ${SHOT_PADDING}px; width: ${SHOT_WIDTH - 2 * SHOT_PADDING}px; }
  /* The pictures do not wait for the animations. */
  *, *::before, *::after { transition: none !important; animation: none !important; caret-color: transparent !important; }
`

/** Only the field of the example stays on the page. */
const ALONE = `
  .nf-field-container:not(.spn-shot) { display: none !important; }
  .spn-shot { margin: 0 !important; }
`

/**
 * The picture of one example of the showcase.
 *
 * @param {import('@playwright/test').Browser} browser
 * @param {Object} category Category of the showcase.
 * @param {number} index    Which example of the category.
 * @returns {Promise<Buffer>} PNG.
 */
async function shootExample (browser, category, index) {
  const example = category.examples[index]
  // Wider than the picture: in a narrow window the list of the countries
  // covers the whole screen, as on a phone.
  const context = await browser.newContext({ baseURL: BASE_URL, viewport: { width: 900, height: 900 }, deviceScaleFactor: SCALE })
  const page = await context.newPage()

  // ipinfo.io is never called for real.
  await page.route(/^https?:\/\/ipinfo\.io(?:\/|$)/, route => example.ipCountry
    ? route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ country: example.ipCountry }) })
    : route.abort())

  await page.addInitScript(css => {
    document.addEventListener('DOMContentLoaded', () => {
      document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }))
    })
  }, NARROW)

  const utils = page.waitForResponse(/\/dist\/utils\.js/)

  await page.goto(`/${category.slug}/${example.locale ? `?spn_site_locale=${example.locale}` : ''}`)
  await page.locator('.nf-form-cont .submit-container').first().waitFor({ state: 'attached' })

  const container = page.locator('.nf-field-container.spn-container').nth(index)
  const input = container.locator('input[type="tel"]')

  await container.evaluate(element => element.classList.add('spn-shot'))
  await page.addStyleTag({ content: ALONE })
  // The example numbers and the formatting come with the utilities.
  await (await utils).finished()
  await page.waitForTimeout(300)

  if (example.type) {
    await input.click()
    await input.pressSequentially(example.type)
  }

  if (example.submit) {
    // The button is hidden. The other fields of the form are empty, so
    // nothing is sent while one of them is required or the number is wrong.
    await input.blur()
    await page.locator('.nf-form-cont .submit-container input').evaluate(button => button.click())
    await page.waitForTimeout(600)
  }

  if (example.open) {
    await container.locator('.iti__selected-country').click()
    await container.locator('.iti__country-list').waitFor()

    if (example.search) {
      await container.locator('.iti__search-input').pressSequentially(example.search)
    } else {
      // The list is scrolled to the selected country: whole rows, with the
      // country before the selected one.
      await container.locator('.iti__country-list').evaluate(list => {
        const selected = list.querySelector('[aria-selected="true"]') ?? list.firstElementChild
        const row = selected.getBoundingClientRect().height
        const offset = selected.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop

        list.scrollTop = Math.max(0, offset - row)
      })
    }
  }

  await page.waitForTimeout(200)

  // Right to left: the form is at the right edge of the page.
  const box = await page.locator('.nf-form-cont').first().boundingBox()
  const shot = await page.screenshot({
    clip: { x: Math.max(0, box.x - SHOT_PADDING), y: 0, width: SHOT_WIDTH, height: category.height }
  })

  await context.close()

  return shot
}

/** The text as HTML. */
const escape = text => text.replace(/[&<>"]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[character]))

/**
 * One sheet with the pictures of a category and their captions.
 *
 * @param {import('@playwright/test').Browser} browser
 * @param {Object}   category Category of the showcase.
 * @param {Buffer[]} shots    Pictures of its examples.
 * @returns {Promise<Buffer>} PNG.
 */
async function composeSheet (browser, category, shots) {
  const cards = category.examples.map((example, index) => `
    <figure>
      <figcaption><strong>${escape(example.title)}</strong><span>${escape(example.note)}</span></figcaption>
      <img src="data:image/png;base64,${shots[index].toString('base64')}" width="${SHOT_WIDTH}" height="${category.height}" alt="">
    </figure>`).join('')

  const html = `<!doctype html><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    body { margin: 0; font: 15px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; color: #1d2327; background: #f0f2f5; }
    main { width: 1200px; padding: 36px 36px 40px; }
    h1 { margin: 0; font-size: 30px; line-height: 1.2; font-weight: 700; letter-spacing: -0.01em; }
    p { margin: 8px 0 26px; font-size: 17px; color: #50575e; }
    section { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
    figure { margin: 0; background: #fff; border: 1px solid #dcdfe4; border-radius: 10px; overflow: hidden; }
    figcaption { padding: 14px 16px 12px; border-bottom: 1px solid #eceef1; height: 92px; }
    strong { display: block; font-size: 16px; }
    span { display: block; margin-top: 3px; font-size: 13.5px; color: #646970; }
    img { display: block; margin: 0 auto; }
  </style><main><h1>${escape(category.title)}</h1><p>${escape(category.lead)}</p><section>${cards}</section></main>`

  const context = await browser.newContext({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: SCALE })
  const page = await context.newPage()

  await page.setContent(html)

  const sheet = await page.locator('main').screenshot()

  await context.close()

  return sheet
}

/**
 * Log in as the default administrator of wp-env.
 *
 * @param {import('@playwright/test').Page} page
 */
async function signIn (page) {
  // Not through the form of the login page: see signIn() in tests/e2e/helpers.js.
  const response = await page.request.post('/wp-login.php', {
    form: { log: process.env.WP_USERNAME || 'admin', pwd: process.env.WP_PASSWORD || 'password' },
    maxRedirects: 0
  })

  if (response.status() !== 302) {
    throw new Error('Could not log in to the local site.')
  }
}

/**
 * Open the settings of a Smart Phone field of a demo form in the form builder.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string}   slug   Page of the form.
 * @param {number}   index  Which Smart Phone field of the form.
 * @param {{name: string, setting: string}[]} groups Groups of the settings to open, each with one of its settings.
 */
async function openFieldSettings (page, slug, index, groups) {
  await page.goto(`/${slug}/`)

  const formId = await page.evaluate(() => window.nfForms[0].id)

  await page.goto(`/wp-admin/admin.php?page=ninja-forms&form_id=${formId}`)
  await page.locator('.nf-field-wrap.spn').nth(index).click()
  await page.waitForFunction(() => Boolean(window.Backbone.Radio.channel('app').request('get:currentDrawer')))
  await page.locator('#nf-drawer h3').first().waitFor()

  for (const { name, setting } of groups) {
    // A group is collapsed at first. Open: one of its settings is on the screen.
    if (!await page.locator(`#nf-drawer ${setting}`).isVisible()) {
      await page.locator('#nf-drawer h3', { hasText: name }).click()
    }

    await page.locator(`#nf-drawer ${setting}`).waitFor()
  }

  // An advertisement of Ninja Forms in the header of the builder.
  await page.addStyleTag({ content: '.nf-cta-bubble { display: none !important; }' })
  // The drawer slides in.
  await page.waitForTimeout(800)
}

/** The screenshots of the admin area: the file and how to take it. */
const admin = [
  {
    file: 'screenshot-6.png',
    viewport: { width: 1200, height: 1610 },
    async shoot (page) {
      await openFieldSettings(page, 'spn-showcase-countries', 1, [{ name: 'Restrictions', setting: '#default_country-search' }])

      return page.screenshot()
    }
  },
  {
    file: 'screenshot-7.png',
    viewport: { width: 1200, height: 1130 },
    async shoot (page) {
      await openFieldSettings(page, 'spn-showcase-validation', 5, [{ name: 'Advanced', setting: '#number_format' }])

      return page.screenshot()
    }
  },
  {
    file: 'screenshot-8.png',
    viewport: { width: 1280, height: 800 },
    async shoot (page) {
      await page.goto('/wp-admin/plugins.php')

      const row = page.locator('tr[data-slug="smart-phone-addon-for-ninja-forms"]')
      return row.screenshot()
    }
  }
]

const browser = await chromium.launch()

fs.mkdirSync(OUTPUT, { recursive: true })

try {
  // The first screenshot is the banner of the plugin, which is drawn, not taken.
  if (isWanted('screenshot-1.png')) {
    fs.copyFileSync(path.join(OUTPUT, 'banner-1544x500.png'), path.join(OUTPUT, 'screenshot-1.png'))
    console.log('screenshot-1.png: a copy of banner-1544x500.png')
  }

  for (const category of categories.filter(category => isWanted(category.file))) {
    const shots = []

    for (let index = 0; index < category.examples.length; index++) {
      shots.push(await shootExample(browser, category, index))
    }

    fs.writeFileSync(path.join(OUTPUT, category.file), await composeSheet(browser, category, shots))
    console.log(`${category.file}: ${category.title}`)
  }

  const screens = admin.filter(screen => isWanted(screen.file))

  if (screens.length) {
    const context = await browser.newContext({ baseURL: BASE_URL, deviceScaleFactor: ADMIN_SCALE })
    const page = await context.newPage()

    await signIn(page)

    for (const screen of screens) {
      await page.setViewportSize(screen.viewport)
      fs.writeFileSync(path.join(OUTPUT, screen.file), await screen.shoot(page))
      console.log(screen.file)
    }

    await context.close()
  }
} finally {
  await browser.close()
}
