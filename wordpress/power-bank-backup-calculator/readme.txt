=== Power Bank Backup Calculator ===
Contributors: mobilegeeks
Tags: power bank, calculator, battery, urdu, charging
Requires at least: 5.7
Tested up to: 7.1
Requires PHP: 7.4
Stable tag: 1.0.2
License: MIT
License URI: https://opensource.org/licenses/MIT

How many full charges can a power bank really give a phone? English and Urdu calculator using watt-hours and an editable efficiency range.

== Description ==

A power bank labelled 20,000 mAh does not charge a 5,000 mAh phone four times. The cells inside run at about 3.7 V, the phone battery at about 3.85 V, and some energy is lost as heat while charging. This calculator works in watt-hours and shows an honest range instead of one optimistic number.

Add `[power_bank_calculator]` to any post or page.

* English and Urdu (full right-to-left layout), switchable on the page.
* Power bank and phone energy in Wh, or mAh plus nominal cell voltage (Wh = mAh × V ÷ 1000).
* Editable end-to-end efficiency range (default 60–75%), with the sources for every default listed under "How this estimate works".
* Compare two power banks for the same phone.
* Optional phone picker with 99 phone models.
* Flight check against the ICAO 2026 cabin rules (100 Wh / 160 Wh).
* "Copy share link" restores every input. The inputs go in the URL #fragment, so shared links never create new URLs for search engines.
* Optional WooCommerce suggestions: `shop_category="power-banks"` shows one in-stock product per size tier from that category.
* The CSS and JavaScript load only on pages that use the shortcode.

The formula:

`full charges = power bank Wh × efficiency ÷ phone battery Wh`

Efficiency is applied once. The low and high efficiency give the two ends of the range.

= Shortcode options =

* `lang="ur"`: start in Urdu (default `en`).
* `share_base="https://example.com/calculator/"`: the page that shared links open (default: the current page).
* `shop_category="power-banks"`: WooCommerce product category slug for suggestions (default: none).
* `schema="0"`: do not print the WebApplication JSON-LD.
* `analytics="1"`: send three events to your own Google Analytics (off by default, see Privacy).

= Privacy =

The plugin makes no external requests, sets no cookies and stores nothing about visitors. The calculation runs in the visitor's browser.

The plugin does not track visitors. By default it sends nothing to anyone.

Only if you add `analytics="1"` to the shortcode, and your site already loads Google Analytics (`gtag` or a `dataLayer`), the calculator passes three events to your own Google Analytics property: `pbbc_calculate`, `pbbc_share` and `pbbc_language`. They contain only the language, whether two power banks are compared, and the result range: no personal data. Turn this on only if your site already asks visitors for consent to analytics. Nothing is ever sent to the plugin author.

The method notes link to public source documents (Battery University, IATA, FAA and others). These are ordinary links that the visitor can choose to open; the plugin does not contact those sites.

= Source code =

The full, unminified source, tests and method notes are on GitHub: https://github.com/mobilegeekspk/power-bank-backup-calculator

== Installation ==

1. Install the plugin from Plugins → Add New, or upload the ZIP file there.
2. Activate it.
3. Add a Shortcode block with `[power_bank_calculator]` to a post or page.

If you use WP Rocket, the plugin already keeps its CSS out of "Remove unused CSS" and its scripts out of "Delay JavaScript execution", because the calculator draws its form with JavaScript. Clear the page's cache once after adding the shortcode.

== Frequently Asked Questions ==

= Why is the answer a range and not one number? =

Real charging efficiency depends on the power bank's circuit, the cable, the phone and the temperature. The default 60–75% range comes from published manufacturer figures. You can change it in the calculator.

= Why not just divide the mAh numbers? =

Power bank mAh is measured at the cell voltage (usually 3.6–3.7 V) and phone mAh at the phone's battery voltage (often 3.85 V or higher). Watt-hours put both on the same scale.

= Does it work without WooCommerce? =

Yes. WooCommerce is only used for the optional product suggestions.

= Can I translate it? =

The calculator ships with English and Urdu. The text is in `assets/pbbc-i18n.js`.

== Changelog ==

= 1.0.2 =
* Google Analytics events are now off by default. Add `analytics="1"` to turn them on.
* No website address is built into the plugin: shared links open the page the calculator is on.

= 1.0.1 =
* Shared links open the current page by default.
* New `analytics="0"` option.
* JSON-LD printed with `wp_get_inline_script_tag()`.
* The shop suggestion cache is cleaned up on deactivation and uninstall.

= 1.0.0 =
* First release.

== Upgrade Notice ==

= 1.0.2 =
Google Analytics events are now off unless you add `analytics="1"`.

= 1.0.1 =
Shared links now open the page the calculator is on, unless you set `share_base`.
