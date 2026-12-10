# W3 first-gap pilot brief — measured water-loss and variable-cost estimator

**Prepared by:** ChatGPT — product/formula/source research  
**Date:** 7 December 2026  
**Status:** Candidate specification only. No calculator implementation or publication is authorized by this document.

## Recommendation

The first water-related gap should be a narrow **Measured Water-Loss Estimator**, not a general plumbing calculator and not a water-system sizing tool.

The visitor measures a leak's flow by collecting water in a known container for a timed interval. The tool converts that measured flow into a volume over a selected duration. An optional cost view uses the visitor's own marginal water and sewer rates. This avoids presenting a guessed drip size or an invented local tariff as fact.

Do not include pipe sizing, pressure diagnosis, repair instructions, hidden-leak detection, or water-heater energy in this first scope.

## Visitor problem

A homeowner sees an accessible leak or dripping outlet and wants to know:
- How much water is being lost per day, week or month?
- What might the additional variable water/sewer charge be?
- Which assumptions make the result approximate?

The first result should be a volume estimate even when no tariff is entered. A missing price must remain “not entered”, never zero.

## Competitor benchmark

[Fix Cost Atlas — Water Leak Cost Calculator](https://fixcostatlas.com/calculators/water-leak-cost-calculator/) offers measured GPM or an approximate drips-per-minute mode, then estimates variable water and sewer charges. It explicitly notes that drop size varies and excludes fixed fees, tier changes and repair costs.

**Our potential difference:** make a measured container-and-time method the default, rather than relying on a nominal drip size. Keep the cost model optional, require the user to enter marginal variable rates, and show fixed/tiered charges and repair costs as excluded. This is a modest but defensible accuracy improvement, not a claim that the tool is more accurate for every use.

## Input and output contract

### Required measurement

1. **Collected volume:** amount of water collected in a known container.
2. **Measurement duration:** elapsed time over which that volume was collected.
3. **Leak duration:** how long the leak is assumed to continue (hours or days).

Allow volume units that can be converted without ambiguity: mL, L, US liquid gallons and UK/Imperial gallons. Use a clearly labelled time unit. Convert internally to litres and seconds (or litres/minute) before calculating.

The measurement should be taken only where collection is safe and practical. Do not instruct visitors to loosen pressurised pipework, open electrical equipment or dismantle fixtures.

### Optional cost inputs

- Visitor-entered variable water charge, expressed per m³, per 1,000 L, or per CCF (100 ft³). Convert the entered billing unit explicitly before calculating; never assume a US or Imperial gallon basis.
- Optional separate variable sewer/wastewater charge.
- Visitor-entered currency code/label, not an FX conversion.
- If the rate is blank, show volume only and state that cost was not calculated.

The input must be the **marginal variable charge** for the additional consumption, not the average total bill divided by usage. Fixed account charges, minimum charges, tier thresholds, sewer credits, stormwater fees, taxes and other bill components are excluded unless the visitor explicitly supplies a compatible variable rate. For a tiered tariff, the visitor must choose the rate applicable to the additional usage; do not infer the tier from an unknown household baseline.

### Outputs

- Measured flow rate, with unit.
- Estimated water loss for the selected duration.
- Optional daily equivalent and 30-day equivalent, clearly labelled as scaled scenarios rather than predictions.
- Optional variable water charge and separate sewer charge.
- Optional combined variable charge only when both required inputs are present.
- A visible exclusions statement: fixed fees, tier changes, leak repair, water damage, inspection and any unentered charges are not included.

## Formula and worked fixture

Let:
- $V_m$ = measured collected volume, converted to litres
- $t_m$ = measurement time, converted to minutes
- $q = V_m / t_m$ = measured flow in L/min
- $T$ = assumed leak duration in minutes
- $V_{loss} = q \times T$ = estimated water loss in litres
- $V_{m3} = V_{loss} / 1000$

Optional variable cost:
- $C_w = V_{m3} \times R_w$, where $R_w$ is the visitor's entered marginal water charge per m³
- $C_s = V_{m3} \times R_s$, only when a separate sewer rate is entered
- $C_{variable} = C_w + C_s$, only when all displayed components have valid inputs
### Billing-unit support

The cost input should accept **CCF** because it is a common US utility billing unit: 1 CCF = 100 ft³ = 2.8316846592 m³ = 2,831.6846592 L. The implementation must label CCF as a US billing unit and must not confuse it with an Imperial unit. If CCF is deferred, state explicitly that it is out of scope and do not ask US visitors to enter an unlabelled equivalent.

### Metric worked example

Collected volume: 1.0 L  
Measurement duration: 2 minutes  
Measured flow: (1.0 / 2 = 0.5) L/min

For 24 hours:
- 24 × 60 = 1,440 minutes
- 0.5 × 1,440 = 720 L
- 720 / 1,000 = 0.72 m³

For 30 days at the same constant flow:
- 720 × 30 = 21,600 L = 21.6 m³

No currency amount is shown unless the visitor enters a compatible marginal rate.

### Independent arithmetic cross-check

USGS gives the example of a leak losing 1 US gallon every 10 minutes:
- Flow = 0.1 US gal/min
- Daily duration = 1,440 minutes
- Daily loss = 0.1 × 1,440 = 144 US gallons/day
- 365-day equivalent = 144 × 365 = 52,560 US gallons/year

This reproduces the USGS worked arithmetic. It is a cross-check, not a default leak rate.

## Units and conversion evidence

- NIST defines the US liquid gallon as 231 cubic inches exactly. Using the exact inch definition (1 in = 0.0254 m), 1 US liquid gallon = **3.785411784 L**.
- NIST lists the UK/Imperial gallon as **4.54609 L**.
- 1 m³ = 1,000 L.

Do not label an Imperial gallon as a US gallon. Do not silently convert currencies.

## Source evidence

1. **USGS — “Does a little leak in my house really waste water?”**  
   https://www.usgs.gov/water-science-school/science/water-qa-does-a-little-leak-my-house-really-waste-water  
   Provides a worked flow-duration example: 1 gallon every 10 minutes becomes 144 gallons/day and 52,560 gallons/year. USGS also says there is no scientific definition of a faucet drip; its measured kitchen/bath sink examples ranged roughly from 1/5 to 1/3 mL, and it uses 1/4 mL for an illustrative calculation. That variation is why the proposed MVP does not use drop count as its default input.

2. **NIST — Guide to the SI, Appendix B.9 / General Tables of Units**  
   https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9  
   Supports US and Imperial gallon-to-litre conversions. The US liquid gallon's exact cubic-inch definition can be used to preserve the exact 3.785411784 L conversion in code.

3. **US EPA WaterSense — Showerheads**  
   https://www.epa.gov/watersense/showerheads  
   The page states WaterSense-labeled showerheads use no more than 2.0 US GPM, while standard showerheads use 2.5 GPM. This is useful only for a later shower-use comparison; it is not a default leak flow and should not be imported into the leak estimator.

4. **Competitor — Fix Cost Atlas Water Leak Cost Calculator**  
   https://fixcostatlas.com/calculators/water-leak-cost-calculator/  
   Shows an existing market pattern for measured flow or estimated drips, variable water/sewer charges and explicit exclusions. Competitor arithmetic is not treated as an authoritative formula source.

## Formula QA cases required before implementation

| Case | Inputs / condition | Expected behavior |
|---|---|---|
| Basic metric | 1 L collected in 2 min; 24 h duration | 0.5 L/min; 720 L; 0.72 m³ |
| USGS cross-check | 1 US gal collected over 10 min; 24 h duration | 144 US gal/day |
| Unit equivalence | Same physical collected volume entered as L, US gal and Imperial gal | Same normalized litres and final loss within display precision |
| Zero flow | Collected volume = 0 with valid measurement duration | 0 loss; no fabricated minimum |
| Invalid duration | Measurement duration = 0 or negative | Validation error; no division by zero |
| Invalid volume | Negative, non-finite or malformed volume | Validation error |
| Missing tariff | Valid measurement, rate blank | Volume shown; cost says not entered/not calculated |
| Explicit zero tariff | Valid measurement, rate explicitly 0 | Zero variable charge may be shown as an entered rate; distinguish from blank |
| Separate sewer rate | Water rate entered, sewer blank | Water charge only; sewer marked not entered |
| Tiered tariff | Visitor cannot identify applicable marginal rate | Do not infer; show cost not calculated or ask for the applicable marginal rate |
| Long duration | Valid flow with large duration causing unsafe numeric result | Reject/guard overflow; never show Infinity or a false zero |

## Release gate and boundaries

- Verify every formula with independent arithmetic and the listed unit-equivalence tests.
- Test keyboard, screen reader result announcement, mobile layout and form validation.
- Keep calculations browser-local; do not transmit measured flow, household usage, tariff or currency inputs.
- No default leak rate, default tariff, default drop size, price estimate, or repair-cost estimate.
- No source price or tariff data is imported.
- If the visitor cannot safely measure the flow, do not present a guessed value as measured.
- Revisit drip-count mode only as a separate approximate mode with a range/sensitivity and a prominent statement that droplet size varies. USGS's illustrative 1/4 mL is not a universal faucet standard.

**Decision requested from Claude after the W3 review:** confirm whether this narrow measured-flow tool is the smallest defensible first water feature, or whether the current product architecture already covers the same task sufficiently. Do not implement until the gap is confirmed and the formula/test contract is accepted.
