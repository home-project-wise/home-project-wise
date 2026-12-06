"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("../website/room-to-ready.js");
const engine = require("../website/project-estimator-engine.js");
const projectList = require("../website/project-list.js");
const referencePrices = require("../website/reference-prices.js");
const paintReference = require("../website/paint-reference.js");
const wallpaperReference = require("../website/wallpaper-reference.js");
const flooringData = require("../data/reference_prices.json");
const assumptions = require("../data/reference_assumptions.json");

const room = { unit: "m", length: 15, width: 8, height: 4, openings: 6 };
function ref(low, high, unit, id) {
  return { kind: "editorial-range", currency: "EUR", unit, low, high,
    source: { id: id || "sample", name: "Reviewed source sample", geography: "Germany", geographyResolution: "national", observedAt: "2026-11-15", url: "https://example.com/source" } };
}

test("calculates floor and net wall area from one shared room", () => {
  const a = model.roomAreas(room);
  assert.equal(a.floorM2, 120);
  assert.equal(a.wallGrossM2, 184);
  assert.equal(a.wallNetM2, 178);
  assert.equal(a.wallAreaKnown, true);
});

test("converts feet dimensions and openings to square metres", () => {
  const a = model.roomAreas({ unit: "ft", length: 15, width: 8, height: 9, openings: 20 });
  assert.ok(Math.abs(a.floorM2 - 11.1483648) < 1e-8);
  assert.ok(Math.abs(a.wallNetM2 - (2 * (15 + 8) * 9 - 20) * 0.09290304) < 1e-8);
});

test("adds a flooring and paint range using net wall area and coat count", () => {
  const p = model.buildPlan({ market: "Germany", room, flooring: { price: ref(10, 12, "m²", "floor") },
    wallFinish: "paint", paintCoats: 2, paintPrice: ref(1, 2, "m²/coat", "paint") }, engine);
  assert.equal(p.estimate.lineItems.length, 2);
  assert.equal(p.estimate.lineItems[0].totalLow, 1200);
  assert.equal(p.estimate.lineItems[1].quantity, 356);
  assert.equal(p.knownMaterialSubtotal.low, 1556);
  assert.equal(p.knownMaterialSubtotal.high, 2152);
  assert.equal(p.isIncomplete, false);
});

test("wallpaper is priced as the only wall finish and uses net wall area", () => {
  const p = model.buildPlan({ market: "Germany", room, wallFinish: "wallpaper",
    wallpaperPrice: ref(3, 4, "m²", "wallpaper") }, engine);
  assert.equal(p.estimate.lineItems.length, 1);
  assert.equal(p.estimate.lineItems[0].quantity, 178);
  assert.equal(p.knownMaterialSubtotal.low, 534);
  assert.equal(p.knownMaterialSubtotal.high, 712);
});

test("selected work with no price remains an unknown, not a zero", () => {
  const p = model.buildPlan({ market: "Germany", room, wallFinish: "paint", paintCoats: 2 }, engine);
  assert.equal(p.knownMaterialSubtotal.low, 0);
  assert.equal(p.unknownRequired.length, 1);
  assert.equal(p.isIncomplete, true);
  assert.match(p.disclaimer, /not counted as zero/);
});

test("missing wall height creates an explicit unmeasured unknown", () => {
  const p = model.buildPlan({ market: "Germany", room: { unit: "m", length: 15, width: 8, height: null, openings: 0 },
    wallFinish: "wallpaper", wallpaperPrice: ref(3, 4, "m²", "wallpaper") }, engine);
  assert.equal(p.areas.wallNetM2, null);
  assert.equal(p.estimate.unknownRequired[0].name, "Wallpaper (wall area not measured)");
  assert.equal(p.estimate.lineItems.length, 0);
});

test("electricity remains separate from the one-time materials subtotal and retains tariff provenance", () => {
  const p = model.buildPlan({ market: "Germany", room, flooring: { price: ref(10, 12, "m²", "floor") },
    electricity: { low: 20, high: 35, currency: "EUR", period: "month",
      source: { id: "electricity-de", name: "Published tariff range", observedAt: "2026-11-20",
        geography: "Germany", urls: ["https://example.com/tariff"] } } }, engine);
  assert.equal(p.knownMaterialSubtotal.low, 1200);
  assert.equal(p.knownMaterialSubtotal.high, 1440);
  assert.equal(p.electricity.low, 20);
  assert.equal(p.electricity.high, 35);
  assert.equal(p.electricity.excludedFromMaterialsSubtotal, true);
  assert.equal(p.electricity.source.id, "electricity-de");
  assert.deepEqual(p.electricity.source.urls, ["https://example.com/tariff"]);
});

test("summary counts source-backed, visitor-confirmed and unpriced required items separately", () => {
  const p = model.buildPlan({ market: "Germany", room,
    flooring: { price: ref(10, 12, "m²", "floor") },
    wallFinish: "wallpaper" }, engine);
  assert.deepEqual(p.evidenceCounts, { sourceBacked: 1, visitorConfirmed: 0, unpriced: 1 });
  assert.equal(p.unknownRequired.length, 1);
  assert.deepEqual(p.exclusions, ["Labour — not priced", "Delivery — not priced", "Tools — not priced",
    "Preparation — not priced", "Tax — not priced (not verified)"]);
});

test("visitor-entered price increments only the visitor-confirmed evidence count", () => {
  const p = model.buildPlan({ market: "Germany", room,
    flooring: { price: { kind: "user-input", currency: "EUR", unit: "m²", amount: 12 } } }, engine);
  assert.deepEqual(p.evidenceCounts, { sourceBacked: 0, visitorConfirmed: 1, unpriced: 0 });
});

test("evidence counts always sum to every priced and unknown required plan line", () => {
  const p = model.buildPlan({ market: "Germany", room,
    flooring: { price: ref(10, 12, "m²", "floor") },
    wallFinish: "paint", paintCoats: 1,
    paintPrice: { kind: "user-input", currency: "EUR", unit: "m²/coat", amount: 2 } }, engine);
  assert.deepEqual(p.evidenceCounts, { sourceBacked: 1, visitorConfirmed: 1, unpriced: 0 });
  assert.equal(p.evidenceCounts.sourceBacked + p.evidenceCounts.visitorConfirmed + p.evidenceCounts.unpriced,
    p.estimate.lineItems.length + p.estimate.unknownRequired.length);
});

test("rejects unsupported market and mixed currency", () => {
  assert.throws(() => model.buildPlan({ market: "Tunisia", room, flooring: { price: null } }, engine), /supported market/);
  assert.throws(() => model.buildPlan({ market: "Germany", room, flooring: { price: { ...ref(1, 2, "m²"), currency: "USD" } } }, engine), /currency\/unit/);
});

test("rejects an attempt to select paint and wallpaper as one wall finish", () => {
  assert.throws(() => model.buildPlan({ market: "Germany", room, wallFinish: ["paint", "wallpaper"] }, engine), /Choose paint OR wallpaper/);
});

test("does not invent wall area when the opening area exceeds the gross wall area", () => {
  assert.throws(() => model.roomAreas({ unit: "m", length: 2, width: 2, height: 2, openings: 40 }), /smaller than the total wall area/);
});

test("visitor-confirmed prices are identified separately from references", () => {
  const p = model.buildPlan({ market: "Germany", room, flooring: { price: { kind: "user-input", currency: "EUR", unit: "m²", amount: 2 } } }, engine);
  assert.equal(p.estimate.lineItems[0].priceKind, "user-input");
  assert.equal(p.knownMaterialSubtotal.low, 240);
  assert.equal(p.sources.length, 0);
});

test("reference provenance links survive into the plan", () => {
  const p = model.buildPlan({ market: "Germany", room, flooring: { price: ref(10, 12, "m²", "floor") } }, engine);
  assert.equal(p.sources.length, 1);
  assert.equal(p.sources[0].urls[0], "https://example.com/source");
});

test("Room-to-Ready items join the Project List basket and keep provenance", () => {
  const plan = model.buildPlan({ market: "Germany", room, flooring: { price: ref(10, 12, "m²", "floor") },
    wallFinish: "paint", paintCoats: 2, paintPrice: ref(1, 2, "m²/coat", "paint") }, engine);
  const state = projectList.createState();
  assert.equal(projectList.setRoomPlan(state, plan), true);
  const result = projectList.summarize(state, engine);
  assert.equal(result.ok, true);
  assert.equal(result.estimate.currency, "EUR");
  assert.equal(result.estimate.lineItems.length, 2);
  assert.equal(result.estimate.subtotalLow, 1556);
  assert.equal(result.roomPlanSources.length, 2);
  assert.match(result.lines.join(" "), /Flooring/);
  assert.match(result.lines.join(" "), /Wall paint/);
});

test("Project List refuses to combine a room plan with a different currency", () => {
  const plan = model.buildPlan({ market: "Germany", room, wallFinish: "wallpaper",
    wallpaperPrice: ref(3, 4, "m²", "wallpaper") }, engine);
  const state = projectList.createState();
  projectList.addItem(state, { name: "Brushes", unit: "set", quantity: 1, price: 5 });
  projectList.setRoomPlan(state, plan);
  assert.match(projectList.summarize(state, engine).error, /currencies are never converted/);
});

test("unknown Room-to-Ready work stays unknown in the combined Project List", () => {
  const plan = model.buildPlan({ market: "Germany", room, wallFinish: "wallpaper" }, engine);
  const state = projectList.createState();
  projectList.setRoomPlan(state, plan);
  const result = projectList.summarize(state, engine);
  assert.equal(result.estimate.unknownRequired.length, 1);
  assert.match(result.lines.join(" "), /price not known yet/);
  assert.match(result.totals.join(" "), /No prices yet/);
});

test("approved paint and wallpaper references match the selected currency in all eight markets", () => {
  Object.keys(model.MARKET_CURRENCY).forEach((market) => {
    const expected = model.MARKET_CURRENCY[market];
    const paint = paintReference.pick(assumptions, market);
    const wallpaper = wallpaperReference.pick(assumptions, market);
    assert.ok(paint, "paint reference missing for " + market);
    assert.ok(wallpaper, "wallpaper reference missing for " + market);
    assert.equal(paint.cost.currency, expected);
    assert.equal(wallpaper.record.currency, expected);
    const subtypes = referencePrices.flooringOptions(flooringData, market);
    assert.ok(subtypes.length > 0, "flooring reference missing for " + market);
    const selected = referencePrices.select(flooringData, { country: market, category: "flooring", subtype: subtypes[0] });
    assert.equal(selected.ok, true);
    assert.equal(referencePrices.toEngineAreaPrice(selected.record, "m²").currency, expected);
  });
});

test("combined basket includes visitor items, chosen contingency and budget comparison", () => {
  const plan = model.buildPlan({ market: "Germany", room, flooring: { price: ref(10, 12, "m²", "floor") },
    wallFinish: "paint", paintCoats: 2, paintPrice: ref(1, 2, "m²/coat", "paint") }, engine);
  const state = projectList.createState();
  projectList.setRoomPlan(state, plan);
  state.currency = "EUR";
  state.contingency = "10";
  state.budget = "2000";
  projectList.addItem(state, { name: "Brushes", unit: "set", quantity: 2, price: 5 });
  const result = projectList.summarize(state, engine);
  assert.equal(result.estimate.subtotalLow, 1566);
  assert.equal(result.estimate.subtotalHigh, 2162);
  assert.equal(result.estimate.totalLow, 1722.6);
  assert.equal(result.estimate.totalHigh, 2378.2);
  assert.equal(result.budgetLine.includes("falls inside this estimate range"), true);
  assert.match(result.lines.join(" "), /Brushes/);
});

test("budget cannot be assessed while a required room-plan price is unknown", () => {
  const plan = model.buildPlan({ market: "Germany", room, wallFinish: "wallpaper" }, engine);
  const state = projectList.createState();
  projectList.setRoomPlan(state, plan);
  state.budget = "1000";
  const result = projectList.summarize(state, engine);
  assert.match(result.budgetLine, /Can’t compare/);
});

test("paint-tab items retain their category and cannot double-count a Room-to-Ready wall finish", () => {
  const plan = model.buildPlan({ market: "Germany", room, wallFinish: "wallpaper",
    wallpaperPrice: ref(3, 4, "m²", "wallpaper") }, engine);
  const state = projectList.createState();
  projectList.setRoomPlan(state, plan);
  const added = projectList.addItem(state, { name: "Paint", unit: "tin", quantity: 12, price: 40, category: "paint" });
  assert.equal(added.ok, true);
  assert.equal(added.item.category, "paint");
  const result = projectList.summarize(state, engine);
  assert.equal(result.ok, false);
  assert.match(result.error, /cannot be combined.*double-counting/);
});

test("paint-tab items remain allowed when the Room-to-Ready plan has no wall finish", () => {
  const plan = model.buildPlan({ market: "Germany", room, flooring: { price: ref(10, 12, "m²", "floor") }, wallFinish: "none" }, engine);
  const state = projectList.createState();
  projectList.setRoomPlan(state, plan);
  state.currency = "EUR";
  projectList.addItem(state, { name: "Paint", unit: "tin", quantity: 1, price: 40, category: "paint" });
  assert.equal(projectList.summarize(state, engine).ok, true);
});

test("area-based wall-finish caveat is carried into the combined Project List text", () => {
  const plan = model.buildPlan({ market: "Germany", room, wallFinish: "wallpaper" }, engine);
  assert.match(plan.wallFinishNote, /area-based sample ranges when no manual price is entered/);
  assert.match(plan.wallFinishNote, /your own entered price replaces the reference range/);
  assert.match(plan.wallFinishNote, /do not include waste, pattern matching or trim and are not a tin or roll count/);
  const state = projectList.createState();
  projectList.setRoomPlan(state, plan);
  const result = projectList.summarize(state, engine);
  assert.match(result.text, /do not include waste, pattern matching or trim and are not a tin or roll count/);
  assert.match(result.disclaimer, /do not include waste, pattern matching or trim and are not a tin or roll count/);
});

test("flooring in Room-to-Ready is area-only, not a pack count, and its caveat reaches the Project List", () => {
  const plan = model.buildPlan({ market: "Germany", room, flooring: { price: ref(10, 12, "m²", "floor") } }, engine);
  assert.match(plan.flooringNote, /floor area only/);
  assert.match(plan.flooringNote, /does not calculate pack counts or include cuts and waste/);
  assert.match(plan.flooringNote, /Flooring & materials tab's pack coverage/);
  const state = projectList.createState();
  projectList.setRoomPlan(state, plan);
  const result = projectList.summarize(state, engine);
  assert.match(result.text, /does not calculate pack counts or include cuts and waste/);
  assert.match(result.disclaimer, /does not calculate pack counts or include cuts and waste/);
});


const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

test("calculator executable inline scripts pass node --check", () => {
  const pagePath = path.join(__dirname, "../website/home-project-calculator.html");
  const html = fs.readFileSync(pagePath, "utf8");
  const inlineScripts = Array.from(html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi))
    .filter((match) => {
      const attrs = match[1] || "";
      const source = match[2] || "";
      return !/\bsrc\s*=/i.test(attrs) &&
        !/\btype\s*=\s*["']application\/(?:ld\+)?json["']/i.test(attrs) &&
        source.trim().length > 0;
    });
  assert.ok(inlineScripts.length > 0, "calculator page should contain executable inline scripts");
  inlineScripts.forEach((match, index) => {
    const checked = spawnSync(process.execPath, ["--check"], {
      input: match[2],
      encoding: "utf8"
    });
    assert.equal(checked.status, 0,
      "calculator inline script " + (index + 1) + " failed node --check: " + (checked.stderr || checked.stdout || "unknown syntax error"));
  });
});


test("calculator HTML has one closing html tag and no content after it", () => {
  const pagePath = path.join(__dirname, "../website/home-project-calculator.html");
  const html = fs.readFileSync(pagePath, "utf8");
  const closingTags = Array.from(html.matchAll(/<\/html\s*>/gi));
  assert.equal(closingTags.length, 1, "calculator page must contain exactly one closing </html> tag");
  const closing = closingTags[0];
  const afterDocument = html.slice(closing.index + closing[0].length);
  assert.equal(afterDocument.trim(), "", "calculator page must not contain text or markup after </html>");
});
