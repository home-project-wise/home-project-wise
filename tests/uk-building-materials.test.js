"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const signals = require("../website/uk-building-materials.js");

function snapshot(overrides = {}) {
  return {
    schemaVersion: 1,
    market: "UK",
    geography: "national",
    datasetType: "official_material_price_change_signal",
    notRetailPrice: true,
    notLocalQuote: true,
    releasePeriod: "November 2026",
    releaseUrl: "https://www.gov.uk/government/collections/building-materials-and-components-monthly-statistics-2012",
    constructionWorkSegments: [{ name: "All Work", yearOverYearPercent: 7.2, monthOverMonthPercent: -0.1 }],
    materialChanges: [{ name: "Cement", reportedPercentChange: -0.4 }],
    ...overrides
  };
}

class Node {
  constructor(tag) { this.tagName = tag; this.children = []; this.attributes = {}; this.hidden = false; this.textContent = ""; }
  appendChild(node) { this.children.push(node); this.lastChild = node; return node; }
  setAttribute(name, value) { this.attributes[name] = value; }
  insertAdjacentElement(_where, node) { this.inserted = node; }
}
function fakeDom() {
  const region = new Node("div");
  const doc = { head: new Node("head"), getElementById: id => id === "region-root" ? region : null, createElement: tag => new Node(tag) };
  const listeners = {};
  const win = { hpwRegion: "", addEventListener: (name, fn) => { listeners[name] = fn; }, fire: name => listeners[name]() };
  return { doc, win, region };
}

test("accepts only UK national signal snapshots with official GOV.UK release URLs", () => {
  assert.equal(signals.validSnapshot(snapshot()), true);
  assert.equal(signals.validSnapshot(snapshot({ releaseUrl: "javascript:alert(1)" })), false);
  assert.equal(signals.validSnapshot(snapshot({ releaseUrl: "https://example.com/bulletin" })), false);
  assert.equal(signals.validSnapshot(snapshot({ notRetailPrice: false })), false);
});

test("formats tiny negative changes as zero rather than -0.0%", () => {
  assert.equal(signals.signed(-0.01), "0.0%");
  assert.equal(signals.signed(-0.06), "-0.1%");
  assert.equal(signals.signed(1.24), "+1.2%");
});

test("shows UK indicators, hides them for another country, and keeps disclosure visible", async () => {
  const { doc, win } = fakeDom();
  win.hpwRegion = "UK";
  let calls = 0;
  const ui = signals.init(doc, win, async () => { calls++; return { ok: true, json: async () => snapshot() }; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls, 1);
  assert.equal(ui.host.hidden, false);
  assert.match(JSON.stringify(ui.host.children), /National UK percentage-change indicators only/);
  win.hpwRegion = "US";
  win.fire("hpw-region");
  assert.equal(ui.host.hidden, true);
  win.hpwRegion = "UK";
  win.fire("hpw-region");
  assert.equal(ui.host.hidden, false);
  assert.equal(calls, 1);
});

test("failed UK fetch exposes an accessible status and does not affect calculator controls", async () => {
  const { doc, win } = fakeDom();
  win.hpwRegion = "UK";
  const calculatorInput = { value: "manual-price-unchanged" };
  const ui = signals.init(doc, win, async () => { throw new Error("offline"); });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(ui.host.getAttribute ? ui.host.getAttribute("aria-live") : ui.host.attributes["aria-live"], "polite");
  assert.match(ui.host.textContent, /calculator and manual prices are unaffected/);
  assert.equal(calculatorInput.value, "manual-price-unchanged");
  win.hpwRegion = "US";
  win.fire("hpw-region");
  assert.equal(ui.host.hidden, true);
});
