# Live Cost engine (US + GB phase one)

A request-time price-evidence engine: material + ZIP + specification in, a verified price range with its evidence out, or an honest "no price". Runs as a Cloudflare Worker behind the GitHub Pages site. No runtime dependencies.

**Status: US and GB scheduled national discovery is implemented behind the existing Worker. It uses two Tavily Basic Searches per six-hour scheduled tick, a shared hard cap of 250 searches/month (150 US / 100 GB), and keeps GB public API access disabled until live evidence and review gates pass. No paid search or scraping provider is enabled.** Synthetic mock offers remain explicitly labelled and are never presented as real observations. In mock mode every result is labelled `"mode":"mock","synthetic":true` and uses fictional sellers on `example.test`.

## How a price is produced

1. **Sources (primary): official feeds and partner APIs.** A daily Cron Trigger ingests each enabled catalogue feed, keeps only records for the five supported materials, and stores a small slice per source and material in Workers KV. Store-level prices come from a partner price API, looked up at request time for the stores found near the ZIP. Sources are listed in `config/sources.js`; **all ship disabled** until partner access, the field mapping, and the tax and delivery basis (sourced to the partner's own documentation) are filled in. An enabled source with any gap makes the Worker refuse to start (generic 500).
2. **Optional public-web discovery:** Tavily basic web search returns up to 20 results and page-level extracted content. The engine never treats search snippets as prices. It accepts only HTTPS product pages outside the known blocked-retailer list, with one unambiguous market-currency price, a matching product title/specification, and explicit in-stock availability. GB search-discovery offers require explicit VAT-inclusive evidence and a separate-delivery statement; direct Product/Offer item prices retain the configured separate-delivery basis; USD prices are treated as pre-sales-tax. This path is national-online only. A live refresh is requested on each search (`max_age_hours: 0`); free-plan live fetching is best-effort, and the engine does not fall back to stale snippets.
3. **Every offer must prove:** a seller whose URL host matches that seller; a product ID; an explicit currency; availability; comparable tax/delivery basis; a source timestamp or a still-valid `priceValidUntil`. For the Tavily public-search path, the timestamp is the fresh page-content observation returned after a live-refresh request; no search-result snippet or stale cached fallback is accepted. The response is still national, not ZIP-local.
4. **Then:** wrong product, wrong spec, wrong unit, implausible unit price and duplicates (same seller, product and store: freshest kept) are rejected with counted reasons.
5. **A range is shown only with at least 6 comparable offers from at least 3 distinct sellers** (outliers beyond 3 scaled MAD removed). Otherwise individual offers, or nothing. With a single retailer feed, the best possible result is individual offers; a range needs several retailers.

## Free public-web price search (Tavily)

The scheduled collector performs two Tavily Basic Searches per six-hour cron tick using Tavily's official **keyless** access mode (`X-Tavily-Access-Mode: keyless`). This requires no account, API key, card, or paid plan. Keyless access is free and rate-limited; if its fair-use limit is reached, the request stops rather than upgrading or billing. The collector reserves each search before calling the API and enforces a shared hard cap of **250 searches/month**, split into 150 US and 100 GB. A keyless HTTP 429 stops the current cron batch and honors the provider Retry-After header (10 minutes observed in live CI); if no usable hint is supplied, it falls back to a shared 24-hour backoff. Visitor price requests never call Tavily, so they cannot consume the discovery budget. The Worker does not read `TAVILY_API_KEY`; no Tavily secret is required or used.

The adapter requests up to 20 results, page-level `raw_content`, and `max_age_hours: 0` for a live refresh. It parses USD for US and GBP for GB from page-level content, and requires a supported-material quantity plus explicit stock availability. GB prices must explicitly include VAT and state that delivery is separate. Multiple prices, unknown tax/delivery basis, snippet-only results, unsupported markets, branch-specific/store-only prices and known restricted retailer domains are rejected. Seller names and source URLs remain internal and are not returned by the public API. Only derived price facts are passed to the existing normalization and six-offer/three-seller range gate.

**Source eligibility:** public-search results from domains not present in `config/verified-products.js` with both `termsReviewed` and `automatedUseAllowed` set to `true` are retained only as minimal URL/title/host discovery candidates in KV (`discovery-candidates:*`). They are not price offers and cannot affect a range until the seller is reviewed and explicitly added to the approved registry. Raw page text is not stored. The direct-page collector also rejects pages that reveal store/branch-specific pricing or ZIP-selected pricing, and JSON-LD offers carrying availableAtOrFrom or eligibleRegion are never labelled national. Paul B. Zimmerman is excluded because its [Terms of Use](https://paulbhardware.com/terms-of-use) prohibit commercial use, resale, or duplication of website information; B&Q is excluded because its [website terms](https://www.diy.com/customer-support/terms-and-conditions) prohibit commercial use of site material; Screwfix, Wickes and Travis Perkins are excluded because their website terms prohibit crawling or commercial reuse without prior written consent; The Yard is excluded from national ranges because its service and delivery are tied to its New Jersey facility and delivery distance; Wilco/Farmstore is excluded because its [privacy policy](https://farmstore.com/privacy-policy) says nearest-store inventory and pricing may be displayed. Toolstation has a verified UK plasterboard SKU and public price but remains a permission-pending candidate, not an approved seller. See [SOURCE-REVIEW.md](./SOURCE-REVIEW.md) for the source-by-source evidence.

No Tavily key or secret setup is required. Tavily's keyless live-fetch capacity is best-effort; if it cannot refresh a page, that result is omitted rather than silently treated as current. The publisher's rights and site-specific restrictions still apply; the integration does not bypass login, CAPTCHA, robots restrictions or access controls.

## Public market signal (available without retailer approval)\n\n`GET /api/market-signal?market=US|GB&material=...` retrieves official monthly producer-price index context (market defaults to US). US uses the free, unregistered BLS API v1 (25 requests/day) for Portland cement, ready-mix concrete (proxy, not bagged mix), gypsum products (drywall proxy), reconstituted wood products (broad OSB proxy, not OSB-only), and softwood dressed 2-inch lumber. GB uses the free, no-key ONS API for cement, plaster products (plasterboard proxy), sawn/planed wood (framing-lumber proxy), concrete products (broad proxy, not bagged mix), and imported wood-based panels (broad proxy, not OSB-only). Market-signal responses are cached in KV for 24 hours to protect these free public API quotas. ONS-supplied provisional footnotes are preserved without inferring provisional status from recency; ONS says the latest 12 months may be revised and notes that its accredited official-statistics status is suspended pending a compliance review. These are **index points, not retail dollar prices**: they are never converted into unit prices and never enter the retail range calculation. Each proxy is labelled and disclosed; unsupported materials return `signal_unavailable` rather than an invented index.\n\n## ZIP and location (honest semantics)

- `scope=national` (default): national online/catalogue prices. The response says so: `marketScope: "national_online"`, `locationApplied: false`, with a disclosure that prices are **not** specific to the ZIP.
- `scope=local&radius_mi=25`: requires a **store locator** (ZIP to stores within the radius) and **store-level offers**. Only offers from those stores are used; national offers are rejected as `scope_mismatch`. If there is no locator, it fails, or no store is in range, the result is `status: "local_unavailable"` with **no price**: it never silently falls back to national. A ready locator (`src/location.js`) turns a ZIP-centroid table (e.g. the public-domain US Census ZCTA gazetteer) and a partner store directory into stores by distance; neither dataset is shipped yet.
- Retailer catalogue feeds are national, so they are never offered as local prices.

## API

```
GET /api/price?material=portland-cement&zip=94101[&scope=local&radius_mi=25][&pack_lb=94]
GET /api/market-signal?material=portland-cement\nGET /api/health
```

Materials: US `portland-cement` and `concrete-mix` (per lb), `drywall-sheet` and `osb-sheet` (per sq ft, `thickness`), `lumber-2x4` (per linear ft, `length_ft`). GB metric discovery additionally maps type-unspecified general-purpose cement and 25kg general concrete mix (kg; Postcrete is kept separate), 12.5mm tapered-edge plasterboard and OSB3 (m² with exact thickness/grade), and C16 95x47mm timber (metres with exact `length_m`). GB remains disabled on the public price endpoint until its live evidence gate passes. Status: `range`, `individual_offers`, `insufficient_evidence`, `local_unavailable`, `provider_error`, `rate_limited`, `invalid_request` (HTTP 400). Only origins in `ALLOWED_ORIGINS` are served.

## Run locally

```
cd workers/live-cost-engine
node cli.js drywall-sheet 94101 local      # synthetic local result (ZIPs starting 9 or 1 have synthetic stores)
node --test test/engine.test.js test/providers.test.js test/feeds.test.js test/worker.test.js test/secrets.test.js
```

Needs Node 20+. Local Worker: `npx wrangler dev` (mock mode without secrets).

## Adding a retailer or a market

- **Retailer:** fill its entry in `config/sources.js`: `mapping` (feed format and field names), `fixed` (currency, tax basis, delivery basis), `basisDocRef` (where the partner's documentation states them), and secrets. No engine change. Local store prices: a `local_price_api` source with `api` (base URL, path, store parameter, auth header, field paths).
- **Market:** an entry in `config/markets.js` (currency, postcode pattern, tax policy `exclude_tax` or `include_tax`); a test proves a VAT-inclusive GBP market works from config alone. GB discovery is running internally but its public endpoint remains disabled. CA, FR, DE, IT, ES and NL remain queued for later phases and require market-specific source, tax, delivery and unit review.

## Secrets (names only, never values, never in Git)

`HOMEDEPOT_FEED_URL`, `HOMEDEPOT_FEED_AUTH`, `LOWES_FEED_URL`, `LOWES_FEED_AUTH`, `LOWES_API_KEY`, `WALMART_FEED_URL`, `WALMART_FEED_AUTH`, `BRAVE_API_KEY` (legacy optional discovery). Set configured feed credentials with `npx wrangler secret put NAME`. No Tavily key is required. A test fails the build on credential-looking strings or `.env` files in this folder. Errors are redacted of secret values.

## Costs and limits (checked 2026-12-17; re-read before launch)

- **Feeds/APIs:** affiliate and developer programmes are free to join for approved partners per the retailers' pages, but approval, terms and usage limits are the retailers' to set. Nothing was applied for or verified with them.
- **Cloudflare:** Workers free plan limits and KV free-tier limits apply (check current pricing). The daily ingestion job loads a feed into memory (40 MB cap): a full catalogue feed of hundreds of thousands of products may exceed Worker memory, in which case use a partner-filtered category feed or run ingestion outside the Worker and write to KV.
- **Tavily search:** 1,000 free Basic Search credits/month without a card; the engine makes two scheduled search calls per six-hour tick (up to about 240/month) and stores no Tavily page content. Verify current provider limits before launch.
- The in-Worker rate limit (20 requests/minute/IP) is per isolate and best-effort; add a Cloudflare rate-limiting rule.

## Page discovery guardrails

All merchants in `config/merchants.js` ship disabled. robots.txt check on 2026-12-17: Home Depot, Menards and Ace disallow search pages; Lowe's returned 403 (treated as blocked). Terms of use were not reviewed for any of them. The fetcher never retries, never spoofs headers, never uses proxies and never tries to get past a login, CAPTCHA, bot check or rate limit.

## Deployment and owner actions

The active direct-page registry currently has **zero approved retailer products**. Every stored price observation carries a source-registry version; after deployment, records collected under the previous unreviewed source list are hidden until fresh evidence is collected under the current registry version. The four historical US links are retained in `CANDIDATE_PRODUCTS` and seeded into the internal `source-review-candidates` KV record only: BuilderExpress's legacy URL does not match its current catalogue; The Yard is a New Jersey local-service retailer; Paul B. Zimmerman's terms prohibit commercial reuse/duplication without written permission; and Wilco/Farmstore displays nearest-store inventory and pricing. A fifth candidate is Toolstation's UK 12.5 mm plasterboard SKU, pending permission for commercial automated data use. No retailer is approved yet. The live Tavily smoke test proves public search returns page content, but all newly discovered sellers remain candidates until terms, robots, product identity and national-price scope are reviewed. ONS indexes are separate market-trend context. Therefore the engine must return `insufficient_evidence` rather than a range for both US and GB until enough approved retailers are added. The code change does not itself deploy the Worker. The live schedule and public API must be verified after merge/deploy.

1. No Tavily account, API key, or payment card is required: scheduled discovery uses the free keyless Search endpoint. Retailer feeds remain optional and are not a prerequisite for national public-web discovery.
2. Create the Cloudflare Worker and KV namespace `OFFERS`, set the secrets, deploy.
3. Provide a store directory per retailer and a ZIP-centroid table to enable `scope=local`.
4. Add a Cloudflare rate-limiting rule.
5. Wire the site to the endpoint (no site file was changed here).

## Proven and not proven

**Proven (synthetic contract fixtures, 50 tests):** parsing and per-unit maths; spec, unit and product matching (including a regression where "1/2 in. x 4 ft." drywall matched the 2x4 pattern); tax, delivery, availability, seller-host, product-ID and freshness proof; duplicates; scope separation; ZIP-driven store selection; `local_unavailable` instead of fake local prices; feed parsing and ingestion, outage and stale-feed handling; config-driven API lookups and status handling; source validation; scheduled ingestion through the Worker; CORS, rate limit, misconfiguration, secret absence and redaction.

**Not proven:** live Tavily extraction quality against real product pages until the Worker secret is configured and a real smoke test is run; any real retailer feed or API (the field names in the tests are ours, not any retailer's schema), real catalogue coverage of the five materials, real store directories or ZIP data, JSON-LD coverage on real pages, KV behaviour and memory limits on Cloudflare, deployment.
