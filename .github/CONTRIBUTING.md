# Contributing

Bug reports and ideas are welcome in the [issues](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues), fixes and features as pull requests to `main`. What the plugin does and how to set the field up is in the [README](../README.md); this file is about working on the code.

A pull request is ready when:

- `npm run lint` and `composer lint` are clean, `npm run test:unit` and `npm run test:e2e` pass. GitHub runs the same checks: see [What runs on GitHub](#what-runs-on-github).
- A change of the behavior comes with a test, and a new or changed setting of the field with a value in `dev/matrix.js`.
- A new or changed text is translated: see [Translations](#translations).
- The type of the field (`spn`) and the keys of its settings are not renamed: see [PHP code](#php-code).

## Local site

Requirements: Node.js 24+ and Docker. The PHP checks also need PHP 7.4+ and [Composer](https://getcomposer.org).

```bash
npm ci
npm run env:start  # build dist/, start WordPress with Ninja Forms and this plugin, then seed the demo content
```

`dist/` is not committed: without `npm run build` the plugin loads no scripts, the field stays a plain phone input and the admin area shows a notice about it. The build uses [`@wordpress/scripts`](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-scripts/) (see [`webpack.config.js`](../webpack.config.js)).

| Command | Description |
| --- | --- |
| `npm run build` | Production build: minified |
| `npm run build:countries` | Writes `includes/phone-countries.php`, the country codes and area codes the server checks a number by, from the data of intl-tel-input. Run it after the library is updated: a unit test fails until then |
| `npm run dev` | Development build: not minified, with source maps |
| `npm run watch` | Development build that rebuilds on every change |
| `npm run lint` | Check the JavaScript and TypeScript: see [Code quality and security](#code-quality-and-security) |

The site runs at http://localhost:8891 (admin: `admin` / `password`). The front page lists the demo forms created by [`dev/seed.php`](../dev/seed.php) from [`dev/matrix.js`](../dev/matrix.js):

- **Settings matrix**: forms with one Smart Phone field each. Their settings are a pairwise combination of every setting of the field: every value of every setting meets every value of every other setting in at least one form. This shows that one setting does not break another one.
- **Showcase**: the forms the screenshots are taken from, see [Screenshots](#screenshots).
- **Scenarios**: what a combination of settings can't express: other field types of Ninja Forms next to ours, several fields and forms on one page, hidden containers, conflicting settings, the IP lookup, a form that stays after the submission, fields as version 1.4.0 saved them, the form builder.

Add a value to `FACTORS` in `dev/matrix.js` when you add or change a field setting, or a scenario when the case needs its own form. `npm run env:seed` creates the changed forms again.

[`dev/mu-plugins/spn-dev.php`](../dev/mu-plugins/spn-dev.php) is loaded only on this local site: `?spn_locale=uk` in the address of a page shows its country lists in that language, which is how the tests check the localisation.

To test on other versions, pass them to `env:start`. Any of the three can be left out:

```bash
npm run env:start -- --wp=6.5 --php=7.4 --nf=3.8.0
```

`--wp` takes a branch (`6.5`, `7.2`), an exact release (`6.5.2`), `trunk` or `latest`. Add `--update` to download the sources again, for example to get the new commits of a branch. The choice is saved in `.wp-env.override.json` (not committed) and stays until the next `env:start`; run it without arguments to return to the latest versions. The database is kept between starts, so run `npm run env:destroy` first when you need a clean site.

| Command | Description |
| --- | --- |
| `npm run env:seed` | Create the demo forms and pages again (only the changed ones) |
| `npm run env:subs` | Print the latest submissions of the demo forms |
| `npm run env:stop` | Stop the environment |
| `npm run env:destroy` | Remove the environment with its database |

### Screenshots

The pictures in [`.wordpress-org`](../.wordpress-org) are shown by the plugin page of WordPress.org (`screenshot-*.png`, with the captions from the `Screenshots` section of `README.txt`) and by the README. `npm run screenshots` takes them from the running local site:

- The sheets with the examples of the field come from [`dev/showcase.js`](../dev/showcase.js): a category is a demo form and one picture, an example is a field of that form with its caption and the state to photograph it in. Add or change an example there, then run `npm run env:seed` and `npm run screenshots`.
- The pictures of the admin area (the settings of the field in the builder, the row on the "Plugins" page) are described at the end of [`dev/screenshots.mjs`](../dev/screenshots.mjs).

`npm run screenshots -- 2 6` takes only `screenshot-2.png` and `screenshot-6.png`. `screenshot-1.png` is not taken: the script copies the banner to it. Take them again when the look of the field or of its settings changes, and before a release: the row of the plugin shows its version.

The deploy copies the whole folder to the `assets` folder of the plugin on WordPress.org and removes from there what the folder does not have: so the icon (`icon-256x256.png`, `icon-128x128.png`) and the banner (`banner-1544x500.png`, `banner-772x250.png`) of the plugin are kept here too; the smaller file of each is the larger one scaled down. [`social-preview.png`](social-preview.png) is the picture of the repository on GitHub, uploaded by hand in its settings.

### PHP code

| File | What it does |
| --- | --- |
| `ninja-forms-spn-addon.php` | Plugin header (versions, the required Ninja Forms) and the start of the plugin |
| `includes/class-ninja-forms-spn-addon.php` | All the hooks: registers the field and its templates, loads the scripts of the form and of the builder |
| `includes/class-ninja-forms-spn-addon-countries.php` | The countries the settings of the field offer |
| `admin/ninja-forms-fields/class-ninja-forms-spn-addon-field.php` | The field and its settings in the builder. `SPN_Field`, the name of the class before 2.0.0, stays as an alias |
| `public/ninja-forms-fields/templates/fields-spn.html` | Template of the field on the front end |
| `admin/ninja-forms-builder-templates/templates/choices.html.php` | Template of a setting with a group of checkboxes in the builder ("Valid Number Types") |
| `admin/ninja-forms-builder-templates/templates/countries.html.php` | Template of a setting with a list of countries in the builder: "Only Countries", "Exclude Countries" and "Country Order", and of the one country of "Default Country" |

The type of the field (`spn`) and the keys of its settings are saved in the forms of the users: they are not renamed without a migration, typos included (`preffered_countries`). A setting that is replaced keeps its old key readable: `Ninja_Forms_Spn_Addon_Field::with_current_settings()` reads `preffered_countries` and `exclude_country_code_from_submission` of the fields saved by 1.x, and the builder script moves their values to `country_order` and `number_format`. A new setting gets a default that keeps the saved fields working as before.

### Translations

The text domain is the slug of the plugin, `smart-phone-addon-for-ninja-forms`: WordPress loads the language packs of [translate.wordpress.org](https://translate.wordpress.org/projects/wp-plugins/smart-phone-addon-for-ninja-forms/) for it, and they win over the files of the plugin. The plugin itself comes with translations into 50 languages in [`languages`](../languages), made by a machine: a `.po` file to edit and the `.mo` file WordPress reads. The scripts have no texts of their own: they get them from PHP.

When a string is added or changed:

1. `npm run make-pot` updates the template `languages/smart-phone-addon-for-ninja-forms.pot` (the local site has to be running).
2. `npm run update-po` brings the new strings into every `.po` file (needs gettext: `brew install gettext`). Translate them.
3. `npm run make-mo` checks the `.po` files and writes the `.mo` files.

`npm run test:unit` fails while a string has no translation, a translation has lost a placeholder (`{country}`, `%1$s`) or a `.mo` file is missing.

### Front-end code

The script of the form is written in TypeScript, in [`public/js`](../public/js), without jQuery:

| File | What it does |
| --- | --- |
| `index.ts` | Listens to Ninja Forms: a field is rendered, changed, validated, submitted |
| `phone-field.ts` | One Smart Phone field: creates the [intl-tel-input](https://github.com/jackocnr/intl-tel-input) instance from the data attributes of the input and validates the number |
| `countries.ts` | Which countries a field offers and which one is selected at first |
| `ip-lookup.ts` | The country of the visitor from ipinfo.io |
| `utils-loader.ts` | Loads the utilities of intl-tel-input (formatting, validation, placeholders) when a field needs them |
| `number.ts` | The rules of the number to submit: the dial code, the "Number Format", a number the library could not format |
| `locale.ts` | The language of the country list: the names of the countries (from the browser, `Intl.DisplayNames`) and the texts of intl-tel-input, one file per language in `dist/locale/`, loaded only for the language of the page |
| `european-countries.ts` | The "European countries" choice of "Only Countries", shared with the builder |
| `types.d.ts` | The part of the Ninja Forms API the plugin uses |

Ninja Forms renders a field again when Conditional Logic shows it or a part of a Multi-Part form is opened. `index.ts` creates a new `PhoneField` on every render and keeps what the visitor has chosen (the country, the number) by the field model.

The utilities of intl-tel-input (libphonenumber) are most of its weight, so they are a separate file, `dist/utils.js`. It is loaded after the page, when a field has a value, comes close to the visible part of the page or is touched by the visitor. Until then, and if the file fails to load, the field is a plain input with a list of countries: the number is submitted as it is typed and is not validated.

### Form builder code

The script of the form builder is in [`admin/js`](../admin/js). It is loaded only when a form is opened in the builder and keeps the country settings of the field consistent:

| File | What it does |
| --- | --- |
| `index.ts` | Listens to the builder: a setting is rendered or changed. Disables the options that are pointless now, removes the choices that stopped making sense, tells Ninja Forms how to save a list of countries and moves the settings of the fields saved by 1.x to the new ones |
| `country-picker.ts` | A setting with a list of countries ("Only Countries", "Exclude Countries", "Country Order"): the chosen countries with a button to remove each of them, a search box that adds a country and, in "Country Order", the buttons to move them. With one country ("Default Country") it is the search box alone |
| `country-search.ts` | Which countries a text typed in the search box finds: by a part of the name, by the two-letter code or by the dial code |
| `country-rules.ts` | The rules themselves: only the countries of "Only Countries" can be excluded, ordered or set as the default one; an excluded country can't be in the order; "All" and a list of countries replace each other |

### Unit tests

`npm run test:unit` checks the rules of the number to submit ([`public/js/number.ts`](../public/js/number.ts)) and the search of the country settings ([`admin/js/country-search.ts`](../admin/js/country-search.ts)) with the test runner of Node.js: no browser, no WordPress and no phone library are needed. The tests are in [`tests/unit`](../tests/unit).

### End-to-end tests

[Playwright](https://playwright.dev) tests in [`tests/e2e`](../tests/e2e) open the demo forms in a browser and use the field the way a visitor does. They need the running environment:

```bash
npx playwright install chromium   # once
npm run env:start
npm run test:e2e
```

| File | What it checks |
| --- | --- |
| `matrix.spec.js` | The same nine checks for every form of the settings matrix: initialization, the list of countries, the dial code, the input attributes (the placeholder included), a valid number, "Strict Mode", an invalid, an empty and a non-existent number |
| `scenarios.spec.js` | The scenario forms |
| `builder.spec.js` | The admin area: the field settings in the form builder, that what is saved there works on the front end, and the row of the plugin on the "Plugins" page |

The tests describe how the field **must** work. A bug that is not fixed yet is marked with `test.fail()` and a reason (for the settings matrix: in [`tests/e2e/known-bugs.js`](../tests/e2e/known-bugs.js)): the suite stays green, the bug stays visible, and when the bug is fixed the test reports that the mark has to be removed. There are no such marks now.

`npx playwright test --ui` opens the interactive runner, `npx playwright test -g "spn-matrix-07"` runs the tests of one form.

## Code quality and security

Two commands check the code locally, and a clean branch passes both:

```bash
npm run lint    # JavaScript and TypeScript
composer lint   # PHP (run "composer install" once)
```

| Command | What it checks |
| --- | --- |
| `npm run lint` | The style of the JavaScript ([JavaScript Standard Style](https://standardjs.com)), the TypeScript with ESLint ([`.eslintrc.json`](../.eslintrc.json)) and its types (`tsc`). `npm run lint:fix` fixes the JavaScript style where it can |
| `composer phpcs` | [WordPress Coding Standards](https://github.com/WordPress/WordPress-Coding-Standards) (WordPress-Extra and the documentation rules) and the compatibility with the supported PHP versions ([`phpcs.xml.dist`](../phpcs.xml.dist)). `composer phpcbf` fixes what it can |
| `composer phpstan` | Static analysis of the PHP with [PHPStan](https://phpstan.org) at level 9 ([`phpstan.neon.dist`](../phpstan.neon.dist)) |
| `composer lint` | Both PHP checks |
| `npm run test:unit` | The unit tests |
| `npm run test:e2e` | The end-to-end tests |

ESLint uses the strict type-aware rules of [typescript-eslint](https://typescript-eslint.io) and forbids what makes a script dangerous: `eval` and its relatives, `any`, and building the page from HTML strings (`innerHTML`, `insertAdjacentHTML`, `document.write`, `html()` of jQuery).

PHPStan knows WordPress from [phpstan-wordpress](https://github.com/szepeviktor/phpstan-wordpress). Ninja Forms is not installed where the analysis runs, so the classes the plugin extends are declared in [`dev/stubs/ninja-forms.php`](../dev/stubs/ninja-forms.php): add a declaration there when the plugin starts to use another part of Ninja Forms.

The oldest supported versions are set in one place per tool: `minimum_wp_version` and `testVersion` in `phpcs.xml.dist`, `phpVersion` in `phpstan.neon.dist`. Change them together with `Requires at least` and `Requires PHP` of the plugin.

### What runs on GitHub

Every pull request, the ones of Dependabot included, and every push to `main` run the same checks. A failed one marks the pull request as failed.

| Check | What it does |
| --- | --- |
| **CI / Lint and build** | `npm run lint`, `npm run test:unit` and the production build |
| **CI / PHP checks** | `composer phpcs` and `composer phpstan` |
| **CI / Plugin Check** | [Plugin Check](https://wordpress.org/plugins/plugin-check/) of WordPress.org on the package as it is released: the build without what [`.distignore`](../.distignore) lists |
| **CI / End-to-end tests** | `npm run test:e2e` on the latest WordPress and on the oldest supported WordPress and PHP |
| **CodeQL** | Security analysis of the TypeScript, the JavaScript and the workflows. It also runs every week. The alerts are in **Security > Code scanning**, and a new one fails the check of the pull request |

[Dependabot](../.github/dependabot.yml) opens pull requests with the updates of the npm packages, of the Composer packages and of the GitHub Actions every week and labels them. They pass the same checks, so an update with green checks can be merged without running anything locally.

## Release

Releases are published by the **Deploy to WordPress.org** GitHub Action, started by hand. One run publishes the version to WordPress.org, creates the git tag `v<version>` and the GitHub Release, so they cannot drift apart. Do not create the tag or the release by hand.

1. Bump the version in three places: the `Version` header and `NINJA_FORMS_SPN_ADDON_VERSION` in `ninja-forms-spn-addon.php`, and `Stable tag` in `README.txt`. Add the changelog entry to `README.txt`. Merge to `main`.
2. Open **Actions > Deploy to WordPress.org > Run workflow** and run it with **Dry run** checked. Nothing is published: the log of the deploy step lists the SVN changes, the run summary shows the release notes, and the package zip is attached to the run.
3. Run it again with **Dry run** unchecked to publish. After the SVN commit the workflow tags the released commit and creates the GitHub Release with the changelog entry from `README.txt` and the same zip.

The workflow builds `dist/` itself, refuses to run if the three versions differ, if the changelog entry is missing, if the version is already released or if its tag points to another commit, and publishes only from `main` or a tag. If the SVN commit went through but the GitHub part failed, run it again: SVN is skipped and only the tag and the release are created. Files listed in `.distignore` are left out of the package.

It needs two repository secrets: `SVN_USERNAME` and `SVN_PASSWORD` of a WordPress.org account with commit access to the plugin.
