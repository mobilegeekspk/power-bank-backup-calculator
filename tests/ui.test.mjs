/* Interface tests in jsdom. Run: node tests/ui.test.mjs  (needs: npm i jsdom; set NODE_PATH or run from a folder with it) */
import { JSDOM } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
const files = ['pbbc-core.js', 'pbbc-i18n.js', 'pbbc-config.js', 'pbbc-phones.js', 'pbbc-ui.js'].map((f) => fs.readFileSync(path.join(dir, f), 'utf8'));

let pass = 0;
const fails = [];
function t(name, ok, detail) {
	if (ok) { pass++; } else { fails.push(name + (detail !== undefined ? ' => ' + JSON.stringify(detail) : '')); }
	console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || detail === undefined ? '' : '  got ' + JSON.stringify(detail)));
}

function page(url, rootAttrs = '', opts = {}) {
	const base = opts.noShareBase ? '' : ' data-share-base="https://www.mobilegeeks.pk/power-bank-calculator/"';
	const dom = new JSDOM('<!DOCTYPE html><html><body><div class="pbbc-root" data-lang="en"' + base + rootAttrs + '></div></body></html>', { url, runScripts: 'outside-only', pretendToBeVisual: true });
	const w = dom.window;
	w.gtag = function () { (w.__ev = w.__ev || []).push([...arguments]); };
	if (opts.clipboard) {
		Object.defineProperty(w, 'isSecureContext', { value: true });
		Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: (s) => { w.__copied = s; return Promise.resolve(); } } });
	}
	files.forEach((src) => w.eval(src));
	const root = w.document.querySelector('.pbbc-root');
	return { w, d: w.document, root };
}
function type(env, sel, value) {
	const el = env.root.querySelector(sel);
	el.value = value;
	el.dispatchEvent(new env.w.Event('input', { bubbles: true }));
}
const txt = (env) => env.root.querySelector('[data-out]').textContent.replace(/\s+/g, ' ');

// Default render
let e = page('https://www.mobilegeeks.pk/power-bank-calculator/', ' data-analytics="1"');
t('renders English, ltr', e.root.getAttribute('dir') === 'ltr' && e.root.getAttribute('lang') === 'en');
t('example note shown', !!e.root.querySelector('[data-example]'));
t('two results by default (10k vs 20k)', /1\.2–1\.4/.test(txt(e)) && /2\.3–2\.9/.test(txt(e)), txt(e).slice(0, 200));
t('mAh→Wh working shown', /10,000 mAh × 3\.7 V ÷ 1000 = 37\.0 Wh/.test(e.root.textContent));
t('flight line', /Up to 100 Wh/.test(txt(e)));
t('sources listed with links', e.root.querySelectorAll('.pbbc-sources a[href^="https://"]').length >= 8);
t('version and date shown', /Version 1\.0\.2/.test(e.root.textContent) && /2026-12-06/.test(e.root.textContent));
t('inputs are LTR text with decimal keyboard', [...e.root.querySelectorAll('input[data-prop]:not([type=radio])')].every((i) => i.getAttribute('inputmode') === 'decimal' && i.getAttribute('dir') === 'ltr'));

// Typing clears the example note and recalculates
type(e, '#pbbc1-a-mah', '40000');
t('typing removes example note', !e.root.querySelector('[data-example]'));
t('recalculates on input', /4\.6–5\.8/.test(txt(e)), txt(e).slice(0, 120));

// Blank and zero
type(e, '#pbbc1-a-mah', '');
t('blank shows error text', /Enter a number/.test(e.root.querySelector('[data-field="a.mah"] .pbbc-err').textContent));
t('blank marks aria-invalid', e.root.querySelector('#pbbc1-a-mah').getAttribute('aria-invalid') === 'true');
t('copy disabled while invalid', e.root.querySelector('[data-act="copy"]').disabled === true);
t('other bank still shown', /2\.3–2\.9/.test(txt(e)));
type(e, '#pbbc1-a-mah', '0');
t('zero error', /more than 0/.test(e.root.querySelector('[data-field="a.mah"] .pbbc-err').textContent));
type(e, '#pbbc1-a-mah', '10000');
type(e, '#pbbc1-a-v', '5');
t('5 V explained as USB voltage', /5 V is a USB output voltage/.test(e.root.querySelector('[data-field="a.v"] .pbbc-err').textContent));
type(e, '#pbbc1-a-v', '3.7');

// Invalid efficiency
type(e, '#pbbc1-e-lo', '90');
t('low > high error', /High must be/.test(e.root.querySelector('[data-field="e.hi"] .pbbc-err').textContent));
t('no results while efficiency invalid', e.root.querySelectorAll('[data-out] .pbbc-card').length === 0 && /Fix the highlighted box/.test(txt(e)));
type(e, '#pbbc1-e-lo', '60');
type(e, '#pbbc1-e-hi', '98');
t('>95 warns', /unusually high/.test(e.root.querySelector('[data-warn]').textContent));
type(e, '#pbbc1-e-hi', '75');

// Decimals + Urdu digits typed
type(e, '#pbbc1-p-mah', '4441');
type(e, '#pbbc1-p-v', '3.85');
t('decimal voltage works', /17\.1 Wh/.test(e.root.textContent));
type(e, '#pbbc1-p-mah', '۵۰۰۰');
t('Urdu digits accepted', /19\.3 Wh/.test(e.root.textContent));

// Wh mode switch keeps the energy
const whRadio = e.root.querySelector('input[name="pbbc1-a-mode"][value="wh"]');
whRadio.checked = true;
whRadio.dispatchEvent(new e.w.Event('change', { bubbles: true }));
t('switch to Wh carries 37 Wh', e.root.querySelector('#pbbc1-a-wh').value === '37');
type(e, '#pbbc1-a-wh', '40');
t('Wh input result', /1\.2–1\.6/.test(txt(e)), txt(e).slice(0, 120));

// Remove and add comparison
e.root.querySelector('[data-act="nocompare"]').click();
t('remove compare', !e.root.querySelector('.pbbc-dev-b') && !!e.root.querySelector('[data-act="compare"]'));
e.root.querySelector('[data-act="compare"]').click();
t('add compare back', !!e.root.querySelector('.pbbc-dev-b'));

// Language switch keeps values, flips direction
e.root.querySelector('[data-act="lang"]').click();
t('Urdu: rtl + lang ur', e.root.getAttribute('dir') === 'rtl' && e.root.getAttribute('lang') === 'ur' && e.root.classList.contains('pbbc-rtl'));
t('Urdu title', /پاور بینک بیک اپ کیلکولیٹر/.test(e.root.textContent));
t('Urdu keeps typed Wh', e.root.querySelector('#pbbc1-a-wh').value === '40');
t('Urdu result text', /پورے چارج/.test(txt(e)));
t('numbers isolated LTR in Urdu', !!e.root.querySelector('.pbbc-big bdi[dir="ltr"]'));
t('Urdu source notes', /نارمل وولٹیج/.test(e.root.querySelector('.pbbc-sources').textContent));
e.root.querySelector('[data-act="lang"]').click();
t('back to English', e.root.getAttribute('dir') === 'ltr' && /Power Bank Backup Calculator/.test(e.root.textContent));

// Phone picker
const sel = e.root.querySelector('[data-act-change="phone"]');
t('99 phones in picker', sel.querySelectorAll('option').length === 100);
sel.value = 'apple-iphone-15';
sel.dispatchEvent(new e.w.Event('change', { bubbles: true }));
t('picking phone fills mAh', e.root.querySelector('#pbbc1-p-mah').value === '3349');
t('result names the phone', /Apple iPhone 15/.test(txt(e)));
type(e, '#pbbc1-p-mah', '3500');
t('typing over phone clears the pick', e.root.querySelector('[data-act-change="phone"]').value === '');

// Share link (no clipboard => shows the URL to copy)
e.root.querySelector('[data-act="copy"]').click();
const url = e.root.querySelector('[data-shareurl]').value;
t('share URL on production page with fragment', url.indexOf('https://www.mobilegeeks.pk/power-bank-calculator/#pbbc=1&') === 0, url);
t('share URL has no query string', url.indexOf('?') === -1);
t('fallback shows link field', e.root.querySelector('[data-shareurl]').hidden === false);
t('share event sent', (e.w.__ev || []).some((x) => x[1] === 'pbbc_share'));

// Opening the shared URL restores everything
const e2 = page(url);
t('shared URL restores bank A Wh', e2.root.querySelector('#pbbc1-a-wh') && e2.root.querySelector('#pbbc1-a-wh').value === '40');
t('shared URL restores phone mAh', e2.root.querySelector('#pbbc1-p-mah').value === '3500');
t('shared URL restores compare', !!e2.root.querySelector('.pbbc-dev-b'));
t('shared URL same result', txt(e2) === txt(e));
t('shared URL hides example note', !e2.root.querySelector('[data-example]'));

// Urdu shared link opens in Urdu
const e3 = page('https://www.mobilegeeks.pk/power-bank-calculator/#pbbc=1&a=mah:20000:3.7&p=mah:5000:3.85&ph=samsung-galaxy-a15&e=70-80&l=ur');
t('Urdu link opens rtl', e3.root.getAttribute('dir') === 'rtl');
t('link restores picked phone', e3.root.querySelector('[data-act-change="phone"]').value === 'samsung-galaxy-a15');
t('link restores 70-80%', /2\.7–3\.1/.test(txt(e3)), txt(e3).slice(0, 100));

// Clipboard path
const e4 = page('https://www.mobilegeeks.pk/power-bank-calculator/', '', { clipboard: true });
e4.root.querySelector('[data-act="copy"]').click();
await new Promise((r) => setTimeout(r, 10));
t('clipboard gets the link', /^https:\/\/www\.mobilegeeks\.pk\/power-bank-calculator\/#pbbc=1&/.test(e4.w.__copied || ''));
t('copied message', /Link copied/.test(e4.root.querySelector('[data-copied]').textContent));

// Old (version 0) query links still open with their inputs
const e5 = page('https://www.mobilegeeks.pk/power-bank-calculator/?bank=30000&phone=samsung-galaxy-a15');
t('legacy link restores 30000 mAh', e5.root.querySelector('#pbbc1-a-mah').value === '30000');
t('legacy link flight approval', /100–160 Wh/.test(txt(e5)));

// Shop suggestions
const shop = JSON.stringify({ currency: 'Rs', items: [{ name: 'Audionic 10000mAh', mah: 10000, w: 0, price: 3999, url: 'https://x/a', img: '', sales: 3 }, { name: 'JR-QP192 20000mAh 22.5W', mah: 20000, w: 22.5, price: 5199, url: 'https://x/b', img: '', sales: 8 }] }).replace(/'/g, '&#39;');
const e6 = page('https://www.mobilegeeks.pk/power-bank-calculator/', " data-shop='" + shop + "'");
t('shop cards render', e6.root.querySelectorAll('.pbbc-prod').length === 2);
t('shop price + charges', /Rs 5,199/.test(txt(e6)) && /2\.3–2\.9 charges/.test(txt(e6)));
const e7 = page('https://www.mobilegeeks.pk/power-bank-calculator/', ' data-analytics="1"');
t('no shop data => no shop section', !e7.root.querySelector('.pbbc-shop'));

// Analytics event after a valid change (debounced)
type(e7, '#pbbc1-a-mah', '15000');
await new Promise((r) => setTimeout(r, 1700));
t('pbbc_calculate event', (e7.w.__ev || []).some((x) => x[1] === 'pbbc_calculate'));

// default: no events at all
const e9 = page('https://www.mobilegeeks.pk/power-bank-calculator/');
type(e9, '#pbbc1-a-mah', '15000');
await new Promise((r) => setTimeout(r, 1700));
e9.root.querySelector('[data-act="copy"]').click();
t('analytics off by default: no events', !(e9.w.__ev || []).length, e9.w.__ev);

// WordPress plugin on another site, archive page: shared links open the current page
const e10 = page('https://example.org/tools/?page_id=7', ' data-share-here="1"', { noShareBase: true });
e10.root.querySelector('[data-act="copy"]').click();
const u10 = e10.root.querySelector('[data-shareurl]').value;
t('share-here uses current page (keeps its query)', u10.indexOf('https://example.org/tools/?page_id=7#pbbc=1&') === 0, u10);

// No attributes and no config shareBase: shared links open the current page
const e11 = page('https://example.net/calc/', '', { noShareBase: true });
e11.root.querySelector('[data-act="copy"]').click();
t('no attributes: current page', e11.root.querySelector('[data-shareurl]').value.indexOf('https://example.net/calc/#pbbc=1&') === 0);

// Escaping: hostile hash values never become HTML
const e8 = page('https://www.mobilegeeks.pk/power-bank-calculator/#pbbc=1&a=wh:%3Cimg%20src=x%20onerror=alert(1)%3E&p=wh:20&e=70-80');
t('hostile hash not injected', !e8.root.querySelector('img') && /Use digits only|Enter a number/.test(e8.root.textContent));

console.log('\nRESULT pass=' + pass + ' fail=' + fails.length);
if (fails.length) { console.log(fails.join('\n')); process.exit(1); }
process.exit(0);
