# Live Cost Intelligence — W2(a) official index source dossiers

**Prepared by:** ChatGPT — source research and data QA  
**Inspected:** 7 December 2026  
**Status:** Candidate source dossiers only. Every source remains `pending`; no source is approved, no price or index observation has been imported, and no production use is authorised.

## Executive result

The four market groups now have an explicit official-index source path in the pending register, but their readiness is not equal:

| Market | Candidate official index | Reuse terms reviewed | Scope fit | Current decision |
|---|---|---|---|---|
| United States | BLS Producer Price Indexes (PPI), including construction sand/gravel item 210120 and hydraulic cement item 2201 | BLS says published material is public domain except previously copyrighted photos/illustrations; cite BLS | Product/item-level producer indices; not retail prices. Exact series and anchor match still need confirmation. | **Pending; strongest initial pilot candidate** when paired with a separately dated, comparable anchor. |
| Canada | Statistics Canada IPPI, Table 18-10-0266-01 | Statistics Canada Open Licence permits commercial reuse, redistribution and sale of Statistics Canada-owned/licensed information with attribution | Monthly NAPCS product groups; producer-side, not retail. Exact construction-material product codes and base periods need checking. | **Pending; candidate index, no verified dated retail anchor yet.** |
| United Kingdom | DBT Construction Material Price Indices (CMPI); alternative ONS PPI input series | DBT publication says OGL v3 except third-party rights; DBT methodology identifies BCIS as supplier of Table 1. ONS states most content is OGL with exceptions. | DBT CMPI is weighted contractor input-cost trend; BCIS rights are unresolved. ONS PPI input index is broader manufacturer input cost, not merchant price. | **DBT blocked pending BCIS/DBT rights clarification; ONS alternative pending exact-series review.** |
| European Union (DE, FR, ES, IT, NL) | Eurostat industrial PPI monthly dataset `sts_inpp_m`; existing `sts_copi_q` candidate is construction output/cost, not material-only | Eurostat permits commercial reuse of Eurostat-owned statistics with attribution; third-party and non-EU data are excluded | `sts_inpp_m` is NACE activity-level industrial output PPI and may be too broad for individual building materials. `sts_copi_q` is not a material-only index. | **Pending; no material-specific EU index approved.** |

## 1. United States — BLS PPI

**Source:** [BLS Producer Price Indexes — October 2026 Detailed Report](https://www.bls.gov/ppi/detailed-report/ppi-detailed-report-october-2026.pdf)  
**Terms:** [BLS Copyright Information](https://www.bls.gov/opub/copyright-information.htm)  
**Publisher terms inspected:** 7 December 2026.

### What the source actually provides
The October 2026 PPI Detailed Report's construction materials tables identify:
- Item code **210120** — construction sand and gravel (run of pit/bank, washed, screened, etc.).
- Item code **2201** — hydraulic cement.
- Item code **2101** — broader construction sand, gravel and crushed stone grouping.

These are producer price indices, not retail or delivered-to-site prices. The item codes are not sufficient on their own: the exact series identifiers, index base, seasonality, geography and the match to the anchor must be recorded for every material.

### Reuse terms
BLS states that its published material is public domain, except previously copyrighted photographs and illustrations, and asks users to cite BLS. The BLS emblem and logo are registered trademarks and must not be reused as if the site were affiliated with BLS.

**Decision:** reuse of BLS statistical facts is permitted subject to attribution and accurate representation. Keep manual acquisition for this phase. No index observations imported.

### Pairing rule
A PPI is only the movement index. It cannot supply a shelf price by itself. A pilot requires a separate dated anchor with compatible product scope, unit, producer stage and geography. The existing USGS construction sand/gravel anchor is a national producer unit value, not a bagged or delivered local price; it must not be represented as one.

## 2. Canada — Statistics Canada IPPI

**Source:** [Industrial product price index, by product, monthly — Table 18-10-0266-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810026601)  
**Terms:** [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/terms-conditions/open-licence)  
**Publisher terms inspected:** 7 December 2026. Current table release: 19 November 2026.

### What the source actually provides
- Monthly national producer-price indices classified using **NAPCS Canada 2022 Version 1.0**.
- Most series use base period **202001=100**.
- New series introduced following the NAPCS migration may use **202407=100**.
- Series are producer-side, not retail prices.

The exact construction-material NAPCS rows, their unit/definition, base period and classification breaks must be inspected before use. A broad major product group cannot be substituted for a specific item merely because the names sound similar.

### Reuse terms
The Open Licence grants worldwide, royalty-free, non-exclusive rights to use, reproduce, publish, distribute, sell and sublicense Statistics Canada-owned/licensed information. It requires accurate reproduction, source attribution, no implied endorsement and no misrepresentation. Third-party intellectual-property rights remain with those third parties and are excluded.

Required attribution form: “Source: Statistics Canada, name of product, reference date. Reproduced and distributed on an ‘as is’ basis with the permission of Statistics Canada.” For adapted data, use the licence's adapted-product notice and state the adaptation.

**Decision:** commercial reuse is permitted for qualifying Statistics Canada-owned/licensed table data with attribution. Exact NAPCS product fit and a separate dated Canadian price anchor remain unresolved. No observations imported.

## 3. United Kingdom — DBT CMPI and ONS PPI alternative

### 3.1 DBT Construction Material Price Indices

**Source:** [Building materials and components: monthly statistics](https://www.gov.uk/government/collections/building-materials-and-components-monthly-statistics-2012)  
**Methodology:** [Material price indices methodology](https://www.gov.uk/government/publications/building-materials-and-components-methodology/building-materials-and-components-statistics-material-price-indices-methodology)  
**Terms:** [Open Government Licence v3](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)  
**Methodology published:** 24 January 2025; current collection updated 2 December 2026.

The DBT methodology says the CMPI measures a notional trend in contractor input costs, such as manufacturer factory-gate prices; it does not measure the current merchant prices paid on a specific project. Crucially, DBT says Table 1 indices are supplied by **BCIS**, and the underlying Resource Cost Indices / Price Adjustment Formulae Indices are produced and published by BCIS. The material inputs are mainly ONS PPIs plus additional BCIS series.

The methodology document itself is marked Crown copyright and OGL v3, but it explicitly says third-party material requires permission. Therefore, the OGL notice on the document does **not** prove that the BCIS-derived Table 1 values are licensed for commercial storage, display and redistribution.

**Decision:** keep DBT Table 1 intended use blocked. Ask DBT/BCIS for written confirmation covering commercial storage, display, adaptation and redistribution, or identify a separate clearly licensed series. Do not assume the government-hosted file makes third-party data open.

### 3.2 ONS Producer Price Index input series — alternative candidate

**Source:** [Producer price inflation time series (PPI)](https://www.ons.gov.uk/economy/inflationandpriceindices/datasets/producerpriceindexstatisticalbulletindataset/current)  
**Terms:** [ONS Terms and Conditions](https://www.ons.gov.uk/help/terms-conditions)  
**Current dataset release inspected:** 18 November 2026.

The ONS dataset contains input and output producer-price indices. Input PPI measures prices of materials and fuels purchased by UK manufacturers. The latest two months are provisional and the latest 12 months can be revised. The broad “all materials and fuels purchased” aggregate is not a building-material-only index and cannot be used as though it tracks retail paint, flooring, cement or timber.

ONS terms state that most website content is covered by OGL, but some content is exempt. The exact workbook/dataset notice and series definition must be checked before use. ONS fair-use policy also requires an identifying user agent and technical guidance if a bot/crawler is ever used; the present phase remains manual.

**Decision:** register as a pending alternative, not a replacement for DBT. Inspect the current workbook for a sufficiently specific material series, verify its dataset-specific notice, and match it to a dated UK anchor. No data imported.

## 4. European Union — Eurostat

### 4.1 Industrial producer price index

**Source:** [Eurostat Producer prices in industry, total — monthly data (`sts_inpp_m`)](https://ec.europa.eu/eurostat/databrowser/view/sts_inpp_m/default/table?lang=en)  
**Terms:** [Eurostat Copyright Notice and free re-use policy](https://ec.europa.eu/eurostat/help/copyright-notice)  
**Dataset snapshot inspected:** 5 December 2026; data through October 2026.

The dataset measures monthly transaction-price movements for industrial output on domestic and non-domestic markets. It is broken down by NACE Rev. 2 activities and Main Industrial Groupings. This is an industry producer index, not a retail price. A NACE activity may group many different products, so it may be too broad to move an anchor for a specific material. Each country/activity selection must be checked separately for Germany, France, Spain, Italy and the Netherlands.

### 4.2 Construction producer price/cost index

The existing `sts_copi_q` candidate concerns construction producer prices / construction costs. It must not be labelled or used as a material-only price index. Construction cost measures may include more than materials and may be affected by labour, plant and other inputs.

### Reuse terms
Eurostat authorises commercial and non-commercial reuse of Eurostat-owned statistical data, metadata and publications when the source is acknowledged and changes are stated. Third-party material is excluded. Commercial reuse is also restricted for data relating to countries outside the EU, EFTA and official acceding/candidate countries. For this project, limit any candidate to Eurostat-owned national series for EU Member States (DE, FR, ES, IT, NL).

**Decision:** reuse rights are broadly permissive for eligible EU-owned statistics, but the NACE-level scope is not yet sufficiently specific for individual construction materials. Keep pending. No observations imported.

## 5. Shared method and non-negotiable gates

The four groups must use the same anchored-index method only when the match is defensible:

`updated anchor = dated anchor × (current index ÷ anchor-period index)`

This formula does not make an unsuitable index suitable. Before a material can use it, the source dossier must establish:
1. Same product/material class and comparable quality/specification.
2. Same producer/transaction stage (do not move a retail anchor with a factory-gate index without a documented bridge).
3. Same unit and compatible tax/delivery basis.
4. Exact geography and currency; no FX fallback.
5. Index base period, reference month, revision/provisional flags and release date.
6. Dated anchor with commercial rights for storage, display and redistribution.
7. Clear public wording: an observed/anchored reference estimate, not a live quote or national shelf-price average.

If any gate fails, the market/material remains unsupported and the visitor's own price or quote remains the only usable value. Do not manufacture a low–high range from one anchor and an index. A range requires separately defensible bounds and a documented method.

## 6. Register changes made

Updated `data/live_cost_source_register.json` on this branch:
- Rechecked the BLS item codes and clarified producer-versus-retail limits.
- Updated Statistics Canada release/base-period notes and licence scope.
- Strengthened the UK DBT third-party BCIS rights block after reading the DBT methodology and OGL notice.
- Added `UK-ONS-PPI-MATERIALS-INPUTS` as a pending alternative.
- Added `EUROSTAT-INDUSTRIAL-PPI-MONTHLY` as a pending, scope-limited candidate.

All seven register entries remain `pending`. Both new entries have intended use set to `no`. The existing USGS anchor also remains pending. No prices, index values, retailer observations or market rules were added. No source was approved, no automated fetching was introduced, and no production code changed.

## 7. Outstanding research before a one-source pilot

- US: confirm exact BLS series IDs, seasonality/base and producer-stage compatibility with the selected dated anchor.
- Canada: identify exact NAPCS construction-material product rows and a separately licensed dated anchor.
- UK: either obtain DBT/BCIS rights confirmation or identify an ONS input series sufficiently specific to a chosen material; then find a compatible dated anchor.
- EU: test exact NACE activity coverage and comparability for DE, FR, ES, IT and NL; if no material-specific series exists, leave that market/material unsupported.
- Claude must independently review the source fit and terms. The owner approval rule remains in force for retailer/marketplace/scraped sources; no such source has been added here.
