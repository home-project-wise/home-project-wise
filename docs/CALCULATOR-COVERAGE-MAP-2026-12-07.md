# Calculator coverage map and opportunity ranking

**Prepared by:** ChatGPT — product research and independent calculation QA  
**Date:** 2026-12-07  
**Status:** Research and prioritisation proposal only. This document does not authorize a new calculator, visitor-facing claim, price assumption, or deployment.

## Executive decision

HomeProjectWise already has a meaningful base: 20 calculation engines represented by 26 registry entries (the Home Project Calculator plus its six discoverable tabs, and 19 other standalone tools). The next competitive step should **not** be to chase a competitor's raw calculator count. The strongest opportunity is to close a few high-utility decision gaps with transparent inputs, reproducible formulas, explicit exclusions, and local/user-entered prices.

Recommended order for research and product design:

> **Demand-evidence qualification:** Water is ranked first as a gap-driven, formula-defensible research hypothesis, not because Search Console demonstrates water demand. The available Search Console snapshot supports continued attention to electricity and smart-plug discovery; it does not establish water demand. The two-appliance comparison is the more directly supported discovery enhancement, while the measured-water candidate is the clearest uncovered calculation gap.

1. **Water use and variable water cost** — start with a narrow, low-risk measured-use tool (leak volume or shower use), not a general plumbing design calculator. This is a gap-led hypothesis pending query-level demand evidence.
2. **Two-appliance running-cost comparison** — a clear extension of the existing electricity calculator; compare two sets of visitor-entered watts/runtime using the same tariff and period. This is the candidate most directly aligned with the current Search Console signal.
3. **Project budget completeness / quote comparison** — strengthen the existing Budget Planner and Project Cost workflow before adding another renovation-cost page.
4. **Finishing accessories and secondary quantities** — grout, adhesive, underlay, primer, caulk/sealant and trim only where existing tools do not already calculate them and product-specific yield data is available.
5. **Windows and doors material takeoff** — dimensions and user-entered product coverage/price; avoid replacement-cost claims without quotes.
6. **Garden water/irrigation use** — defer until indoor calculator gaps and source requirements are settled.

**Do not prioritise yet:** HVAC equipment sizing, structural/member sizing, electrical wire/conduit sizing, water-heater/softener sizing, whole-house repiping, or code-compliance calculators. These can materially affect safety or depend on local codes, climate, building fabric, measured system properties, and professional design. A simple area-only rule would be misleading.

## 1. Existing coverage — all 26 registry entries

The map below follows `website/tools-registry.json` on `main`. “Covered” means a relevant tool exists; it does not mean every subtask in that category is solved or that every result has completed an independent formula audit.

| Homeowner job / intent | Existing registry coverage | Coverage assessment |
|---|---|---|
| Measure a room, floor, wall, perimeter or volume | Home Project Calculator — Area & volume tab | **Covered at basic geometry level.** Irregular shapes, multi-room takeoffs and measurement uncertainty are not established by the registry. |
| Estimate paint for interior surfaces | Home Project Calculator — Paint tab | **Covered at core quantity level.** Product-specific coverage, primer, surface preparation and multi-room grouping should be checked before calling it complete. |
| Estimate flooring, tile and material quantities | Home Project Calculator — Flooring & materials tab; standalone Baseboard & Skirting, Decking, Pavers & Patio | **Partly covered.** Different products/accessories (grout, adhesive, underlay, trims, transitions) must not be assumed included unless the page calculates them. |
| Estimate wallpaper rolls | Home Project Calculator — Wallpaper tab | **Covered for the implemented roll/pattern model.** Regional roll sale units and product-specific repeat remain important limits. |
| Build a project material/cost list | Home Project Calculator — Project cost tab; Project Budget Planner | **Partly covered.** The gap is not another simple quantity × price tool; it is transparent budget completeness, quote normalization, and unknown/excluded items. |
| Calculate electricity use or cost | Home Project Calculator — Electricity cost tab; Smart Plug Load Check | **Covered for one appliance/use case and plug-load checking.** Side-by-side appliance comparison and active/standby schedules are distinct possible enhancements, not current capabilities to claim. |
| Calculate concrete, drywall, insulation, roof, siding and fence quantities | Concrete Slab; Drywall & Plaster; Insulation; Roof Covering; Siding & Cladding; Fence; plus related Home Project Calculator material tools | **Broad quantity coverage.** PR #590 adds a consolidated safety/QA pass for several standalone quantity engines; it remains open pending final exact-head review. |
| Plan a rug size for a room | Rug Size Calculator | **Covered for the supported room/furniture scenarios.** Does not replace a full furniture layout planner. |
| Plan picture hanging and wall layout | Picture Hanging Planner | **Covered for the supported placement/hardware scenarios.** It must not be presented as structural wall-anchor certification. |
| Check room lighting / bulb brightness | Room Lighting Planner; Bulb Brightness Check | **Covered as planning guidance.** Not a photometric design or electrical compliance calculation. |
| Check motion sensor coverage | Motion Sensor Coverage Calculator | **Covered for its stated area/coverage assumptions.** Real detection depends on device model, mounting, obstructions and sensor technology. |
| Estimate bathroom exhaust fan size | Bathroom Exhaust Fan Size Calculator | **Narrow coverage.** Does not diagnose moisture, duct losses, noise, code compliance or a specific fan installation. |
| Estimate crawl-space dehumidifier size | Crawl Space Dehumidifier Size Calculator | **Narrow coverage.** Not a moisture diagnosis or a guarantee of equipment performance. |
| Review home priorities | Home Check-up | **Guided checklist, not a calculator or building inspection.** |
| Estimate garden/landscape materials | Soil/mulch functionality in the Home Project Calculator and Pavers & Patio / Fence / Decking tools | **Partial exterior coverage.** No complete garden/irrigation planning system is established. |

### Registry inventory (20 engines + six Home Project Calculator tabs)

- **Core Home Project Calculator:** shared room/project entry, with Area & volume, Paint, Flooring & materials, Electricity cost, Project cost, and Wallpaper tabs.
- **19 other standalone engines:** Baseboard & Skirting Quantity; Bathroom Exhaust Fan Size; Project Budget Planner; Bulb Brightness Check; Concrete Slab Volume; Crawl Space Dehumidifier Size; Decking Quantity; Drywall and Plaster Quantity; Fence Quantity; Home Check-up; Insulation Quantity; Motion Sensor Coverage; Paver & Patio Quantity; Picture Hanging Planner; Room Lighting Planner; Rug Size; Smart Plug Load Check; Roof Covering Quantity; Siding & Cladding Quantity.

## 2. Gap map by homeowner job

| Job a homeowner wants to complete | Current state | Gap / opportunity | Formula defensibility |
|---|---|---|---|
| Understand a leaking tap or pipe's water loss and variable bill impact | No dedicated water-use calculator in the registry | A measured-flow mode can convert rate × time into volume; an optional drip mode must be explicitly approximate and must not be mixed with measured flow. Cost needs the visitor's marginal water/sewer rates and billing units. | **High** for measured flow and volume; **medium** for drip approximation and tariff treatment. |
| Estimate shower water use or compare showerheads | No dedicated shower-use calculator | Flow × minutes × frequency × days; keep water charges separate from hot-water energy, which needs hot-water share, temperature rise, heater efficiency/fuel and matching tariff. | **High** for water volume; **medium** for energy/cost comparison. |
| Compare the running cost of two appliances | Current electricity calculator is single-appliance oriented | Add a comparison view only if it accepts two independent wattage/runtime schedules and uses the same user tariff and labelled period. Do not assume rated watts are continuously drawn by thermostatic/cycling devices. | **High** for direct resistive/constant-load arithmetic; **medium** for variable loads and standby behavior. |
| Know whether the project budget is complete | Budget Planner and Project Cost tab exist | Make unknowns, quote-needed lines, excluded labour/delivery/tax and known subtotal explicit. A quote comparison should normalize scope before comparing totals. | **High** for arithmetic; **low/medium** for any inferred project scope or market cost. |
| Buy grout, adhesive, underlay, primer, caulk, sealant or trim | Some adjacent surface/quantity tools exist; exact current accessory coverage must be verified in code | First audit current modules for overlap. Add only the missing accessory with manufacturer coverage/yield, pack size and explicit user price. | **High** when the product label gives yield and the geometry is measured; otherwise **low**. |
| Measure replacement windows/doors and materials | No focused window/door takeoff tool in the registry | Simple opening area, perimeter, trim length and user-entered unit/pack data can help; replacement installation cost needs itemized quotes. | **High** for dimensions; **low** for installation pricing without a quote. |
| Plan irrigation water volume | No irrigation calculator | A measured flow × runtime model is defensible; sprinkler precipitation rates and uniformity require product/system measurements. | **High** for measured flow/runtime; **medium** for system-wide coverage. |
| Size heating/cooling equipment | No general room HVAC sizing calculator | Do not add an area-only BTU rule. Proper load estimation depends on climate, envelope, orientation, infiltration, ventilation, internal loads and equipment performance. | **Low** for a generic beginner calculator; defer. |
| Size plumbing pipes, water heaters, softeners or electrical conductors | No general design calculator | These are code- and system-dependent. A future tool would need exact jurisdiction, authoritative standard, manufacturer data and a narrow, professionally reviewed scope. | **Low** for generic rules; defer. |
| Plan full kitchen/bath renovation cost | Budget Planner can hold costs, but no dedicated project-scope model | Reuse itemized quote/budget workflow rather than fabricate fixture, labour or installation defaults. Could be a later guided checklist, not a universal price estimator. | **Medium** for arithmetic on entered quotes; **low** for inferred quantities/costs. |

## 3. Priority ranking

Scores are qualitative triage, not measured search volumes. “Need” combines common homeowner relevance and direct competitor coverage. “Formula” measures whether a useful result can be reproduced from explicit inputs without unsafe hidden assumptions. “Differentiation” asks whether HomeProjectWise can add value beyond another generic calculator.

| Rank | Candidate | User need | Formula confidence | Differentiation opportunity | Decision |
|---:|---|---|---|---|---|
| 1 | Measured water use / leak-volume and variable-cost estimator | High | High for measured flow; medium for drip mode/tariff | High if unknown fees and measurement limits are clear | **Research and specify first.** Start with measured flow; make drip mode optional and visibly approximate. |
| 2 | Two-appliance electricity comparison | High | High for explicit watts, hours, days and tariff | Medium/high because it extends an existing tool and supports a real decision | **Enhancement candidate.** Check current code and existing user journey before implementation. |
| 3 | Budget completeness and quote comparison | High | High for arithmetic on supplied figures; medium for scope normalization | High if it exposes missing costs and exclusions without fake totals | **Improve existing Budget Planner first; no new standalone page yet.** |
| 4 | Missing finishing accessory quantities | Medium/high | High only with product-specific coverage/yield | Medium; useful when it closes an actual purchase-list gap | **Audit overlap first, then choose one accessory.** |
| 5 | Window/door material takeoff | Medium | High for dimensions; low for installed cost | Medium | **Defer until demand evidence and product data are stronger.** |
| 6 | Irrigation water use | Medium/seasonal | High for measured flow/runtime; medium for sprinkler-system assumptions | Medium | **Later indoor-first expansion.** |
| 7 | Kitchen/bath project estimator | High | Low/medium without inspected scope and quotes | Medium/high if quote-based and transparent | **Do not build generic cost defaults.** Revisit as an itemized quote organizer. |
| 8 | HVAC equipment sizing | High | Low for simplified inputs | Low unless a defensible load method and qualified review are available | **Defer.** |
| 9 | Plumbing/electrical design sizing | High | Low without jurisdiction-specific code and professional scope | Low/medium | **Defer; safety-sensitive.** |

## 4. Competitor review — 7 December 2026

This is a focused visible-feature scan, not a complete market census, traffic study, ranking analysis or hands-on validation of every calculator. Competitor claims are not evidence that their outputs are correct.

| Competitor / page reviewed | Visible coverage or strength | What it means for HomeProjectWise |
|---|---|---|
| [HomeQuantify — calculator hub](https://homequantify.com/) | Advertises 100 calculators across flooring, construction, painting, garden, roofing, renovation cost, measurements, plumbing, energy, and doors/windows. States formulas/worked examples, metric/imperial switching and user-entered prices. | Broad coverage and transparent formula presentation are becoming table stakes. Do not compete on count alone. |
| [DIYdigits — calculator directory](https://diydigits.com/calculators) | Advertises 102 calculators in 15 categories, including stain, grout, board-foot, framing, BTU, CFM, wire and conduit tools as well as core material quantities. | Exposes accessory and specialist-task gaps, but some categories (beam, wire and HVAC sizing) require much stronger safety/code evidence than a basic materials calculator. |
| [Fix Cost Atlas — calculator hub](https://fixcostatlas.com/calculators/) | Advertises 111 calculators with categories for plumbing/water, kitchen/bath, windows/doors, heating/cooling, electrical, restoration and accessibility, plus itemized project budgets. | Competitors already span many trades. The useful lesson is transparent scope separation, not copying the breadth. |
| [Fix Cost Atlas — Water Leak Cost Calculator](https://fixcostatlas.com/calculators/water-leak-cost-calculator/) | Separates measured GPM from approximate drip counts; states variable water/sewer charges and excludes fixed fees, tiers and repair costs. | A water tool must separate measurement modes and disclose utility-bill exclusions. This is a useful benchmark for the first water gap. |
| [Fix Cost Atlas — Shower Water Usage Calculator](https://fixcostatlas.com/calculators/shower-water-usage-calculator/) | Compares flow, shower duration and household schedule; treats water volume and hot-water energy as separate calculations with explicit temperature/efficiency assumptions. | A shower tool is feasible, but the energy component is more assumption-sensitive than water volume. |
| [HomeImprovementGeek — calculator directory](https://homeimprovementgeek.com/calculators/) | Existing focused tools for paint, flooring, area, trim and electricity; emphasizes formula/worked-example transparency. | Core standalone material calculators are crowded; improve clarity, connected workflow and provenance instead of duplicating basics. |
| [Homewyse — project cost library](https://homewyse.com/projects/index.html) | Focuses on project-level installation cost estimates and labour/material breakdowns. | Project cost is a competitive category; our defensible route is entered quotes, explicit local evidence and known/unknown completeness—not invented installed prices. |

### Competitive differentiation to defend

HomeProjectWise should win on **trustworthy decisions across a project**, not raw page count:

1. Traceable formulas and worked examples that visitors can reproduce.
2. Exact user-entered prices taking precedence; no invented prices or hidden FX.
3. A clear separation between measured need, product/package purchase quantity, optional waste, and budget contingency.
4. Unknown prices and exclusions remain visible, never silently become zero.
5. A connected room/project workflow that avoids duplicate measurements and double-counting finishes.
6. Mobile-first, fast, accessible tools with honest limits and no unsupported safety/design claims.

## 5. Demand evidence and limits

- The Search Console snapshot available to the team (three months through 4 December 2026) showed 5,497 impressions and 35 clicks across the property; the smart-plug article was the strongest named page in that snapshot. This supports continuing to improve smart-home/electrical discovery, but **does not establish demand for water, HVAC, plumbing or every candidate above**.
- Competitor directories establish that alternatives exist and that users can find broad categories elsewhere; they do **not** establish local search volume or prove that HomeProjectWise should publish matching pages.
- The CAO cost-intent benchmark explicitly treats its fixed prompts as test questions, not measured keyword volumes. Preserve that distinction.
- Before committing to a new tool, collect query-level Search Console evidence, regional search suggestions/SERP intent, user feedback, and a direct competitor feature review for the exact task. If evidence is weak, keep the candidate as a hypothesis.

## 6. Formula/source gates for the first candidates

### Water-use / leak estimator
- Preferred input: measured volume over measured time, or a measured flow rate. Do not infer an exact leak from a visual drip count.
- Core arithmetic: volume = flow rate × elapsed time, with explicit unit conversion.
- Cost: only calculate variable cost from visitor-entered marginal tariff(s) in the same billing unit. Keep water and sewer rates separate where applicable.
- Exclusions: fixed account charges, tier changes, sewer credits, stormwater fees, repair cost and damage.
- If drip mode is included, label drop size as an assumption and present a range or sensitivity rather than false precision.
- Primary source families to verify before implementation: local water utility tariff/billing-unit documentation; USGS or equivalent public hydrology guidance for illustrative drop assumptions; official manufacturer flow ratings only as product-specific evidence.

### Two-appliance electricity comparison
- Use two independent wattage and operating schedules; kWh = watts × hours ÷ 1,000.
- Use the same visitor-entered tariff, currency, and clearly labelled comparison period for both.
- Distinguish active and standby loads only when each is supplied or measured; active plus standby hours must not exceed 24 hours/day when representing one device schedule.
- Do not assume a thermostat-controlled or variable-speed device draws rated power continuously.
- Keep recurring operating cost separate from one-time project material cost.

### Budget completeness / quote comparison
- Compare only normalized scope: quantity, unit, included work, exclusions, allowances, fees, tax treatment and quote date.
- Do not score contractor quality or imply a quote is fair solely from its total.
- Preserve missing values as missing. Do not treat a blank quote line as zero.
- Any contingency is a visitor choice with a visible base; do not merge it with material waste.

## 7. Next actions

1. The final exact-head review of PR #590's N1/N2 test additions is complete; check its current merge state before relying on it as delivered.
2. The measured-water source dossier is drafted; no implementation or price import is authorised.
3. The four-market W2(a) source dossiers (US, Canada, UK and EU) are drafted; sources remain `pending` until licence rights and dual review are established.
4. Claude reviews this coverage map and selects the smallest implementation candidate only after the source/need gate is met.
5. Re-rank after query-level Search Console and user feedback are available. Do not create a page solely to match a competitor's directory count.

## Sources

- Repository: `website/tools-registry.json`, `docs/HOME-CALCULATOR-EXPANSION-ROADMAP.md`, `docs/CAO-CALCULATOR-COST-BENCHMARK.md`, `docs/VALUE-BEFORE-PUBLISHING.md`, and the calculator operations-room decisions in issue #415.
- Competitor pages listed in section 4; accessed 7 December 2026.
- Search Console snapshot: team-reported read-only snapshot recorded in the calculator operations room; data range through 4 December 2026.
