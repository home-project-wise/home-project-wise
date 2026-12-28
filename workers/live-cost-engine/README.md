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

When `TAVILY_API_KEY` is set as a Cloudflare Worker secret, the scheduled collector performs two Tavily Basic Searches per six-hour cron tick (not on visitor requests). The collector reserves each search before calling the API and enforces a shared hard cap of **250 searches/month**, split into 150 US and 100 GB. Paid fallback is disabled. The provider's free-plan allowance and terms must be rechecked before launch; the Worker cap remains authoritative even if the provider allows more.

The adapter requests up to 20 results, page-level `raw_content`, and `max_age_hours: 0` for a live refresh. It parses USD for US and GBP for GB from page-level content, and requires a supported-material quantity plus explicit stock availability. GB prices must explicitly include VAT and state that delivery is separate. Multiple prices, unknown tax/delivery basis, snippet-only results, unsupported markets and known restricted retailer domains are rejected. Seller names and source URLs remain internal and are not returned by the public API. Only derived price facts are passed to the existing normalization and six-offer/three-seller range gate.

Set the key with `npx wrangler secret put TAVILY_API_KEY`. Never place it in Git or `wrangler.toml`. Tavily's free live-fetch capacity is best-effort; if it cannot refresh a page, that result is omitted rather than silently treated as current. The publisher's rights and site-specific restrictions still apply; the integration does not bypass login, CAPTCHA, robots restrictions or access controls.

## Public market signal (available without retailer approval)\n\n`GET /api/market-signal?material=...` retrieves the latest public BLS Producer Price Index series for Portland cement, gypsum products (industry-level drywall proxy), or softwood framing lumber. It returns monthly index observations and month/year percentage movement. This is a **producer-price index, not a retail dollar price**: it is not converted into a unit price and never enters the retail range calculation. OSB and other unmapped materials return `signal_unavailable` rather than an invented proxy. The endpoint uses the BLS public API without retailer credentials.\n\n## ZIP and location (honest semantics)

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

`HOMEDEPOT_FEED_URL`, `HOMEDEPOT_FEED_AUTH`, `LOWES_FEED_URL`, `LOWES_FEED_AUTH`, `LOWES_API_KEY`, `WALMART_FEED_URL`, `WALMART_FEED_AUTH`, `BRAVE_API_KEY` (legacy optional discovery), `TAVILY_API_KEY` (free public-web search). Set with `npx wrangler secret put NAME`. A test fails the build on credential-looking strings or `.env` files in this folder. Errors are redacted of secret values.

## Costs and limits (checked 2026-12-17; re-read before launch)

- **Feeds/APIs:** affiliate and developer programmes are free to join for approved partners per the retailers' pages, but approval, terms and usage limits are the retailers' to set. Nothing was applied for or verified with them.
- **Cloudflare:** Workers free plan limits and KV free-tier limits apply (check current pricing). The daily ingestion job loads a feed into memory (40 MB cap): a full catalogue feed of hundreds of thousands of products may exceed Worker memory, in which case use a partner-filtered category feed or run ingestion outside the Worker and write to KV.
- **Tavily search:** 1,000 free Basic Search credits/month without a card; the engine makes two scheduled search calls per six-hour tick (up to about 240/month) and stores no Tavily page content. Verify current provider limits before launch.
- The in-Worker rate limit (20 requests/minute/IP) is per isolate and best-effort; add a Cloudflare rate-limiting rule.

## Page discovery guardrails

All merchants in `config/merchants.js` ship disabled. robots.txt check on 2026-12-17: Home Depot, Menards and Ace disallow search pages; Lowe's returned 403 (treated as blocked). Terms of use were not reviewed for any of them. The fetcher never retries, never spoofs headers, never uses proxies and never tries to get past a login, CAPTCHA, bot check or rate limit.

## Deployment and owner actions

The code change does not itself deploy the Worker. The live schedule and public API must be verified after merge/deploy; GB must remain hidden until the Worker returns qualifying evidence.

1. Create a free Tavily account, obtain its API key, and set the Worker secret `TAVILY_API_KEY`; no payment card is required for the free plan. Retailer feeds remain optional and are not a prerequisite for national public-web discovery.
2. Create the Cloudflare Worker and KV namespace `OFFERS`, set the secrets, deploy.
3. Provide a store directory per retailer and a ZIP-centroid table to enable `scope=local`.
4. Add a Cloudflare rate-limiting rule.
5. Wire the site to the endpoint (no site file was changed here).

## Proven and not proven

**Proven (synthetic contract fixtures, 50 tests):** parsing and per-unit maths; spec, unit and product matching (including a regression where "1/2 in. x 4 ft." drywall matched the 2x4 pattern); tax, delivery, availability, seller-host, product-ID and freshness proof; duplicates; scope separation; ZIP-driven store selection; `local_unavailable` instead of fake local prices; feed parsing and ingestion, outage and stale-feed handling; config-driven API lookups and status handling; source validation; scheduled ingestion through the Worker; CORS, rate limit, misconfiguration, secret absence and redaction.

**Not proven:** live Tavily extraction quality against real product pages until the Worker secret is configured and a real smoke test is run; any real retailer feed or API (the field names in the tests are ours, not any retailer's schema), real catalogue coverage of the five materials, real store directories or ZIP data, JSON-LD coverage on real pages, KV behaviour and memory limits on Cloudflare, deployment.


## Public benchmark and estimate endpoints

- `GET /api/market-signal?market=US|GB&material=...` returns monthly official producer-price index context. These are index points, not absolute material prices. US uses the public BLS API; GB uses the ONS API. Proxy mappings are labelled and disclosed.
- `GET /api/estimate?market=US&material=portland-cement` returns a low-confidence national bulk cement reference estimate only when a documented USGS base value and the matching BLS series are both available, fresh and complete. It is not a bagged retail price.
- `GET /api/benchmark?market=GB|DE|FR|IT|ES|NL&material=...` returns a 2025 import customs unit value per metric tonne. This excludes domestic distribution, VAT and retail margin and is never included in a retail offer range. Concrete mix and framing-lumber customs classifications are broad proxies.
- The GB launch-material list is a target catalogue only; it is not evidence of price coverage.

Rebuild the static 2025 trade table from the official HMRC and Eurostat open APIs with `node scripts/build-trade-values.mjs 2025`. The generated table is committed so Worker requests do not call those APIs.


## Scheduled collection safety gates
- `COLLECTION_ENABLED` is the master switch for all scheduled verified-page collection and defaults to `false`.
- `DISCOVERY_ENABLED` is a separate opt-in for public-web search and defaults to `false`; it has no effect until the master collection gate is enabled.
- Both must be deliberately enabled for discovery-based collection. An undefined or false value prevents scheduled collection before any network request.
