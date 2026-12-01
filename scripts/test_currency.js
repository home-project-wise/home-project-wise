"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Currency = require("../website/currency.js");
const ProjectList = require("../website/project-list.js");

const expected = {
  US: "USD", Canada: "CAD", UK: "GBP", Germany: "EUR",
  France: "EUR", Spain: "EUR", Italy: "EUR", Netherlands: "EUR"
};
assert.deepEqual(Currency.MARKET_CURRENCY, expected);
Object.entries(expected).forEach(([market, code]) => assert.equal(Currency.codeForMarket(market), code));
assert.equal(Currency.codeForMarket("Tunisia"), "");
assert.equal(Currency.codeForMarket(""), "");
assert.equal(Currency.format(7, "EUR"), "EUR 7.00");
assert.equal(Currency.format(0, "GBP"), "GBP 0.00");
assert.throws(() => Currency.format(7, ""), /valid ISO 4217/);
["TND", "GBP", "USD", "EUR"].forEach((code) => assert.equal(Currency.validCode(code), true, code));
["USS", "ABC", "12A", ""].forEach((code) => assert.equal(Currency.validCode(code), false, code));
assert.equal(Currency.normalizeCode(" tnd "), "TND");
assert.equal(Currency.validCode("tnd"), true);
assert.equal(Currency.matchesMarket("USD", "US"), true);
assert.equal(Currency.matchesMarket("GBP", "US"), false);
console.log("PASS eight supported markets map to ISO currency codes");
console.log("PASS unsupported markets stay unmapped and formatting uses ISO codes");

const state = ProjectList.createState();
state.currency = "EUR";
const added = ProjectList.addItem(state, { name: "Paint", unit: "tin", quantity: 2, price: 7, currency: "EUR" });
assert.equal(added.ok, true);
assert.equal(added.item.currency, "EUR");
assert.equal(ProjectList.addItem(state, { name: "Wrong currency", unit: "pack", quantity: 1, price: 3, currency: "USD" }).ok, false);
assert.equal(ProjectList.setMarket(state, "UK"), "GBP");
assert.equal(state.items[0].mode, "unknown");
assert.equal(state.items[0].price, "");
assert.equal(state.items[0].quantity, "2");
assert.equal(ProjectList.setField(state, added.item.id, "mode", "known"), true);
assert.equal(state.items[0].currency, "GBP");
assert.equal(ProjectList.setField(state, added.item.id, "price", "9"), true);
state.items[0].currency = "EUR";
assert.throws(() => ProjectList.buildEstimateInput(state), /different currency/);
ProjectList.setMarket(state, "");
assert.equal(state.currency, "");
assert.equal(ProjectList.setField(state, added.item.id, "mode", "known"), false);
const euroState = ProjectList.createState();
euroState.market = "Germany"; euroState.currency = "EUR";
const euroItem = ProjectList.addItem(euroState, { name: "Tiles", unit: "box", quantity: 4, price: 12, currency: "EUR" });
assert.equal(euroItem.ok, true);
assert.equal(ProjectList.setMarket(euroState, "France"), "EUR");
assert.equal(euroItem.item.mode, "unknown");
assert.equal(euroItem.item.quantity, "4");
console.log("PASS changing between EUR markets also clears market-specific manual prices");
console.log("PASS Project List carries ISO identity, clears old prices on market change and rejects mismatches");

const ids = ["paint-currency", "material-currency", "energy-currency", "project-currency", "plist-currency",
  "wp-currency", "wp2-currency", "wp-budget-currency",
  "paint-price", "material-price", "energy-rate", "project-unit-price", "project-extra",
  "wp-price", "wp2-price", "wp-budget-amount",
  "paint-result", "material-result", "energy-result", "project-result", "wp-result", "wp-budget-out",
  "paint-error", "material-error", "energy-error", "project-error",
  "paint-add", "material-add", "currency-market-note"];
const elements = {};
ids.forEach((id) => elements[id] = { id, value: "123", innerHTML: "old", textContent: "", hidden: false });
const doc = { getElementById(id) { return elements[id] || null; } };
const handlers = {};
const win = { hpwRegion: "", hpwLast: { paint: {}, material: {} }, addEventListener(type, fn) { (handlers[type] = handlers[type] || []).push(fn); } };
Currency.init(doc, win);
assert.equal(elements["paint-currency"].value, "");
assert.match(elements["currency-market-note"].textContent, /Enter a valid ISO 4217 currency code/);
win.hpwRegion = "Germany";
(handlers["hpw-region"] || []).forEach((fn) => fn({ detail: { country: "Germany" } }));
["paint-currency", "material-currency", "energy-currency", "project-currency", "plist-currency", "wp-currency", "wp2-currency", "wp-budget-currency"].forEach((id) => assert.equal(elements[id].value, "EUR"));
["paint-price", "material-price", "energy-rate", "project-unit-price", "project-extra", "wp-price", "wp2-price", "wp-budget-amount"].forEach((id) => assert.equal(elements[id].value, ""));
["paint-result", "material-result", "energy-result", "project-result", "wp-result", "wp-budget-out"].forEach((id) => assert.equal(elements[id].innerHTML, ""));
assert.equal(elements["paint-add"].hidden, true);
assert.equal(win.hpwLast.paint, undefined);
assert.match(elements["currency-market-note"].textContent, /Re-enter manual prices in EUR/);
console.log("PASS changing market refreshes codes and clears old manual amounts and results");

const html = fs.readFileSync(path.join(__dirname, "..", "website", "home-project-calculator.html"), "utf8");
["paint-currency", "material-currency", "energy-currency", "project-currency"].forEach((id) => {
  const field = html.match(new RegExp('<input id="' + id + '"[^>]*>'));
  assert.ok(field && !/readonly/.test(field[0]), id + " must be editable and market-derived");
  assert.ok(/maxlength="3"/.test(field[0]) && /placeholder="e.g. USD"/.test(field[0]), id + " must expose a short ISO-code placeholder");
});
assert.ok(html.includes('<script src="currency.js"></script>'));
const projectListSource = fs.readFileSync(path.join(__dirname, "..", "website", "project-list.js"), "utf8");
assert.ok(/id=\\\"plist-currency\\\"[^>]*placeholder=\\\"e.g. USD\\\"/.test(projectListSource), "Project List currency code must be editable with a short placeholder");
assert.ok(!/id=\\\"plist-currency\\\"[^>]*readonly/.test(projectListSource), "Project List currency code must not be read-only");
console.log("PASS calculator currency fields remain editable, market-derived and use a short ISO-code placeholder");
const smartPlugHtml = fs.readFileSync(path.join(__dirname, "..", "website", "smart-plug-load-check.html"), "utf8");
assert.ok(smartPlugHtml.indexOf('src="currency.js"') < smartPlugHtml.indexOf('src="smart-plug-energy-cost.js"'));
const smartCurrency = smartPlugHtml.match(/<input id="energy-currency"[^>]*>/);
assert.ok(smartCurrency && !/readonly/.test(smartCurrency[0]) && /maxlength="3"/.test(smartCurrency[0]));
const regionSource = fs.readFileSync(path.join(__dirname, "..", "website", "region.js"), "utf8");
["wp-currency", "wp2-currency", "wp-budget-currency"].forEach((id) => assert.ok(regionSource.includes(id), id + " must prefill from the market"));
console.log("PASS Smart Plug and Wallpaper currency fields use the shared market currency contract");
console.log("\\nISO currency tests passed");
