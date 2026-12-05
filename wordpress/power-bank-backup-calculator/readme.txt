=== Power Bank Backup Calculator ===
Contributors: mobilegeekspk
Tags: power bank, calculator, battery, urdu, mah
Requires at least: 5.8
Tested up to: 6.8
Requires PHP: 7.4
Stable tag: 1.0.0
License: MIT
License URI: https://opensource.org/licenses/MIT

How many full charges can a power bank realistically give a phone? English and Urdu, Wh or mAh input, editable efficiency range, two-bank comparison, flight check and share links.

== Description ==

Add `[power_bank_calculator]` to any page.

* English and Urdu (right-to-left), switchable on the page.
* Power bank and phone energy in Wh, or mAh + nominal cell voltage (Wh = mAh × V ÷ 1000).
* Editable end-to-end efficiency range (default 60–75%, with sources in the method section).
* Compare two power banks for the same phone.
* Optional phone picker (99 phones, battery sizes checked 7 Nov 2026).
* Flight check from the ICAO 2026 rules (100 Wh / 160 Wh).
* Copy a share link. The inputs go in the #fragment, so shared links never create new indexable URLs.
* Optional WooCommerce suggestions: `shop_category="power-banks"` lists one in-stock product per size tier.
* No external requests, no login, nothing stored. Assets load only on pages with the shortcode.

Shortcode options:

* `lang="ur"`: start in Urdu (default `en`).
* `share_base="https://example.com/calculator/"`: the page shared links open (default: the current page).
* `shop_category="power-banks"`: WooCommerce category slug for product suggestions (default: none).
* `schema="0"`: do not print the WebApplication JSON-LD.

== Changelog ==

= 1.0.0 — 2026-12-05 =
* First release.
