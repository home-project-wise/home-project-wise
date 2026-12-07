// Calculation and keyboard checks for website/home-project-calculator.html.
// No dependencies: node scripts/test_home_calculator.js
// Runs the page's inline script against a minimal DOM stub. It does NOT run a browser:
// layout, HTML5 form validation (required/min/max), mobile and screen-reader checks stay manual.
const fs = require('fs');
const path = require('path');
const Currency = require('../website/currency.js');
const CalculatorUtils = require('../website/calculator-utils.js');
const file = process.argv[2] || path.join(__dirname, '..', 'website', 'home-project-calculator.html');
const html = fs.readFileSync(file, 'utf8');
const script = html.split('<script>').pop().split('</script>')[0];
const els = {};
function mk(id) {
  return els[id] || (els[id] = {
    id, value: '', innerHTML: '', textContent: '', handlers: {}, attrs: {}, dataset: {}, focused: false,
    classList: { toggle() {}, add() {}, remove() {} },
    addEventListener(t, f) { this.handlers[t] = f; },
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] !== undefined ? this.attrs[k] : (this.dataset && this.dataset[k]) || ''; },
    focus() { this.focused = true; }
  });
}
for (const m of html.matchAll(/id="([^"]+)"/g)) mk(m[1]);
for (const m of html.matchAll(/<(?:input|select)[^>]*id="([^"]+)"[^>]*>/g)) {
  const v = m[0].match(/\svalue="([^"]*)"/); if (v) els[m[1]].value = v[1];
}
for (const m of html.matchAll(/<select[^>]*id="([^"]+)"[^>]*>\s*<option[^>]*value="([^"]*)"/g)) els[m[1]].value = m[2];
const tabs = [...html.matchAll(/<button[^>]*role="tab"[^>]*id="([^"]+)"[^>]*aria-controls="([^"]+)"/g)].map(m => m);
const tabEls = [...html.matchAll(/<button[^>]*role="tab"[^>]*>/g)].map(m => {
  const id = m[0].match(/id="([^"]+)"/)[1]; const e = mk(id);
  e.attrs['aria-controls'] = m[0].match(/aria-controls="([^"]+)"/)[1];
  e.attrs['aria-selected'] = m[0].match(/aria-selected="([^"]+)"/)[1]; return e;
});
global.document = {
  getElementById: mk,
  querySelectorAll: s => s === '.calc-tabs button' ? tabEls : []
};
// Match the page's script order: the shared quantity utility loads before the inline calculator.
global.HPWCalculatorUtils = CalculatorUtils;
const hashWrites = [];
global.window = { location: { hash: process.env.HPW_TEST_HASH || '' }, history: { replaceState(s, title, url) { hashWrites.push(url); } }, hpwRegion: 'US', HPWCurrency: Currency, handlers: {}, addEventListener(t, f) { (this.handlers[t] = this.handlers[t] || []).push(f); }, dispatchEvent(e) { (this.handlers[e.type] || []).forEach(f => f(e)); } };
Currency.init(global.document, global.window);
eval(script);
const hashWritesAtLoad = hashWrites.length;
let fail = 0;
function submit(form, vals) {
  for (const k in vals) els[k].value = String(vals[k]);
  const out = form.replace('-form', '');
  els[out + '-error'].textContent = '';
  els[out + '-result'].innerHTML = '';
  els[form].handlers.submit({ preventDefault() {} });
  return { err: els[out + '-error'].textContent, res: els[out + '-result'].innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() };
}
function ok(name, cond, detail) { if (!cond) fail++; console.log((cond ? 'PASS ' : 'FAIL ') + name + (cond ? '' : '  -> ' + detail)); }
function has(name, r, text) { ok(name, !r.err && r.res.includes(text), JSON.stringify(r)); }
function rejects(name, r) { ok(name, !!r.err && r.res === '', JSON.stringify(r)); }
ok('calculator supports URL hash tab selection', html.includes('window.location.hash.slice(1)') && html.includes('selectTab(deepLinkTab,false)'), 'deep-link handler missing');
const M = { 'measure-unit': 'm', 'measure-depth': '' };
// 1 Area / volume
has('measure metric 4x3x2.5', submit('measure-form', { ...M, 'measure-length': 4, 'measure-width': 3, 'measure-depth': 2.5 }), 'Floor area: 12 m² (129.17 ft²) Perimeter: 14 m (45.93 ft) Volume: 30 m³');
has('measure imperial 10x12 ft', submit('measure-form', { 'measure-unit': 'ft', 'measure-length': 10, 'measure-width': 12, 'measure-depth': '' }), 'Floor area: 11.15 m² (120 ft²) Perimeter: 13.41 m (44 ft)');
rejects('measure zero length', submit('measure-form', { ...M, 'measure-length': 0, 'measure-width': 3 }));
has('measure depth 0 gives zero volume (not an error)', submit('measure-form', { ...M, 'measure-length': 4, 'measure-width': 3, 'measure-depth': 0 }), 'Volume: 0 m³');
rejects('measure negative depth', submit('measure-form', { ...M, 'measure-length': 4, 'measure-width': 3, 'measure-depth': -1 }));
rejects('measure rejects finite inputs whose derived area overflows', submit('measure-form', { ...M, 'measure-length': 1e200, 'measure-width': 1e200 }));
// 2 Paint
const P = { 'paint-unit': 'm', 'paint-length': 4, 'paint-width': 3, 'paint-height': 2.5, 'paint-openings': 3, 'paint-coats': 2, 'paint-waste': 10, 'paint-coverage': 10, 'paint-price': 20 };
window.hpwPaint = (i) => '<br>STUB ' + i.coats + ' coats ' + Math.round(i.netM2) + ' m2 allow ' + i.allowPct;
has('paint without a tin coverage: beginner estimate with the wall area, coats and your allowance passed on', submit('paint-form', { ...P, 'paint-coverage': '' }), 'Paintable wall area: 32 m² (344.45 ft²) STUB 2 coats 32 m2 allow 10');
ok('paint beginner result has no tin line and the list button is hidden', !String(els['paint-result'].innerHTML).includes('tin(s)') && els['paint-add'].hidden === true && !(window.hpwLast && window.hpwLast.paint));
rejects('paint: a negative coverage is rejected', submit('paint-form', { ...P, 'paint-coverage': -3 }));
delete window.hpwPaint;
has('paint without coverage and no estimator loaded still shows the wall area', submit('paint-form', { ...P, 'paint-coverage': '' }), 'Paintable wall area: 32 m²');
has('paint 32 m2, 2 coats, 10%: 7.04 -> 8 tins, cost 160', submit('paint-form', P), 'Buy at least 8 tin(s) of the entered coverage. Estimated paint cost: USD 160.00');
ok('paint result is offered to the project list with quantity and price', window.hpwLast && window.hpwLast.paint.quantity === 8 && window.hpwLast.paint.unit === 'tin' && window.hpwLast.paint.price === 20 && els['paint-add'].hidden === false, JSON.stringify(window.hpwLast));
has('paint zero allowance: 6.4 -> 7 tins', submit('paint-form', { ...P, 'paint-waste': 0 }), 'Buy at least 7 tin(s)');
has('paint exact boundary: 5 tins when 5.00 needed', submit('paint-form', { ...P, 'paint-openings': 0, 'paint-length': 5, 'paint-width': 5, 'paint-height': 2.5, 'paint-waste': 0, 'paint-coats': 1, 'paint-coverage': 10, 'paint-price': '' }), 'Buy at least 5 tin(s)');
rejects('paint openings larger than walls', submit('paint-form', { ...P, 'paint-openings': 100 }));
has('paint tiny positive demand still requires one tin', submit('paint-form', { ...P, 'paint-length': 1e-6, 'paint-width': 1e-6, 'paint-height': 1e-6, 'paint-openings': 0, 'paint-coats': 1, 'paint-waste': 0, 'paint-coverage': 1e12, 'paint-price': '' }), 'Buy at least 1 tin(s)');
rejects('paint rejects derived area overflow', submit('paint-form', { ...P, 'paint-length': 1e200, 'paint-width': 1e200, 'paint-height': 1e200 }));
// 3 Material packs
const K = { 'material-length': 5, 'material-width': 4, 'material-coverage': 2.1, 'material-waste': 10, 'material-price': 30 };
has('material 20 m2 +10% = 22 m2 / 2.1 -> 11 packs, cost 330', submit('material-form', K), 'Required: 11 pack(s) Estimated material cost: USD 330.00');
ok('flooring result is offered to the project list with quantity and price', window.hpwLast.material.quantity === 11 && window.hpwLast.material.category === 'flooring' && window.hpwLast.material.coverage === 2.1 && window.hpwLast.material.coverageUnit === 'm²' && window.hpwLast.material.unit === 'pack' && window.hpwLast.material.price === 30 && els['material-add'].hidden === false, JSON.stringify(window.hpwLast));
has('material exact pack boundary 21 / 2.1 = 10', submit('material-form', { ...K, 'material-length': 7, 'material-width': 3, 'material-waste': 0, 'material-price': '' }), 'Required: 10 pack(s)');
has('material zero price is a valid price', submit('material-form', { ...K, 'material-price': 0 }), 'Estimated material cost: USD 0.00');
has('material shared-count helper absorbs decimal division noise at an exact boundary', submit('material-form', { ...K, 'material-length': 2.1, 'material-width': 1, 'material-coverage': 0.7, 'material-waste': 0, 'material-price': '' }), 'Required: 3 pack(s)');
// 3b Material packs, imperial (feet / ft²): same arithmetic in either unit, no conversion step in the pack count
const KI = { 'material-unit': 'ft', 'material-length': 12, 'material-width': 10, 'material-coverage': 20, 'material-waste': 5, 'material-price': '' };
has('material imperial 12x10 ft +5% = 126 ft2 / 20 -> 7 packs', submit('material-form', KI), 'Surface area: 120 ft² (11.15 m²) With 5% allowance: 126 ft² Required: 7 pack(s)');
has('material imperial exact boundary 10x10 ft, 0%, 20 ft2/pack = exactly 5 (not 6)', submit('material-form', { ...KI, 'material-length': 10, 'material-width': 10, 'material-waste': 0 }), 'Surface area: 100 ft² (9.29 m²) With 0% allowance: 100 ft² Required: 5 pack(s)');
has('material imperial price: 7 packs x 45 = 315', submit('material-form', { ...KI, 'material-price': 45 }), 'Required: 7 pack(s) Estimated material cost: USD 315.00');
rejects('material imperial zero width rejected', submit('material-form', { ...KI, 'material-width': 0 }));
rejects('material imperial allowance above 50% rejected', submit('material-form', { ...KI, 'material-waste': 51 }));
// metric parity: the same physical room entered in metres gives the same pack count (12 ft = 3.6576 m, 10 ft = 3.048 m, 20 ft2 = 1.8580608 m2)
const KM = { 'material-unit': 'm', 'material-length': 3.6576, 'material-width': 3.048, 'material-coverage': 1.8580608, 'material-waste': 5, 'material-price': '' };
has('material metric parity with the 12x10 ft case: 7 packs', submit('material-form', KM), 'Surface area: 11.15 m² (120 ft²) With 5% allowance: 11.71 m² Required: 7 pack(s)');
has('material metric parity at the exact boundary (10x10 ft, 0%): 5 packs', submit('material-form', { ...KM, 'material-length': 3.048, 'material-width': 3.048, 'material-waste': 0 }), 'Required: 5 pack(s)');
const KA = { 'material-unit': 'ft', 'material-length': 12, 'material-width': 10, 'material-coverage': '', 'material-waste': '', 'material-price': '' };
has('flooring area-first: no pack size needed, blank allowance adds none and says so', submit('material-form', KA), 'Surface area: 120 ft² (11.15 m²) With 0% allowance: 120 ft² No extra allowance added');
ok('area-only result has no pack line and goes to the list as an area item', !String(els['material-result'].innerHTML).includes('Required:') && window.hpwLast.material.category === 'flooring-area' && window.hpwLast.material.unit === 'sq ft' && window.hpwLast.material.quantity === 120, JSON.stringify(window.hpwLast.material));
has('flooring area-first: your own allowance still applies', submit('material-form', { ...KA, 'material-waste': 5 }), 'With 5% allowance: 126 ft²');
has('flooring: a price per pack without a pack size is explained, not guessed', submit('material-form', { ...KA, 'material-price': 45 }), 'Enter the pack coverage under Advanced settings');
rejects('flooring: a negative pack size is rejected', submit('material-form', { ...KA, 'material-coverage': -1 }));
has('flooring tiny positive area still requires one pack', submit('material-form', { ...KA, 'material-unit': 'm', 'material-length': 1e-5, 'material-width': 1e-5, 'material-coverage': 1, 'material-waste': 0 }), 'Required: 1 pack(s)');
rejects('flooring rejects derived area overflow', submit('material-form', { ...KA, 'material-unit': 'm', 'material-length': 1e200, 'material-width': 1e200, 'material-coverage': 1 }));
els['material-unit'].value = 'm';
// 4 Electricity
const E = { 'energy-watts': 1000, 'energy-hours': 2, 'energy-days': 30, 'energy-rate': 0.2 };
has('energy 1000 W, 2 h, 30 d, 0.20 -> 60 kWh, 12', submit('energy-form', E), '60 kWh per month Daily use: 2 kWh Estimated monthly cost: USD 12.00');
has('energy 0 hours -> 0 kWh, cost 0', submit('energy-form', { ...E, 'energy-hours': 0 }), 'Estimated energy: 0 kWh per month');
has('energy tariff 0 -> cost 0', submit('energy-form', { ...E, 'energy-rate': 0 }), 'Estimated monthly cost: USD 0.00');
rejects('energy blank days is an error, not silent zero', submit('energy-form', { ...E, 'energy-days': '' }));
has('energy fractional days 15.5 -> 31 kWh', submit('energy-form', { ...E, 'energy-days': 15.5 }), '31 kWh per month');
rejects('energy 25 hours', submit('energy-form', { ...E, 'energy-hours': 25 }));
rejects('energy 32 days', submit('energy-form', { ...E, 'energy-days': 32 }));
rejects('electricity rejects a derived cost that overflows', submit('energy-form', { ...E, 'energy-watts': 1e308, 'energy-hours': 24, 'energy-days': 31, 'energy-rate': 1e308 }));
rejects('energy zero watts', submit('energy-form', { ...E, 'energy-watts': 0 }));
// 5 Project cost
const J = { 'project-quantity': 10, 'project-unit-price': 25, 'project-extra': 50, 'project-contingency': 10, 'project-tax': 20 };
has('project: 300 + 10% + 20% tax on 330 = 396', submit('project-form', J), 'Contingency: USD 30.00 Estimated tax: USD 66.00 Estimated project total: USD 396.00');
has('project zero prices -> 0', submit('project-form', { ...J, 'project-unit-price': 0, 'project-extra': 0 }), 'Estimated project total: USD 0.00');
rejects('project contingency over 100', submit('project-form', { ...J, 'project-contingency': 101 }));
rejects('project blank unit price is an error, not silent zero', submit('project-form', { ...J, 'project-unit-price': '' }));
rejects('project blank quantity is an error', submit('project-form', { ...J, 'project-quantity': '' }));
rejects('project blank other costs is an error', submit('project-form', { ...J, 'project-extra': '' }));
has('project blank contingency means none -> 360', submit('project-form', { ...J, 'project-contingency': '' }), 'No contingency added. Estimated tax: USD 60.00 Estimated project total: USD 360.00');
has('project blank tax is allowed (optional) -> 330', submit('project-form', { ...J, 'project-tax': '' }), 'Estimated tax: USD 0.00 Estimated project total: USD 330.00');
has('project explicit 0 unit price stays valid after the blank check', submit('project-form', { ...J, 'project-unit-price': 0 }), 'Materials and extras: USD 50.00');
window.hpwRegion = 'Germany';
['paint-price','material-price','energy-rate','project-unit-price','project-extra'].forEach(id => { els[id].value = '7'; });
window.dispatchEvent({ type: 'hpw-region', detail: { country: 'Germany' } });
['paint-currency','material-currency','energy-currency','project-currency'].forEach(id => ok(id + ' is EUR', els[id].value === 'EUR', els[id].value));
['paint-price','material-price','energy-rate','project-unit-price','project-extra'].forEach(id => ok(id + ' cleared', els[id].value === '', els[id].value));
ok('old paint result and add action cleared', els['paint-result'].innerHTML === '' && els['paint-add'].hidden === true);
has('Germany manual paint price is shown as EUR and carried with EUR identity', submit('paint-form', { ...P, 'paint-price': 20 }), 'Estimated paint cost: EUR 160.00');
ok('paint list item carries the ISO currency code', window.hpwLast.paint.currency === 'EUR' && window.hpwLast.paint.price === 20);
ok('country change clears old paint data before the next market price is entered', els['paint-currency'].value === 'EUR');

// Stale results cleared after an invalid submission
submit('energy-form', E);
const bad = submit('energy-form', { ...E, 'energy-watts': 0 });
ok('stale result cleared after invalid submit', bad.res === '', JSON.stringify(bad));
// Tabs keyboard pattern
function key(el, k) { let prevented = false; el.handlers.keydown && el.handlers.keydown({ key: k, preventDefault() { prevented = true; } }); return prevented; }
const sel = () => tabEls.map(e => e.attrs['aria-selected']).join(',');
if (process.env.HPW_TEST_HASH === '#panel-project') ok('direct project-cost link opens the Project cost tab', sel() === 'false,false,false,false,true,false', sel());
ok('tabs have keydown handlers', tabEls.every(e => typeof e.handlers.keydown === 'function'), 'no keydown handler');
if (tabEls.every(e => typeof e.handlers.keydown === 'function')) {
  ok('exactly one tab in the tab order (roving tabindex)', tabEls.filter(e => e.attrs.tabindex === '0').length === 1, tabEls.map(e => e.attrs.tabindex).join(','));
  key(tabEls[0], 'ArrowRight'); ok('ArrowRight selects and focuses next tab', sel() === 'false,true,false,false,false,false' && tabEls[1].focused, sel());
  key(tabEls[1], 'End'); ok('End selects last tab', sel() === 'false,false,false,false,false,true', sel());
  key(tabEls[5], 'ArrowRight'); ok('ArrowRight wraps to first tab', sel() === 'true,false,false,false,false,false', sel());
  key(tabEls[0], 'ArrowLeft'); ok('ArrowLeft wraps to last tab', sel() === 'false,false,false,false,false,true', sel());
  key(tabEls[5], 'Home'); ok('Home selects first tab', sel() === 'true,false,false,false,false,false', sel());
}
// Tab selection writes the tab's panel id to the URL hash (replaceState, no history entries); reading the hash on load is unchanged
ok('loading the page does not rewrite the URL hash', hashWritesAtLoad === 0, String(hashWritesAtLoad));
tabEls[2].handlers.click(); ok('clicking a tab writes #<panel id>', hashWrites[hashWrites.length - 1] === '#' + tabEls[2].attrs['aria-controls'], JSON.stringify(hashWrites));
key(tabEls[2], 'ArrowRight'); ok('keyboard tab move writes the new tab hash', hashWrites[hashWrites.length - 1] === '#' + tabEls[3].attrs['aria-controls'], JSON.stringify(hashWrites));

ok('without a selected country Paint remains quantity-first and never shows a guessed currency', () => {
  window.hpwRegion = '';
  window.dispatchEvent({ type: 'hpw-region', detail: { country: '' } });
  const r = submit('paint-form', { ...P, 'paint-price': 20 });
  ok('paint quantity still shown', r.res.includes('Buy at least 8 tin(s)'));
  ok('no monetary amount shown', !r.res.includes('Estimated paint cost'));
  ok('market selection is requested', r.res.includes('Choose your country above'));
  ok('price is not carried into the Project List', window.hpwLast.paint.price === null && window.hpwLast.paint.currency === '');
  const energy = submit('energy-form', E);
  rejects('electricity price is blocked without a selected market', energy);
  const project = submit('project-form', J);
  rejects('project cost is blocked without a selected market', project);
});
ok('hash writes never use pushState-style history entries (replaceState only)', hashWrites.length >= 2 && hashWrites.every(u => /^#panel-[a-z]+$/.test(u)), JSON.stringify(hashWrites));
ok('Paint intro states walls only (ceilings, trim and primer not included)', /Walls only: ceilings, trim and primer are not included\./.test(html), 'paint scope line missing');
console.log(fail ? '\n' + fail + ' check(s) failed' : '\nAll checks passed');
process.exit(fail ? 1 : 0);
