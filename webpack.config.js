/**
 * Build config: @wordpress/scripts defaults with the plugin's own entry points.
 *
 * Output goes to dist/ (not committed, built on release):
 *   dist/public.js, dist/public.css, dist/public.asset.php  - the form on the site
 *   dist/admin.js, dist/admin.asset.php                     - the Ninja Forms builder
 *
 * WordPress scripts (jQuery etc.) are not bundled: they are listed as
 * dependencies in the *.asset.php files and loaded by WordPress.
 */
const path = require('path')
const defaultConfig = require('@wordpress/scripts/config/webpack.config')

/**
 * Images keep their names with a hash, as in the default config, but only with
 * the characters WordPress.org accepts in a file name: the phone library has
 * "flags@2x.webp".
 */
function imageName (pathData) {
  const name = path.parse(pathData.filename).name.replace(/[^A-Za-z0-9._-]+/g, '-')

  return `images/${name}.[hash:8][ext]`
}

const rules = defaultConfig.module.rules.map(rule =>
  typeof rule.generator?.filename === 'string' && rule.generator.filename.startsWith('images/') ? { ...rule, generator: { ...rule.generator, filename: imageName } } : rule
)

/**
 * No *-rtl.css files: the plugin's own styles have nothing to mirror, and the
 * phone library handles a right-to-left page itself ([dir=rtl] rules in its
 * styles, the number stays left-to-right). Mirrored a second time, its styles
 * would put the flag and the paddings on the wrong side.
 */
const plugins = defaultConfig.plugins.filter(plugin => plugin.constructor.name !== 'RtlCssPlugin')

// The plugin of @wordpress/scripts was renamed or removed: look at this again.
if (plugins.length !== defaultConfig.plugins.length - 1) {
  throw new Error('webpack.config.js: the plugin that makes the *-rtl.css files was not found.')
}

module.exports = {
  ...defaultConfig,
  plugins,
  module: {
    ...defaultConfig.module,
    rules
  },
  entry: {
    public: path.resolve(__dirname, 'public/js/index.ts'),
    admin: path.resolve(__dirname, 'admin/js/index.ts')
  },
  output: {
    ...defaultConfig.output,
    path: path.resolve(__dirname, 'dist')
  }
}
