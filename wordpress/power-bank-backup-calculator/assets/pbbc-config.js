/*!
 * Power Bank Backup Calculator — defaults and sources. Edit this file, not the UI, to change a default.
 * Every default is either an example the visitor replaces (marked on screen) or a labelled assumption backed by a
 * source below. See docs/METHODOLOGY.md for how each number was chosen.
 */
(function (root) {
	'use strict';
	var C = {
		/* Shared links always open on the production tool page. */
		shareBase: 'https://www.mobilegeeks.pk/power-bank-calculator/',

		/* Example scenario on first load (labelled "example values" on screen). */
		defaults: {
			a: { mode: 'mah', mah: '10000', v: '3.7', wh: '' },
			b: { on: true, mode: 'mah', mah: '20000', v: '3.7', wh: '' },
			p: { mode: 'mah', mah: '5000', v: '3.85', wh: '', phone: '' },
			/* End-to-end: power bank conversion (~75–85%) × phone charging (~80–90%) ≈ 60–77%; see sources 3–5. */
			e: { lo: '60', hi: '75' }
		},

		/* Voltage assumed for shop products whose mAh is read from the product name. */
		productCellV: 3.7,

		/* Each source was opened and checked on 5 Dec 2026. */
		sources: [
			{
				title: 'Battery University — BU-205: Types of Lithium-ion',
				url: 'https://batteryuniversity.com/article/bu-205-types-of-lithium-ion',
				note: { en: 'Nominal voltage of common lithium-ion chemistries: 3.6–3.7 V.', ur: 'عام لیتھیم آئن سیلز کا نارمل وولٹیج: 3.6–3.7 وولٹ۔' }
			},
			{
				title: 'Lenovo / Motorola — battery compliance (MSDS) table',
				url: 'https://www.lenovo.com/us/en/compliance/battery-msds/index.html',
				note: { en: 'Phone batteries listed at 3.85 V (e.g. BL270, 15.4 Wh) and 3.8–3.82 V.', ur: 'فون بیٹریاں 3.85 وولٹ (مثلاً BL270، 15.4 Wh) اور 3.8–3.82 وولٹ پر درج ہیں۔' }
			},
			{
				title: 'Xiaomi 22.5W Power Bank 10000 — specifications',
				url: 'https://www.mi.com/uk/product/xiaomi-22-5w-power-bank-10000/specs/',
				note: { en: '37 Wh of cells (10000 mAh, 3.7 V) rated to deliver at least 5500 mAh at 5 V (27.5 Wh), about 74%.', ur: '37 Wh کے سیل (10000 mAh، 3.7 V) کم از کم 5500 mAh پر 5 وولٹ (27.5 Wh) دیتے ہیں، تقریباً 74%۔' }
			},
			{
				title: 'Anker — Why is the rated capacity of power banks lower than expected?',
				url: 'https://service.anker.com/article-description/Why-is-the-Rated-Capacity-of-Power-Banks-Lower-Than-Expected',
				note: { en: 'Maker’s estimate: power bank conversion about 80–85%; phone-side charging loses roughly 10–20% more.', ur: 'کمپنی کا اندازہ: پاور بینک کی کنورژن تقریباً 80–85%؛ فون کی چارجنگ میں مزید 10–20% نقصان۔' }
			},
			{
				title: 'GB/T 35590-2017 (China) — portable power bank standard, catalogue summary',
				url: 'https://codeofchina.com/standard/GBT35590-2017.html',
				note: { en: 'Defines conversion efficiency (output energy ÷ cell energy); at least 80% when the maker states no value. Power bank stage only.', ur: 'کنورژن افادیت کی تعریف (آؤٹ پٹ ÷ سیل توانائی)؛ اگر کمپنی نہ بتائے تو کم از کم 80%۔ صرف پاور بینک کا مرحلہ۔' }
			},
			{
				title: 'USB-IF — USB Power Delivery 3.1 announcement (PDF)',
				url: 'https://www.usb.org/sites/default/files/2021-05/USB%20PG%20USB%20PD%203.1%20DevUpdate%20Announcement_FINAL.pdf',
				note: { en: 'USB output voltages: 5, 9, 15 and 20 V (and 28–48 V in PD 3.1). These carry power; they are not the cell voltage.', ur: 'USB آؤٹ پٹ وولٹیج: 5، 9، 15 اور 20 وولٹ (PD 3.1 میں 28–48)۔ یہ بجلی پہنچاتے ہیں، سیل وولٹیج نہیں۔' }
			},
			{
				title: 'IATA — Lithium Battery Guidance Document 2026 (PDF)',
				url: 'https://www.iata.org/contentassets/05e6d8742b0047259bf3a700bc9d42b9/lithium-battery-guidance-document.pdf',
				note: { en: 'Watt-hours = nominal voltage × ampere-hours (mAh ÷ 1000).', ur: 'واٹ آور = نارمل وولٹیج × ایمپیئر آور (mAh ÷ 1000)۔' }
			},
			{
				title: 'UK Civil Aviation Authority — 2026 rules for lithium batteries and power banks',
				url: 'https://www.caa.co.uk/commercial-industry/airlines/dangerous-goods/changes-to-rules-on-the-carriage-of-lithium-cellsbatteries-and-power-banks/',
				note: { en: 'ICAO rules from 27 March 2026: up to 100 Wh without approval, 100–160 Wh with airline approval, at most two power banks, no recharging on board.', ur: '27 مارچ 2026 سے ICAO قواعد: 100 Wh تک بغیر اجازت، 100–160 Wh ایئر لائن کی اجازت سے، زیادہ سے زیادہ دو پاور بینک، جہاز میں ری چارج نہیں۔' }
			},
			{
				title: 'FAA PackSafe — Lithium batteries',
				url: 'https://www.faa.gov/hazmat/packsafe/lithium-batteries',
				note: { en: 'Spare lithium-ion batteries: carry-on only; up to 100 Wh, or 101–160 Wh with airline approval.', ur: 'اضافی لیتھیم آئن بیٹریاں صرف ہینڈ کیری میں؛ 100 Wh تک، یا ایئر لائن کی اجازت سے 101–160 Wh۔' }
			}
		]
	};
	if (typeof module === 'object' && module.exports) {
		module.exports = C;
	} else {
		root.PBBC_CONFIG = C;
	}
}(typeof self !== 'undefined' ? self : this));
