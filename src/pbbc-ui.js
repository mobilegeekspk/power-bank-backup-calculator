/*!
 * Power Bank Backup Calculator — user interface. Needs pbbc-core.js, pbbc-i18n.js and pbbc-config.js first.
 * Mounts on every element with class "pbbc-root". Options come from data attributes:
 *   data-lang="en|ur"   starting language (a shared link's language wins)
 *   data-share-base     page that shared links open (default: config.shareBase, else the current page)
 *   data-share-here="1" shared links open the current page when data-share-base is empty (WordPress plugin)
 *   data-analytics="1"  send GA4 events through the site's own gtag/dataLayer (default: off, nothing is sent)
 */
(function () {
	'use strict';
	var P = window.PBBC, T = window.PBBC_I18N, C = window.PBBC_CONFIG;
	if (!P || !T || !C) {
		return;
	}

	function esc(s) {
		return String(s === undefined || s === null ? '' : s)
			.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
	}
	function fill(str, vars) {
		return String(str).replace(/\{(\w+)\}/g, function (m, k) {
			return vars && vars[k] !== undefined ? vars[k] : m;
		});
	}
	function fmt(n, dec) {
		return Number(n).toLocaleString('en-US', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 });
	}
	function num(n) {
		/* Numbers stay left-to-right inside Urdu text. */
		return '<bdi dir="ltr">' + n + '</bdi>';
	}
	function clone(o) {
		return JSON.parse(JSON.stringify(o));
	}
	function track(name, params) {
		try {
			if (typeof window.gtag === 'function') {
				window.gtag('event', name, params || {});
			} else if (window.dataLayer && window.dataLayer.push) {
				window.dataLayer.push(Object.assign({ event: name }, params || {}));
			}
		} catch (e) { /* analytics is optional */ }
	}

	var uid = 0;

	function mount(root) {
		if (root.getAttribute('data-pbbc-ready')) {
			return;
		}
		root.setAttribute('data-pbbc-ready', '1');
		var id = 'pbbc' + (++uid);
		var shareBase = root.getAttribute('data-share-base') ||
			(root.getAttribute('data-share-here') !== '1' && C.shareBase) || String(window.location.href).split('#')[0];
		var analytics = root.getAttribute('data-analytics') === '1';
		var state = clone(C.defaults);
		state.lang = root.getAttribute('data-lang') === 'ur' ? 'ur' : 'en';
		var example = true;      /* still showing the example values */
		var lastTracked = '';
		var trackTimer = null;

		var PHONES = window.PBBC_PHONES || [];
		var SHOP = null;
		try {
			SHOP = JSON.parse(root.getAttribute('data-shop') || 'null');
		} catch (e) {
			SHOP = null;
		}
		var shared = P.decode(window.location.hash) || P.decodeLegacy(window.location.search, PHONES);
		if (shared) {
			['a', 'b', 'p', 'e', 'lang'].forEach(function (k) {
				if (shared[k]) {
					state[k] = shared[k];
				}
			});
			example = false;
		}

		function t(key) {
			var s = T[state.lang][key] !== undefined ? T[state.lang][key] : T.en[key];
			if (state.lang === 'ur' && typeof s === 'string') {
				/* Keep numbers with their units left-to-right inside Urdu sentences (LRI … PDI). */
				s = s.replace(/\d[\d.,]*(?:\s?[–-]\s?\d[\d.,]*)?(?:\s?(?:Wh|mAh|V|W|%))?/g, '\u2066$&\u2069');
			}
			return s;
		}

		function errText(err) {
			if (!err) {
				return '';
			}
			var vars = { min: fmt(err.min || 0, err.min % 1 ? 1 : 0), max: fmt(err.max || 0, err.max % 1 ? 1 : 0) };
			if (err.error === 'volt_usb') {
				vars.n = '';
			}
			return fill(t('err_' + err.error), vars);
		}

		function input(key, field, label, value, help) {
			var fid = id + '-' + key + '-' + field;
			return '<div class="pbbc-field" data-field="' + key + '.' + field + '">' +
				'<label for="' + fid + '">' + esc(label) + '</label>' +
				'<input id="' + fid + '" type="text" inputmode="decimal" autocomplete="off" dir="ltr" spellcheck="false"' +
				' data-key="' + key + '" data-prop="' + field + '" value="' + esc(value) + '"' +
				' aria-describedby="' + fid + '-err' + (help ? ' ' + fid + '-help' : '') + '">' +
				(help ? '<p class="pbbc-help" id="' + fid + '-help">' + esc(help) + '</p>' : '') +
				'<p class="pbbc-err" id="' + fid + '-err" role="alert"></p>' +
				'</div>';
		}

		function device(key, title, kind) {
			var d = state[key];
			var name = id + '-' + key + '-mode';
			var picker = '';
			if (kind === 'phone' && PHONES.length) {
				var pid = id + '-phonepick';
				var brands = [];
				var groups = {};
				PHONES.forEach(function (r) {
					if (!groups[r[0]]) {
						groups[r[0]] = [];
						brands.push(r[0]);
					}
					groups[r[0]].push(r);
				});
				picker = '<div class="pbbc-field pbbc-pick"><label for="' + pid + '">' + esc(t('pickPhone')) + '</label>' +
					'<select id="' + pid + '" data-act-change="phone"><option value="">' + esc(t('pickNone')) + '</option>' +
					brands.map(function (b) {
						return '<optgroup label="' + esc(b) + '">' + groups[b].map(function (r) {
							var s = P.slug(r[0], r[1]);
							return '<option value="' + esc(s) + '"' + (d.phone === s ? ' selected' : '') + '>' + esc(r[0] + ' ' + r[1]) + ' (' + fmt(r[2]) + ' mAh)</option>';
						}).join('') + '</optgroup>';
					}).join('') + '</select>' +
					(d.phone ? '<p class="pbbc-help">' + esc(t('pickedFrom')) + '</p>' : '') + '</div>';
			}
			var html = '<fieldset class="pbbc-dev pbbc-dev-' + key + '">' +
				'<legend>' + esc(title) + (key === 'b' ? ' <button type="button" class="pbbc-link" data-act="nocompare">' + esc(t('removeCompare')) + '</button>' : '') + '</legend>' + picker +
				'<div class="pbbc-seg" role="radiogroup">' +
				'<label><input type="radio" name="' + name + '" value="mah" data-key="' + key + '" data-prop="mode"' + (d.mode !== 'wh' ? ' checked' : '') + '><span>' + esc(t('modeMah')) + '</span></label>' +
				'<label><input type="radio" name="' + name + '" value="wh" data-key="' + key + '" data-prop="mode"' + (d.mode === 'wh' ? ' checked' : '') + '><span>' + esc(t('modeWh')) + '</span></label>' +
				'</div>';
			if (d.mode === 'wh') {
				html += input(key, 'wh', t('wh'), d.wh, t('whHelp'));
			} else {
				html += '<div class="pbbc-row">' +
					input(key, 'mah', t('mah'), d.mah, '') +
					input(key, 'v', t('volts'), d.v, '') +
					'</div><p class="pbbc-help pbbc-assume">' + esc(kind === 'phone' ? t('phoneVoltHelp') : t('bankVoltHelp')) + '</p>' +
					'<p class="pbbc-conv" data-conv="' + key + '"></p>';
			}
			return html + '</fieldset>';
		}

		function sourcesHtml() {
			if (!C.sources || !C.sources.length) {
				return '';
			}
			return '<h4>' + esc(t('sourcesTitle')) + '</h4><ol class="pbbc-sources">' + C.sources.map(function (s) {
				return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + '</a>' +
					(s.note ? ' — ' + esc(s.note[state.lang] || s.note.en || s.note) : '') +
					(s.checked ? ' <span class="pbbc-muted">(' + esc(s.checked) + ')</span>' : '') + '</li>';
			}).join('') + '</ol>';
		}

		function render() {
			var L = T[state.lang];
			root.setAttribute('dir', L.dir);
			root.setAttribute('lang', state.lang);
			root.classList.toggle('pbbc-rtl', L.dir === 'rtl');
			root.innerHTML =
				'<div class="pbbc-head"><h2 class="pbbc-title">' + esc(t('title')) + '</h2>' +
				'<button type="button" class="pbbc-lang" data-act="lang" lang="' + (state.lang === 'en' ? 'ur' : 'en') + '">' + esc(t('switchTo')) + '</button></div>' +
				'<p class="pbbc-intro">' + esc(t('intro')) + '</p>' +
				(example ? '<p class="pbbc-note" data-example>' + esc(t('exampleNote')) + '</p>' : '') +
				'<form class="pbbc-form" novalidate onsubmit="return false">' +
				device('a', t('bankA'), 'bank') +
				(state.b && state.b.on ? device('b', t('bankB'), 'bank') : '<button type="button" class="pbbc-btn pbbc-btn-ghost" data-act="compare">+ ' + esc(t('compare')) + '</button>') +
				device('p', t('phone'), 'phone') +
				'<fieldset class="pbbc-dev pbbc-eff"><legend>' + esc(t('eff')) + '</legend>' +
				'<div class="pbbc-row">' + input('e', 'lo', t('effLo'), state.e.lo, '') + input('e', 'hi', t('effHi'), state.e.hi, '') + '</div>' +
				'<p class="pbbc-help">' + esc(t('effHelp')) + '</p><p class="pbbc-warn" data-warn></p></fieldset>' +
				'</form>' +
				'<section class="pbbc-result" aria-live="polite"><div data-out></div>' +
				'<p class="pbbc-use">' + esc(t('useNote')) + '</p>' +
				'<div class="pbbc-share"><button type="button" class="pbbc-btn" data-act="copy">' + esc(t('copy')) + '</button>' +
				'<span class="pbbc-copied" data-copied role="status"></span>' +
				'<input type="text" class="pbbc-shareurl" data-shareurl readonly dir="ltr" hidden aria-label="' + esc(t('copy')) + '"></div></section>' +
				'<details class="pbbc-method"><summary>' + esc(t('methodTitle')) + '</summary>' +
				'<p>' + esc(t('m1')) + '</p><p class="pbbc-formula" dir="ltr">charges = (bank Wh × efficiency) ÷ phone Wh</p>' +
				'<p>' + esc(t('m2')) + '</p><p>' + esc(t('m3')) + '</p><p>' + esc(t('m4')) + '</p>' +
				'<h4>' + esc(t('limitsTitle')) + '</h4><ul><li>' + esc(t('l1')) + '</li><li>' + esc(t('l2')) + '</li><li>' + esc(t('l3')) + '</li><li>' + esc(t('l4')) + '</li></ul>' +
				sourcesHtml() +
				'<p class="pbbc-muted">' + fill(esc(t('versionLine')), { v: num(P.VERSION), d: num(P.RELEASED) }) + '</p>' +
				'</details>';
			update();
		}

		function devLabel(r, d) {
			return r.fromMah ? fmt(r.mah) + ' mAh' : fmt(r.wh, r.wh % 1 ? 1 : 0) + ' Wh';
		}

		function rangeText(res) {
			if (res.lowR === res.highR) {
				return fill(t('resultSingle'), { x: num(res.lowR.toFixed(1)) });
			}
			return num(res.lowR.toFixed(1) + '–' + res.highR.toFixed(1));
		}

		function card(key, title, res, dev) {
			var ph = out.phone;
			return '<div class="pbbc-card">' +
				'<p class="pbbc-card-h">' + esc(title) + ' · ' + num(esc(devLabel(dev))) + '</p>' +
				'<p class="pbbc-big">' + rangeText(res) + ' <span>' + esc(t('resultUnit')) + '</span></p>' +
				'<p class="pbbc-line">' + fill(esc(t('resultLine')), {
					bank: num(esc(devLabel(dev))), phone: phoneName() || num(esc(devLabel(ph))), range: rangeText(res)
				}) + '</p>' +
				'<p class="pbbc-small">' + fill(esc(t('energyLine')), {
					bank: num(fmt(dev.wh, 1) + ' Wh'), dl: num(fmt(res.deliveredLowWh, 1) + '–' + fmt(res.deliveredHighWh, 1) + ' Wh'), phone: num(fmt(ph.wh, 1) + ' Wh')
				}) + '</p>' + flyHtml(dev.wh) + '</div>';
		}

		function phoneName() {
			var name = '';
			if (state.p.phone) {
				PHONES.forEach(function (r) {
					if (P.slug(r[0], r[1]) === state.p.phone) {
						name = '<bdi>' + esc(r[0] + ' ' + r[1]) + '</bdi>';
					}
				});
			}
			return name;
		}

		function flyHtml(wh) {
			var f = P.flight(wh);
			if (!f) {
				return '';
			}
			return '<p class="pbbc-fly pbbc-fly-' + f + '"><strong>' + esc(t('flyTitle')) + ' · ' + num(fmt(wh, 1) + ' Wh') + ':</strong> ' + esc(t('fly_' + f)) + '</p>';
		}

		function shopHtml() {
			if (!SHOP || !SHOP.items || !SHOP.items.length || !out.phone.ok || !out.eff.ok) {
				return '';
			}
			var list = P.picks(SHOP.items, out.phone.wh, out.eff.lo, out.eff.hi, C.productCellV);
			if (!list.length) {
				return '';
			}
			return '<div class="pbbc-shop"><h3 class="pbbc-rtitle">' + esc(t('shopTitle')) + '</h3><div class="pbbc-shop-grid">' +
				list.map(function (pk) {
					var it = pk.it;
					var range = pk.r.lowR === pk.r.highR ? pk.r.lowR.toFixed(1) : pk.r.lowR.toFixed(1) + '–' + pk.r.highR.toFixed(1);
					return '<a class="pbbc-prod" href="' + esc(it.url) + '" data-pbbc-product>' +
						'<span class="pbbc-tier">' + esc(t('tier_' + pk.tier)) + ' · ' + fill(esc(t('shopCharges')), { x: num(range) }) + '</span>' +
						(it.img ? '<img src="' + esc(it.img) + '" alt="" width="96" height="96" loading="lazy" decoding="async">' : '') +
						'<span class="pbbc-pname">' + esc(it.name) + '</span>' +
						'<span class="pbbc-pmeta">' + num(fmt(it.mah) + ' mAh' + (it.w ? ' · ' + it.w + 'W' : '')) + '</span>' +
						(it.price ? '<span class="pbbc-price">' + num(esc((SHOP.currency || 'Rs') + ' ' + fmt(it.price))) + '</span>' : '') +
						'</a>';
				}).join('') + '</div><p class="pbbc-help">' + esc(t('shopNote')) + (SHOP.note ? ' ' + esc(SHOP.note) : '') + '</p></div>';
		}

		var out = null;

		function update() {
			out = P.compute(state);
			/* field errors */
			root.querySelectorAll('.pbbc-field[data-field]').forEach(function (f) {
				var err = out.errors[f.getAttribute('data-field')];
				var inp = f.querySelector('input');
				var p = f.querySelector('.pbbc-err');
				if (err && err.error === 'volt_usb') {
					p.textContent = fill(t('err_volt_usb'), { n: P.parseNum(inp.value) });
				} else {
					p.textContent = errText(err);
				}
				f.classList.toggle('is-err', !!err);
				inp.setAttribute('aria-invalid', err ? 'true' : 'false');
			});
			/* mAh → Wh working */
			['a', 'b', 'p'].forEach(function (k) {
				var el = root.querySelector('[data-conv="' + k + '"]');
				var r = out[k === 'p' ? 'phone' : k];
				if (el) {
					el.innerHTML = r && r.ok && r.fromMah ? num(esc(fill(t('fromMah'), { mah: fmt(r.mah), v: r.v, wh: fmt(r.wh, 1) }))) : '';
				}
			});
			var warn = root.querySelector('[data-warn]');
			if (warn) {
				warn.textContent = out.eff.ok && out.eff.warn ? t(out.eff.warn === 'high' ? 'effWarnHigh' : 'effWarnLow') : '';
			}
			var box = root.querySelector('[data-out]');
			var html = '<h3 class="pbbc-rtitle">' + esc(t('resultTitle')) + '</h3>';
			var any = false;
			if (out.results.a) {
				html += card('a', t('bankA'), out.results.a, out.a);
				any = true;
			}
			if (out.results.b) {
				html += card('b', t('bankB'), out.results.b, out.b);
				if (out.results.a) {
					html += '<p class="pbbc-ratio">' + fill(esc(t('compareLine')), { x: num(P.round1(out.b.wh / out.a.wh).toFixed(1)) }) + '</p>';
				}
				any = true;
			}
			if (!out.ok) {
				html += '<p class="pbbc-fix">' + esc(t('fix')) + '</p>';
			}
			if (any) {
				html += '<p class="pbbc-help">' + esc(t('flyNote')) + '</p>';
			}
			html += shopHtml();
			box.innerHTML = html;
			root.classList.toggle('pbbc-has-result', any);
			var copyBtn = root.querySelector('[data-act="copy"]');
			if (copyBtn) {
				copyBtn.disabled = !out.ok;
			}
		}

		function shareUrl() {
			return shareBase.split('#')[0] + '#' + P.encode(state);
		}

		function scheduleTrack() {
			clearTimeout(trackTimer);
			trackTimer = setTimeout(function () {
				if (!out || !out.ok) {
					return;
				}
				var key = P.encode(state);
				if (key === lastTracked) {
					return;
				}
				lastTracked = key;
				analytics && track('pbbc_calculate', {
					pbbc_lang: state.lang,
					pbbc_compare: state.b && state.b.on ? 1 : 0,
					pbbc_low: out.results.a ? out.results.a.lowR : 0,
					pbbc_high: out.results.a ? out.results.a.highR : 0
				});
			}, 1500);
		}

		function dropExampleNote() {
			if (example) {
				example = false;
				var n = root.querySelector('[data-example]');
				if (n) {
					n.parentNode.removeChild(n);
				}
			}
		}

		root.addEventListener('input', function (ev) {
			var el = ev.target;
			var key = el.getAttribute('data-key'), prop = el.getAttribute('data-prop');
			if (!key || !prop || prop === 'mode') {
				return;
			}
			state[key][prop] = el.value;
			if (key === 'p' && prop === 'mah' && state.p.phone) {
				/* Typed over a picked phone's size: it is no longer that phone. */
				state.p.phone = '';
				var sel = root.querySelector('[data-act-change="phone"]');
				if (sel) {
					sel.value = '';
				}
			}
			dropExampleNote();
			update();
			scheduleTrack();
		});

		root.addEventListener('change', function (ev) {
			var el = ev.target;
			if (el.getAttribute('data-act-change') === 'phone') {
				var chosen = null;
				PHONES.forEach(function (r) {
					if (P.slug(r[0], r[1]) === el.value) {
						chosen = r;
					}
				});
				state.p.phone = chosen ? el.value : '';
				if (chosen) {
					state.p.mode = 'mah';
					state.p.mah = String(chosen[2]);
					if (!String(state.p.v || '').trim()) {
						state.p.v = '3.85';
					}
				}
				dropExampleNote();
				render();
				var again2 = root.querySelector('[data-act-change="phone"]');
				if (again2) {
					again2.focus();
				}
				scheduleTrack();
				return;
			}
			if (el.getAttribute('data-prop') !== 'mode') {
				return;
			}
			var key = el.getAttribute('data-key');
			var d = state[key];
			/* Carry the energy across so switching mode keeps the same battery. */
			var r = P.energy(d, key === 'p' ? 'phone' : 'bank');
			d.mode = el.value;
			if (el.value === 'wh' && r.ok && !String(d.wh || '').trim()) {
				d.wh = String(P.round1(r.wh));
			}
			dropExampleNote();
			render();
			var again = root.querySelector('input[name="' + id + '-' + key + '-mode"][value="' + el.value + '"]');
			if (again) {
				again.focus();
			}
			scheduleTrack();
		});

		root.addEventListener('click', function (ev) {
			var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
			if (!btn) {
				return;
			}
			var act = btn.getAttribute('data-act');
			if (act === 'lang') {
				state.lang = state.lang === 'en' ? 'ur' : 'en';
				render();
				var lb = root.querySelector('[data-act="lang"]');
				if (lb) {
					lb.focus();
				}
				analytics && track('pbbc_language', { pbbc_lang: state.lang });
			} else if (act === 'compare') {
				state.b = state.b && state.b.mah !== undefined ? state.b : clone(C.defaults.b);
				state.b.on = true;
				render();
			} else if (act === 'nocompare') {
				state.b.on = false;
				render();
			} else if (act === 'copy') {
				var url = shareUrl();
				var msg = root.querySelector('[data-copied]');
				var field = root.querySelector('[data-shareurl]');
				field.value = url;
				var done = function () {
					msg.textContent = t('copied');
					field.hidden = false;
				};
				var fail = function () {
					msg.textContent = t('copyFail');
					field.hidden = false;
					field.focus();
					field.select();
				};
				if (navigator.clipboard && window.isSecureContext) {
					navigator.clipboard.writeText(url).then(done, fail);
				} else {
					fail();
				}
				analytics && track('pbbc_share', { pbbc_lang: state.lang });
			}
		});

		window.addEventListener('hashchange', function () {
			var s = P.decode(window.location.hash);
			if (s) {
				['a', 'b', 'p', 'e', 'lang'].forEach(function (k) {
					if (s[k]) {
						state[k] = s[k];
					}
				});
				example = false;
				render();
			}
		});

		render();
		root.pbbc = { state: state, render: render, shareUrl: shareUrl, result: function () { return out; } };
	}

	function boot() {
		var nodes = document.querySelectorAll('.pbbc-root');
		for (var i = 0; i < nodes.length; i++) {
			mount(nodes[i]);
		}
	}
	window.PBBC.mount = mount;
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
}());
