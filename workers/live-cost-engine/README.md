# Live Cost engine (US vertical slice)

A request-time price-evidence engine: material + ZIP + specification in, a verified price range with its evidence out, or an honest "no price". Runs as a Cloudflare Worker behind the GitHub Pages site. No runtime dependencies.

**Status: retailer-price range ingestion remains unconfigured; the engine also exposes a live public BLS producer-price index signal as separate market context.** Synthetic mock offers remain explicitly labelled and are never presented as real observations. In mock mode every result is labelled `"mode":"mock","synthetic":true` and uses fictional sellers on `example.test`.

## How a price is produced

1. **Sources (primary): official feeds and partner APIs.** A daily Cron Trigger ingests each enabled catalogue feed, keeps only records for the five supported materials, and stores a small slice per source and material in Workers KV. Store-level prices come from a partner price API, looked up at request time for the stores found near the ZIP. Sources are listed in `config/sources.js`; **all ship disabled** until partner access, the field mapping, and the tax and delivery basis (sourced to the partner's own documentation) are filled in. An enabled source with any gap makes the Worker refuse to start (generic 500).
2. **Optional discovery:** search API for candidate URLs, then allowlisted merchant pages parsed for schema.org JSON-LD. National only, off by default, and such offers are normally rejected because page markup rarely states tax or delivery basis or a price timestamp.
3. **Every offer must prove:** a known seller whose URL host matches that seller; a product ID; an explicit currency; availability; **tax basis and delivery basis stated by the source (unknown is rejected, never assumed)**; a **source timestamp** (feed record time or partner API time) or a still-valid `priceValidUntil` (**the time we fetched a page proves nothing and is not accepted as freshness**); and a scope of `national_online` or a specific `store`.
4. **Then:** wrong product, wrong spec, wrong unit, implausible unit price and duplicates (same seller, product and store: freshest kept) are rejected with counted reasons.
5. **A range is shown only with at least 5 comparable offers from at least 3 distinct sellers** (outliers beyond 3 scaled MAD removed). Otherwise individual offers, or nothing. With a single retailer feed, the best possible result is individual offers; a range needs several retailers.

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

`HOMEDEPOT_FEED_URL`, `HOMEDEPOT_FEED_AUTH`, `LOWES_FEED_URL`, `LOWES_FEED_AUTH`, `LOWES_API_KEY`, `WALMART_FEED_URL`, `WALMART_FEED_AUTH`, `BRAVE_API_KEY` (optional discovery). Set with `npx wrangler secret put NAME`. A test fails the build on credential-looking strings or `.env` files in this folder. Errors are redacted of secret values.

## Costs and limits (checked 2026-12-17; re-read before launch)

- **Feeds/APIs:** affiliate and developer programmes are free to join for approved partners per the retailers' pages, but approval, terms and usage limits are the retailers' to set. Nothing was applied for or verified with them.
- **Cloudflare:** Workers free plan limits and KV free-tier limits apply (check current pricing). The daily ingestion job loads a feed into memory (40 MB cap): a full catalogue feed of hundreds of thousands of products may exceed Worker memory, in which case use a partner-filtered category feed or run ingestion outside the Worker and write to KV.
- **Optional Brave discovery:** about $5 per 1,000 requests; its terms (2026-09-01) prohibit storing or caching results; this engine caches nothing from it.
- The in-Worker rate limit (20 requests/minute/IP) is per isolate and best-effort; add a Cloudflare rate-limiting rule.

## Page discovery guardrails

All merchants in `config/merchants.js` ship disabled. robots.txt check on 2026-12-17: Home Depot, Menards and Ace disallow search pages; Lowe's returned 403 (treated as blocked). Terms of use were not reviewed for any of them. The fetcher never retries, never spoofs headers, never uses proxies and never tries to get past a login, CAPTCHA, bot check or rate limit.

## Owner actions needed (nothing was spent, applied for or deployed)

1. Apply to the retailer programmes (Home Depot affiliate/feed, Lowe's developer access, Walmart) and obtain documentation. Then fill `config/sources.js` per retailer. This is the real blocker for real prices.
2. Create the Cloudflare Worker and KV namespace `OFFERS`, set the secrets, deploy.
3. Provide a store directory per retailer and a ZIP-centroid table to enable `scope=local`.
4. Add a Cloudflare rate-limiting rule.
5. Wire the site to the endpoint (no site file was changed here).

## Proven and not proven

**Proven (synthetic contract fixtures, 50 tests):** parsing and per-unit maths; spec, unit and product matching (including a regression where "1/2 in. x 4 ft." drywall matched the 2x4 pattern); tax, delivery, availability, seller-host, product-ID and freshness proof; duplicates; scope separation; ZIP-driven store selection; `local_unavailable` instead of fake local prices; feed parsing and ingestion, outage and stale-feed handling; config-driven API lookups and status handling; source validation; scheduled ingestion through the Worker; CORS, rate limit, misconfiguration, secret absence and redaction.

**Not proven:** any real retailer feed or API (the field names in the tests are ours, not any retailer's schema), real catalogue coverage of the five materials, real store directories or ZIP data, JSON-LD coverage on real pages, KV behaviour and memory limits on Cloudflare, deployment.
