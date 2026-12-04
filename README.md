# Ninja Forms SPN Addon
Wordpress plugin for entering and validating international telephone numbers based on [International Telephone Input.](https://github.com/jackocnr/intl-tel-input) It adds new field to [Ninja Forms](https://ninjaforms.com/), a (searchable) country dropdown to any input, detects the user's country, displays a relevant placeholder number, formats the number as you type, and provides comprehensive validation methods.

<img alt="International Telephone Input" width="238" height="276" src="https://camo.githubusercontent.com/4bb218ca834ec5acca43c965432c1014cab16f6d32119d469e1242d47d449d5d/68747470733a2f2f7261772e6769746875622e636f6d2f6a61636b6f636e722f696e746c2d74656c2d696e7075742f6d61737465722f73637265656e73686f74732f76616e696c6c612d7365617263682e706e67">

## Installation
1. Install using the WordPress built-in Plugin installer, or Extract the zip file and drop the contents in the wp-content/plugins/ directory of your WordPress installation.
2. Activate ‘Ninja Forms‘ plugin through the ‘Plugins’ menu in WordPress.
3. Activate ‘Smart Phone Addon for Ninja Forms‘ plugin through the ‘Plugins’ menu in WordPress.
4. Go to Ninja Forms > Add New.
5. Press the ‘Add new field‘ button.
6. Select ‘Smart Phone‘ field.
7. Change the settings in the Restrictions section to suit your needs (play with [Storybook](https://intl-tel-input.com/storybook/?path=/docs/intltelinput--vanilla)).

<img width="911" alt="Smart Phone" src="https://user-images.githubusercontent.com/46939084/204000296-ba449c62-6d09-4fab-bd84-cbc657b7a9ce.png">

## Features
* **Allow IP Lookup**

<img width="600" alt="IP Lookup" src="https://user-images.githubusercontent.com/46939084/204006934-5ac1d6df-848f-436d-82ac-dd0e62f67b03.png">

Change default country depends on user IP
* **Show Selected Dial Code**

<img alt="Show Selected Dial Code" width="257" height="46" src="https://camo.githubusercontent.com/0d223e231ced86183d286196d3cab6e411f677f6695efa625dabdd44d0b4f65e/68747470733a2f2f7261772e6769746875622e636f6d2f6a61636b6f636e722f696e746c2d74656c2d696e7075742f6d61737465722f73637265656e73686f74732f73657061726174654469616c436f64652e706e67">

Display the country dial code next to the selected flag. Play with this option on [Storybook](https://intl-tel-input.com/storybook/?path=/docs/intltelinput--separateDialCode) (using the React component).

* **Default Country**

<img width="600" alt="Default Country" src="https://user-images.githubusercontent.com/46939084/204008019-65500e12-06ae-4503-b0a5-a42a0fbc78ed.png">

Country in the input by default
* **Preferred Countries**

<img width="600" alt="Preferred Countries" src="https://user-images.githubusercontent.com/46939084/204008199-69d512ee-2652-4375-8302-6ca3c4940a2d.png">

Specify the countries to appear at the top of the list.
* **Only Countries**

<img width="600" alt="Only Countries" src="https://user-images.githubusercontent.com/46939084/204008692-8ee05c63-5743-4386-8027-4dd4460f22ea.png">

In the dropdown, display only the countries you specify
* **Allow Dropdown**

<img width="600" alt="Allow Dropdown" src="https://user-images.githubusercontent.com/46939084/204009492-6ea4550a-f9db-49bc-abd7-b08ad00c1eec.png">

Whether or not to allow the dropdown. If disabled, there is no dropdown arrow, and the selected flag is not clickable. Also we display the selected flag on the right instead because it is just a marker of state.
* **National Mode**

<img width="600" alt="National Mode" src="https://user-images.githubusercontent.com/46939084/204010304-f3e80ac5-d6ec-4e6f-b405-6e99758e4937.png">

Allow users to enter national numbers (and not have to think about international dial codes).
* **Exclude Countries**

<img width="600" alt="Exclude Countries" src="https://user-images.githubusercontent.com/46939084/204010658-4e66abcb-453a-4382-9ded-70bb950e332d.png">

In the dropdown, display all countries except the ones you specify here.
* **Format On Display**

<img width="600" alt="Format On Display" src="https://user-images.githubusercontent.com/46939084/204010814-64c5bb1d-7ee7-4df2-ba72-f93fd1d9f36d.png">

Format the input value (according to the National Mode option) 

## Compatibility with Ninja Forms addons
- Ninja Forms: OK | v3.16.2
- NF Conditional Logic: OK | v3.1
- NF Multi-Part Forms: OK | v3.0.26
- NF Layout and Styles: OK | v3.0.29

## Development

Requirements: Node.js 24+ and Docker. The PHP checks also need PHP 7.4+ and [Composer](https://getcomposer.org).

```bash
npm ci
npm run env:start  # build dist/, start WordPress with Ninja Forms and this plugin, then seed the demo content
```

`dist/` is not committed: without `npm run build` the plugin loads no scripts, the field stays a plain phone input and the admin area shows a notice about it. The build uses [`@wordpress/scripts`](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-scripts/) (see [`webpack.config.js`](webpack.config.js)).

| Command | Description |
| --- | --- |
| `npm run build` | Production build: minified |
| `npm run dev` | Development build: not minified, with source maps |
| `npm run watch` | Development build that rebuilds on every change |
| `npm run lint` | Check the JavaScript and TypeScript: see [Code quality and security](#code-quality-and-security) |

The site runs at http://localhost:8891 (admin: `admin` / `password`). The front page lists the demo forms created by [`dev/seed.php`](dev/seed.php) from [`dev/matrix.js`](dev/matrix.js):

- **Settings matrix**: forms with one Smart Phone field each. Their settings are a pairwise combination of every setting of the field: every value of every setting meets every value of every other setting in at least one form. This shows that one setting does not break another one.
- **Scenarios**: what a combination of settings can't express: other field types of Ninja Forms next to ours, several fields and forms on one page, hidden containers, conflicting settings, the IP lookup, a form that stays after the submission, the form builder.

Add a value to `FACTORS` in `dev/matrix.js` when you add or change a field setting, or a scenario when the case needs its own form. `npm run env:seed` creates the changed forms again.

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

### PHP code

| File | What it does |
| --- | --- |
| `ninja-forms-spn-addon.php` | Plugin header (versions, the required Ninja Forms) and the start of the plugin |
| `includes/class-ninja-forms-spn-addon.php` | All the hooks: registers the field and its templates, loads the scripts of the form and of the builder |
| `includes/class-ninja-forms-spn-addon-countries.php` | The countries the settings of the field offer |
| `admin/ninja-forms-fields/class-spn-field.php` | The field and its settings in the builder |
| `public/ninja-forms-fields/templates/fields-spn.html` | Template of the field on the front end |
| `admin/ninja-forms-builder-templates/templates/select-multiple.html.php` | Template of a setting with several choices in the builder |

The type of the field (`spn`) and the keys of its settings are saved in the forms of the users: they are not renamed without a migration, typos included (`preffered_countries`).

`npm run make-pot` updates `languages/ninja-forms-spn-addon.pot` (the local site has to be running).

### Front-end code

The script of the form is written in TypeScript, in [`public/js`](public/js), without jQuery:

| File | What it does |
| --- | --- |
| `index.ts` | Listens to Ninja Forms: a field is rendered, changed, validated, submitted |
| `phone-field.ts` | One Smart Phone field: creates the [intl-tel-input](https://github.com/jackocnr/intl-tel-input) instance from the data attributes of the input and validates the number |
| `countries.ts` | Which countries a field offers and which one is selected at first |
| `ip-lookup.ts` | The country of the visitor from ipinfo.io |
| `utils-loader.ts` | Loads the utilities of intl-tel-input (formatting, validation, placeholders) when a field needs them |
| `number.ts` | The rules of the number to submit: the dial code, "Exclude country code from the submission", a number the library could not format |
| `european-countries.ts` | The "European countries" choice of "Only Countries", shared with the builder |
| `types.d.ts` | The part of the Ninja Forms API the plugin uses |

Ninja Forms renders a field again when Conditional Logic shows it or a part of a Multi-Part form is opened. `index.ts` creates a new `PhoneField` on every render and keeps what the visitor has chosen (the country, the number) by the field model.

The utilities of intl-tel-input (libphonenumber) are most of its weight, so they are a separate file, `dist/utils.js`. It is loaded after the page, when a field has a value, comes close to the visible part of the page or is touched by the visitor. Until then, and if the file fails to load, the field is a plain input with a list of countries: the number is submitted as it is typed and is not validated.

### Form builder code

The script of the form builder is in [`admin/js`](admin/js). It is loaded only when a form is opened in the builder and keeps the country settings of the field consistent:

| File | What it does |
| --- | --- |
| `index.ts` | Listens to the builder: a setting is rendered or changed. Disables the options that are pointless now and removes the choices that stopped making sense |
| `country-rules.ts` | The rules themselves: only the countries of "Only Countries" can be excluded, preferred or set as the default one; an excluded country can't be preferred; "All" and a list of countries replace each other |

### Unit tests

`npm run test:unit` checks the rules of the number to submit ([`public/js/number.ts`](public/js/number.ts)) with the test runner of Node.js: no browser, no WordPress and no phone library are needed. The tests are in [`tests/unit`](tests/unit).

### End-to-end tests

[Playwright](https://playwright.dev) tests in [`tests/e2e`](tests/e2e) open the demo forms in a browser and use the field the way a visitor does. They need the running environment:

```bash
npx playwright install chromium   # once
npm run env:start
npm run test:e2e
```

| File | What it checks |
| --- | --- |
| `matrix.spec.js` | The same eight checks for every form of the settings matrix: initialization, the list of countries, the dial code, the input attributes, a valid, an invalid, an empty and a non-existent number |
| `scenarios.spec.js` | The scenario forms |
| `builder.spec.js` | The field settings in the form builder, and that what is saved there works on the front end |

The tests describe how the field **must** work. A bug that is not fixed yet is marked with `test.fail()` and a reason (for the settings matrix: in [`tests/e2e/known-bugs.js`](tests/e2e/known-bugs.js)): the suite stays green, the bug stays visible, and when the bug is fixed the test reports that the mark has to be removed. There are no such marks now.

`npx playwright test --ui` opens the interactive runner, `npx playwright test -g "spn-matrix-07"` runs the tests of one form.

## Code quality and security

Two commands check the code locally, and a clean branch passes both:

```bash
npm run lint    # JavaScript and TypeScript
composer lint   # PHP (run "composer install" once)
```

| Command | What it checks |
| --- | --- |
| `npm run lint` | The style of the JavaScript ([JavaScript Standard Style](https://standardjs.com)), the TypeScript with ESLint ([`.eslintrc.json`](.eslintrc.json)) and its types (`tsc`). `npm run lint:fix` fixes the JavaScript style where it can |
| `composer phpcs` | [WordPress Coding Standards](https://github.com/WordPress/WordPress-Coding-Standards) (WordPress-Extra and the documentation rules) and the compatibility with the supported PHP versions ([`phpcs.xml.dist`](phpcs.xml.dist)). `composer phpcbf` fixes what it can |
| `composer phpstan` | Static analysis of the PHP with [PHPStan](https://phpstan.org) at level 9 ([`phpstan.neon.dist`](phpstan.neon.dist)) |
| `composer lint` | Both PHP checks |
| `npm run test:unit` | The unit tests |
| `npm run test:e2e` | The end-to-end tests |

ESLint uses the strict type-aware rules of [typescript-eslint](https://typescript-eslint.io) and forbids what makes a script dangerous: `eval` and its relatives, `any`, and building the page from HTML strings (`innerHTML`, `insertAdjacentHTML`, `document.write`, `html()` of jQuery).

PHPStan knows WordPress from [phpstan-wordpress](https://github.com/szepeviktor/phpstan-wordpress). Ninja Forms is not installed where the analysis runs, so the classes the plugin extends are declared in [`dev/stubs/ninja-forms.php`](dev/stubs/ninja-forms.php): add a declaration there when the plugin starts to use another part of Ninja Forms.

The oldest supported versions are set in one place per tool: `minimum_wp_version` and `testVersion` in `phpcs.xml.dist`, `phpVersion` in `phpstan.neon.dist`. Change them together with `Requires at least` and `Requires PHP` of the plugin.

### What runs on GitHub

Every pull request, the ones of Dependabot included, and every push to `main` run the same checks. A failed one marks the pull request as failed.

| Check | What it does |
| --- | --- |
| **CI / Lint and build** | `npm run lint`, `npm run test:unit` and the production build |
| **CI / PHP checks** | `composer phpcs` and `composer phpstan` |
| **CI / Plugin Check** | [Plugin Check](https://wordpress.org/plugins/plugin-check/) of WordPress.org on the package as it is released: the build without what [`.distignore`](.distignore) lists |
| **CI / End-to-end tests** | `npm run test:e2e` on the latest WordPress and on the oldest supported WordPress and PHP |
| **CodeQL** | Security analysis of the TypeScript, the JavaScript and the workflows. It also runs every week. The alerts are in **Security > Code scanning**, and a new one fails the check of the pull request |

[Dependabot](.github/dependabot.yml) opens pull requests with the updates of the npm packages, of the Composer packages and of the GitHub Actions every week and labels them. They pass the same checks, so an update with green checks can be merged without running anything locally.

## Release

Releases are published by the **Deploy to WordPress.org** GitHub Action, started by hand. One run publishes the version to WordPress.org, creates the git tag `v<version>` and the GitHub Release, so they cannot drift apart. Do not create the tag or the release by hand.

1. Bump the version in three places: the `Version` header and `NINJA_FORMS_SPN_ADDON_VERSION` in `ninja-forms-spn-addon.php`, and `Stable tag` in `README.txt`. Add the changelog entry to `README.txt`. Merge to `main`.
2. Open **Actions > Deploy to WordPress.org > Run workflow** and run it with **Dry run** checked. Nothing is published: the log of the deploy step lists the SVN changes, the run summary shows the release notes, and the package zip is attached to the run.
3. Run it again with **Dry run** unchecked to publish. After the SVN commit the workflow tags the released commit and creates the GitHub Release with the changelog entry from `README.txt` and the same zip.

The workflow builds `dist/` itself, refuses to run if the three versions differ, if the changelog entry is missing, if the version is already released or if its tag points to another commit, and publishes only from `main` or a tag. If the SVN commit went through but the GitHub part failed, run it again: SVN is skipped and only the tag and the release are created. Files listed in `.distignore` are left out of the package.

It needs two repository secrets: `SVN_USERNAME` and `SVN_PASSWORD` of a WordPress.org account with commit access to the plugin.
