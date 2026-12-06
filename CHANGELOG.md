# Changelog

## 1.0.2 — 2026-12-06
- Google Analytics events are off by default; `analytics="1"` (WordPress) or `data-analytics="1"` turns them on. Requested by the WordPress.org pre-review (guidelines 7 and 9).
- No website address built into the config: shared links open the current page unless `share_base` / `data-share-base` is set. The standalone demo sets its own share base.
- Readme privacy section rewritten; it says the source links are plain links the plugin never contacts.

## 1.0.1 — 2026-12-06
- WordPress plugin: shared links open the current page by default (`data-share-here`), new `analytics="0"` option, JSON-LD via `wp_get_inline_script_tag()`, shop cache cleanup on deactivation/uninstall without a direct database query, translatable noscript text, readme for the WordPress.org directory.

## 1.0.0 — 2026-12-05
- First public release: English/Urdu (RTL), Wh or mAh + voltage input, editable 60–75% efficiency range with sources, two-bank comparison, phone picker (99 phones), ICAO 2026 flight check, fragment share links, old query-link support, optional WooCommerce suggestions, WordPress shortcode, standalone one-file demo.
