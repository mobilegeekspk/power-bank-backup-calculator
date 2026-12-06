# WordPress setup

## Any WordPress site

1. **Plugins → Add New**, search for "Power Bank Backup Calculator", then **Install Now** and **Activate**. Or use **Upload Plugin** with `power-bank-backup-calculator-1.0.2.zip`.
2. Edit the page and add a Shortcode block with `[power_bank_calculator]`.
3. Options:
   - `lang="ur"` starts the calculator in Urdu.
   - `share_base="https://…/"` sets the page shared links open (default: the page itself).
   - `shop_category="power-banks"` turns on WooCommerce suggestions from that category.
   - `schema="0"` turns off the WebApplication JSON-LD.
   - `analytics="1"` turns on Google Analytics events (off by default, see [Analytics](#analytics-ga4)).
4. The CSS and JS load only on pages with the shortcode. With WP Rocket, the plugin already:
   - excludes its CSS from "Remove unused CSS", because the calculator builds its HTML in the browser;
   - excludes its scripts from "Delay JavaScript execution" (`nowprocket`), so the calculator shows without waiting for a tap.

   Clear the page's cache once after installing.

## Mobile Geeks: replacing the old calculator on the same URL

Page **89139**, https://www.mobilegeeks.pk/power-bank-calculator/. The URL stays the same.

| Step | Change | Undo |
|---|---|---|
| 1 | Back up: WordPress revision of 89139 + copy of its content | — |
| 2 | Upload and activate the plugin ZIP | Deactivate the plugin |
| 3 | On page 89139, replace the old `[mg_power_bank_calculator]` block with `[power_bank_calculator shop_category="power-banks" share_base="https://www.mobilegeeks.pk/power-bank-calculator/"]` | Restore the revision |
| 4 | Update the page's "How the calculator works" text: Urdu, Wh entry, editable 60–75%, sources (draft ready for approval) | Restore the revision |
| 5 | Clear the WP Rocket page cache, wait for Used CSS, then purge the Cloudflare URL | — |
| 6 | Check: English and Urdu, a 360 px phone, a shared link, an old `?bank=…&phone=…` link, the Fazier badge, JSON-LD, GA4 `pbbc_calculate` event | — |

Things that stay as they are:

- **Free tools module.** Leave it on. The embed address `/?mgm_pbc_embed=1`, which other sites may already use, keeps working with the old embed.
- **Fazier badge.** It must stay on the page.
- **Old share links.** The old calculator made links like `?bank=20000&phone=samsung-galaxy-a15`. The new one reads them and fills the same inputs.

## Canonical URL strategy

- **New share links use the `#fragment`** (`/power-bank-calculator/#pbbc=1&a=…`). Browsers never send the fragment to the server, so search engines, Cloudflare and WP Rocket all see one URL. No duplicate pages can be created.
- **Old `?query` links** still exist on the web. Rank Math prints `<link rel="canonical" href="https://www.mobilegeeks.pk/power-bank-calculator/">` with no query string, so Google folds them into the main URL. The new calculator reads them too.
- **The standalone demo** carries the same canonical and `noindex`, and its share links point at the Mobile Geeks page.
- **The embed** (`/?mgm_pbc_embed=1`) is a widget, not a page. Checked 5 Dec 2026: it already sends `noindex, follow` with a canonical to the calculator page.

## Analytics (GA4)

Off by default since 1.0.2. Add `analytics="1"` to the shortcode (or `data-analytics="1"` to the `<div>` outside WordPress) to turn it on. Then, if `gtag` or `dataLayer` is on the page, the calculator sends:

- `pbbc_calculate`: a finished calculation, sent 1.5 s after the last change, once per distinct set of inputs. Parameters: `pbbc_lang`, `pbbc_compare`, `pbbc_low`, `pbbc_high`. This is the "calculator completions" number.
- `pbbc_share`: the copy-link button.
- `pbbc_language`: the language switch.

The calculator sets no cookies of its own.
