# Smart Phone Addon for Ninja Forms

<img alt="Smart Phone Addon for Ninja Forms: international phone field with a country list, formatting and validation" src=".wordpress-org/banner-1544x500.png">

WordPress plugin for entering and validating international telephone numbers based on [International Telephone Input.](https://github.com/jackocnr/intl-tel-input) It adds a new field, **Smart Phone**, to [Ninja Forms](https://ninjaforms.com/), a (searchable) country dropdown to any input, detects the user's country, displays a relevant placeholder number, formats the number as you type, and provides comprehensive validation methods.

[Plugin page on WordPress.org](https://wordpress.org/plugins/smart-phone-addon-for-ninja-forms/) · [WordPress Support Forum](https://wordpress.org/support/plugin/smart-phone-addon-for-ninja-forms/) · [Support us](https://wordpress.org/support/plugin/smart-phone-addon-for-ninja-forms/reviews/#new-post) · [Changelog](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/releases)

<img alt="Six Smart Phone fields with different lists of countries: every country, your countries first, only some countries, European countries, the search, the country of the visitor" width="800" src=".wordpress-org/screenshot-2.png">

## What the field can do

- **A list of countries** with flags, dial codes and a search. Choose which countries it has and which come first, or select the country of the visitor by their IP address.
- **Formatting while typing** and an example number of the selected country as the placeholder.
- **Validation** in the browser and on the server, by the length of the number or by the rules of every country and area code, with error texts you can replace.
- **One format of the saved number**: E.164, international, national or only the digits.
- **50 languages**: the names of the countries, the search and the errors follow the language of the site, right-to-left languages included.

<img alt="Smart Phone fields while a number is typed: placeholders, national and international numbers, the dial code next to the flag, a field without the list" width="800" src=".wordpress-org/screenshot-3.png">

<img alt="Validation errors of the Smart Phone field: too short, too long, invalid number, a country that is not accepted, a custom text" width="800" src=".wordpress-org/screenshot-4.png">

<img alt="The list of countries in Ukrainian, German, Spanish, Japanese and Arabic, and an error in French" width="800" src=".wordpress-org/screenshot-5.png">

## Installation
1. Install using the WordPress built-in Plugin installer, or Extract the zip file and drop the contents in the wp-content/plugins/ directory of your WordPress installation.
2. Activate ‘Ninja Forms‘ plugin through the ‘Plugins’ menu in WordPress.
3. Activate ‘Smart Phone Addon for Ninja Forms‘ plugin through the ‘Plugins’ menu in WordPress.
4. Go to Ninja Forms > Add New.
5. Press the ‘Add new field‘ button.
6. Select ‘Smart Phone‘ field.
7. Change the settings in the Restrictions and Advanced sections to suit your needs. The [playground of intl-tel-input](https://intl-tel-input.com/playground) shows what most of them do.

<img alt="Settings of the Smart Phone field in the form builder: the Restrictions section" width="600" src=".wordpress-org/screenshot-6.png">

## Settings of the field

In the **Restrictions** section:

| Setting | What it does |
| --- | --- |
| **Allow IP Lookup** | Selects the country of the visitor by their IP address (ipinfo.io). **IP Lookup API Key** [raises the limit of the lookups](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/wiki/Increase-limit-of-the-IP-Lookup) |
| **Show Selected Dial Code** | Shows the dial code of the country next to the selected flag |
| **Default Country** | The country that is selected at first |
| **Country Order** | The countries at the top of the list, in the order you set with the arrows. The other ones follow alphabetically, as the language of the page orders them |
| **Only Countries** | The list has only these countries. "European countries" is a ready choice, "All" returns every country. A number with a country code that none of them has is not accepted |
| **Exclude Countries** | The list has every country except these. A number of an excluded country is not accepted: the visitor sees an error that names the country. Countries that share a country code (`+1`: the US, Canada and others) are told apart by the area code. An area code the plugin does not know yet (a new one) counts as a code of the main country of the country code, the US for `+1`: keep the plugin up to date. The server checks it too, for a number submitted with its country code |
| **Allow Dropdown** | Without it the country can't be changed: the flag is only a mark of the country |
| **National Mode** | Visitors type a national number and don't have to think about the dial code |
| **Format On Display** | Shows a number that is already in the field (a default value) with spaces |
| **Validation Type** | Practical checks the length of the number, Precise checks it against the rules of every country and area code. These rules change every month, so keep the plugin up to date with Precise. The number is checked when the visitor leaves the field and again when the form is submitted: the error is shown under the field and goes away as soon as the number is right |
| **Strict Mode** | Only digits and a plus at the start can be typed, and not more digits than the longest number of the country has. On by default |
| **Placeholder** | An example number of the selected country (default), only the "Placeholder" text of the field, or nothing |
| **Valid Number Types** | Which kinds of numbers the validation accepts: mobile and fixed line by default; toll free, premium rate, VoIP and others can be added. With nothing selected a number of any kind is accepted. The kinds are told apart by the **Precise** validation: the practical one checks only the length |

**Country Order**, **Only Countries** and **Exclude Countries** are lists of countries. To add a country, type a part of its name, its two-letter code (`ua`) or its dial code (`+380`) in the search box of the setting and press Enter, or click the country in the list of the found ones. Every country of a setting has a button that removes it. A country that makes no sense in a setting is shown with the reason and can't be added: one that **Only Countries** does not have, or an excluded one in **Country Order**. **Default Country** is searched for in the same way: click the country or start typing, and the chosen country replaces the current one.

In the **Advanced** section:

<img alt="The Advanced section: the format of the number and the texts of the errors" width="600" src=".wordpress-org/screenshot-7.png">

| Setting | What it does |
| --- | --- |
| **Number Format** | How the number is submitted and saved: E.164 `+380501234567` (default), international `+380 50 123 4567`, national `050 123 4567`, or the digits without the country code `0501234567`. In the national format only the numbers of the **Default Country** are national: a number of another country keeps its country code, `+48 512 345 678` (when the field has no default country, or does not offer it, every number is national). For a form that takes numbers of several countries choose E.164 or the international format: every number then looks the same. The digits do not tell the country of the number: they suit a form for one country |
| **Error: ...** | The texts of the five validation errors: an invalid number, a too short one, a too long one, an invalid country code, a number of a country the field does not accept (**Exclude Countries**, **Only Countries**; `{country}` in this text is replaced with the name of the country). An empty one uses the default text, which is translated to the language of the site |

The names of the countries, the search and the other texts of the list follow the language of the site (of the visitor, when a multilingual plugin switches it). The `ninja_forms_spn_addon_locale` filter changes it: return a BCP 47 tag such as `uk` or `pt-BR`.

The number is also checked on the server. The `ninja_forms_spn_addon_is_valid_number` filter replaces that check with your own.

### Fields saved by version 1.x

A form made with an older version keeps working without being saved again: "Preferred Countries" is read as **Country Order**, and "Exclude country code from the submission" as the **Number Format** without the country code. When such a form is opened in the builder, the values are moved to the new settings and saved with the form: version 1.x does not read them, so after a downgrade these two settings have to be set again.

## Compatibility with Ninja Forms addons

Tested with Ninja Forms 3.16.2 on WordPress 7.2 and PHP 8.3.

The field was checked in what these addons do:

| Addon | Tested version | What was checked |
| --- | --- | --- |
| Conditional Logic | 3.1.2 | Showing and hiding the field, conditions of the actions on a filled and on an empty field |
| Multi-Part Forms | 3.0.26 | The field on any step, validation of a step before the next one, the number kept between the steps |
| Layout & Styles | 3.0.29 | The field in a column |

These addons were active together with the plugin while its automated tests ran: the forms, the submissions and the form builder work, and neither breaks the other. What each of them does with the submitted number was not checked one by one.

| Addon | Tested version |
| --- | --- |
| ActiveCampaign | 3.1.2 |
| Advanced Datepicker | 3.3.2 |
| Authorize.net | 3.1.1 |
| AWeber | 3.1.1 |
| Campaign Monitor | 3.0.8 |
| CiviCRM | 3.0.1 |
| CleverReach | 3.1.6 |
| ClickSend | 3.0.1 |
| Constant Contact | 3.0.6 |
| ConvertKit | 3.0.2 |
| Elavon Payment Gateway | 3.1.2 |
| EmailOctopus | 3.0.1 |
| Emma | 3.0.4 |
| Excel Export | 3.3.4 |
| File Uploads | 3.3.24 |
| Helpscout | 3.0.0 |
| IntelligenceWP | 3.0.2 |
| Mailchimp | 3.3.7 |
| MailPoet | 3.0.0 |
| OnepageCRM | 3.0.4 |
| PayPal | 3.0.7 |
| PayPal Express | 3.1.3 |
| PDF Form Submissions | 3.2.4 |
| Pipeline Deals CRM | 3.0.2 |
| Post Creation | 3.0.10 |
| Recurly | 3.0.4 |
| Salesforce CRM | 3.2.0 |
| Save Progress | 3.0.28 |
| Sendy | 3.0 |
| Slack | 3.0.4 |
| Stripe | 3.2.6 |
| Table Editor | 3.0.4 |
| Trello | 3.0.3 |
| User Analytics | 3.0.1 |
| Vimeo Uploader | 3.0.2 |
| Webhooks | 3.0.5 |
| WebMerge | 3.0.3 |
| Zapier | 3.1.0 |
| Zoho CRM | 3.4 |

## Support

- Bugs, questions and ideas: the [issues](https://github.com/JDI-company/Smart-Phone-for-Ninja-Forms/issues) on GitHub. The [WordPress Support Forum](https://wordpress.org/support/plugin/smart-phone-addon-for-ninja-forms/) is read too.
- Support us: the plugin is free and we do not collect donations. If it helps you, please leave a [review](https://wordpress.org/support/plugin/smart-phone-addon-for-ninja-forms/reviews/#new-post) on WordPress.org.

The row of the plugin on the "Plugins" page of your site links to the issues and to the reviews too.

## Contributing

To work on the code of the plugin, see [CONTRIBUTING.md](.github/CONTRIBUTING.md).

## License

[GPL-2.0-or-later](LICENSE).<br>
Made by [JAST DEVELOP InT OÜ](https://github.com/jdi-company/).<br>
The phone data and the list of countries come from [intl-tel-input](https://github.com/jackocnr/intl-tel-input) (MIT).
