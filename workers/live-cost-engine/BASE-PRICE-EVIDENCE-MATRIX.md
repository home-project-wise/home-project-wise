# Base-price evidence matrix

Last reviewed: 2026-12-31

Purpose: decide which material/market combinations may enter `config/base-prices.js` for the separate `/api/estimate` path. A valid row needs an absolute dated price, a compatible material and unit, a matching official index series, and a defensible source basis. An index value or customs unit value is not an absolute base price.

## Current eligibility

| Market | Material | Absolute base price | Matching trend series | Decision |
|---|---|---|---|---|
| US | Portland cement | USGS 2025 national mill unit value; bulk/ex-mill, not bagged retail | BLS WPU1322 | **Enabled** — existing base row only |
| US | Concrete mix | None verified for the same bagged product and unit | BLS WPU1333 is ready-mix concrete, not bagged mix | Blocked: product mismatch |
| US | Drywall sheet | No finished-wallboard base price verified | BLS WPU137 is an industry-level gypsum-products proxy | Blocked: no compatible absolute base |
| US | OSB sheet | No compatible national 7/16-inch sheet base price verified | No accepted matching series in current registry | Blocked: no compatible absolute base |
| US | 2x4 framing lumber | No accepted absolute base price with the engine's grade/dimension/length basis | BLS WPU081106013 is a broad softwood dressed 2-inch lumber proxy | Blocked: no compatible absolute base |
| GB | Portland cement | No absolute national merchant/manufacturer base price verified | ONS EW6I cement domestic output index | Blocked: index only |
| GB | Concrete mix | No compatible bagged concrete-mix base price verified | ONS EW6K is a broad concrete-products proxy | Blocked: product mismatch |
| GB | Drywall sheet | No finished plasterboard-sheet base price verified | ONS EW6L is a plaster-products proxy | Blocked: no compatible absolute base |
| GB | OSB sheet | No OSB-specific absolute base price verified | ONS ERRF is imported veneer/wood-based panels proxy | Blocked: no compatible absolute base |
| GB | 2x4 framing lumber | No compatible C16 95×47 mm absolute base price verified | ONS G2ZT is a broad sawn/planed wood proxy | Blocked: no compatible absolute base |

## Evidence classes that must remain separate

1. **Direct retail observations:** identifiable product/SKU prices, exact unit/specification, geography, tax/delivery basis, source permission and observation date. The existing direct-price range gate remains at least six comparable offers from at least three sellers, with no seller contributing more than half of retained offers.
2. **Model-estimate base prices:** dated absolute values with a clear price basis and a matching trend series. The output is a reference estimate, not an observed quote.
3. **Official index signals:** trend context only. Index points must never be rendered as currency or inserted into the direct-price range.
4. **Customs import unit values:** border-value benchmarks per metric tonne. They exclude domestic distribution, VAT and retail margin; they are not retail base prices.

## Source notes

- USGS *Mineral Commodity Summaries 2026* is the source for the existing US cement base row. Its gypsum chapter reports crude/calcined gypsum and wallboard-industry statistics, not a finished drywall-sheet price. https://pubs.usgs.gov/periodicals/mcs2026/mcs2026.pdf
- BLS PPI series currently used by the engine are trend indices. In particular, WPU1333 is ready-mix concrete and must not be described as bagged concrete mix; WPU137 is a gypsum-products proxy; WPU081106013 is a broad softwood dressed 2-inch lumber series. https://www.bls.gov/ppi/
- ONS series used by the engine are producer/import index signals, not absolute prices. Their published definitions must remain visible as proxy caveats. https://www.ons.gov.uk/
- DBT's December 2025 Building Materials and Components publication contains selected construction-material statistics and price indices; those indices do not create absolute merchant prices. https://www.gov.uk/government/statistics/building-materials-and-components-statistics-december-2025
- HMRC/Eurostat trade unit values in `config/trade-values.js` remain customs benchmarks only, never inputs to `BASE_PRICES`.

## Admission checklist

Before adding a row to `BASE_PRICES`, record:
- publisher, exact source URL, publication date and reference period;
- material definition, grade/specification, pack/size and measurement unit;
- market/geography and whether the value is factory-gate, ex-mill, wholesale or retail;
- currency and tax/delivery basis;
- exact matching index series ID and why its scope tracks that base-price definition;
- any proxy, preliminary, estimated or revision caveat;
- tests proving stale, mismatched and missing data return `insufficient_evidence`.

Do not use a price merely because it is publicly visible. Do not use a price index, customs value or unrelated finished product as a substitute for a missing base price.
