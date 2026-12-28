# Live Cost Engine source review

Last reviewed: 2026-12-23. This register distinguishes public product-price observations from permission to collect and reuse them in HomeProjectWise. A visible price is not, by itself, an approved data source.

## UK

### Toolstation — candidate only, permission pending
- Exact SKU: British Gypsum Gyproc Wallboard Tapered Edge, 2400 x 1200 x 12.5 mm, product code AM006.
- Public product page: https://www.toolstation.com/british-gypsum-gyproc-wallboard-tapered-edge/pAM006
- Observed page facts: £14.49 including VAT (£12.07 excluding VAT), in stock for delivery; supplier delivery is UK-wide with listed postcode exclusions.
- Terms page: https://www.toolstation.com/terms-of-business says the website/app show latest real-time prices, prices include VAT, and delivery is available to eligible UK addresses.
- Robots: https://www.toolstation.com/robots.txt disallows search query paths and several named crawler user agents; under the wildcard group, the direct /.../pAM006 product path is not disallowed.
- Decision: retain as a candidate only. The published sales terms and robots rules do not provide an explicit grant to automate commercial price collection or redistribute aggregated price observations. Obtain written permission or an appropriate data agreement before enabling it.
- Coverage note: the observed SKU is valid plasterboard evidence, but one SKU/one seller cannot establish a material price range. It does not establish coverage for cement, concrete mix, OSB or 2x4 lumber.
- Concrete candidate rejected: [Blue Circle Multi Purpose Concrete Mix 5kg](https://www.toolstation.com/blue-circle-multi-purpose-concrete-mix/p12528) is listed as 5 kg but its pack-contents field says 1 x 20 kg; current results show local collection rather than nationwide delivery. It remains a candidate pending SKU and delivery clarification. Toolstation's rapid-setting cement alternative is 10 kg and is marked unavailable for delivery, so it is not comparable to a standard 25 kg cement bag.

### B&Q / diy.com — excluded
- Public product listings show current plasterboard prices.
- Terms: https://www.diy.com/customer-support/terms-and-conditions restrict copying, distribution or other use of website material for commercial purposes except where expressly permitted.
- Decision: do not collect or reuse B&Q product-page material for this commercial price-comparison use without written permission.

### Screwfix — excluded
- Website terms: https://www.screwfix.com/help/websitetermsandconditions permit only personal/internal-business use without prior written consent and explicitly prohibit copying, crawling, deep-linking or commercial exploitation.
- Decision: do not collect or reuse product-page content for HomeProjectWise price comparisons without written permission.

### Wickes — excluded
- Website terms: https://www.wickes.co.uk/terms-of-use allow limited administrative extracts but prohibit commercial use or gain from the website or its content without prior written consent.
- Decision: do not use product-page prices for commercial aggregation without written permission.

### Travis Perkins — excluded
- Website terms: https://www.travisperkins.co.uk/content/conditions-of-website-use prohibit commercial use or gain from site content without prior written consent.
- Decision: do not use its product prices in HomeProjectWise without written permission.

### Materials Market — not national evidence
- Pricing explanation: https://materialsmarket.com/why-choose-us/pricing says prices are based on supplier decisions for a given product and location.
- Decision: this is a postcode/location-specific marketplace signal, not a national fixed-price retailer observation. Revisit only if the engine adds a location-scoped pricing model and the data-use terms are reviewed.

## United States

### ABC Supply API — no-cost but not permitted for price comparison
- API overview: https://apidocs.abcsupply.com/api-overview/
- Pricing endpoint terms: https://apidocs.abcsupply.com/price-items/ say using the API to offer price comparisons with competitive third-party services violates the API Terms of Use. Price responses are also tied to a ship-to account, branch, item and quantity.
- Decision: do not use the API for HomeProjectWise price comparisons, despite the no-cost API offer.

### BuilderExpress legacy concrete URL — product mismatch
- Current catalogue: https://builderexpress.com/collections/all-products focuses on decking, cladding, hardwood, composite and related materials; its product inventory shows multiple locations and freight fulfilment.
- Legacy candidate URL: https://builderexpress.com/products/80lb-concrete-mix
- Decision: the legacy concrete-mix URL could not be verified against the current catalogue. Keep as a historical candidate only, not a concrete price source.

### Other previously tested US sources
- The Yard: regional New Jersey facility and distance-based delivery; not accepted as national online price evidence.
- Paul B. Zimmerman: https://paulbhardware.com/terms-of-use restricts commercial use, resale or duplication of site information without prior written permission.
- Wilco/Farmstore: https://farmstore.com/privacy-policy says nearest-store inventory and pricing may be displayed; not accepted as national price evidence.

## Approval gate

A retailer enters the active seller/product registry only after all of these checks pass:
1. Exact product page and SKU match the material specification and unit.
2. Page price is current, unambiguous, in-stock and has a known VAT/tax basis.
3. Price is national/online or explicitly tied to a supported location; store-specific pricing is never labelled national.
4. Robots rules permit the exact page path for the collector's declared user agent.
5. Terms or written permission allow the proposed automated collection and aggregated commercial display.
6. At least three independent sellers and six compatible offers exist before a price range is emitted.

Until then, URLs stay in the candidate registry or KV discovery candidates and never influence a price range.
