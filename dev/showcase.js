'use strict'

/**
 * Showcase of the Smart Phone field: what the screenshots of the plugin show.
 *
 * Every category is a demo form (dev/matrix.js adds them to the demo content)
 * with one field per example, and one screenshot: dev/screenshots.mjs opens
 * the form, brings every field to the state described here, takes a picture
 * of it and puts the pictures of a category on one sheet.
 *
 * An example:
 * - `title`, `note`: the caption of the picture, the note names the settings.
 * - `settings`: the settings of the field that differ from the defaults.
 * - `type`: the keys a visitor presses in the field.
 * - `submit`: the form is submitted, which shows the errors.
 * - `open`: the list of the countries is open. `search`: what is typed in its search.
 * - `locale`: the language of the site the page is opened in.
 * - `ipCountry`: the country the IP lookup answers with.
 */
const categories = [
  {
    slug: 'spn-showcase-countries',
    file: 'screenshot-2.png',
    title: 'The list of countries',
    lead: 'Which countries a visitor can choose, and which of them come first.',
    height: 366,
    examples: [
      {
        title: 'Every country',
        note: 'The default field: a searchable list with flags and dial codes.',
        settings: {},
        open: true
      },
      {
        title: 'Your countries first',
        note: 'Country Order: Ukraine, Poland, Germany. The others follow alphabetically.',
        settings: { default_country: 'ua', country_order: 'ua,pl,de' },
        open: true
      },
      {
        title: 'Only the countries you work with',
        note: 'Only Countries: United States, Canada, Mexico.',
        settings: { default_country: 'us', only_countries: ['us', 'ca', 'mx'] },
        open: true
      },
      {
        title: 'European countries in one click',
        note: 'Only Countries: the ready "European countries" choice.',
        settings: { default_country: 'fr', only_countries: 'european' },
        open: true
      },
      {
        title: 'Search by name or dial code',
        note: 'A visitor types a part of the name or the code of the country.',
        settings: { default_country: 'gb' },
        open: true,
        search: 'new'
      },
      {
        title: 'The country of the visitor',
        note: 'Allow IP Lookup selects the country by the IP address: here, Japan.',
        settings: { allow_ip_lookup: 1, default_country: 'gb' },
        ipCountry: 'JP',
        open: true
      }
    ]
  },
  {
    slug: 'spn-showcase-input',
    file: 'screenshot-3.png',
    title: 'Typing a number',
    lead: 'The field formats the number as it is typed and shows an example for the selected country.',
    height: 152,
    examples: [
      {
        title: 'An example number as the placeholder',
        note: 'Placeholder: example number of the selected country.',
        settings: { default_country: 'gb' }
      },
      {
        title: 'Your own placeholder',
        note: 'Placeholder: the "Placeholder" text of the field.',
        settings: { default_country: 'us', placeholder_type: 'custom', placeholder: 'Your phone number' }
      },
      {
        title: 'National number, formatted while typing',
        note: 'National Mode: no need to think about the dial code.',
        settings: { default_country: 'ua' },
        type: '0501234567'
      },
      {
        title: 'International number',
        note: 'National Mode is off: the number starts with the country code.',
        settings: { default_country: 'ua', national_mode: 0 },
        type: '+380501234567'
      },
      {
        title: 'Dial code next to the flag',
        note: 'Show Selected Dial Code.',
        settings: { default_country: 'de', show_selected_dial_code: 1 },
        type: '15123456789'
      },
      {
        title: 'One country, no list',
        note: 'Allow Dropdown is off: the flag only marks the country.',
        settings: { default_country: 'pl', allow_dropdown: 0 },
        type: '512345678'
      }
    ]
  },
  {
    slug: 'spn-showcase-validation',
    file: 'screenshot-4.png',
    title: 'Validation',
    lead: 'The number is checked in the browser and again on the server. Every error text can be replaced.',
    height: 204,
    examples: [
      {
        title: 'A valid number',
        note: 'Saved as +447400123456 (Number Format: E.164).',
        settings: { default_country: 'gb', required: 1 },
        type: '07400123456',
        submit: true
      },
      {
        title: 'Too short',
        note: 'Validation Type: practical, by the length of the number.',
        settings: { default_country: 'gb', required: 1 },
        type: '07400',
        submit: true
      },
      {
        title: 'Too long',
        note: 'Strict Mode is off, so more digits can be typed.',
        settings: { default_country: 'us', strict_mode: 0 },
        type: '20155501234567',
        submit: true
      },
      {
        title: 'Not a number of the country',
        note: 'Validation Type: precise, by the rules of every country.',
        settings: { default_country: 'us', validation_type: 'precise' },
        type: '1234567890',
        submit: true
      },
      {
        title: 'A country the form does not accept',
        note: 'Exclude Countries: United States. The error names the country.',
        settings: { default_country: 'gb', national_mode: 0, exclude_countries: ['us'] },
        type: '+12015550123',
        submit: true
      },
      {
        title: 'Your own error text',
        note: 'Advanced: the text of every error can be replaced.',
        settings: { default_country: 'fr', error_too_short: 'Some digits are missing: we will call you back on this number.' },
        type: '0612',
        submit: true
      }
    ]
  },
  {
    slug: 'spn-showcase-languages',
    file: 'screenshot-5.png',
    title: 'In the language of the site',
    lead: 'The names of the countries, the search and the errors are translated: 50 languages come with the plugin.',
    height: 366,
    examples: [
      { title: 'Ukrainian', note: 'Site language: uk.', settings: { default_country: 'ua' }, locale: 'uk', open: true },
      { title: 'German', note: 'Site language: de_DE.', settings: { default_country: 'de' }, locale: 'de_DE', open: true },
      { title: 'Spanish', note: 'Site language: es_ES.', settings: { default_country: 'es' }, locale: 'es_ES', open: true },
      { title: 'Japanese', note: 'Site language: ja.', settings: { default_country: 'jp' }, locale: 'ja', open: true },
      { title: 'Arabic, right to left', note: 'Site language: ar.', settings: { default_country: 'sa' }, locale: 'ar', open: true },
      { title: 'An error in French', note: 'Site language: fr_FR.', settings: { default_country: 'fr', required: 1 }, locale: 'fr_FR', type: '0612', submit: true }
    ]
  }
]

module.exports = { categories }
