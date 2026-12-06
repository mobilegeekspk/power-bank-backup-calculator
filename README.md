# Power Bank Backup Calculator

**How many full charges can this power bank realistically give my phone?**
A small, dependency-free calculator in **English and Urdu** that answers with an honest *range*, using watt-hours instead of the misleading mAh-to-mAh comparison.

### ▶ [Use the online calculator](https://www.mobilegeeks.pk/power-bank-calculator/)

Made by [Mobile Geeks](https://www.mobilegeeks.pk/), a mobile-accessories shop in Johar Town, Lahore.

![Results on a 360 px Android screen, Urdu](docs/screenshots/mobile-360-urdu-results.jpg)

## What it does

- Power bank and phone energy in **Wh**, or **mAh + nominal cell voltage** (`Wh = mAh × V ÷ 1000`).
- An **editable end-to-end efficiency range** (default 60–75%, with sources).
- **Compare two power banks** for the same phone.
- Optional **phone picker** (99 phones sold in Pakistan, battery sizes checked 7 Nov 2026).
- **Flight check** against the ICAO 2026 power bank rules (100 Wh / 160 Wh).
- **Share links** that restore every input. The inputs go in the URL *fragment* (`#pbbc=1&…`), so shared links never create new URLs for search engines.
- English ⇄ Urdu switch with a full right-to-left layout. Numbers stay left-to-right inside Urdu text.
- No external requests, no cookies, no login, nothing stored.

## The formula

```
power bank Wh  = mAh × nominal cell volts ÷ 1000      (or the Wh printed on the label)
phone Wh       = mAh × nominal cell volts ÷ 1000      (or the Wh printed on the battery)
full charges   = power bank Wh × end-to-end efficiency ÷ phone Wh
```

Efficiency is applied once. The low and high efficiency give the two ends of the range, rounded to one decimal.

### Test examples

| Power bank | Phone | Efficiency | Result |
|---|---|---|---|
| 40 Wh | 20 Wh | 70–80% | **1.4–1.6** full charges |
| 20,000 mAh @ 3.7 V (74 Wh) | 5,000 mAh @ 3.85 V (19.25 Wh) | 60–75% | **2.3–2.9** |
| 10,000 mAh @ 3.7 V (37 Wh) | 5,000 mAh @ 3.85 V | 60–75% | **1.2–1.4** |
| 30,000 mAh @ 3.7 V (111 Wh) | 5,000 mAh @ 3.85 V | 60–75% | **3.5–4.3**, flight: needs airline approval |
| 10,000 mAh @ 3.7 V | Apple iPhone 15, 3,349 mAh @ 3.85 V | 60–75% | **1.7–2.2** |

The [methodology](docs/METHODOLOGY.md) explains each default and links its source.

## Why two voltages?

The **nominal cell voltage** (about 3.6–3.85 V) is the voltage the mAh rating is counted at, so it turns mAh into stored energy. The **USB output voltage** (5 V, or 9–20 V with fast charging) is how power travels down the cable; it does not change how much energy is stored. Mixing them up is the most common mistake in power bank maths, so the calculator rejects 5/9/12/15/20 V in the cell-voltage box and explains why.

## Use it

**Standalone:** open `dist/power-bank-backup-calculator-standalone-1.0.2.html`. It is one file, works offline, and shared links open on the Mobile Geeks page.

**WordPress:** install [Power Bank Backup Calculator](https://wordpress.org/plugins/power-bank-backup-calculator/) from the WordPress.org plugin directory (or upload `dist/power-bank-backup-calculator-1.0.2.zip`) and add `[power_bank_calculator]` to a page. See [WordPress setup](docs/WORDPRESS-SETUP.md).

**Any site:** load `src/pbbc.css` and the five scripts in this order: `pbbc-core.js`, `pbbc-i18n.js`, `pbbc-config.js`, `pbbc-phones.js`, `pbbc-ui.js`. Then add:

```html
<div class="pbbc-root" data-lang="en" data-share-base="https://your-site/calculator/"></div>
```

## Files

```
src/pbbc-core.js      the maths, validation, share links, flight check (no DOM; same file everywhere)
src/pbbc-i18n.js      English and Urdu text
src/pbbc-config.js    defaults and sources (edit this to change an assumption)
src/pbbc-phones.js    phone battery sizes (built by tools/make-phones.py)
src/pbbc-ui.js        the interface
src/pbbc.css          styles (mobile first, logical properties for RTL)
demo/index.html       standalone demo using src/
wordpress/            the plugin (assets/ is copied from src/ by the build)
tests/                core.test.js, ui.test.mjs (jsdom), phplint.mjs + php-shortcode.mjs (php-wasm)
tools/build.sh        builds the ZIP and the one-file demo into dist/
```

## Test

```bash
node tests/core.test.js
```

The other tests need `npm i jsdom @php-wasm/node@3 @php-wasm/universal@3`:

```bash
node tests/ui.test.mjs && node tests/phplint.mjs && node tests/php-shortcode.mjs
```

Results are in [docs/TEST-RESULTS.md](docs/TEST-RESULTS.md).

## Limitations

- "Equivalent full charges" means energy equal to 0 → 100% of the phone battery. People usually top up from 20–30%, so they get more *top-ups* than full charges.
- The efficiency range is an assumption you can edit, not a measurement of your devices. Fast charging, heat, using the phone while charging and battery age all lower the real number.
- Labels can be optimistic, and capacity falls as batteries age.
- Not for laptops or multi-cell packs unless you enter the Wh from their label.

## Version

1.0.2, released 2026-12-06. See [CHANGELOG.md](CHANGELOG.md).

## Licence

[MIT](LICENSE). You may reuse, change and share the code, including commercially, as long as you keep the copyright notice. The phone list and the Urdu text are covered by the same licence.
