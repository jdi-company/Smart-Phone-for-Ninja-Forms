/**
 * Starts the local environment (wp-env) with the chosen versions.
 *
 *   npm run env:start                         latest WordPress and Ninja Forms
 *   npm run env:start -- --wp=6.5             WordPress 6.5 (the 6.5 branch)
 *   npm run env:start -- --wp=6.5.2           an exact release
 *   npm run env:start -- --wp=trunk           WordPress in development
 *   npm run env:start -- --php=7.4            PHP version
 *   npm run env:start -- --nf=3.8.0           Ninja Forms version
 *   npm run env:start -- --wp=7.2 --update    download the sources again
 *
 * The choice is written to .wp-env.override.json (not committed) and stays
 * until the next "env:start". The database is kept between starts: run
 * "npm run env:destroy" first to get a clean site on another version.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'

const OVERRIDE_FILE = '.wp-env.override.json'
const PLUGIN_DIR = 'wp-content/plugins/smart-phone-addon-for-ninja-forms'

function fail (message) {
  console.error(message)
  process.exit(1)
}

function parseArgs (argv) {
  const parsed = { update: false }

  for (const arg of argv) {
    const match = arg.match(/^--(wp|php|nf)=(.+)$/)

    if (arg === '--update') {
      parsed.update = true
    } else if (match) {
      parsed[match[1]] = match[2]
    } else {
      fail(`Unknown argument "${arg}". Use --wp=, --php=, --nf= or --update.`)
    }
  }

  // "npm run env:start --wp=6.5" (without "--") gives the flag to npm, not to this script.
  const takenByNpm = ['wp', 'php', 'nf', 'update'].filter((name) => process.env[`npm_config_${name}`] !== undefined)
  if (!argv.length && takenByNpm.length) {
    fail('The options did not reach the script. Put "--" before them: npm run env:start -- --wp=6.5')
  }

  return parsed
}

function coreSource (version) {
  if (!version || version === 'latest') return null
  if (version === 'trunk' || version === 'nightly') return 'WordPress/WordPress#master'
  if (/^\d+\.\d+$/.test(version)) return `WordPress/WordPress#${version}-branch`
  if (/^\d+\.\d+\.\d+$/.test(version)) return `WordPress/WordPress#${version}`
  fail(`Unknown WordPress version "${version}". Examples: 6.5, 6.5.2, trunk, latest.`)
}

function phpVersion (version) {
  if (!version) return null
  if (/^\d+\.\d+$/.test(version)) return version
  fail(`Unknown PHP version "${version}". Examples: 7.4, 8.3.`)
}

// wp-env names the plugin folder after the zip and strips only a numeric
// version, so anything else would not be mounted as "ninja-forms".
function ninjaFormsSource (version) {
  if (!version || version === 'latest') return null
  if (/^\d+(\.\d+)+$/.test(version)) return `https://downloads.wordpress.org/plugin/ninja-forms.${version}.zip`
  fail(`Unknown Ninja Forms version "${version}". Examples: 3.8.0, latest.`)
}

// Read without asking first whether the file exists: it could be removed in between.
function readOverride () {
  try {
    return readFileSync(OVERRIDE_FILE, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

function run (command, commandArgs) {
  const result = spawnSync(command, commandArgs, { stdio: 'inherit', shell: process.platform === 'win32' })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

function wp (...commandArgs) {
  run('npx', ['wp-env', 'run', 'cli', '--', 'wp', ...commandArgs])
}

const args = parseArgs(process.argv.slice(2))

// Everything is checked before the file is written: wp-env reads it on every command.
const override = {}
const core = coreSource(args.wp)
const php = phpVersion(args.php)
const ninjaForms = ninjaFormsSource(args.nf)
if (core) override.core = core
if (php) override.phpVersion = php
if (ninjaForms) override.plugins = [ninjaForms]

const overrideContent = Object.keys(override).length ? JSON.stringify(override, null, 2) + '\n' : null
if (overrideContent === null) {
  // No error when there is no file.
  rmSync(OVERRIDE_FILE, { force: true })
} else if (overrideContent !== readOverride()) {
  writeFileSync(OVERRIDE_FILE, overrideContent)
}

console.log(`WordPress: ${args.wp ?? 'latest'}, PHP: ${args.php ?? 'default'}, Ninja Forms: ${args.nf ?? 'latest'}`)

// dist/ is not committed, so it can be missing or older than the sources.
run('npm', ['run', 'build'])

// wp-env downloads the sources again by itself when the versions change.
// --update forces it, e.g. to get new commits of a branch.
run('npx', ['wp-env', 'start', ...(args.update ? ['--update'] : [])])

wp('core', 'update-db')
wp('plugin', 'activate', 'ninja-forms', 'smart-phone-addon-for-ninja-forms')
// WordPress 6.8 changed how passwords are hashed: after a switch to an older
// version the administrator could not log in. Set the wp-env default again.
wp('user', 'update', 'admin', '--user_pass=password', '--skip-email')
run('node', ['dev/matrix.js'])
wp('eval-file', `${PLUGIN_DIR}/dev/seed.php`)
wp('core', 'version')
