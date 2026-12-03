'use strict'

/**
 * End-to-end tests of the Smart Phone field.
 *
 * They run against the local wp-env site with the demo content:
 *   npm run env:start
 *   npm run test:e2e
 */

const { defineConfig, devices } = require('@playwright/test')

module.exports = defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // A CI runner is slower, and a test of a known bug must fail, not time out.
  timeout: process.env.CI ? 60000 : 30000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [['github'], ['list'], ['html', { open: 'never' }]]
    : [['list']],
  use: {
    baseURL: process.env.WP_BASE_URL || 'http://localhost:8891',
    // Shorter than the test timeout: a blocked action is an error, not a hang.
    actionTimeout: 7000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ]
})
