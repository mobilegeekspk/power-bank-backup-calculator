# Test results: version 1.0.0, 5 December 2026

ZIP SHA-256 `518bdb5b…c1e611` (rebuilt 5 Dec with the MIT licence file; code unchanged), standalone SHA-256 `53e754a2…a921` (full values in `dist/SHA256SUMS.txt`).

## Automated tests: all pass

| Suite | What it covers | Result |
|---|---|---|
| `tests/core.test.js` (Node) | Arithmetic, Wh/mAh, voltages, blanks, zeros, efficiency, decimals, compare, share links, old links, flight, shop picks, strings, sources | **72 / 72** |
| `tests/ui.test.mjs` (jsdom) | Rendering, typing, errors, mode switch, compare on/off, language switch, phone picker, copy link (with and without clipboard), opening shared links, old links, shop cards, GA4 event, escaping | **57 / 57** |
| `tests/phplint.mjs` (php-wasm) | Plugin PHP parses on PHP 7.4 and 8.3 | **OK / OK** |
| `tests/php-shortcode.mjs` (php-wasm, WordPress stand-ins) | Shortcode HTML, language attribute, share base, single JSON-LD, script `nowprocket`, WP Rocket exclusions, mAh/W read from names | **15 / 15** |

## Requested checks

| Check | How | Result |
|---|---|---|
| **40 Wh, 20 Wh, 70–80% → 1.4–1.6** | core test, plus a shared link opened in the one-file demo in a real browser | **1.4–1.6** ✔ |
| Wh input | core + UI (40 Wh at 60–75% with a 3,500 mAh phone → 1.2–1.6 on screen) | ✔ |
| mAh input | 20,000 mAh @ 3.7 V with 5,000 mAh @ 3.85 V gives 2.3–2.9; the mAh and Wh paths give identical results | ✔ |
| Different nominal voltages | 3.6 < 3.7 < 3.85 V give rising results; 5/9 V rejected as USB voltages with an explanation; 2.5 V and 7.4 V out of range | ✔ |
| Blank or zero values | Errors next to the box, `aria-invalid`, no result for that bank, copy-link disabled, the other bank still shows | ✔ |
| Invalid efficiency | low > high, 0, >100, blank, negative all rejected; above 95% and below 40% warn | ✔ |
| Decimals | 3.85, 18.5, 72.5%, `20,000`, Urdu digits `۵۰۰۰`, Arabic `٣٫٧` | ✔ |
| Switching languages | Values kept, `dir="rtl"` and `lang="ur"`, Urdu text and sources; numbers isolated left-to-right; switching back works | ✔ jsdom + real browser |
| Narrow Android screen | Real browser at **360 × 780** px, English and Urdu: page width stays 360 px, nothing overflows, tap targets at least 44 px (the "Remove" link was 32 px and is fixed) | ✔ in a resized browser, not on a phone |
| Opening a shared URL | Copy → open the URL in a new page: same inputs, same result, compare on/off, phone pick, language, efficiency all restored; hostile fragments are not turned into HTML | ✔ |
| Old (query) links | `?bank=30000&phone=samsung-galaxy-a15` opens with those inputs | ✔ |
| Real page theme | Local copy of the live page (scripts removed) with the new calculator in place of the old one: theme styles, real products (Audionic 10000, JR-QP192, Ronin Megawatt) and prices render | ✔ preview only |

## Not tested yet (needs a device or the live/staging site)

- **A real Android phone or iPhone.** Tested only in a desktop browser resized to 360 px, so the on-screen keyboard, the Urdu font on the phone and the share sheet are untested.
- **Clipboard on iOS Safari.** The fallback (selectable link box) is tested; the native clipboard was tested only in a simulated browser.
- **A real WordPress install.** The plugin was run with stand-in WordPress functions, not on WordPress itself. Install, activation, the WooCommerce product query and transient caching are untested.
- **WP Rocket and Cloudflare** behaviour with the plugin (Used CSS, delay JS exclusion, cache purge).
- **GA4 events arriving** in your property: the calculator calls `gtag`, but whether the events show up in GA4 is untested.
- **Screen reader** pass (labels, `aria-live` result and `role=alert` errors are in place but not listened to).

## Plugin Check (1.0.1, 6 Dec 2026)

Official Plugin Check plugin (latest from WordPress.org) in WordPress Playground, WordPress 7.1.5, PHP 8.3. All categories ticked (General, Plugin Repo, Security, Performance, Accessibility), Errors and Warnings shown. Result: "Checks complete. No errors found." ZIP: dist/power-bank-backup-calculator-1.0.1.zip.

## 1.0.2 (6 Dec 2026, after the WordPress.org pre-review)

- core.test.js 72/72, ui.test.mjs 60/60 (new: no events without `data-analytics="1"`; share link uses the current page when nothing is set), php-shortcode.mjs 19/19 (`analytics="1"` adds the attribute, default adds none), PHP lint 7.4 + 8.3 OK.
- ZIP sha256 532ec8733ff72bc51c0666897e2e445f88ea4329fe39b4b472f99d037a8154a7.
- Plugin Check was not re-run: the changes are two defaults and readme text. 1.0.1 had no errors.
