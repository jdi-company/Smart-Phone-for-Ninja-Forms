=== Smart Phone Addon for Ninja Forms ===
Contributors: yaroslavborodii, max10110
Tags: Smart Phone Addon, Ninja Forms, SPN, intlTelInput, International Telephone Input
Requires at least: 6.5
Tested up to: 7.2
Stable tag: 2.0.0
License: GPLv2
License URI: http://www.gnu.org/licenses/gpl-2.0.html
Requires PHP: 7.4

This addon for the Ninja Forms plugin adds a flag dropdown to any input, displays a relevant placeholder and provides formatting/validation methods.

== Description ==

Plugin for entering and validating international telephone numbers. It adds a (searchable) country dropdown to any input, detects the user's country, displays a relevant placeholder number, formats the number as you type, and provides comprehensive validation methods.

The Smart Phone Addon for Ninja Forms uses third part integration called <a href="https://github.com/jackocnr/intl-tel-input">intlTelInput</a>.

For the best experience, including addressing any issues or finding previous versions, we highly recommend visiting our [GitHub Releases](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/releases) page.
There, you can easily browse and download any version you require.

This plugin is completely free.

== Installation ==

This section describes how to install the plugin and get it working.

1. Install using the WordPress built-in Plugin installer, or Extract the zip file and drop the contents in the wp-content/plugins/ directory of your WordPress installation.
2. Activate ‘Ninja Forms‘ plugin through the ‘Plugins’ menu in WordPress.
3. Activate ‘Smart Phone Addon for Ninja Forms‘ plugin through the ‘Plugins’ menu in WordPress.
4. Go to Ninja Forms > Add New.
5. Press the ‘Add new field‘ button.
6. Select ‘Smart Phone‘ field.
7. Change the settings in the Restrictions and Advanced sections to suit your needs. The [playground of intl-tel-input](https://intl-tel-input.com/playground) shows what most of them do.

== Frequently Asked Questions ==

= Do I need to pay? =

No. This plugin is completely free and we do not collect donations. If it helps you, support us with a [review](https://wordpress.org/support/plugin/smart-phone-addon-for-ninja-forms/reviews/#new-post).

= Having trouble or is your site not working correctly after activating our plugin? =

Please report the issue on our [GitHub](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues) or feel free to reach out directly via email at <a href="mailto:yaroslav.borodii@jdi.company">yaroslav.borodii@jdi.company</a>

= Compatibility with Ninja Forms addons =

Tested with Ninja Forms 3.16.2.

The field was checked in what these addons do:

* Conditional Logic 3.1.2: showing and hiding the field, conditions of the actions on a filled and on an empty field.
* Multi-Part Forms 3.0.26: the field on any step, validation of a step before the next one, the number kept between the steps.
* Layout & Styles 3.0.29: the field in a column.

Active together with the plugin while its automated tests ran, neither breaks the other: ActiveCampaign 3.1.2, Advanced Datepicker 3.3.2, Authorize.net 3.1.1, AWeber 3.1.1, Campaign Monitor 3.0.8, CiviCRM 3.0.1, CleverReach 3.1.6, ClickSend 3.0.1, Constant Contact 3.0.6, ConvertKit 3.0.2, Elavon Payment Gateway 3.1.2, EmailOctopus 3.0.1, Emma 3.0.4, Excel Export 3.3.4, File Uploads 3.3.24, Helpscout 3.0.0, IntelligenceWP 3.0.2, Mailchimp 3.3.7, MailPoet 3.0.0, OnepageCRM 3.0.4, PayPal 3.0.7, PayPal Express 3.1.3, PDF Form Submissions 3.2.4, Pipeline Deals CRM 3.0.2, Post Creation 3.0.10, Recurly 3.0.4, Salesforce CRM 3.2.0, Save Progress 3.0.28, Sendy 3.0, Slack 3.0.4, Stripe 3.2.6, Table Editor 3.0.4, Trello 3.0.3, User Analytics 3.0.1, Vimeo Uploader 3.0.2, Webhooks 3.0.5, WebMerge 3.0.3, Zapier 3.1.0, Zoho CRM 3.4.

== Screenshots ==

1. Smart Phone Addon for Ninja Forms: an international phone field with a list of countries, formatting and validation.
2. The list of countries: every country, your countries first, only the countries you work with, European countries, the search, the country of the visitor by the IP address.
3. Typing a number: an example or your own placeholder, national and international numbers formatted while typing, the dial code next to the flag, a field without the list.
4. Validation: too short, too long, not a number of the country, a country the form does not accept, your own error text.
5. The names of the countries, the search and the errors in the language of the site, right-to-left languages included.
6. Form builder: the "Restrictions" section of the Smart Phone field.
7. Form builder: the "Advanced" section with the format of the saved number and the texts of the errors.
8. The "Plugins" page: links to the documentation, the issues on GitHub and the reviews.

== Changelog ==
= 2.0.0 =
#### What's Changed
A form made with 1.x keeps working after the update without being saved again.

- feat: "Number Format": the number is submitted and saved as E.164, international, national or as digits without the country code. It replaces "Exclude country code from the submission"
- feat: "Country Order" replaces "Preferred Countries": the countries are listed in your order
- feat: The country settings in the form builder ("Default Country", "Country Order", "Only Countries", "Exclude Countries") have a search with buttons to add and to remove a country
- feat: The texts of the validation errors can be replaced in the settings of the field; an error tells when the country of the number is not accepted
- feat: The number is validated on the server too. The `ninja_forms_spn_addon_is_valid_number` filter replaces that check
- feat: Translations into 50 languages. The names of the countries, the search and the errors follow the language of the site, right-to-left languages included. The `ninja_forms_spn_addon_locale` filter changes the language
- feat: "How to use?", "Support" and "Support us" links in the row of the plugin on the "Plugins" page
- fix: Conditions of Ninja Forms Conditional Logic on an empty Smart Phone field ("equals" or "does not equal" nothing) are not ignored anymore
- fix: The list of countries does not stick out of its box
- fix: With "Show Selected Dial Code", a national number typed on a slow connection keeps its national prefix (`0501234567` was saved as `501234567` in the "digits" format)
- perf: The script loaded with a form is 69 KB instead of 673 KB. The formatting and validation data is a separate file, loaded when a field comes into view or is touched
- Bump intl-tel-input from 25.15.1 to 29.5.13. Precise validation accepts landline numbers too. The oldest supported browsers are Chrome and Edge 93, Firefox 92, Safari 15.4
- The text domain is `smart-phone-addon-for-ninja-forms`: translations made for `ninja-forms-spn-addon` are not loaded anymore
- The class of the field is `Ninja_Forms_Spn_Addon_Field`; `SPN_Field` is kept as an alias
- Requires WordPress 6.5 and PHP 7.4

= 1.4.0 =
#### What's Changed
- fix: The country code is not duplicated in the submitted number anymore (e.g. `+966+966...`), see [#123](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues/123)
- fix: A field that is not required can be left empty, thanks to @haet, see [#121](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues/121)
- fix: The field failed to initialize when "Only Countries" was set to "All"
- fix: Several Smart Phone fields in one form are validated and submitted independently
- fix: A cleared field does not submit the previously entered number
- fix: If the phone library fails to initialize, the field stays a regular phone input and the form still can be submitted
- fix: Country flags were not displayed (wrong path to the images)
- fix: The country selector got a dark button background and the flag was off-center with the Ninja Forms styles and some themes
- perf: Scripts and styles are loaded only on the pages with a Ninja Forms form
- feat: "Exclude country code from the submission" option
- feat: IP Lookup API key option (ipinfo.io)
- Bump intl-tel-input from 19.5.6 to 25.15.1 and update the other dependencies

= 1.3.1 =
#### What's Changed
- fix: Separate dial code is renamed by intltelinput by @yaroslav-borodii in [#39](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/39)

= 1.3.0 =
#### What's Changed
- Create dependabot.yml by @yaroslav-borodii in https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/24
- Bump gulp-autoprefixer from 8.0.0 to 9.0.0 by @dependabot in https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/25
- feat: Wordpress version checker by @yaroslav-borodii in https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/29
- fix: Couldn't get the repository readme by @yaroslav-borodii in https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/30
- Add Field Validation by @BrassyDANYL in https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/26
- Bump browser-sync from 2.29.3 to 3.0.2 by @dependabot in https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/27
- Bump intl-tel-input from 18.5.3 to 19.5.6 by @dependabot in https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/37
- [fix: Remove unusable mutation observer package](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/commit/36b635f52d29922207df5afa8dcf93cccdc9d98f)
- [Add .gitattributes file for clean Release archive](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/commit/4eba1bc25f57361d7b5c7887ea90048615677728)
- [fix: Major intltelinput update breaks SPN validation functionallity](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/37/commits/b0430d3daa3517b18ed420e5720206f0fdfca373)
- [fix: gulp-concat bumped CommonJS support](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/37/commits/f08e791eec886e31b3bb9361fad382053ac33042)

= 1.2.2 =
#### What's Changed
- Check plugin for compatibility with PHP version 8.2 & WordPress 6.3.2
- Bug Fix: CSS fix by @haet in https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/21

= 1.2.1 =
#### What's Changed
- Bug Fix: **NF Form Multistep** plugin doesn't work with SPN
- Bug Fix: **NF Form Conditional logic** plugin doesn't work with SPN
- Bug Fix: **NF Form** doesn't send if SPN input is empty
- Bug Fix: **NF Form** throws error if **Separate Dial Code** wasn't chosen
- Bug Fix: SPN throws "out of stack" in Elementor & Default Country
- 13-spn-install-intltelinput-with-npm-not-static-files by @roman1923, @yaroslav-borodii  in https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/pull/14
- Restricted plugin run (only for Ninja forms, wp-ajax, User Frontend)
- Code Refactoring
- PHP Code Beautifier
- IntlTelInput version update to the 18.2.1

= 1.2.0 =
#### User Notes
- Fix and close issue [Phone Number disappears on "clear successfully completed form" event (#6)](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues/6)

#### Dev Notes
- Add [JavaScript Standard](https://standardjs.com/)
- Code Refactoring
- Add package-lock.json to .gitignore
- Update jQuery dependency for Frontend (for now it uses WordPress jQuery style)
- Move JavaScript files to footer on Frontend

= 1.1.1 =
- Fix and close issue [Hot Fix | Critical Error (#8)](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues/8)

= 1.1.0 =
* Fixed bug <a href="https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues/1" target="_blank">Responsive issue in Elementor (#1)</a>.
* Closed <a href="https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues/2" target="_blank">Elementor Builder plugin crash (#2)</a>. Cannot reproduce bug.
* Fixed bug <a href="https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues/3" target="_blank">Prefix not stored (#3)</a>.

= 1.0.3 =
* Fixed Incorrect Stable Tag
* Removed unnecessary options in package.json

= 1.0.2 =
* Removed JavaScript plugin `compression-webpack-plugin`. It compressed versions of assets to serve them with Content-Encoding (gz).
* Removed `.gz` files by WordPress requirement.
* Changed `webpack` mode from `development` to `production`.
* Improved `README.txt`.
* Fixed `package.json` (license, urls, version)
* Changed plugin URI to github repository.

= 1.0.1 =
* Changed plugin name by Wordpress requirement

= 1.0 =
* Init Ninja Forms Smart Phone Addon

== Upgrade Notice ==
= 2.0.0 =
Forms made with 1.x keep working without being saved again. Requires WordPress 6.5 and PHP 7.4. After a downgrade to 1.4.0, "Preferred Countries" and "Exclude country code from the submission" have to be set again.

= 1.3.1 =
- If you use a *separate dial code* in your forms, please save the form to update the form settings

= 1.1.0 =
NOTE:<br>if you have used custom code to add a country code to your submissions in WordPress, you can remove it.

= 1.0.3 =

= 1.0.2 =

= 1.0.1 =
