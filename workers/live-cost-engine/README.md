# Live Cost engine (US vertical slice)

A request-time price-evidence engine: material + ZIP + specification in, a verified price range with its evidence out, or an honest "no price". Runs as a Cloudflare Worker behind the GitHub Pages site. No runtime dependencies.

**Status: a free public-web search provider is wired as an optional national price-discovery path; it becomes active when the server-side Tavily key is configured. Retailer feeds and local store-level coverage remain separate follow-on capabilities.** Synthetic mock offers remain explicitly labelled and are never presented as real observations. In mock mode every result is labelled `"mode":"mock","synthetic":true` and uses fictional sellers on `example.test`.

## How a price is produced

1. **Sources (primary): official feeds and partner APIs.** A daily Cron Trigger ingests each enabled catalogue feed, keeps only records for the five supported materials, and stores a small slice per source and material in Workers KV. Store-level prices come from a partner price API, looked up at request time for the stores found near the ZIP. Sources are listed in `config/sources.js`; **all ship disabled** until partner access, the field mapping, and the tax and delivery basis (sourced to the partner's own documentation) are filled in. An enabled source with any gap makes the Worker refuse to start (generic 500).
2. **Optional public-web discovery:** Tavily basic web search returns up to 20 results and page-level extracted content. The engine never treats search snippets as prices. It accepts only HTTPS product pages outside the known blocked-retailer list, with one explicitly labelled USD price, a matching product title/quantity, and explicit in-stock availability. This path is national-online only. A live refresh is requested on each search (`max_age_hours: 0`); free-plan live fetching is best-effort, and the engine does not fall back to stale snippets.
3. **Every offer must prove:** a seller whose URL host matches that seller; a product ID; an explicit currency; availability; comparable tax/delivery basis; a source timestamp or a still-valid `priceValidUntil`. For the Tavily public-search path, the timestamp is the fresh page-content observation returned after a live-refresh request; no search-result snippet or stale cached fallback is accepted. The response is still national, not ZIP-local.
4. **Then:** wrong product, wrong spec, wrong unit, implausible unit price and duplicates (same seller, product and store: freshest kept) are rejected with counted reasons.
5. **A range is shown only with at least 6 comparable offers from at least 3 distinct sellers** (outliers beyond 3 scaled MAD removed). Otherwise individual offers, or nothing. With a single retailer feed, the best possible result is individual offers; a range needs several retailers.

## Free public-web price search (Tavily)

When `TAVILY_API_KEY` is set as a Cloudflare Worker secret, each national price request performs one Tavily Basic Search. The free Researcher plan currently includes **1,000 API credits each month, requires no credit card, and permits use in commercial/customer-facing applications**. A Basic Search costs one credit, so a budget of 250 searches/month uses about one quarter of the monthly allowance. Credits reset on the first day of each month; requests stop when the free allowance is exhausted unless pay-as-you-go is explicitly enabled.

The adapter requests up to 20 results, page-level `raw_content`, and `max_age_hours: 0` for a live refresh. It parses only an explicitly labelled USD price from that page content, and requires a supported-material quantity plus explicit stock availability. Multiple prices, unknown availability, snippet-only results, unsupported markets and known restricted retailer domains are rejected. Seller names and source URLs remain internal and are not returned by the public API. Only derived price facts are passed to the existing normalization and six-offer/three-seller range gate.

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

Materials: `portland-cement` and `concrete-mix` (per lb), `drywall-sheet` and `osb-sheet` (per sq ft, `thickness`), `lumber-2x4` (per linear ft, `length_ft`). Status: `range`, `individual_offers`, `insufficient_evidence`, `local_unavailable`, `provider_error`, `rate_limited`, `invalid_request` (HTTP 400). Only origins in `ALLOWED_ORIGINS` are served.

## Run locally

```
cd workers/live-cost-engine
node cli.js drywall-sheet 94101 local      # synthetic local result (ZIPs starting 9 or 1 have synthetic stores)
node --test test/engine.test.js test/providers.test.js test/feeds.test.js test/worker.test.js test/secrets.test.js
```

Needs Node 20+. Local Worker: `npx wrangler dev` (mock mode without secrets).

## Adding a retailer or a market

- **Retailer:** fill its entry in `config/sources.js`: `mapping` (feed format and field names), `fixed` (currency, tax basis, delivery basis), `basisDocRef` (where the partner's documentation states them), and secrets. No engine change. Local store prices: a `local_price_api` source with `api` (base URL, path, store parameter, auth header, field paths).
- **Market:** an entry in `config/markets.js` (currency, postcode pattern, tax policy `exclude_tax` or `include_tax`); a test proves a VAT-inclusive GBP market works from config alone. UK, CA, FR, DE, IT, ES and NL are **not enabled** and each needs sources and terms review.

## Secrets (names only, never values, never in Git)

`HOMEDEPOT_FEED_URL`, `HOMEDEPOT_FEED_AUTH`, `LOWES_FEED_URL`, `LOWES_FEED_AUTH`, `LOWES_API_KEY`, `WALMART_FEED_URL`, `WALMART_FEED_AUTH`, `BRAVE_API_KEY` (legacy optional discovery), `TAVILY_API_KEY` (free public-web search). Set with `npx wrangler secret put NAME`. A test fails the build on credential-looking strings or `.env` files in this folder. Errors are redacted of secret values.

## Costs and limits (checked 2026-12-17; re-read before launch)

- **Feeds/APIs:** affiliate and developer programmes are free to join for approved partners per the retailers' pages, but approval, terms and usage limits are the retailers' to set. Nothing was applied for or verified with them.
- **Cloudflare:** Workers free plan limits and KV free-tier limits apply (check current pricing). The daily ingestion job loads a feed into memory (40 MB cap): a full catalogue feed of hundreds of thousands of products may exceed Worker memory, in which case use a partner-filtered category feed or run ingestion outside the Worker and write to KV.
- **Tavily search:** 1,000 free Basic Search credits/month without a card; the engine makes one search call per national price request and stores no Tavily page content. Verify current provider limits before launch.
- The in-Worker rate limit (20 requests/minute/IP) is per isolate and best-effort; add a Cloudflare rate-limiting rule.

## Page discovery guardrails

All merchants in `config/merchants.js` ship disabled. robots.txt check on 2026-12-17: Home Depot, Menards and Ace disallow search pages; Lowe's returned 403 (treated as blocked). Terms of use were not reviewed for any of them. The fetcher never retries, never spoofs headers, never uses proxies and never tries to get past a login, CAPTCHA, bot check or rate limit.

## Owner actions needed (nothing was spent, applied for or deployed)

1. Create a free Tavily account, obtain its API key, and set the Worker secret `TAVILY_API_KEY`; no payment card is required for the free plan. Retailer feeds remain optional and are not a prerequisite for national public-web discovery.
2. Create the Cloudflare Worker and KV namespace `OFFERS`, set the secrets, deploy.
3. Provide a store directory per retailer and a ZIP-centroid table to enable `scope=local`.
4. Add a Cloudflare rate-limiting rule.
5. Wire the site to the endpoint (no site file was changed here).

## Proven and not proven

**Proven (synthetic contract fixtures, 50 tests):** parsing and per-unit maths; spec, unit and product matching (including a regression where "1/2 in. x 4 ft." drywall matched the 2x4 pattern); tax, delivery, availability, seller-host, product-ID and freshness proof; duplicates; scope separation; ZIP-driven store selection; `local_unavailable` instead of fake local prices; feed parsing and ingestion, outage and stale-feed handling; config-driven API lookups and status handling; source validation; scheduled ingestion through the Worker; CORS, rate limit, misconfiguration, secret absence and redaction.

**Not proven:** live Tavily extraction quality against real product pages until the Worker secret is configured and a real smoke test is run; any real retailer feed or API (the field names in the tests are ours, not any retailer's schema), real catalogue coverage of the five materials, real store directories or ZIP data, JSON-LD coverage on real pages, KV behaviour and memory limits on Cloudflare, deployment.


## US and UK discovery queue (21 December 2026)

The scheduled collector now keeps separate discovery evidence for the 63-row US snapshot and the 41-row UK snapshot. It searches five targets per scheduled run, completing the US queue before moving to GB/UK. UK discovery requests are country-filtered and ask for GBP prices including VAT.

**Discovery pages are not price observations.** They are retained internally in KV for later product/specification parsing. They do not create price records, count toward public ranges, or appear in visitor responses.

### Search budget

All Tavily search requests made by scheduled discovery and verified-price collection share one persisted UTC-calendar-month budget:

- Global ceiling: 250 requests.
- US allocation: 125.
- GB/UK allocation: 75.
- Canada allocation reserved for the later phase: 50.

Each attempted search consumes one credit, including failed requests and retries. The collector stops at the global or market allocation limit and resets the counter at the next UTC month. A market that reaches its allocation does not block another market's remaining allocation.

### Current verified-price scope

The scheduled verified-price collector now has nine US jobs and five GB/UK jobs. The UK national path is enabled only for five tightly specified products:

- General-purpose cement, 25kg bag.
- Standard plasterboard, 12.5mm, 2400×1200mm.
- OSB3, 18mm, 2440×1220mm.
- CLS timber, 75×50mm, 2.4m length.
- Knauf mineral-wool loft roll, 100mm, approximately 11.08m² pack.

UK offers are accepted only when the product page gives a GBP price explicitly including VAT, a current stock/collection signal, and evidence that delivery is charged separately. UK seller identity uses the registrable domain (for example, separate .co.uk merchants remain separate sellers). The five UK jobs use a valid representative postcode for national collection; that postcode is removed from the public response.

The 63 US and 41 UK snapshot rows remain discovery targets, not price observations. The US verified catalogue still covers only five material families/nine jobs; the remaining US targets and 36 remaining UK targets are not yet price-enabled. A range is still withheld until the evidence threshold is met (at least six comparable offers from three independent sellers, with no seller contributing more than half). Otherwise the API returns individual observations or insufficient evidence.

This release provides national online prices only. A valid ZIP/postcode is checked, but local store-level pricing and city-specific availability are not yet implemented; the response marks location as not applied. Public responses omit seller names, URLs, and internal discovery evidence.
