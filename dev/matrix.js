'use strict'

/**
 * Test matrix of the Smart Phone field.
 *
 * One source of truth for the demo content (dev/seed.php) and for the
 * end-to-end tests (tests/e2e): every form listed here is created by
 * `npm run env:seed` on its own page, and the tests read the same settings
 * to know what to expect.
 *
 * Two kinds of forms:
 * - "matrix" forms: one Smart Phone field each. Their settings are a pairwise
 *   (all-pairs) covering array of FACTORS: every value of every setting meets
 *   every value of every other setting in at least one form. This is how we
 *   learn that one setting does not break another one.
 * - "scenario" forms: hand-written cases that a combination of settings cannot
 *   express (other field types next to ours, several fields and forms on one
 *   page, hidden containers, conflicting settings, IP lookup).
 * - "showcase" forms: what the screenshots of the plugin show (dev/showcase.js).
 *
 * Usage: node dev/matrix.js (writes dev/matrix.json for dev/seed.php)
 */

const fs = require('fs')
const path = require('path')
const showcase = require('./showcase.js')

/**
 * Plugin defaults of the Smart Phone field: what a field has right after it
 * was added in the form builder.
 */
const SPN_DEFAULTS = {
  type: 'spn',
  label_pos: 'above',
  required: 0,
  default: '',
  placeholder: '',
  disable_browser_autocomplete: 0,
  custom_name_attribute: 'phone',
  allow_ip_lookup: 0,
  ip_lookup_api_key: '',
  show_selected_dial_code: 0,
  default_country: 'gb',
  country_order: '',
  only_countries: 'all',
  allow_dropdown: 1,
  national_mode: 1,
  auto_hide_dial_code: 1,
  exclude_countries: '',
  format_on_display: 1,
  validation_type: 'practical',
  strict_mode: 1,
  placeholder_type: 'example',
  valid_number_types: 'mobile,fixed_line',
  number_format: 'e164',
  error_invalid: '',
  error_too_short: '',
  error_too_long: '',
  error_country_code: '',
  error_country_not_accepted: ''
}

/**
 * The settings a field saved by 1.4.0 has instead of "Country Order" and
 * "Number Format". None of the settings added in 2.0.0 is saved in it.
 */
const LEGACY_DEFAULTS = {
  preffered_countries: '',
  exclude_country_code_from_submission: 0
}
const ADDED_IN_2 = ['country_order', 'strict_mode', 'placeholder_type', 'valid_number_types', 'number_format', 'error_invalid', 'error_too_short', 'error_too_long', 'error_country_code', 'error_country_not_accepted']

/**
 * Settings and their values to combine. The first value is the default one.
 * Every setting of the field that changes its behavior on the front end is
 * here; settings that only change the look are covered by the scenarios.
 *
 * The "Default value" setting is not a factor on purpose: Ninja Forms strips
 * the leading "+" from it, so "+380501234567" reaches the field as
 * "380501234567". It is covered by the "Conflicting settings" scenario.
 */
const FACTORS = {
  required: [0, 1],
  placeholder: ['', 'Your phone number'],
  disable_browser_autocomplete: [0, 1],
  allow_ip_lookup: [0, 1],
  show_selected_dial_code: [0, 1],
  default_country: ['gb', 'ua', 'us', 'de'],
  country_order: ['', 'ua,pl', 'de,us'],
  only_countries: ['all', 'european', ['ua', 'pl', 'de'], ['ua']],
  allow_dropdown: [1, 0],
  national_mode: [1, 0],
  // Removed from the builder in 2.0.0; forms made before keep the saved value.
  auto_hide_dial_code: [1, 0],
  exclude_countries: ['', ['us', 'ca'], ['pl']],
  format_on_display: [1, 0],
  validation_type: ['practical', 'precise'],
  strict_mode: [1, 0],
  placeholder_type: ['example', 'custom', 'none'],
  number_format: ['e164', 'international', 'national', 'digits']
}

/**
 * Build a pairwise covering array: a short list of combinations in which
 * every pair of values of any two factors is present at least once.
 * Greedy and deterministic: the same factors always give the same list.
 *
 * @param {Object<string, Array>} factors Factor name => list of values.
 * @returns {Array<Object>} Combinations (factor name => value).
 */
function pairwise (factors) {
  const names = Object.keys(factors)
  const uncovered = new Set()
  const pairKey = (a, i, b, j) => `${a}:${i}|${b}:${j}`

  for (let a = 0; a < names.length; a++) {
    for (let b = a + 1; b < names.length; b++) {
      for (let i = 0; i < factors[names[a]].length; i++) {
        for (let j = 0; j < factors[names[b]].length; j++) {
          uncovered.add(pairKey(a, i, b, j))
        }
      }
    }
  }

  // Pairs that a row (factor index => value index) would cover for the first time.
  const gain = (row, a, i) => {
    let count = 0

    for (const [b, j] of row) {
      const key = a < b ? pairKey(a, i, b, j) : pairKey(b, j, a, i)

      if (uncovered.has(key)) {
        count++
      }
    }

    return count
  }

  const rows = []

  while (uncovered.size > 0) {
    // Start the row from the first pair that is still not covered.
    const [first, second] = uncovered.values().next().value.split('|').map(part => part.split(':').map(Number))
    const row = new Map([first, second])

    for (let a = 0; a < names.length; a++) {
      if (row.has(a)) {
        continue
      }

      let best = 0
      let bestGain = -1

      for (let i = 0; i < factors[names[a]].length; i++) {
        const current = gain(row, a, i)

        if (current > bestGain) {
          best = i
          bestGain = current
        }
      }

      row.set(a, best)
    }

    const indexes = [...row].sort((x, y) => x[0] - y[0])

    for (let x = 0; x < indexes.length; x++) {
      for (let y = x + 1; y < indexes.length; y++) {
        uncovered.delete(pairKey(indexes[x][0], indexes[x][1], indexes[y][0], indexes[y][1]))
      }
    }

    rows.push(Object.fromEntries(indexes.map(([a, i]) => [names[a], factors[names[a]][i]])))
  }

  return rows
}

/**
 * Build a Smart Phone field: the plugin defaults overridden by the settings.
 *
 * @param {string} label    Field label.
 * @param {Object} settings Settings to override.
 * @returns {Object}
 */
function spn (label, settings = {}) {
  return { ...SPN_DEFAULTS, label, ...settings }
}

/**
 * Build a Smart Phone field as 1.4.0 has saved it: with the settings that
 * were replaced in 2.0.0 and without the ones that were added.
 *
 * @param {string} label    Field label.
 * @param {Object} settings Settings to override.
 * @returns {Object}
 */
function legacySpn (label, settings = {}) {
  const field = { ...SPN_DEFAULTS, ...LEGACY_DEFAULTS, label, ...settings }

  for (const name of ADDED_IN_2) {
    delete field[name]
  }

  return field
}

/**
 * Describe the settings of a field that differ from the defaults.
 *
 * @param {Object} settings Field settings.
 * @returns {string}
 */
function describe (settings) {
  const changed = Object.keys(SPN_DEFAULTS)
    .filter(name => name !== 'type' && JSON.stringify(settings[name]) !== JSON.stringify(SPN_DEFAULTS[name]))
    .map(name => `${name}: ${[].concat(settings[name]).join(',')}`)

  return changed.length ? changed.join('; ') : 'all settings are default'
}

const cases = pairwise(FACTORS)
const forms = {}

cases.forEach((settings, index) => {
  const number = String(index + 1).padStart(2, '0')

  forms[`spn-matrix-${number}`] = {
    group: 'matrix',
    title: `SPN matrix ${number}`,
    intro: describe(spn('', settings)),
    fields: [spn('Phone', settings)]
  }
})

/**
 * Scenarios: what the matrix can't express.
 */
Object.assign(forms, {
  'spn-default': {
    group: 'scenario',
    title: 'SPN: Default field',
    intro: 'A text field and one required Smart Phone field with the default settings.',
    fields: [
      { type: 'textbox', label: 'Name' },
      spn('Phone', { required: 1 })
    ]
  },
  'spn-several-fields': {
    group: 'scenario',
    title: 'SPN: Several fields in one form',
    intro: 'Four differently configured fields in one form. Each of them must keep its own country, number and settings.',
    fields: [
      spn('Mobile phone (Ukraine)', { default_country: 'ua', custom_name_attribute: 'mobile' }),
      spn('Work phone (Germany, separate dial code)', { default_country: 'de', show_selected_dial_code: 1, custom_name_attribute: 'work' }),
      spn('Home phone (Poland, no country code in the submission)', { default_country: 'pl', number_format: 'digits', custom_name_attribute: 'home' }),
      spn('Fax (France, international mode, precise validation)', { default_country: 'fr', national_mode: 0, validation_type: 'precise', custom_name_attribute: 'fax' })
    ]
  },
  'spn-other-fields': {
    group: 'scenario',
    title: 'SPN: Next to other field types',
    intro: 'The Smart Phone field among the fields of Ninja Forms, including its own Phone field. Our script must not touch any of them.',
    fields: [
      { type: 'firstname', label: 'First name' },
      { type: 'email', label: 'Email' },
      { type: 'phone', label: 'Ninja Forms phone' },
      { type: 'phone', label: 'Ninja Forms phone with a mask', mask: '(999) 999-9999' },
      spn('Smart Phone', { default_country: 'ua', required: 1 }),
      { type: 'textbox', label: 'Text with a custom mask', mask: 'custom', custom_mask: '99-aa' },
      { type: 'number', label: 'Number', num_min: 0, num_max: 100, num_step: 1 },
      { type: 'listcountry', label: 'Country', default: 'UA', options: [] },
      {
        type: 'listselect',
        label: 'Select',
        options: [
          { label: 'One', value: 'one', calc: '', selected: 1, order: 0 },
          { label: 'Two', value: 'two', calc: '', selected: 0, order: 1 }
        ]
      },
      { type: 'date', label: 'Date', date_format: 'YYYY-MM-DD', date_mode: 'date_only' },
      { type: 'checkbox', label: 'Checkbox', checked_value: 'yes', unchecked_value: 'no' },
      { type: 'textarea', label: 'Message' },
      { type: 'hidden', label: 'Hidden', default: 'hidden-value' },
      { type: 'html', label: 'HTML', default: '<p>An HTML block with a phone-like input: <input type="tel" class="spn-foreign-tel" value=""></p>' }
    ]
  },
  'spn-display-settings': {
    group: 'scenario',
    title: 'SPN: Display settings of Ninja Forms',
    intro: 'The settings every Ninja Forms field has: label position, help and description text, CSS classes, input limit, disabled input.',
    fields: [
      spn('Label on the left', { label_pos: 'left', default_country: 'ua' }),
      spn('Label on the right', { label_pos: 'right', default_country: 'ua' }),
      spn('Label below', { label_pos: 'below', default_country: 'ua' }),
      spn('Hidden label', { label_pos: 'hidden', default_country: 'ua', placeholder: 'Hidden label' }),
      spn('Help and description', { default_country: 'ua', help_text: '<p>Help text of the field.</p>', desc_text: '<p>Description of the field.</p>' }),
      spn('Custom CSS classes', { default_country: 'ua', container_class: 'spn-test-container', element_class: 'spn-test-element' }),
      spn('Input limit of 9 characters', { default_country: 'ua', input_limit: 9, input_limit_type: 'characters', input_limit_msg: 'character(s) left' }),
      spn('Disabled input with a default value', { default_country: 'ua', disable_input: 1, default: '+380501234567' }),
      spn('Separate dial code and label on the left', { label_pos: 'left', default_country: 'us', show_selected_dial_code: 1 }),
      // The template of the field prints the settings into attributes of the input.
      spn('Settings with quotes in them', { default_country: 'ua', allow_ip_lookup: 1, ip_lookup_api_key: 'key" data-injected="1', validation_type: 'precise" data-injected="2' }),
      spn('IP lookup switched off, its key still saved', { default_country: 'ua', allow_ip_lookup: 0, ip_lookup_api_key: 'saved-key' })
    ]
  },
  'spn-conflicts': {
    group: 'scenario',
    title: 'SPN: Conflicting settings',
    intro: 'Settings that contradict each other. The field must stay usable in every case.',
    fields: [
      spn('Default country is excluded', { default_country: 'us', exclude_countries: ['us', 'ca'] }),
      spn('Default country is not in the only countries', { default_country: 'us', only_countries: ['ua', 'pl'] }),
      spn('A country of the order is excluded', { default_country: 'ua', country_order: 'us,ua', exclude_countries: ['us'] }),
      spn('A country of the order is not in the only countries', { default_country: 'ua', country_order: 'us,ua', only_countries: ['ua', 'pl'] }),
      spn('All the only countries are excluded', { default_country: 'ua', only_countries: ['ua', 'pl'], exclude_countries: ['ua', 'pl'] }),
      spn('"All" together with single countries', { default_country: 'ua', only_countries: ['all', 'ua', 'pl'] }),
      spn('"European" together with the US', { default_country: 'us', only_countries: ['european', 'us'] }),
      spn('No dropdown and the default country is excluded', { default_country: 'us', exclude_countries: ['us'], allow_dropdown: 0 }),
      spn('Default value of another country', { default_country: 'us', default: '+380501234567' }),
      spn('Default value of a country that is not allowed', { default_country: 'pl', only_countries: ['pl', 'de'], default: '+380501234567' }),
      legacySpn('Legacy value: countries saved as a string', { default_country: 'ua', only_countries: 'ua,pl', preffered_countries: 'pl', exclude_countries: '' })
    ]
  },
  'spn-server-countries': {
    group: 'scenario',
    title: 'SPN: Countries the server refuses',
    intro: 'The server refuses a number of a country the field does not accept, as the browser does.',
    fields: [
      spn('The US and Germany are excluded', { default_country: 'ua', exclude_countries: ['us', 'de'] }),
      spn('Only the US, own text of the error', { default_country: 'us', only_countries: ['us'], error_country_not_accepted: 'Not from {country} <b>please</b>' }),
      spn('European countries without Poland', { default_country: 'de', only_countries: ['european'], exclude_countries: ['pl'] }),
      legacySpn('Saved by 1.4.0: Ukraine and Poland', { default_country: 'ua', only_countries: 'ua,pl', exclude_countries: '' })
    ]
  },
  'spn-legacy': {
    group: 'scenario',
    title: 'SPN: Fields saved by 1.4.0',
    intro: 'Fields as the previous version has saved them: with "Preferred Countries" and "Exclude country code from the submission", without the settings added in 2.0.0. They must work as before.',
    fields: [
      legacySpn('Preferred countries', { default_country: 'ua', preffered_countries: ['pl', 'de'] }),
      legacySpn('Without the country code', { default_country: 'ua', exclude_country_code_from_submission: 1, custom_name_attribute: 'legacy-digits' }),
      legacySpn('Default settings of 1.4.0', { default_country: 'ua', custom_name_attribute: 'legacy-default' })
    ]
  },
  'spn-legacy-builder': {
    group: 'scenario',
    title: 'SPN: A form of 1.4.0 for the builder',
    intro: 'Fields as the previous version has saved them. The tests publish this form in the builder, which moves the old settings to the new ones, so it has a form of its own.',
    fields: [
      legacySpn('Preferred countries', { default_country: 'ua', preffered_countries: ['pl', 'de'] }),
      legacySpn('Without the country code', { default_country: 'ua', exclude_country_code_from_submission: 1 }),
      legacySpn('Without the country code, until the format is changed in the builder', { default_country: 'ua', exclude_country_code_from_submission: 1 })
    ]
  },
  'spn-options': {
    group: 'scenario',
    title: 'SPN: Options added in 2.0.0',
    intro: 'The texts of the errors, the kinds of valid numbers, the number formats and the placeholder.',
    fields: [
      spn('Own texts of the errors', { default_country: 'ua', validation_type: 'precise', error_invalid: 'Such a number does not exist', error_too_short: 'Add <b>more</b> digits', error_too_long: 'Too many digits', error_country_code: 'No such country code', error_country_not_accepted: 'We call only <b>some</b> countries', exclude_countries: ['de'], custom_name_attribute: 'errors' }),
      spn('Toll free numbers only', { default_country: 'us', validation_type: 'precise', valid_number_types: ['toll_free'], custom_name_attribute: 'toll-free' }),
      spn('Any kind of number', { default_country: 'us', validation_type: 'precise', valid_number_types: '', custom_name_attribute: 'any-kind' }),
      spn('Mobile and fixed line numbers (the default)', { default_country: 'us', validation_type: 'precise', custom_name_attribute: 'default-kinds' }),
      spn('International format', { default_country: 'ua', number_format: 'international', custom_name_attribute: 'international' }),
      spn('National format', { default_country: 'ua', number_format: 'national', custom_name_attribute: 'national' }),
      spn('Without Strict Mode', { default_country: 'ua', strict_mode: 0, custom_name_attribute: 'not-strict' }),
      spn('No placeholder', { default_country: 'ua', placeholder: 'Never shown', placeholder_type: 'none', custom_name_attribute: 'no-placeholder' })
    ]
  },
  'spn-resubmit': {
    group: 'scenario',
    title: 'SPN: Form that stays after the submission',
    intro: 'The form is neither hidden nor cleared after the submission, so it is rendered again and must work for the second submission.',
    settings: { clear_complete: 0, hide_complete: 0 },
    fields: [
      { type: 'textbox', label: 'Name', required: 1 },
      spn('Phone', { default_country: 'ua', show_selected_dial_code: 1 })
    ]
  },
  'spn-clear': {
    group: 'scenario',
    title: 'SPN: Form that is cleared after the submission',
    intro: 'The form is cleared and shown again after the submission.',
    settings: { clear_complete: 1, hide_complete: 0 },
    fields: [
      spn('Phone', { default_country: 'ua', required: 1 })
    ]
  },
  'spn-ip-lookup': {
    group: 'scenario',
    title: 'SPN: IP lookup',
    intro: 'The first field has no IP lookup, the second one has. Only the second field may get the country of the visitor.',
    fields: [
      spn('Without IP lookup (Germany)', { default_country: 'de' }),
      spn('With IP lookup (Ukraine if the lookup fails)', { default_country: 'ua', allow_ip_lookup: 1 }),
      spn('With IP lookup and an API key', { default_country: 'ua', allow_ip_lookup: 1, ip_lookup_api_key: 'test-token' })
    ]
  },
  'spn-builder': {
    group: 'scenario',
    title: 'SPN: Edited in the form builder',
    intro: 'The end-to-end tests change the settings of this field in the form builder and check the result here.',
    fields: [
      spn('Phone')
    ]
  },
  'spn-hidden-a': {
    group: 'scenario',
    title: 'SPN: Hidden containers, form A',
    intro: 'Used on the page with hidden containers.',
    page: false,
    fields: [
      spn('Phone in a collapsed block', { default_country: 'ua', show_selected_dial_code: 1 })
    ]
  },
  'spn-hidden-b': {
    group: 'scenario',
    title: 'SPN: Hidden containers, form B',
    intro: 'Used on the page with hidden containers.',
    page: false,
    fields: [
      spn('Phone in a hidden block', { default_country: 'pl', required: 1 })
    ]
  },
  'spn-hidden-c': {
    group: 'scenario',
    title: 'SPN: Hidden containers, form C',
    intro: 'Used on the page with hidden containers.',
    page: false,
    fields: [
      { type: 'phone', label: 'Ninja Forms phone' },
      spn('Phone in a visible block', { default_country: 'de' })
    ]
  }
})

/**
 * Showcase: the forms the screenshots of the plugin are taken from
 * (dev/showcase.js, npm run screenshots). One field per example.
 */
for (const category of showcase.categories) {
  forms[category.slug] = {
    group: 'showcase',
    title: `SPN showcase: ${category.title}`,
    intro: category.lead,
    fields: category.examples.map((example, index) => spn('Phone', { ...example.settings, custom_name_attribute: `phone_${index + 1}` }))
  }
}

/**
 * Pages with their own content. `{form:<slug>}` is replaced by the shortcode
 * of the form. Every form without `page: false` also gets a page of its own.
 */
const pages = {
  'spn-hidden-containers': {
    group: 'scenario',
    title: 'SPN: Several forms and hidden containers',
    intro: 'Three forms on one page: in a collapsed <details> block, in a block hidden with display:none and in a visible block.',
    content: [
      '<details class="spn-test-details"><summary>Collapsed block</summary>{form:spn-hidden-a}</details>',
      '<p><button type="button" class="spn-test-toggle" onclick="document.querySelector(\'.spn-test-hidden\').style.display=\'block\'">Show the hidden block</button></p>',
      '<div class="spn-test-hidden" style="display:none">{form:spn-hidden-b}</div>',
      '<div class="spn-test-visible">{form:spn-hidden-c}</div>'
    ].join('\n')
  }
}

const matrix = { defaults: SPN_DEFAULTS, factors: FACTORS, cases, forms, pages }

if (require.main === module) {
  const file = path.join(__dirname, 'matrix.json')

  fs.writeFileSync(file, JSON.stringify(matrix, null, 2) + '\n')
  console.log(`${cases.length} matrix forms and ${Object.keys(forms).length - cases.length} other forms written to ${path.relative(process.cwd(), file)}.`)
}

module.exports = { ...matrix, spn, legacySpn, pairwise }
