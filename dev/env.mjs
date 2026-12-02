/**
 * Starts the local environment (wp-env) with the chosen versions.
 *
 *   npm run env:start                         latest WordPress and Ninja Forms
 *   npm run env:start -- --wp=6.5             WordPress 6.5 (latest 6.5.x)
 *   npm run env:start -- --wp=6.5.2           an exact release
 *   npm run env:start -- --wp=trunk           WordPress in development
 *   npm run env:start -- --php=7.4            PHP version
 *   npm run env:start -- --nf=3.8.0           Ninja Forms version
 *
 * The choice is written to .wp-env.override.json (not committed) and stays
 * until the next "env:start". The database is kept between starts: run
 * "npm run env:destroy" first to get a clean site on another version.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, rmSync, writeFileSync } from 'node:fs'

const OVERRIDE_FILE = '.wp-env.override.json'
const PLUGIN_DIR = 'wp-content/plugins/smart-phone-addon-for-ninja-forms'

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const match = arg.match(/^--(wp|php|nf)=(.+)$/)
    if (!match) {
      console.error(`Unknown argument "${arg}". Use --wp=, --php= or --nf=.`)
      process.exit(1)
    }
    return [match[1], match[2]]
  })
)

function coreSource (version) {
  if (!version || version === 'latest') return null
  if (version === 'trunk' || version === 'nightly') return 'WordPress/WordPress#master'
  if (/^\d+\.\d+$/.test(version)) return `WordPress/WordPress#${version}-branch`
  if (/^\d+\.\d+\.\d+$/.test(version)) return `WordPress/WordPress#${version}`
  console.error(`Unknown WordPress version "${version}". Examples: 6.5, 6.5.2, trunk, latest.`)
  process.exit(1)
}

function run (command, commandArgs) {
  const result = spawnSync(command, commandArgs, { stdio: 'inherit', shell: process.platform === 'win32' })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const override = {}
const core = coreSource(args.wp)
if (core) override.core = core
if (args.php) override.phpVersion = args.php
if (args.nf && args.nf !== 'latest') {
  override.plugins = [`https://downloads.wordpress.org/plugin/ninja-forms.${args.nf}.zip`]
}

if (Object.keys(override).length) {
  writeFileSync(OVERRIDE_FILE, JSON.stringify(override, null, 2) + '\n')
} else if (existsSync(OVERRIDE_FILE)) {
  rmSync(OVERRIDE_FILE)
}

console.log(`WordPress: ${args.wp ?? 'latest'}, PHP: ${args.php ?? 'default'}, Ninja Forms: ${args.nf ?? 'latest'}`)

if (!existsSync('dist/public.asset.php')) run('npm', ['run', 'build'])

run('npx', ['wp-env', 'start', '--update'])
run('npx', ['wp-env', 'run', 'cli', '--', 'wp', 'core', 'update-db'])
run('npx', ['wp-env', 'run', 'cli', '--', 'wp', 'plugin', 'activate', 'ninja-forms', 'smart-phone-addon-for-ninja-forms'])
run('npx', ['wp-env', 'run', 'cli', '--', 'wp', 'eval-file', `${PLUGIN_DIR}/dev/seed.php`])
run('npx', ['wp-env', 'run', 'cli', '--', 'wp', 'core', 'version'])
