"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Slab = require("../website/concrete-slab-calculator.js");

const imperial = { length:10, width:10, lengthUnit:"ft", thickness:4, thicknessUnit:"in" };
const metric = { length:3, width:2, lengthUnit:"m", thickness:10, thicknessUnit:"cm" };

test("published package rows are exact, named and traceable; no package is inferred from weight", () => {
  const rows = Slab.getQuickProducts();
  assert.equal(rows.length, 11);
  assert.ok(rows.every((row) => row.publisher && row.product && row.package && row.date && row.page && row.url));
  assert.deepEqual(Slab.getQuickProduct("quikrete-1101-90").yields, { ft3:0.675, L:19.1 });
  assert.deepEqual(Slab.getQuickProduct("sakrete-high-strength-90").yields, { ft3:0.66, m3:0.02 });
  assert.deepEqual(Slab.getQuickProduct("sakrete-high-strength-25kg").yields, { ft3:0.41, m3:0.012 });
  assert.equal(Slab.getQuickProduct("quikrete-1101-70"), null);
});

test("QUIKRETE 90 lb and SAKRETE 90 lb retain different published cubic-foot yields and bag counts", () => {
  const quikrete = Slab.calculate({ ...imperial, productName:"QUIKRETE Concrete Mix 1101 — 90 lb",
    bagYield:0.675, bagYieldUnit:"ft3", bagYieldSource:"manufacturer", bagPublisher:"The QUIKRETE Companies" });
  const sakrete = Slab.calculate({ ...imperial, productName:"SAKRETE High-Strength Concrete Mix — 90 lb",
    bagYield:0.66, bagYieldUnit:"ft3", bagYieldSource:"manufacturer", bagPublisher:"SAKRETE of North America LLC" });
  assert.equal(quikrete.bagCount, 50);
  assert.equal(sakrete.bagCount, 51);
  assert.equal(quikrete.bagYieldSource, "manufacturer");
  assert.equal(sakrete.bagYieldSource, "manufacturer");
});

test("every SAKRETE preset calculates from its ft3 yield; QUIKRETE presets declare no canonical unit", () => {
  const sak = Slab.getQuickProducts().filter((row) => row.id.startsWith("sakrete-"));
  assert.equal(sak.length, 6);
  assert.ok(sak.every((row) => row.canonicalYieldUnit === "ft3" && typeof row.yields.ft3 === "number" && typeof row.yields.m3 === "number"));
  assert.ok(Slab.getQuickProducts().filter((row) => row.id.startsWith("quikrete-")).every((row) => row.canonicalYieldUnit === undefined));
});

test("a SAKRETE package gives the same bag count whether the slab is entered in metric or imperial", () => {
  const FT = 0.3048, IN = 0.0254;
  for (const row of Slab.getQuickProducts().filter((r) => r.id.startsWith("sakrete-"))) {
    const common = { productName:row.label, bagYield:row.yields.ft3, bagYieldUnit:"ft3", bagYieldSource:"manufacturer" };
    const m = Slab.calculate({ ...metric, ...common });
    const i = Slab.calculate({ length:3 / FT, width:2 / FT, lengthUnit:"ft", thickness:0.1 / IN, thicknessUnit:"in", ...common });
    assert.ok(Math.abs(m.bagRatio - i.bagRatio) < 1e-9, row.id);
    assert.equal(m.bagCount, i.bagCount, row.id);
  }
});

test("the rounded printed metric yields would change the count, which is why ft3 is canonical (kept verbatim as reference)", () => {
  const metricYield = Slab.calculate({ ...metric, productName:"SAKRETE High-Strength Concrete Mix — 25 kg (Canada)",
    bagYield:0.012, bagYieldUnit:"m3", bagYieldSource:"manufacturer" });
  const imperialYield = Slab.calculate({ ...metric, productName:"SAKRETE High-Strength Concrete Mix — 25 kg (Canada)",
    bagYield:0.41, bagYieldUnit:"ft3", bagYieldSource:"manufacturer" });
  assert.equal(metricYield.bagCount, 50);
  assert.equal(imperialYield.bagCount, 52);
  assert.equal(metricYield.bagYield, 0.012);
  assert.equal(imperialYield.bagYield, 0.41);
});

test("QUIKRETE litres are used as published; the tool does not invent a cubic-metre yield", () => {
  const row = Slab.getQuickProduct("quikrete-1101-90");
  assert.equal(row.yields.L, 19.1);
  assert.equal(row.yields.m3, undefined);
  const result = Slab.calculate({ ...imperial, productName:row.label, bagYield:row.yields.L,
    bagYieldUnit:"L", bagYieldSource:"manufacturer" });
  assert.equal(result.bagCount, 50);
  assert.equal(result.bagYieldUnit, "L");
});

test("a missing published unit stays missing and can be entered manually without a conversion", () => {
  const row = Slab.getQuickProduct("quikrete-1101-90");
  assert.equal(row.yields.m3, undefined);
  const manual = Slab.calculate({ ...imperial, productName:row.label, bagYield:0.02,
    bagYieldUnit:"m3", bagYieldSource:"visitor" });
  assert.equal(manual.bagYield, 0.02);
  assert.equal(manual.bagYieldSource, "visitor");
  assert.ok(manual.bagCount > 0);
});

test("a visitor-entered yield remains visitor data and a blank allowance adds nothing", () => {
  const result = Slab.calculate({ ...imperial, productName:"Other local mix", bagYield:0.5,
    bagYieldUnit:"ft3", bagYieldSource:"visitor", allowancePercent:"" });
  assert.equal(result.allowancePercent, null);
  assert.equal(result.bagYieldSource, "visitor");
  assert.equal(result.bagCount, 67);
});

test("litre volume conversion is applied to the slab volume, not to the published bag yield", () => {
  const result = Slab.calculate({ ...metric, productName:"QUIKRETE example", bagYield:8.5,
    bagYieldUnit:"L", bagYieldSource:"manufacturer" });
  assert.ok(Math.abs(result.bagVolumeInUnit - 600) < 1e-9, result.bagVolumeInUnit + " should be 600 L");
  assert.equal(result.bagCount, 71);
});

test("no product, package, yield or allowance is silently selected by the calculation API", () => {
  const result = Slab.calculate({ ...metric, productName:"", bagYield:"", bagYieldUnit:"", allowancePercent:"" });
  assert.equal(result.bagCount, null);
  assert.equal(result.allowancePercent, null);
  assert.equal(Slab.getQuickProduct(""), null);
});

test("invalid bag-yield units remain rejected", () => {
  assert.throws(() => Slab.calculate({ ...metric, productName:"Named mix", bagYield:1, bagYieldUnit:"lb" }), /valid bag-yield unit/);
});
