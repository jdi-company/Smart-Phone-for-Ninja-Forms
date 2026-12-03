'use strict'

/**
 * Bugs of the current code that the settings matrix has found.
 *
 * The tests describe how the field must work. A test that hits a known bug
 * is marked as "expected to fail", so the suite stays green and the bug stays
 * visible. When a bug is fixed its tests start to pass, Playwright reports
 * that, and the entry is removed from this file.
 */

/**
 * @param {Object} settings Settings of a matrix field.
 * @returns {Array<{reason: string, tests: string[]}>} Bugs the field hits and
 *   the tests they break: the beginnings of the test titles in matrix.spec.js.
 */
function knownBugs (settings) { // eslint-disable-line no-unused-vars
  // No known bugs now. An entry looks like this:
  //
  //   if (Number(settings.allow_ip_lookup) && !Number(settings.allow_dropdown)) {
  //     bugs.push({ reason: 'What is wrong.', tests: ['initializes without errors'] })
  //   }
  return []
}

module.exports = { knownBugs }
