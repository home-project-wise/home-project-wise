// Tests for website/region.js (one country choice for the whole calculator). Run: node scripts/test_region.js
"use strict";
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const RP = require("../website/reference-prices.js");
const RG = require("../website/region.js");
let n = 0; function ok(name, fn) { fn(); n++; console.log("PASS " + name); }
function makeDoc() {
  const els = {};
  const mk = (id) => els[id] || (els[id] = { id, value: "", innerHTML: "", handlers: {}, addEventListener(t, f) { (this.handlers[t] = this.handlers[t] || []).push(f); } });
  return { els, getElementById: mk, querySelectorAll: () => [] };
}
class CE { constructor(type, o) { this.type = type; this.detail = o && o.detail; } }
function setup() {
  const d = makeDoc(), events = [], win = { dispatchEvent(ev) { events.push([ev.type, ev.detail.country]); }, CustomEvent: CE };
  d.getElementById("region-root"); const c = RG.init(d, win, { rp: RP }); return { d, win, events, c };
}
ok("lists the supported countries, none chosen, nothing assumed", () => {
  const x = setup(), h = x.d.els["region-root"].innerHTML;
  assert.equal(x.win.hpwRegion, ""); assert.ok(h.includes("Choose your country") && h.includes("United States") && h.includes("United Kingdom") && h.includes("Netherlands"));
  RP.COUNTRY_ORDER.forEach((c) => assert.ok(h.includes('value="' + c + '"'), c));
});
ok("choosing a country sets it for every calculator and announces it; clearing it clears it", () => {
  const x = setup(), sel = x.d.els["region-country"];
  sel.value = "Canada"; sel.handlers.change.forEach((f) => f()); assert.equal(x.win.hpwRegion, "Canada"); assert.deepEqual(x.events.at(-1), ["hpw-region", "Canada"]);
  sel.value = ""; sel.handlers.change.forEach((f) => f()); assert.equal(x.win.hpwRegion, ""); assert.deepEqual(x.events.at(-1), ["hpw-region", ""]);
  sel.value = "Atlantis"; sel.handlers.change.forEach((f) => f()); assert.equal(x.win.hpwRegion, "");
});
ok("returns null without a host or a window; source has no storage, network or eval", () => {
  assert.equal(RG.init({ getElementById: () => null }, {}, { rp: RP }), null);
  const src = fs.readFileSync(path.join(__dirname, "..", "website", "region.js"), "utf8");
  for (const bad of ["localStorage", "indexedDB", "fetch(", "XMLHttpRequest", "eval(", "document.cookie", "sendBeacon", "WebSocket"]) assert.ok(!src.includes(bad), bad);
  assert.ok(src.includes("sessionStorage"), "the tab-only choice uses sessionStorage, and nothing else");
});
const CUR = require("../website/currency.js");
function setup2(opts, hostAttrs, winExtra) {
  const d = makeDoc(), events = [], win = Object.assign({ dispatchEvent(ev) { events.push([ev.type, ev.detail.country]); }, CustomEvent: CE, HPWCurrency: CUR }, winExtra || {});
  const host = d.getElementById("region-root"); host.hasAttribute = (a) => !!(hostAttrs && hostAttrs.includes(a));
  const c = RG.init(d, win, Object.assign({ rp: RP }, opts || {})); return { d, win, events, c };
}
function memStore(initial) { const m = Object.assign({}, initial || {}); return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; }
ok("the choice is kept for this tab only: written when chosen, removed when cleared, restored on load without announcing a change", () => {
  const st = memStore(); let x = setup2({ storage: st }); const sel = x.d.els["region-country"];
  sel.value = "Germany"; sel.handlers.change.forEach((f) => f()); assert.equal(st.m.hpw_market, "Germany");
  sel.value = ""; sel.handlers.change.forEach((f) => f()); assert.ok(!("hpw_market" in st.m));
  const st2 = memStore({ hpw_market: "Canada" }); x = setup2({ storage: st2 });
  assert.equal(x.win.hpwRegion, "Canada"); assert.equal(x.d.els["region-country"].value, "Canada"); assert.deepEqual(x.events, [], "restoring must not fire the country-changed event, which clears typed prices");
});
ok("a stored value that is not a supported market is ignored", () => {
  for (const bad of ["Atlantis", "", "germany", "<b>x</b>"]) assert.equal(setup2({ storage: memStore({ hpw_market: bad }) }).win.hpwRegion, "");
});
ok("blocked, throwing or full storage never breaks the chooser: no country is assumed and choosing still works", () => {
  const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("full"); }, removeItem() { throw new Error("blocked"); } };
  let x = setup2({ storage: throwing }); assert.equal(x.win.hpwRegion, "");
  const sel = x.d.els["region-country"]; sel.value = "UK"; sel.handlers.change.forEach((f) => f()); assert.equal(x.win.hpwRegion, "UK"); assert.deepEqual(x.events.at(-1), ["hpw-region", "UK"]);
  const win = { dispatchEvent() {}, CustomEvent: CE }; Object.defineProperty(win, "sessionStorage", { get() { throw new Error("SecurityError"); } });
  const d = makeDoc(); d.getElementById("region-root"); assert.ok(RG.init(d, win, { rp: RP })); assert.equal(win.hpwRegion, "");
});
ok("the chip shows the market and the currency, only where the host asks for it; the real select stays in place", () => {
  const plain = setup2({ storage: memStore() }, []), h0 = plain.d.els["region-root"].innerHTML; assert.ok(!h0.includes("region-chip"));
  const x = setup2({ storage: memStore() }, ["data-region-chip"]), h = x.d.els["region-root"].innerHTML;
  assert.ok(h.includes('id="region-chip"') && h.includes('id="region-country"') && h.includes('for="region-country"') && h.includes('aria-describedby="region-country-hint"'));
  assert.equal(x.d.els["region-chip-text"].textContent, "Choose country");
  const sel = x.d.els["region-country"];
  const want = { US: "US \u00b7 USD", Canada: "CA \u00b7 CAD", UK: "UK \u00b7 GBP", Germany: "DE \u00b7 EUR", France: "FR \u00b7 EUR", Spain: "ES \u00b7 EUR", Italy: "IT \u00b7 EUR", Netherlands: "NL \u00b7 EUR" };
  for (const c of RP.COUNTRY_ORDER) { sel.value = c; sel.handlers.change.forEach((f) => f()); assert.equal(x.d.els["region-chip-text"].textContent, want[c], c); }
  sel.value = ""; sel.handlers.change.forEach((f) => f()); assert.equal(x.d.els["region-chip-text"].textContent, "Choose country");
});
ok("the hint is true: it says the choice stays in this tab and is not sent, and keeps the quantity guidance", () => {
  const h = setup2({ storage: memStore() }, ["data-region-chip"]).d.els["region-root"].innerHTML;
  assert.ok(h.includes("kept in this browser tab only") && h.includes("nothing is sent") && h.includes("Quantity calculations remain available") && !h.includes("Nothing is stored"));
});
ok("the page puts the country choice first and loads region.js before the calculators that read it", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "website", "home-project-calculator.html"), "utf8");
  assert.ok(html.indexOf('id="region-root"') < html.indexOf('id="room-root"') && html.indexOf('id="room-root"') < html.indexOf('class="calc-tabs"'));
  for (const f of ["project-list.js", "energy-reference.js", "flooring-reference.js"]) assert.ok(html.indexOf("region.js") < html.indexOf(f), f);
  assert.ok(html.includes('id="material-region-note"'));
});
ok("result lists inherit the result card colour (the site-wide list colour made them unreadable on the dark card) and the country, room and electricity controls get the field style", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "website", "home-project-calculator.html"), "utf8");
  const css = (html.match(/<style>[\s\S]*?<\/style>/g) || []).join("\n");
  assert.ok(/main\.article \.tool-result ul,main\.article \.tool-result ol\{[^}]*color:inherit/.test(css));
  const rule = css.match(/[^{}]*#energy-ref-root select\{[^}]*\}/)[0];
  assert.ok(rule.includes("min-height:48px") && rule.includes("border-radius:12px"));
  for (const sel of ["#region-root select", "#room-root select", "#room-root input:not([type=checkbox]):not([type=radio])", "#energy-ref-root select"]) assert.ok(rule.includes(sel), sel);
  assert.ok(/#region-root select:focus-visible/.test(css) && /#room-root select:focus,/.test(css));
});
console.log("\n" + n + " region tests passed");
