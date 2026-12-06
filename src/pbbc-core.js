/*!
 * Power Bank Backup Calculator — calculation core
 * Mobile Geeks Pakistan · https://www.mobilegeeks.pk/power-bank-calculator/
 *
 * Pure functions, no DOM. The same file runs in the standalone demo, in the WordPress plugin and in the Node tests.
 *
 *   Wh                    = mAh × nominal cell volts ÷ 1000
 *   equivalent full charges = power-bank Wh × end-to-end efficiency ÷ phone battery Wh
 *
 * Efficiency is applied exactly once (to the power bank's energy). The result is a range: one number for the low end
 * of the efficiency range and one for the high end.
 */
(function (root, factory) {
	'use strict';
	var api = factory();
	if (typeof module === 'object' && module.exports) {
		module.exports = api;
	} else {
		root.PBBC = api;
	}
}(typeof self !== 'undefined' ? self : this, function () {
	'use strict';

	var VERSION = '1.0.2';
	var RELEASED = '2026-12-06';

	/* Input limits. Wide enough for real devices, tight enough to catch typing slips. */
	var LIMITS = {
		bank:  { mahMin: 500,  mahMax: 100000, whMin: 1,   whMax: 400 },
		phone: { mahMin: 500,  mahMax: 20000,  whMin: 1,   whMax: 80 },
		volt:  { min: 3.0, max: 4.5 },            /* one lithium cell, nominal */
		eff:   { min: 1, max: 100, warnAbove: 95, warnBelow: 40 }
	};

	/* USB / charger output voltages people often type by mistake into the "cell voltage" box. */
	var USB_VOLTS = [5, 9, 12, 15, 20, 28];

	/**
	 * Read a number the way a person types it: "20,000", " 3.7 ", Urdu/Arabic-Indic digits ("۲۰۰۰۰", "٣٫٧").
	 * Commas are thousands separators; the decimal mark is "." or the Arabic decimal separator "٫".
	 * Returns NaN for blank or non-numeric text.
	 */
	function parseNum(value) {
		if (typeof value === 'number') {
			return isFinite(value) ? value : NaN;
		}
		if (value === null || value === undefined) {
			return NaN;
		}
		var s = String(value).trim();
		if (s === '') {
			return NaN;
		}
		s = s.replace(/[۰-۹]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
			.replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
			.replace(/٫/g, '.')               /* Arabic decimal separator */
			.replace(/[,٬\s ]/g, '');   /* thousands separators and spaces */
		if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) {
			return NaN;
		}
		return parseFloat(s);
	}

	/** Wh = mAh × V ÷ 1000 */
	function toWh(mah, volts) {
		return mah * volts / 1000;
	}

	/** Round to one decimal, avoiding binary noise such as 1.4000000000000001. */
	function round1(x) {
		return Math.round((x + 1e-9) * 10) / 10;
	}

	function checkNumber(raw, min, max) {
		var n = parseNum(raw);
		if (raw === null || raw === undefined || String(raw).trim() === '') {
			return { error: 'blank' };
		}
		if (isNaN(n)) {
			return { error: 'nan' };
		}
		if (n === 0) {
			return { error: 'zero' };
		}
		if (n < 0) {
			return { error: 'negative' };
		}
		if (n < min || n > max) {
			return { error: 'range', min: min, max: max };
		}
		return { value: n };
	}

	function checkVolts(raw) {
		var n = parseNum(raw);
		if (!isNaN(n) && USB_VOLTS.indexOf(n) > -1) {
			return { error: 'volt_usb' };
		}
		var r = checkNumber(raw, LIMITS.volt.min, LIMITS.volt.max);
		if (r.error === 'range') {
			r.error = 'volt_range';
		}
		return r;
	}

	/**
	 * Work out one device's energy.
	 * dev  = { mode: 'mah' | 'wh', mah: '20000', v: '3.7', wh: '74' }   (strings or numbers)
	 * kind = 'bank' | 'phone'
	 * Returns { ok: true, wh, fromMah: bool } or { ok: false, errors: { field: code } }.
	 */
	function energy(dev, kind) {
		var lim = LIMITS[kind];
		var errors = {};
		dev = dev || {};
		if (dev.mode === 'wh') {
			var w = checkNumber(dev.wh, lim.whMin, lim.whMax);
			if (w.error) {
				errors.wh = w;
				return { ok: false, errors: errors };
			}
			return { ok: true, wh: w.value, fromMah: false };
		}
		var m = checkNumber(dev.mah, lim.mahMin, lim.mahMax);
		var v = checkVolts(dev.v);
		if (m.error) {
			errors.mah = m;
		}
		if (v.error) {
			errors.v = v;
		}
		if (m.error || v.error) {
			return { ok: false, errors: errors };
		}
		return { ok: true, wh: toWh(m.value, v.value), fromMah: true, mah: m.value, v: v.value };
	}

	/**
	 * Check an efficiency range given in percent. Returns fractions.
	 * { ok, lo, hi, warn: 'high' | 'low' | null } or { ok: false, errors }
	 */
	function efficiency(loRaw, hiRaw) {
		var errors = {};
		var lo = checkNumber(loRaw, LIMITS.eff.min, LIMITS.eff.max);
		var hi = checkNumber(hiRaw, LIMITS.eff.min, LIMITS.eff.max);
		if (lo.error) {
			errors.lo = lo.error === 'range' ? { error: 'eff_range' } : lo;
		}
		if (hi.error) {
			errors.hi = hi.error === 'range' ? { error: 'eff_range' } : hi;
		}
		if (!lo.error && !hi.error && lo.value > hi.value) {
			errors.hi = { error: 'eff_order' };
		}
		if (errors.lo || errors.hi) {
			return { ok: false, errors: errors };
		}
		var warn = null;
		if (hi.value > LIMITS.eff.warnAbove) {
			warn = 'high';
		} else if (lo.value < LIMITS.eff.warnBelow) {
			warn = 'low';
		}
		return { ok: true, lo: lo.value / 100, hi: hi.value / 100, warn: warn };
	}

	/** Equivalent full charges for an efficiency range. Efficiency is applied once. */
	function charges(bankWh, phoneWh, effLo, effHi) {
		var low = bankWh * effLo / phoneWh;
		var high = bankWh * effHi / phoneWh;
		return {
			low: low,
			high: high,
			lowR: round1(low),
			highR: round1(high),
			deliveredLowWh: bankWh * effLo,
			deliveredHighWh: bankWh * effHi
		};
	}

	/**
	 * Whole calculation from the UI state.
	 * state = { a: dev, b: dev & {on}, p: dev, e: { lo, hi } }
	 * Returns { ok, errors: { 'a.mah': {...}, ... }, phone, eff, results: { a: {...}, b: {...} } }
	 */
	function compute(state) {
		var out = { ok: true, errors: {}, results: {} };
		function collect(prefix, r) {
			if (!r.ok) {
				out.ok = false;
				Object.keys(r.errors).forEach(function (k) {
					out.errors[prefix + '.' + k] = r.errors[k];
				});
			}
		}
		var phone = energy(state.p, 'phone');
		var eff = efficiency(state.e && state.e.lo, state.e && state.e.hi);
		var a = energy(state.a, 'bank');
		var b = state.b && state.b.on ? energy(state.b, 'bank') : null;
		collect('p', phone);
		collect('e', eff);
		collect('a', a);
		if (b) {
			collect('b', b);
		}
		out.phone = phone;
		out.eff = eff;
		out.a = a;
		out.b = b;
		if (phone.ok && eff.ok) {
			if (a.ok) {
				out.results.a = charges(a.wh, phone.wh, eff.lo, eff.hi);
			}
			if (b && b.ok) {
				out.results.b = charges(b.wh, phone.wh, eff.lo, eff.hi);
			}
		}
		return out;
	}

	/* ---------- Share links ----------
	 * Inputs go in the URL fragment (#…), never the query string, so a shared link is the same page to search engines
	 * and caches; only the browser reads the fragment. Format (readable, stable):
	 *   #pbbc=1&a=mah:20000:3.7&b=wh:40&p=mah:5000:3.85&e=70-80&l=ur
	 */
	function encDev(d) {
		if (!d) {
			return '';
		}
		var clean = function (x) {
			var n = parseNum(x);
			return isNaN(n) ? '' : String(n);
		};
		return d.mode === 'wh' ? 'wh:' + clean(d.wh) : 'mah:' + clean(d.mah) + ':' + clean(d.v);
	}

	function decDev(s) {
		if (!s) {
			return null;
		}
		var parts = String(s).split(':');
		if (parts[0] === 'wh' && parts.length >= 2) {
			return { mode: 'wh', wh: parts[1] };
		}
		if (parts[0] === 'mah' && parts.length >= 3) {
			return { mode: 'mah', mah: parts[1], v: parts[2] };
		}
		return null;
	}

	function encode(state) {
		var parts = ['pbbc=1', 'a=' + encDev(state.a)];
		if (state.b && state.b.on) {
			parts.push('b=' + encDev(state.b));
		}
		parts.push('p=' + encDev(state.p));
		if (state.p && state.p.phone) {
			parts.push('ph=' + encodeURIComponent(state.p.phone));
		}
		parts.push('e=' + parseNum(state.e.lo) + '-' + parseNum(state.e.hi));
		if (state.lang && state.lang !== 'en') {
			parts.push('l=' + state.lang);
		}
		return parts.join('&');
	}

	/** Read a fragment (with or without "#"). Returns a partial state or null when it is not ours. */
	function decode(hash) {
		var s = String(hash || '').replace(/^#/, '');
		if (s.indexOf('pbbc=') === -1) {
			return null;
		}
		var q = {};
		s.split('&').forEach(function (kv) {
			var i = kv.indexOf('=');
			if (i > 0) {
				var key = kv.slice(0, i);
				var val = kv.slice(i + 1);
				try {
					val = decodeURIComponent(val);
				} catch (e) { /* keep raw */ }
				q[key] = val;
			}
		});
		var st = {};
		var a = decDev(q.a);
		var b = decDev(q.b);
		var p = decDev(q.p);
		if (a) {
			st.a = a;
		}
		if (b) {
			b.on = true;
			st.b = b;
		} else {
			st.b = { on: false };
		}
		if (p) {
			if (q.ph && /^[a-z0-9-]{1,60}$/.test(q.ph)) {
				p.phone = q.ph;
			}
			st.p = p;
		}
		if (q.e && /^[\d.]+-[\d.]+$/.test(q.e)) {
			var e = q.e.split('-');
			st.e = { lo: e[0], hi: e[1] };
		}
		if (q.l === 'ur' || q.l === 'en') {
			st.lang = q.l;
		}
		return st;
	}


	/* ---------- Flying ----------
	 * ICAO rules from 27 March 2026 as published by the UK CAA: power banks in hand luggage only; up to 100 Wh without
	 * approval; 100–160 Wh needs the airline's approval; above 160 Wh not allowed; at most two per person; no recharging
	 * them on board. Many airlines are stricter.
	 */
	var FLIGHT = { ok: 100, approval: 160 };
	function flight(wh) {
		if (!(wh > 0)) {
			return null;
		}
		return wh <= FLIGHT.ok + 1e-9 ? 'ok' : (wh <= FLIGHT.approval + 1e-9 ? 'approval' : 'no');
	}

	/** "Galaxy A15" + "Samsung" -> "samsung-galaxy-a15" (same as WordPress sanitize_title for these names). */
	function slug(brand, model) {
		return (brand + ' ' + model).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
	}

	/**
	 * Links made by the first version of the calculator used the query string:
	 *   ?bank=20000 | ?bank=custom&bank_custom=12000, &phone=<slug>|typical|custom, &mah=4500, &v=3.7
	 * Returns a state for those links, or null. phones = [[brand, model, mAh], ...]
	 */
	function decodeLegacy(search, phones) {
		var q = {};
		String(search || '').replace(/^\?/, '').split('&').forEach(function (kv) {
			var i = kv.indexOf('=');
			if (i > 0) {
				try {
					q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' '));
				} catch (e) { /* ignore */ }
			}
		});
		if (!q.bank && !q.phone && !q.mah) {
			return null;
		}
		var bank = q.bank === 'custom' ? parseNum(q.bank_custom) : parseNum(q.bank);
		var v = parseNum(q.v);
		var st = { a: { mode: 'mah', mah: String(bank > 0 ? bank : 20000), v: String([3.6, 3.7, 3.85].indexOf(v) > -1 ? v : 3.7) }, b: { on: false } };
		var mah = 5000, ph = '';
		if (q.phone === 'custom' || (!q.phone && q.mah)) {
			mah = parseNum(q.mah) > 0 ? parseNum(q.mah) : 5000;
		} else if (q.phone && q.phone !== 'typical') {
			(phones || []).forEach(function (r) {
				if (slug(r[0], r[1]) === q.phone) {
					mah = r[2];
					ph = q.phone;
				}
			});
		}
		st.p = { mode: 'mah', mah: String(mah), v: '3.85', phone: ph };
		return st;
	}

	/**
	 * Shop suggestions: one product per tier for this phone, best seller first, cheaper wins a tie.
	 * items = [{ name, mah, w, price, url, img, sales }], cell voltage assumed for the product's mAh.
	 * tiers by equivalent full charges at the middle of the efficiency range.
	 */
	var TIERS = [['pocket', 1.0, 2.0], ['daily', 2.0, 3.5], ['travel', 3.5, 99]];
	function picks(items, phoneWh, effLo, effHi, cellV) {
		var mid = (effLo + effHi) / 2;
		var out = [];
		TIERS.forEach(function (t) {
			var best = null;
			(items || []).forEach(function (it) {
				var wh = toWh(it.mah, cellV || 3.7);
				var c = wh * mid / phoneWh;
				if (c < t[1] || c >= t[2]) {
					return;
				}
				if (!best || it.sales > best.it.sales || (it.sales === best.it.sales && it.price < best.it.price)) {
					best = { tier: t[0], it: it, r: charges(wh, phoneWh, effLo, effHi), flight: flight(wh) };
				}
			});
			if (best) {
				out.push(best);
			}
		});
		return out;
	}

	return {
		VERSION: VERSION,
		RELEASED: RELEASED,
		LIMITS: LIMITS,
		parseNum: parseNum,
		toWh: toWh,
		round1: round1,
		energy: energy,
		efficiency: efficiency,
		charges: charges,
		compute: compute,
		encode: encode,
		decode: decode,
		flight: flight,
		slug: slug,
		decodeLegacy: decodeLegacy,
		picks: picks,
		FLIGHT: FLIGHT
	};
}));
