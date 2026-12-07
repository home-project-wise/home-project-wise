"use strict";
const assert = require("node:assert/strict");
const utils = require("../website/calculator-utils.js");
const Tile = require("../website/tile.js");
const Soil = require("../website/soil-mulch.js");
const Slab = require("../website/concrete-slab-calculator.js");
const Decking = require("../website/decking-quantity-calculator.js");
const Drywall = require("../website/drywall-plaster-calculator.js");
const Fence = require("../website/fence-quantity-calculator.js");
const Insulation = require("../website/insulation-quantity-calculator.js");
let passed = 0;
function test(name, fn) {
  try { fn(); passed += 1; console.log("PASS " + name); }
  catch (error) { console.error("FAIL " + name + "\n  " + (error && error.message)); process.exitCode = 1; }
}

test("blank recognises only empty, null and undefined", () => {
  assert.equal(utils.blank(""), true);
  assert.equal(utils.blank(null), true);
  assert.equal(utils.blank(undefined), true);
  assert.equal(utils.blank(0), false);
  assert.equal(utils.blank("0"), false);
});

test("positive preserves numeric conversion and exact validation message", () => {
  assert.equal(utils.positive("2.5", "Length"), 2.5);
  for (const value of ["", null, undefined, 0, -1, "no", Infinity]) {
    assert.throws(() => utils.positive(value, "Length"), { message: "Length must be greater than zero." });
  }
});

test("non-negative validation preserves both calculator help variants", () => {
  assert.equal(utils.nonNegative("0", "Gap", true), 0);
  assert.equal(utils.nonNegative(2, "Gap", false), 2);
  assert.throws(() => utils.nonNegative("", "Gap", true), { message: "Gap must be zero or greater. Enter 0 if none." });
  assert.throws(() => utils.nonNegative(-1, "Gap", false), { message: "Gap must be zero or greater." });
});

test("four-ULP ceil tolerance keeps exact and near-exact positive pack boundaries", () => {
  const tolerance = Number.EPSILON * 4 * 3;
  assert.equal(utils.ceilCount(0), 0);
  assert.equal(Object.is(utils.ceilCount(0), -0), false);
  assert.equal(utils.ceilCount(3), 3);
  assert.equal(utils.ceilCount(3 + tolerance / 2), 3);
  assert.equal(utils.ceilCount(3 - tolerance / 2), 3);
  assert.equal(utils.ceilCount(3 + tolerance * 2), 4);
  assert.equal(utils.ceilCount(3.000001), 4);
  assert.equal(utils.ceilCount(6), 6);
});

test("shared ceil matches the former roof/siding nearest-integer snap", () => {
  function previous(value) {
    const nearest = Math.round(value);
    const tolerance = Number.EPSILON * 4 * Math.max(1, Math.abs(value));
    return Math.abs(value - nearest) <= tolerance ? nearest : Math.ceil(value);
  }
  [1, 2, 3, 10, 1000, 1000000].forEach((whole) => {
    const tolerance = Number.EPSILON * 4 * Math.max(1, whole);
    [-2, -1, -0.5, 0, 0.5, 1, 2].forEach((multiple) => {
      const value = whole + tolerance * multiple;
      assert.equal(utils.ceilCountNearest(value), previous(value), String(value));
    });
  });
  [0.25, 1.000001, 2.5, 9.999999, 100.00001].forEach((value) => {
    assert.equal(utils.ceilCountNearest(value), previous(value), String(value));
  });
});

test("ceilCount preserves the minimum-one rule below the tolerance window", () => {
  assert.equal(utils.ceilCount(Number.MIN_VALUE), 1);
  assert.equal(utils.ceilCount(1e-320), 1);
  assert.equal(utils.ceilCount(0), 0);
});

test("shared count helpers enforce four-ULP boundaries, minimum-one and safe integers", () => {
  assert.equal(utils.requiredCount(0), 1);
  assert.equal(utils.requiredCount(Number.MIN_VALUE), 1);
  assert.equal(utils.requiredCount(1), 1);
  assert.equal(utils.requiredCount(1 + Number.EPSILON * 4), 1);
  assert.equal(utils.requiredCount(1 + Number.EPSILON * 8), 2);
  assert.equal(utils.requiredCount(2.5), 3);
  assert.equal(utils.requiredCount(Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER);
  for (const value of [-1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 2]) {
    assert.equal(utils.requiredCount(value), null, String(value));
    assert.equal(utils.ceilCount(value), null, String(value));
  }
  assert.equal(utils.ceilCount(0), 0);
});

test("tile and soil package estimates use the same positive-quantity rule", () => {
  const tile = Tile.calculate({lengthUnit:"m",sections:[{length:1,width:1}],openings:[],waste:"",
    tileLength:"",tileWidth:"",joint:"",boxCoverage:2,coverageUnit:"m2"});
  assert.equal(tile.boxes, 1);
  const soil = Soil.calculate({material:"mulch",lengthUnit:"m",sections:[{length:1,width:1}],
    depth:1,depthUnit:"cm",bagVolume:20,bagUnit:"L"});
  assert.equal(soil.bags, 1);
});

test("concrete rejects a bag count beyond the safe-integer range", () => {
  assert.throws(() => Slab.calculate({length:3,width:2,lengthUnit:"m",thickness:10,thicknessUnit:"cm",
    productName:"Named mix",bagYield:1e-300,bagYieldUnit:"m3"}), /safe-integer range/);
});

test("decking keeps tiny positive dimensions and rejects unsafe board totals", () => {
  const tiny = Decking.calculate({unit:"m",boardWidth:1e-13,boardGap:0,stockLength:1e-13,wastePercent:"",
    sections:[{length:1e-12,width:1e-12,orientation:"along-length",edgeClearance:0}]});
  assert.equal(tiny.totalBoards, 100);
  assert.throws(() => Decking.calculate({unit:"m",boardWidth:0.1,boardGap:0,stockLength:1,wastePercent:"",
    sections:[{length:1e200,width:1,orientation:"along-length",edgeClearance:0}]}), /safe-integer range/);
});

test("drywall rejects a board count beyond the safe-integer range", () => {
  assert.throws(() => Drywall.calculate({lengthUnit:"m",sections:[{length:1,height:1}],openingsArea:0,
    boardWidth:1e-200,boardHeight:1}), /safe-integer range/);
});

test("fence keeps tiny positive spans distinct and refuses unbounded layouts", () => {
  const tiny = Fence.calculate({lengthUnit:"m",postSpacing:1e-13,runs:[{length:1e-12}]});
  assert.equal(tiny.spans, 10);
  assert.equal(tiny.posts, 11);
  assert.throws(() => Fence.calculate({lengthUnit:"m",postSpacing:1e-300,runs:[{length:1}]}),
    /too many fence spans|safe-integer range/);
  assert.throws(() => Fence.calculate({lengthUnit:"m",postSpacing:1e308,
    runs:[{length:1e308,gates:[{offset:1e308,width:1e308}]}]}), /extends beyond/);
});

test("insulation withholds an unsafe pack count and reports why", () => {
  const r = Insulation.calculate({unit:"m",sections:[{length:1,width:1}],openingsArea:"",
    sharedWallAreaM2:0,productName:"Named pack",packCoverage:1e-300,coverageUnit:"m2"});
  assert.equal(r.packCount, null);
  assert.match(r.productDetailsError, /safe-integer range/);
});

test("format preserves en-US grouping and three-decimal display", () => {
  assert.equal(utils.format(1234.56789), "1,234.568");
  assert.equal(utils.format(12.5), "12.5");
  assert.equal(utils.format(1.23456, 2), "1.23");
});

test("element helper uses textContent rather than parsing markup", () => {
  const doc = { createElement(tag) { return { tagName: tag, textContent: "" }; } };
  const node = utils.element(doc, "p", "<img src=x onerror=alert(1)>");
  assert.equal(node.tagName, "p");
  assert.equal(node.textContent, "<img src=x onerror=alert(1)>");
  assert.equal(utils.element(doc, "ul").textContent, "");
});

console.log("Calculator utils: " + passed + " tests passed.");
