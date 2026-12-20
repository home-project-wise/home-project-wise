# Live Cost W2(g): priority-market research and on-demand retrieval architecture

**Date:** 2026-12-17  
**Owner direction:** United States first; then United Kingdom and Canada; then the five currently configured EU markets (France, Germany, Italy, Spain and Netherlands). Expand to the rest of the EU and global markets only after this first group is working.  
**Status:** research and architecture proposal only. No source is approved, no real prices are imported, and no runtime, source register, UI, workflow or deployment is changed by this document.

## 1. Decision summary

The product should not be designed as a static price table that must be manually refreshed before a visitor can ask a question. The intended experience is **request-time price discovery**:

1. A visitor selects a country, enters a city/postcode, and specifies a material and its exact grade/size/packaging.
2. The service searches approved merchant/public endpoints for current offers in that market.
3. It opens the underlying product/price records, extracts structured fields, normalises units only where a documented conversion exists, and validates the offer.
4. It returns either (a) a comparable multi-seller range, (b) a clearly labelled set of individual offers, or (c) an honest insufficient-evidence response.
5. It records when the lookup occurred and links each displayed offer to its source.

A maintained benchmark layer remains useful for context and graceful fallback, but **must never masquerade as today's local retail price**. Official price indices, producer prices, public-works schedules, contractor bid prices and merchant shelf prices are different evidence classes and must not be pooled.

**Recommendation: HYBRID, REQUEST-TIME FIRST.** Build the query/retrieval contract and a small server-side proof of concept before approving any source ingestion. Keep the existing source register as a governance ledger, not as the user-facing price database.

## 2. Confirmed market order

| Priority | Market | Initial geography model | Currency |
|---|---|---|---|
| 1 | United States | City/postcode, then state; national benchmark only when explicitly labelled | USD |
| 2 | United Kingdom | Town/postcode; distinguish Great Britain and Northern Ireland where coverage differs | GBP |
| 3 | Canada | City/postcode, then province/territory; federal data is not a substitute for provincial coverage | CAD |
| 4 | France | City/postcode, then region | EUR |
| 5 | Germany | City/postcode, then Land | EUR |
| 6 | Italy | City/postcode, then region | EUR |
| 7 | Spain | City/postcode, then autonomous community | EUR |
| 8 | Netherlands | City/postcode, then province | EUR |

Do not silently fall back from city to national data. If only national evidence exists, label it national and explain that it is not a local quote. EU-wide datasets are not substitutes for country-specific prices.

## 3. What the source screen actually tells us

The existing register already contains Statistics Canada IPPI, Eurostat producer/construction indices, UK DBT/ONS indices, US BLS PPI and USGS producer benchmarks. All are pending. These are useful for trend context and validation, not direct retail price ranges. The register itself says acquisition is manual and prohibits automated fetch, scraping, price import or production use before review and a separate pilot decision. This proposal does not silently override those controls.

### 3.1 United States — first engineering target

- BLS PPI construction-material series and USGS mineral unit values are national producer-side evidence. They can describe producer-price movement or producer unit values, not the price a homeowner pays at a local store.
- State DOT and public-agency bid tabs can expose actual unit bid prices, but each pay item must be inspected. Many items combine materials with labour, plant, transport or installation; contract bid prices are not merchant retail prices. Keep them in a separate `public_tender_unit_rate` evidence class.
- Commercial bid-tab aggregators are discovery aids only. A compilation licence does not automatically grant rights to every underlying agency record or turn a bid rate into a retail price.
- For a homeowner-facing local price, the strongest likely path is direct, current retailer/manufacturer-distributor product offers with exact SKU/specification, pack size, location/availability and explicit permitted access/use. This is a research target, not yet an approved connector or data source.

Useful starting evidence:
- [BLS Producer Price Indexes](https://www.bls.gov/ppi/) — producer indices; not retail shelf prices.
- [USGS Mineral Commodity Summaries / data releases](https://www.usgs.gov/centers/national-minerals-information-center) — producer/mineral benchmarks; not delivered local retail.
- [FHWA material bid-price data discussion](https://highways.dot.gov/media/33246#page=159) — public agency bid-price records exist, but the source, item and geography must be checked individually.

### 3.2 Canada

- Statistics Canada's producer-price portal describes PPI as average price changes received or paid by Canadian producers; its Industrial Product Price Index is not a homeowner retail price.
- Building Construction Price Indexes are construction-price indices with geography down to provinces and census metropolitan areas, not a list of material unit prices.
- CanadaBuys provides federal tender notices, award notices and federal contract-history datasets. This is useful procurement discovery, but it does not establish a national or provincial merchant price feed. Extract a unit price only when the award/contract record actually publishes a separable material, quantity, unit and price.
- Provincial and municipal portals need a separate source-by-source pass; federal procurement does not represent provincial or local retail markets.

Useful starting evidence:
- [Statistics Canada Producer Price Indexes portal](https://www.statcan.gc.ca/en/subjects-start/prices_and_price_indexes/producer_price_indexes)
- [Statistics Canada Industrial Product Price Index, Table 18-10-0265-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810026501)
- [CanadaBuys procurement and contracting data](https://canadabuys.canada.ca/en/procurement-and-contracting-data)

### 3.3 United Kingdom

- DBT's Building Materials and Components Statistics is OGL-labelled and useful for official market context, but the inspected workbooks contain price indices, production/volume and trade values rather than a complete local GBP-per-unit merchant price feed. Table 1 has a BCIS attribution/third-party-rights issue; do not assume the OGL notice clears that component.
- ONS producer input-price series are indices, not retail offers.
- Current merchant product pages are therefore the likely source for local homeowner offers; verify VAT treatment, delivery, pack size, postcode availability and terms before extracting.

Useful starting evidence:
- [DBT Building Materials and Components Statistics](https://www.data.gov.uk/dataset/75ee36ed-21f7-4d7b-9e7c-f5bf4546145d/building-materials-and-components-statistics)
- [ONS producer price inflation](https://www.ons.gov.uk/economy/inflationandpriceindices)

### 3.4 France

- INSEE's construction cost/price publication is quarterly and publishes construction indices (including construction production cost, construction cost and maintenance/improvement price indices), not a city-level shelf-price table.
- Treat those series as macro/sector trend context only.
- The next research pass should look for national/regional public-works schedules and retailer product offers. Public-works schedules must be decomposed to material-only items; a composite work item is not a material price. Check INSEE and regional source licences/third-party terms before reuse.

Starting evidence: [INSEE construction cost and price indices](https://www.insee.fr/fr/statistiques/2015347).

### 3.5 Germany

- Destatis publishes construction price indices and producer-price information for selected building materials. These are useful for trend and producer-market context, but an index is not a EUR-per-pack retail offer.
- The next pass should inspect the exact Destatis product-level series and current official tables for materials such as timber, steel, cement, glass, insulation and coatings, recording whether each value is an index or a monetary producer price, its unit, geography, tax and delivery basis.
- Merchant product offers remain necessary for homeowner-facing local ranges.

Starting evidence: [Destatis construction prices and real-property prices](https://www.destatis.de/EN/Themes/Economy/Prices/Construction-Prices-And-Real-Property-Prices/_node.html) and [Eurostat German construction-price metadata](https://ec.europa.eu/eurostat/cache/metadata/en/sts_cons_pri_esms_de.htm).

### 3.6 Italy

- Italy has a promising official discovery route: the Ministry of Infrastructure and Transport's regional public-works price lists (Prezzari regionali), published by regional public-contract observatories and freely consultable.
- These schedules are designed for public procurement cost estimation. They can include materials, labour, equipment, transport and complete work items. Only explicitly separable material supply lines can be candidates for a material-price benchmark; composite installation/work rates must be excluded.
- Regional schedules are not automatically a retail price feed. Inspect each region's file format, item definitions, VAT, delivery, validity period and reuse terms.

Starting evidence:
- [Italian Ministry regional price lists portal](https://www.serviziocontrattipubblici.it/it/consultazione/prezzari-regionali/)
- [Example: Emilia-Romagna 2026 regional price list](https://territorio.regione.emilia-romagna.it/osservatorio/elenco_regionale_prezzi)

### 3.7 Spain

- Spain's INE material-price dataset publishes material price indices used in public-contract price-revision formulae. Its metadata describes underlying sale prices excluding VAT, but the published output is an index series, not a local retail price list.
- Regional public-works price schedules and current merchant offers should be investigated as separate evidence classes. Verify whether schedule lines are materials-only or composite work rates, and check the legal notice before commercial reuse.

Starting evidence:
- [Spain INE material and energy price indices dataset catalogue](https://datos.gob.es/es/catalogo/ea0042823-indices-de-precios-de-materiales-y-energia-e-indices-nacionales-de-la-mano-de-obra)
- [INE results for material-price indices](https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736154972&idp=1254735576757)

### 3.8 Netherlands

- CBS publishes construction and civil-engineering input price indices. The reviewed civil-engineering series is a weighted index of labour, materials and equipment, so it cannot be used as a material-only unit price.
- Research exact CBS producer/material series and Dutch public-works schedules separately; do not use a composite input index as a shelf-price anchor.
- Merchant offers are required for city/postcode-level homeowner ranges.

Starting evidence:
- [CBS civil-engineering input price index](https://www.cbs.nl/en-gb/figures/detail/84538ENG)
- [CBS price statistics](https://www.cbs.nl/en-gb)

## 4. Proposed request-time architecture

### 4.1 User flow

1. **Resolve the market:** country + city/postcode; determine local currency, locale, VAT conventions and service area.
2. **Resolve the product:** canonical material family plus specification (e.g. cement type/strength/pack size; rebar grade/diameter; insulation material/thickness/R-value; paint type/volume/coverage).
3. **Search approved sources:** call only source adapters whose access and use conditions have been reviewed. Prefer official merchant APIs/feeds and documented public endpoints. A general search provider may discover URLs, but its snippets are leads, not publishable evidence.
4. **Open and extract:** fetch the actual offer/product page or structured product endpoint; capture SKU, merchant, price, currency, unit/pack, product spec, location/availability, VAT, delivery, timestamp and source URL.
5. **Validate and compare:** reject mismatched specs, expired/unavailable offers, ambiguous pack sizes, hidden mandatory delivery, mixed VAT bases, non-local stock and duplicate sellers/listings.
6. **Calculate:** derive a range only from a sufficient comparable sample; otherwise show individual offers or no range.
7. **Explain:** display source links, retrieval time, coverage, sample count and limitations. Keep user-entered price as the explicit override.

### 4.2 Service boundary

The public site is hosted as a static GitHub Pages website. It must not contain search/API secrets or call privileged data sources directly from browser code. Request-time retrieval therefore needs a small server-side service (for example a Cloudflare Worker or equivalent edge function) with:
- secret storage for provider credentials;
- country/source allowlists and per-provider adapters;
- request validation, rate limits, abuse protection and budget caps;
- short-lived cache keyed by market + product specification + source;
- structured logs with no unnecessary personal data;
- fail-closed behaviour when a source is unavailable or terms prohibit the intended use.

The browser should send only the material specification and coarse location needed for the query. Do not store visitor address or precise location in a persistent price history.

### 4.3 Search provider versus price source

A search API can find pages quickly, but it is not itself a licence to republish merchant content. Keep these roles separate:
- **Discovery provider:** returns candidate URLs and snippets; never the final evidence.
- **Source adapter:** reads an approved merchant/public endpoint and extracts fields permitted by its terms.
- **Evidence record:** stores only permitted facts, provenance and timestamps.
- **Presentation:** shows a price only if the evidence record passes validation.

Do not scrape sites that prohibit automated access, bypass CAPTCHAs/logins, evade rate limits, or use data from search snippets as if it were verified. Where no approved API/feed or permitted page access exists, return no live price and invite a manual user-entered price.

### 4.4 Cache and refresh

- Search on demand, but use a short TTL to avoid repeatedly hitting merchants for the same specification and postcode area. Initial experiment: 6–24 hours for a live offer cache, subject to source terms; never imply cached means live at this exact second.
- Each result retains `retrieved_at`, `source_published_at` (if available), `offer_valid_until` (if available), and `last_verified_at`.
- Scheduled maintenance can refresh source metadata, adapter health and benchmark datasets. It must not silently approve a new source or infer that a changed terms page grants reuse.
- A background bot may alert on changed terms, broken feeds, changed schema, stale data or expired approvals. Human review remains necessary for legal/meaning changes; routine data refresh should be automated only after the exact source and use are approved.

## 5. Evidence model and range rules

Every candidate observation must carry at least:

`country`, `region`, `city_or_postcode_area`, `material_id`, `specification`, `seller_id`, `seller_name`, `product_url`, `sku`, `price`, `currency`, `pack_quantity`, `canonical_unit`, `price_basis`, `tax_basis`, `delivery_basis`, `availability`, `retrieved_at`, `source_published_at`, `licence_or_terms_ref`, `evidence_type`.

Keep evidence classes distinct:
- `merchant_offer`: current seller offer for an identified product.
- `official_average_unit_price`: official published average; one benchmark value, never a low-high range by itself.
- `public_tender_unit_rate`: bid/award or public schedule rate; distinct from retail and requires material-only matching.
- `producer_unit_value`: producer-side unit value, not retail.
- `price_index`: relative movement only; never a monetary unit price.
- `estimate`: not an observed price; cannot enter observed ranges.

Proposed minimum to publish a local merchant range:
- at least 5 valid observations from at least 3 independent sellers;
- same market area, material specification, canonical unit and price basis;
- observations collected within one 31-day window;
- known tax and delivery treatment, or split into separate groups;
- remove duplicate listings and report any outlier handling;
- show median, low/high, sample count, seller count and observation window.

This is a conservative initial product rule, not a claim that five offers represent the entire market. If the threshold is not met, show the available offers individually or show “not enough comparable local prices to calculate a reliable range.” Never fill gaps with an index or a different country.

Economy/Mid/Premium are product/specification tiers defined before prices are analysed. They must not be inferred by sorting the cheapest and most expensive offers.

## 6. Fallback and freshness policy

| Situation | User-facing behaviour |
|---|---|
| Enough valid current local offers | Show local range, median, count, seller links and retrieval time |
| One to four valid offers | Show individual offers; no range |
| No local offers, but regional/national official average exists | Show it as a separately labelled benchmark, not a quote |
| Only a price index exists | Show trend context only if useful; never show it as a price |
| Only tender/public-works rates exist | Show separately labelled procurement benchmark only if material-only and comparable |
| All sources unavailable or rights unclear | Say no verified price is currently available; offer manual price entry |

Do not reuse a cached offer after its source-specific validity ends. If the source gives no validity date, apply a conservative TTL and visibly label the retrieval date. A stale official benchmark may remain historical context but must not be presented as current.

## 7. Delivery sequence — one consolidated engineering/research package

### W2(g)-1 — US proof of concept (first)

- Select one high-demand material family and one defined metro/postcode area for a technical proof of concept; choose the area from actual audience/search demand evidence rather than guessing.
- Identify at least two or three retailers with documented APIs/feeds or permitted product-page access and explicit commercial display conditions.
- Validate exact product matching, pack/unit normalisation, VAT/tax, delivery, stock and timestamp extraction.
- Use synthetic fixtures for duplicates, unit mismatch, stale offers, unavailable stock, hidden delivery, tax mismatch, seller identity and malformed prices.
- Demonstrate request-time retrieval and cache behaviour in a non-production environment. No public display or production ingestion until source terms and adapter review are complete.

### W2(g)-2 — UK and Canada

- UK: repeat for one metro area; separately assess DBT/ONS indices as trend context and resolve BCIS rights before any Table 1 use.
- Canada: select one metro area and province; assess Statistics Canada indices as context and CanadaBuys/provincial procurement as separate tender evidence. Do not infer retail from federal procurement.

### W2(g)-3 — five EU markets

- France: INSEE indices + national/regional public-works schedules + merchant offers.
- Germany: Destatis material producer-price series + merchant offers.
- Italy: regional Prezzari; parse only separable material lines.
- Spain: INE material indices + regional schedules + merchant offers.
- Netherlands: CBS indices + public-works schedules + merchant offers.

### W2(g)-4 — expansion

Only after the eight markets pass the same source, legal, technical and QA gates should the source catalogue expand to the rest of the EU and then other countries.

## 8. Required decisions for the implementation review

Claude should review this architecture once as a consolidated package and return:
1. Whether the request-time architecture fits the current static-site architecture and the smallest safe backend boundary.
2. A source-adapter interface and evidence schema proposal that can support all eight markets without country-specific hacks.
3. The best first US material + metro proof-of-concept choice, justified by available source access and audience evidence.
4. A technical risk list: CORS, secrets, terms, provider pricing, rate limits, product matching, cache, privacy, latency and failure modes.
5. A single implementation sequence and test matrix. Do not open fragmented PRs for each country.
6. Any source whose published terms do not clearly permit the intended fetch, caching, derived facts and commercial display must remain excluded until resolved.

## 9. Explicit non-goals

This document does not authorise:
- scraping or circumventing access controls;
- a general search result/snippet being treated as a verified price;
- merging merchant, wholesale, producer, public-tender and official-index values;
- currency conversion without a dated FX source and recorded rate;
- guessed delivery, tax, stock, seller count, sample count or product quality;
- real-price imports, production display, source-register activation, new credentials, new paid provider subscriptions, a backend deployment or workflow changes.

## 10. References checked on 2026-12-17

- Statistics Canada producer-price definitions and data links: https://www.statcan.gc.ca/en/subjects-start/prices_and_price_indexes/producer_price_indexes
- Statistics Canada IPPI monthly table: https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1810026501
- CanadaBuys federal procurement datasets: https://canadabuys.canada.ca/en/procurement-and-contracting-data
- UK DBT Building Materials and Components Statistics: https://www.data.gov.uk/dataset/75ee36ed-21f7-4d7b-9e7c-f5bf4546145d/building-materials-and-components-statistics
- INSEE construction cost and price indices: https://www.insee.fr/fr/statistiques/2015347
- Destatis construction price statistics: https://www.destatis.de/EN/Themes/Economy/Prices/Construction-Prices-And-Real-Property-Prices/_node.html
- Eurostat German construction-price metadata: https://ec.europa.eu/eurostat/cache/metadata/en/sts_cons_pri_esms_de.htm
- Italian Ministry regional public-works price lists: https://www.serviziocontrattipubblici.it/it/consultazione/prezzari-regionali/
- Emilia-Romagna 2026 price list example: https://territorio.regione.emilia-romagna.it/osservatorio/elenco_regionale_prezzi
- Spain INE material and energy price-index catalogue: https://datos.gob.es/es/catalogo/ea0042823-indices-de-precios-de-materiales-y-energia-e-indices-nacionales-de-la-mano-de-obra
- Spain INE material-price index results: https://www.ine.es/dyngs/INEbase/operacion.htm?c=Estadistica_C&cid=1254736154972&idp=1254735576757
- Netherlands CBS civil-engineering input price index: https://www.cbs.nl/en-gb/figures/detail/84538ENG
- FHWA discussion of public agency bid-price records: https://highways.dot.gov/media/33246#page=159
