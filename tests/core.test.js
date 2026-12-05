/* Calculation tests. Run: node tests/core.test.js  (no dependencies) */
'use strict';
const P = require('../src/pbbc-core.js');
const T = require('../src/pbbc-i18n.js');
const C = require('../src/pbbc-config.js');
const PH = require('../src/pbbc-phones.js');

let pass = 0;
const fails = [];
function t(name, ok, detail) {
	if (ok) {
		pass++;
	} else {
		fails.push(name + (detail !== undefined ? ' => ' + JSON.stringify(detail) : ''));
	}
	console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || detail === undefined ? '' : '  got ' + JSON.stringify(detail)));
}
const st = (o) => Object.assign({ a: { mode: 'mah', mah: '20000', v: '3.7' }, b: { on: false }, p: { mode: 'mah', mah: '5000', v: '3.85' }, e: { lo: '60', hi: '75' } }, o);

// 1. Required arithmetic test: 40 Wh bank, 20 Wh phone, 70–80% => 1.4–1.6
let r = P.compute(st({ a: { mode: 'wh', wh: '40' }, p: { mode: 'wh', wh: '20' }, e: { lo: '70', hi: '80' } }));
t('arith 40Wh/20Wh/70-80% = 1.4-1.6', r.ok && r.results.a.lowR === 1.4 && r.results.a.highR === 1.6, r.results.a);
t('arith exact values', Math.abs(r.results.a.low - 1.4) < 1e-12 && Math.abs(r.results.a.high - 1.6) < 1e-12);
t('delivered energy 28-32 Wh', Math.abs(r.results.a.deliveredLowWh - 28) < 1e-9 && Math.abs(r.results.a.deliveredHighWh - 32) < 1e-9);

// 2. Wh input
r = P.compute(st({ a: { mode: 'wh', wh: '74' } }));
t('Wh input 74 Wh = 74', r.a.wh === 74 && r.a.fromMah === false);

// 3. mAh input and conversion
t('toWh 20000 mAh 3.7 V = 74', P.toWh(20000, 3.7) === 74);
t('toWh 5000 mAh 3.85 V = 19.25', Math.abs(P.toWh(5000, 3.85) - 19.25) < 1e-12);
r = P.compute(st());
t('20000/3.7 vs 5000/3.85 at 60-75% = 2.3-2.9', r.results.a.lowR === 2.3 && r.results.a.highR === 2.9, [r.results.a.lowR, r.results.a.highR]);
t('mAh path equals Wh path', (() => {
	const a = P.compute(st()).results.a;
	const b = P.compute(st({ a: { mode: 'wh', wh: '74' }, p: { mode: 'wh', wh: '19.25' } })).results.a;
	return Math.abs(a.low - b.low) < 1e-12 && Math.abs(a.high - b.high) < 1e-12;
})());

// 4. Different nominal voltages
const at = (v) => P.compute(st({ a: { mode: 'mah', mah: '10000', v: v } })).results.a.high;
t('3.6 V < 3.7 V < 3.85 V gives more charges', at('3.6') < at('3.7') && at('3.7') < at('3.85'));
t('3.6 V 10000 mAh = 36 Wh', P.energy({ mode: 'mah', mah: '10000', v: '3.6' }, 'bank').wh === 36);
t('5 V rejected as USB voltage', P.energy({ mode: 'mah', mah: '10000', v: '5' }, 'bank').errors.v.error === 'volt_usb');
t('9 V rejected as USB voltage', P.energy({ mode: 'mah', mah: '10000', v: '9' }, 'bank').errors.v.error === 'volt_usb');
t('2.5 V out of range', P.energy({ mode: 'mah', mah: '10000', v: '2.5' }, 'bank').errors.v.error === 'volt_range');
t('7.4 V out of range (2-cell)', P.energy({ mode: 'mah', mah: '10000', v: '7.4' }, 'bank').errors.v.error === 'volt_range');

// 5. Blank and zero values
t('blank mAh', P.energy({ mode: 'mah', mah: '', v: '3.7' }, 'bank').errors.mah.error === 'blank');
t('blank V', P.energy({ mode: 'mah', mah: '10000', v: ' ' }, 'bank').errors.v.error === 'blank');
t('zero mAh', P.energy({ mode: 'mah', mah: '0', v: '3.7' }, 'bank').errors.mah.error === 'zero');
t('zero Wh', P.energy({ mode: 'wh', wh: '0' }, 'phone').errors.wh.error === 'zero');
t('negative Wh', P.energy({ mode: 'wh', wh: '-5' }, 'bank').errors.wh.error === 'negative');
t('text in box', P.energy({ mode: 'wh', wh: 'abc' }, 'bank').errors.wh.error === 'nan');
t('too big phone', P.energy({ mode: 'mah', mah: '50000', v: '3.85' }, 'phone').errors.mah.error === 'range');
r = P.compute(st({ p: { mode: 'mah', mah: '', v: '3.85' } }));
t('blank phone => no result, error keyed p.mah', !r.ok && !r.results.a && r.errors['p.mah'].error === 'blank');
r = P.compute(st({ a: { mode: 'wh', wh: '0' } }));
t('zero bank => no result for that bank', !r.ok && !r.results.a && r.errors['a.wh'].error === 'zero');

// 6. Invalid efficiency ranges
t('eff low > high', P.efficiency('80', '70').errors.hi.error === 'eff_order');
t('eff 0', P.efficiency('0', '70').errors.lo.error === 'zero');
t('eff > 100', P.efficiency('60', '120').errors.hi.error === 'eff_range');
t('eff blank', P.efficiency('', '75').errors.lo.error === 'blank');
t('eff negative', P.efficiency('-10', '75').errors.lo.error === 'negative');
t('eff 100 allowed with warning', P.efficiency('90', '100').ok && P.efficiency('90', '100').warn === 'high');
t('eff 30 warns low', P.efficiency('30', '50').warn === 'low');
t('eff equal low/high = single value', (() => {
	const x = P.compute(st({ e: { lo: '70', hi: '70' } })).results.a;
	return x.lowR === x.highR;
})());
t('efficiency applied once', (() => {
	const x = P.compute(st({ a: { mode: 'wh', wh: '100' }, p: { mode: 'wh', wh: '10' }, e: { lo: '50', hi: '50' } })).results.a;
	return x.low === 5;
})());

// 7. Decimals and typed formats
t('decimal V 3.85', P.parseNum('3.85') === 3.85);
t('thousands comma 20,000', P.parseNum('20,000') === 20000);
t('spaces', P.parseNum(' 74.5 ') === 74.5);
t('Urdu digits ۲۰۰۰۰', P.parseNum('۲۰۰۰۰') === 20000);
t('Arabic-Indic ٣٫٧', P.parseNum('٣٫٧') === 3.7);
t('decimal Wh 18.5', P.energy({ mode: 'wh', wh: '18.5' }, 'phone').wh === 18.5);
t('round1 removes float noise', P.round1(40 * 0.7 / 20) === 1.4 && P.round1(2.25) === 2.3);
t('two dots rejected', isNaN(P.parseNum('3.7.1')));

// 8. Compare two banks
r = P.compute(st({ a: { mode: 'mah', mah: '10000', v: '3.7' }, b: { on: true, mode: 'mah', mah: '20000', v: '3.7' } }));
t('compare: both results', !!r.results.a && !!r.results.b);
t('compare: 20k = 2x 10k', Math.abs(r.results.b.low / r.results.a.low - 2) < 1e-12);
t('compare: b error does not hide a', (() => {
	const x = P.compute(st({ b: { on: true, mode: 'wh', wh: '' } }));
	return !x.ok && !!x.results.a && !x.results.b && x.errors['b.wh'];
})());

// 9. Share links (fragment) round trip
const s1 = st({ a: { mode: 'wh', wh: '40' }, b: { on: true, mode: 'mah', mah: '20000', v: '3.6' }, p: { mode: 'mah', mah: '4441', v: '3.85', phone: 'apple-iphone-15-pro-max' }, e: { lo: '65', hi: '72.5' }, lang: 'ur' });
const enc = P.encode(s1);
const dec = P.decode('#' + enc);
t('encode has no query-string ?', enc.indexOf('?') === -1);
t('decode bank A Wh', dec.a.mode === 'wh' && dec.a.wh === '40');
t('decode bank B mAh+V', dec.b.on && dec.b.mah === '20000' && dec.b.v === '3.6');
t('decode phone + slug', dec.p.mah === '4441' && dec.p.phone === 'apple-iphone-15-pro-max');
t('decode efficiency decimals', dec.e.lo === '65' && dec.e.hi === '72.5');
t('decode language', dec.lang === 'ur');
t('round trip computes the same', JSON.stringify(P.compute(Object.assign({}, s1, dec)).results) === JSON.stringify(P.compute(s1).results));
t('foreign hash ignored', P.decode('#reviews') === null);
t('hostile hash does not throw', (() => { try { P.decode('#pbbc=1&a=<script>&ph=../../x&e=%E0%A4%A'); return true; } catch (e) { return false; } })());
t('bad phone slug dropped', !P.decode('#pbbc=1&p=mah:5000:3.85&ph=<x>').p.phone);
t('no b => compare off', P.decode('#pbbc=1&a=wh:40&p=wh:20&e=70-80').b.on === false);

// 10. Old links from version 0 (query string)
const L = P.decodeLegacy('?bank=10000&phone=samsung-galaxy-a15&v=3.6', PH);
t('legacy link bank + phone', L.a.mah === '10000' && L.a.v === '3.6' && L.p.mah === '5000' && L.p.phone === 'samsung-galaxy-a15');
const L2 = P.decodeLegacy('?bank=custom&bank_custom=12000&phone=custom&mah=4500', PH);
t('legacy custom sizes', L2.a.mah === '12000' && L2.p.mah === '4500');
t('legacy unrelated query ignored', P.decodeLegacy('?utm_source=x', PH) === null);

// 11. Flight check
t('flight 74 Wh ok', P.flight(74) === 'ok');
t('flight 100 Wh ok (limit inclusive)', P.flight(100) === 'ok');
t('flight 111 Wh approval', P.flight(111) === 'approval');
t('flight 160 Wh approval', P.flight(160) === 'approval');
t('flight 161 Wh no', P.flight(161) === 'no');

// 12. Shop picks
const items = [
	{ name: 'A 10000', mah: 10000, price: 4000, sales: 5 }, { name: 'B 10000', mah: 10000, price: 3500, sales: 5 },
	{ name: 'C 20000', mah: 20000, price: 5200, sales: 9 }, { name: 'D 30000', mah: 30000, price: 11000, sales: 1 }
];
const pk = P.picks(items, 19.25, 0.6, 0.75, 3.7);
t('picks one per tier', pk.map((x) => x.tier).join() === 'pocket,daily,travel', pk.map((x) => x.tier));
t('picks tie => cheaper', pk[0].it.name === 'B 10000');
t('picks 30000 flagged approval (111 Wh)', pk[2].flight === 'approval');

// 13. Strings
const en = Object.keys(T.en), ur = Object.keys(T.ur);
t('every English string has Urdu', en.every((k) => ur.includes(k)) && ur.every((k) => en.includes(k)));
t('Urdu is rtl', T.ur.dir === 'rtl' && T.en.dir === 'ltr');
t('placeholders match', en.every((k) => {
	const f = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
	return f(T.en[k]) === f(T.ur[k]);
}));

// 14. Defaults and sources
t('default efficiency 60-75', C.defaults.e.lo === '60' && C.defaults.e.hi === '75');
t('every source has https URL', C.sources.length >= 8 && C.sources.every((s) => /^https:\/\//.test(s.url) && s.note.en && s.note.ur));
t('99 phones, sizes 2000-8000', PH.length === 99 && PH.every((r) => r[2] >= 2000 && r[2] <= 8000));
t('phone slugs unique', new Set(PH.map((r) => P.slug(r[0], r[1]))).size === PH.length);

console.log('\nRESULT pass=' + pass + ' fail=' + fails.length);
if (fails.length) {
	console.log(fails.join('\n'));
	process.exit(1);
}
