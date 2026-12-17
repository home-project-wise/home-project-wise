# Live Cost: open price-source eligibility matrix and pilot recommendation

**Date:** 2026-12-17 (access date for every source below)
**Package:** W2(f), research, design and synthetic-validation only
**Author:** Claude (Calculator Owner), for the work package in #415 comment 7788046036
**Status:** research dossier. It approves nothing. No source-register change, no real-data import, no UI, calculator, article or deployment change.

## 1. Bottom line

| Question | Answer |
|---|---|
| Strongest real-price source found | DOSM Malaysia, *Civil Engineering Materials Prices: Peninsular Malaysia* (official monthly average unit prices in RM, CC BY 4.0). |
| Second | Singapore BCA/SingStat monthly market prices (S$, Open Data Licence, commercial use allowed). Five national series only. |
| Can any source give a low-high range? | **No.** Every verified source publishes one average or one market price per series, region and month. A range must never be derived from them. |
| Can any source give a city or retail price? | **No.** Best case is a regional contractor-outlet average (Malaysia: North, Central, East). |
| Pilot | **Conditional GO** for a benchmark-only pilot on DOSM Peninsular Malaysia. **NO-GO** for any range, tier or city-level display. Details in section 6. |
| Real data in this package | **None.** Files were opened only to inspect structure, units, gaps and rights. |

## 2. How each source was checked

- **File opened** means the real data file was downloaded and profiled (row counts, columns, dates, gaps, units). **Metadata only** means the publisher page or document was read but the data file was not opened. **Not verified** means the claim in the work package could not be reproduced.
- Terms were read from the publisher's own licence text or catalogue page. Catalogue labels alone were not treated as a reuse grant.
- Counts below come from the files as downloaded on 2026-12-17. They will change on the next release.

## 3. Eligibility matrix

### 3.1 DOSM Malaysia, civil engineering materials prices, Peninsular Malaysia (file opened)

| Field | Finding |
|---|---|
| Publisher, URL | Department of Statistics Malaysia (OpenDOSM). Catalogue: `https://open.dosm.gov.my/data-catalogue/bci_civil_peninsular`. File: `https://storage.dosm.gov.my/bci/bci_civil_peninsular.csv` |
| Version, access | No version field in the file. Catalogue shows "Data as of Oct 2026". Accessed 2026-12-17. |
| Licence | CC BY 4.0 (stated on the catalogue page). Requires attribution, a licence link, an indication of changes, and no implied endorsement. |
| Data type | **Official average unit price.** Transaction prices paid by contractors, including wholesale and after-discount prices at usual contractor credit terms. |
| Basis | RM. Taxes included. Installation excluded. Delivery basis not stated. Converted to the unit shown where sold in another unit. |
| Geography | Three regions (North: Perlis, Kedah, Penang, Perak. Central: Kuala Lumpur, Selangor, Negeri Sembilan, Melaka, Johor. East: Pahang, Terengganu, Kelantan) plus "Peninsular Malaysia" for bitumen and pipes. |
| Schema | `date,item,unit,region,price`. 41,497 rows, 76 items, 2008-01 to 2026-10, no nulls, no duplicate date/item/region keys. |
| Not provided | Sample count, outlet count, seller count, specification text beyond the item code, revision vintage. |
| Cadence, revisions | Monthly. Latest 12 months may be revised. The file carries no vintage or "revised" flag, so a revision cannot be detected from the file alone. |
| Latest usable | 2026-10 (about 47 days after period end on the access date). The 10 Dec release had not added November at the time of the download. |
| Publisher caveat (binding) | Prices are compiled to measure the rate of change and must not be taken as the actual price at a given place or time. |
| Decision | **Eligible benchmark (single official average per region and month).** Not an observed-price range, not a retail price. |

Quality findings from the file:

- Missing months: `sand_mining` East has 93 of 226 months; `premix_bmr28` and `premix_bmr40` have no East series; `sewer_pipe_clay_jacking_225mm` has 52 missing months. Several pipe series stop in 2017.
- **Possible interpolation.** Some months move in constant-ratio steps, for example Central cement Jan to Mar 2026: 24.000, 24.048, 24.096 (each +0.2%), then 24.900. That pattern is consistent with interpolated or index-derived values, which the metadata does not document. This needs a DOSM clarification before any value is shown as an observed average.
- **Aggregates look unstable.** Central `crusher_run` moves from RM28.8 (Oct 2025) to RM65 (Jul 2026), and `granite_20mm` from about RM40 to RM55 over the same period, in steps of 5 to 12 RM. This could be genuine, a re-specification, or a change in collection. It is unexplained.
- Low-volatility series suitable for a first look (24 months to Oct 2026, no month-on-month move above 15%): `cement` (RM per 50 kg bag), `steel_ht_12mm` and `steel_ms_12mm` (RM per tonne), `sand_river` in Central and East (RM per tonne; North has one 15%+ move).
- "HT" and "MS" are read here as high-tensile and mild steel bars. The catalogue does not spell the abbreviations out, so this must be confirmed with DOSM before display.

Material-level snapshot (Central, Oct 2026) for orientation only, not for display: cement RM25.15 per 50 kg bag; steel_ht_12mm RM2,807.8 per tonne; sand_river RM82.93 per tonne.

### 3.2 Singapore, BCA via SingStat, construction material market prices, monthly (file opened)

| Field | Finding |
|---|---|
| Publisher, URL | Singapore Department of Statistics, source Building and Construction Authority. `https://data.gov.sg/datasets/d_29f7b431ad79f61f19a731a6a86b0247/view` |
| Version, access | Dataset last updated 2026-11-23, coverage 1999-01 to 2026-10. Accessed 2026-12-17. |
| Licence | Singapore Open Data Licence v1.0. Commercial and non-commercial use, copying, modification and redistribution allowed. **Conditions:** conspicuous attribution notice with a link to the licence; no suggestion of official endorsement; third-party rights are excluded; **the licensee indemnifies the Agency for third-party claims arising from its use.** The indemnity clause needs an Owner decision before any commercial use. |
| Series | Five national series, wide CSV (5 rows by 334 monthly columns): cement in bulk (OPC), steel reinforcement bars 16-32mm high tensile, granite 20mm aggregate, concreting sand, ready-mixed concrete. |
| Data type | Market price, delivered to site (BCA free-stats bulletin). Rebar prices reflect fixed-price supply contracts of one year or less. Ready-mixed concrete reflects contracts of mixed type for Grade 40 pump. |
| Units | **Not in the CSV.** The BCA bulletin states S$ per tonne (cement, steel) and S$ per m3 (ready-mixed concrete). Units for granite and concreting sand are taken from a secondary source (S$ per tonne) and are **not verified** against a BCA primary document. |
| Imputation | May to Jul 2020 are held at April 2020 values (stated in the dataset footnote and confirmed in the file). Treat as non-observed. |
| Preliminary values | BCA's bulletin marks the latest month preliminary. The CSV has no flag, and some later CSV values differ from the earlier preliminary figures (for example Jul 2026 cement 122.5 preliminary vs 121.9 in the CSV; ready-mixed concrete 143.0 vs 141.8). |
| Not provided | Sample size, supplier count, regional detail. |
| Decision | **Eligible national benchmark** (single market price per series and month), after units for granite and sand are verified and the Owner accepts the indemnity clause. Never city, retailer or range. |

### 3.3 UK DBT, Building Materials and Components Statistics (files opened)

| Field | Finding |
|---|---|
| Publisher, URL | Department for Business and Trade. Catalogue: `https://www.data.gov.uk/dataset/75ee36ed-21f7-4d7b-9e7c-f5bf4546145d/building-materials-and-components-statistics`. |
| Licence | UK Open Government Licence (catalogue). The OGL does not by itself cover third-party material embedded in a file. |
| Files inspected | Bulletin 618 tables, Oct 2026 (`.ods`, 32 sheets) and the Nov 2026 charts-and-tables workbook (published 11 Dec 2026). |
| What the files contain | Table 1a/1b: construction material price **indices**. Tables 2/3: ONS producer price **indices**. Remaining tables: physical volumes (bricks, blocks, sand and gravel tonnes, ready-mixed concrete m3, cement and slate) and trade values in GBP. **No GBP unit prices per tonne, bag or m3 anywhere in the two files.** |
| Third-party rights | Tables 1a and 1b state their source as "DBT/ONS/Building Cost Information Service (BCIS)". The BCIS component is not shown to be openly licensed. This confirms the register concern. |
| Decision | **Index-only / volume-only. Discovery only for Table 1 (BCIS rights unresolved).** Not usable for a monetary price. The ONS PPI tables may be reusable under OGL, but they are producer indices (see section 3.7). |

### 3.4 US procurement bid tabs (not evaluated at owner-file level in this pass)

No state DOT, city or county bid-tab source was opened and rights-checked in this package. Nothing is approved or recommended. Rules for the next pass:

- Use only the owner's own records (state DOT or agency), never an aggregator's compilation.
- Keep only line items that are material-only, with explicit unit, specification and bid date. Pay items that bundle labour, plant, excavation, delivery or installation are rejected.
- Never pool states, owners, specifications or units without a validated mapping.
- Record separately whether the owner's terms allow storage, derived statistics, commercial display and redistribution. Silence is not permission.
- Bid prices are contract rates, a separate `price_basis` from retail or contractor-outlet prices, and must never be combined with them.
- **Status: discovery-only, no-go until one owner source clears all of the above.**

### 3.5 USGS, construction sand and gravel (metadata only)

| Field | Finding |
|---|---|
| Source | USGS Data Series 140 (annual historical statistics) and Mineral Commodity Summaries 2026. |
| Terms | USGS states the Data Series 140 files are public domain. |
| Data type | National annual **unit value** in US$ per metric ton, estimated from producer survey values divided by quantity. Not a retail, delivered or local price. |
| Verified here | Page-level metadata and notes only. The `.xlsx` file was not opened, so the latest data year was not confirmed. |
| Decision | **Eligible only as a national annual producer benchmark for sand and gravel**, after the file is opened and its latest year confirmed. Not a range, not a retail price. |

### 3.6 Morocco "CITURBAREA" (not verified)

The dataset named in the work package could not be located under that name, so its publisher, licence, 929 rows and evidence-grade split (14 observed / 632 indicative / 283 estimated) are **not reproduced**. Different Moroccan price datasets exist (an academic Mendeley dataset for northern Morocco 2005-2020, and a data.gov.ma file for Rabat-Salé-Kénitra 2005-2022), but their licences and fields were not verified.
**Status: excluded until the exact source, version and licence are provided.** If it is later confirmed, only `observed` rows may feed observed-price output; `indicative` and `estimated` rows are excluded; no min/max unless the derivation and sample counts are published.

### 3.7 Other candidates

| Source | Finding | Decision |
|---|---|---|
| DOSM Building Materials Unit Price Index (`bci_materials_peninsular`) | CC BY 4.0 per catalogue. Monthly index, base Jan 2023 = 100, by material and region. | **Index-only context.** Never mixed into a monetary value. |
| DOSM Sabah and Sarawak civil materials (`bci_civil_sabah_sarawak`) | Same family and licence statement as 3.1, six regions (Kota Kinabalu, Sandakan, Tawau, Kuching, Sibu, Miri). Not opened. | **Candidate for a later expansion** after the same file inspection as 3.1. |
| Existing register: Statistics Canada IPPI, Eurostat (two), UK DBT index, UK ONS PPI, US BLS PPI, USGS MCS 2026 | All seven entries are `pending` in `data/live_cost_source_register.json`. They are producer or construction-cost indices. | **Unchanged and pending.** Indices cannot become retail prices without a separately licensed, stage-matched anchor. USCCDB stays discovery-only (per-row licence governs). |

## 4. Proposed data-model clarifications (recommendations, not activated)

Keep the current design (material + market + unit, with min/max/median/mean, observation count, seller count, date; Economy/Mid/Premium selected by specification before price analysis). Add or clarify these provenance fields:

| Field | Values / rule |
|---|---|
| `price_evidence_type` | `official_average_unit_price`, `market_price_series`, `observed_transaction`, `tender_or_bid_price`, `index`, `estimate` |
| `market_scope` | Exactly what the source covers, for example `region:Central (KL, Selangor, N. Sembilan, Melaka, Johor)` or `country:SG`. Never a city unless the source says so. |
| `material_specification` | Source's own specification text or code, never paraphrased up. |
| `price_basis` | `contractor_outlet`, `delivered_to_site_market`, `retail`, `wholesale`, `tender`, `producer`. Bases are never combined. |
| `tax_basis`, `delivery_basis`, `installation_included` | Explicit from the source or `unknown`. `unknown` blocks display. |
| `source_period`, `source_revision_status` | Period covered; `final`, `preliminary`, `revisable_12m`, `imputed`. |
| `seller_count`, `sample_count` | Only when the source publishes them; otherwise `null`. Never inferred from rows. |
| `evidence_grade` | Derived from the source type, not from price level. |
| `attribution`, `licence_ref`, `changes_made` | Required. CC BY 4.0 needs the change statement. |

Statistical rules:

1. **Never derive a low-high range from one average, index or point.**
2. An official average is shown as one benchmark value with its label and geography.
3. A range needs multiple comparable observations with the same specification, market, unit and price basis. Proposed minimum for any future observed-price source: at least 5 observations from at least 3 distinct sellers within one 31-day window, with an outlier rule (exclude values beyond 3 median absolute deviations from the median, report how many were excluded). Show counts and period.
4. Do not combine retail, contractor-outlet, bid, wholesale and producer prices.
5. No currency or unit conversion without a recorded FX date, rate and source, or a documented physical conversion.
6. If city-level evidence is absent, say so and show only the supported wider geography with a coverage label. Never infer local from national.
7. **Economy/Mid/Premium come from the specification first, never from sorting cheapest to dearest.** None of the verified sources publishes quality grades for the same material, so **no tier label may be shown on benchmark-only materials.**
8. Flag, do not display, any value the publisher marks imputed, held, preliminary-without-flag, or that follows a constant-ratio step pattern, until it is explained.

Freshness proposal for monthly sources: warn when the latest period ended more than 75 days ago; hide the value when it ended more than 135 days ago. At the access date, both Malaysia and Singapore are at about 47 days.

## 5. Source ranking

| Rank | Source | Use | Blocking items |
|---|---|---|---|
| 1 | DOSM Peninsular Malaysia | Regional official average benchmark (RM) | Possible interpolation, abbreviation confirmation, revision handling |
| 2 | BCA/SingStat | National market-price benchmark (S$) | Granite and sand units, indemnity clause, preliminary values unflagged |
| 3 | USGS DS140 | National annual producer unit value (US$/t) | File not opened |
| 4 | DOSM Sabah/Sarawak | Later expansion | Not opened |
| - | UK DBT | Index/volume context only | BCIS rights; no monetary prices |
| - | US bid tabs | Discovery | No owner source cleared |
| - | Morocco "CITURBAREA" | Excluded | Source not located |

## 6. Pilot recommendation

**Decision: CONDITIONAL GO for a benchmark-only pilot on DOSM Peninsular Malaysia. NO-GO for ranges, tiers, city-level and any second geography.**

| Item | Proposal |
|---|---|
| Geography level | One level: DOSM region (North, Central, East). Not a state, city or outlet. |
| Materials (3) | `cement` (RM per 50 kg bag), `steel_ht_12mm` (RM per tonne), `sand_river` (RM per tonne). |
| Excluded from the pilot | Aggregates, premix and bitumen (unexplained step changes), pipes and guardrail (not core), `sand_mining` (East gaps). |
| Canonical units | As published: RM per 50 kg bag; RM per tonne. No conversion in the pilot. |
| What is shown | One official regional average, period, source and attribution. No low-high, no tier, no "typical price" language. |
| Minimums | Source-published: nothing (the source gives no sample size). Display must say "sample size not published". At least 24 consecutive months of history for the series. |
| Freshness | Warn at 75 days, hide at 135 days after period end. Re-fetch monthly. |
| Revisions | Treat the latest 12 months as revisable. Store the retrieval date with each value and never present a stale retrieved value as current. |
| User caveat | "Official regional average of contractor purchase prices from Malaysia's Department of Statistics. It tracks price movement and is not a quote for a specific place or date." |
| Attribution | "Contains data from the Department of Statistics Malaysia (OpenDOSM), Civil Engineering Materials Prices: Peninsular Malaysia, licensed under CC BY 4.0. Values may have been reformatted for display." |

**Conditions before any real value is imported (all must hold):**

1. Written or published clarification from DOSM on the constant-ratio steps and on the "HT" and "MS" series definitions, or an Owner decision to exclude affected months.
2. A separate activation PR, scoped to these three series, with a source-register entry reviewed under the agreed Claude-reviews-ChatGPT flow.
3. Synthetic fixtures and negative tests passing (section 7).
4. The Owner's explicit GO recorded in #415 for this specific source.

**Singapore as a possible second pilot:** conditional on verifying granite and sand units against BCA primary documents and an Owner decision on the indemnity clause.

## 7. Proposed synthetic fixtures and negative tests (design only; not implemented here)

Positive: one valid DOSM-shaped record with a single benchmark value, region, unit, period, attribution and `changes_made`.

Negative cases that must fail closed:

1. A record with `price_evidence_type` = `index` or `official_average_unit_price` that also carries `min`/`max`.
2. A range built from fewer than 5 observations or fewer than 3 sellers.
3. Mixed `price_basis` values in one aggregate.
4. Mixed units or currencies without FX or conversion metadata.
5. A city-level `market_scope` on a regional source.
6. A tier label on a benchmark-only material.
7. A tier derived from price rank rather than specification.
8. Stale value beyond the 135-day limit; value in the 75 to 135-day warn band without a warning flag.
9. A value flagged `imputed`, `preliminary` without a flag, or `unknown` tax/delivery basis.
10. A source with a missing attribution, licence reference, or `changes_made` where CC BY applies.
11. An index value placed into a monetary field.
12. Seller or sample count present where the source did not publish one.

## 8. Risks and open questions

- DOSM's own caveat limits what may be claimed about any single value; wording must stay "average benchmark".
- Possible interpolated months could overstate precision. This is the main data-quality risk found.
- Most DOSM recent values are revisable; without a vintage flag, a refetch may change history silently.
- Singapore's indemnity clause is a legal exposure for commercial use.
- Source catalogues change. Every figure here is as of 2026-12-17 and must be re-read at activation.
- Not covered in this pass: US owner bid tabs, USGS file contents, DOSM Sabah/Sarawak, the Morocco dataset's real identity, ONS PPI rights.

## 9. Non-goals of this package

No live-price scraping, no automated ingestion, no new production approvals, no real observations or snapshots imported, no calculator, UI or article edits, no deployment, no change to the signed-rule mechanism, and no change to `data/live_cost_source_register.json`. No BLS activation.
