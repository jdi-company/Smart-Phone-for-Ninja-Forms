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

module.exports = {
  ...defaultConfig,
  entry: {
    public: path.resolve(__dirname, 'public/js/ninja-forms-spn-addon-public.js'),
    admin: path.resolve(__dirname, 'admin/js/ninja-forms-spn-addon-admin.js')
  },
  output: {
    ...defaultConfig.output,
    path: path.resolve(__dirname, 'dist')
  }
}
