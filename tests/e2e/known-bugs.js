'use strict'

/**
 * Bugs of the current code that the settings matrix has found.
 *
 * The tests describe how the field must work. A test that hits a known bug
 * is marked as "expected to fail", so the suite stays green and the bug stays
 * visible. When a bug is fixed its tests start to pass, Playwright reports
 * that, and the entry is removed from this file.
 */

const { EUROPEAN_COUNTRIES, IP_COUNTRY, toList } = require('./helpers.js')

/**
 * @param {Object} settings Settings of a matrix field.
 * @returns {Array<{reason: string, tests: string[]}>} Bugs the field hits and the tests they break.
 */
function knownBugs (settings) {
  const bugs = []
  const dropdown = Number(settings.allow_dropdown)
  const separateDialCode = Number(settings.show_selected_dial_code)
  const ipLookup = Number(settings.allow_ip_lookup)
  const only = toList(settings.only_countries)
  const exclude = toList(settings.exclude_countries)
  const restricted = only.length > 0 && !only.includes('all')
  // What the plugin gives to the library now: "Exclude Countries" is lost
  // when "Only Countries" is set.
  const passed = restricted ? only.flatMap(code => code === 'european' ? EUROPEAN_COUNTRIES : [code]) : null
  const isPassed = code => passed ? passed.includes(code) : !exclude.includes(code)
  const dead = ['initializes without errors', 'submits a valid number', 'rejects an invalid number', 'validates a number']

  if (Number(settings.disable_browser_autocomplete)) {
    bugs.push({
      reason: '"Disable Browser Autocomplete" is ignored: the field template reads a misspelled setting name.',
      tests: ['renders the input attributes']
    })
  }

  // With a single allowed country the library selects it by itself.
  if (!(passed && passed.length === 1) && !isPassed(settings.default_country)) {
    bugs.push({
      reason: 'The field is dead when "Default Country" is not one of the "Only Countries" or is one of the "Exclude Countries": no country is selected and none can be selected. The plugin default (United Kingdom) is enough for that.',
      tests: [...dead, ...(separateDialCode ? ['shows the dial code'] : []), ...(settings.placeholder ? [] : ['renders the input attributes'])]
    })
  }

  if (ipLookup && !isPassed(IP_COUNTRY)) {
    bugs.push({
      reason: 'The field is dead when the IP lookup returns a country that is not allowed.',
      tests: dead
    })
  }

  if (passed && exclude.some(code => passed.includes(code))) {
    bugs.push({
      reason: '"Exclude Countries" is ignored when "Only Countries" is set.',
      tests: [
        ...(dropdown ? ['lists the allowed countries'] : []),
        // The excluded country is the one the IP lookup returns: it gets selected.
        ...(ipLookup && exclude.includes(IP_COUNTRY) ? ['initializes without errors', ...(separateDialCode ? ['shows the dial code'] : [])] : [])
      ]
    })
  }

  return bugs
}

module.exports = { knownBugs }
