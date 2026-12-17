# Live Cost engine (US vertical slice)

A small request-time price-evidence engine: material + ZIP + specification in, a verified price range or an honest "not enough evidence" out. Runs as a Cloudflare Worker behind the GitHub Pages site. No runtime dependencies.

**Status: working code, mock mode only until the Owner actions below are done.** Nothing here returns a real price today. In mock mode every result is labelled `"mode":"mock","synthetic":true` and uses fictional sellers on `example.test`.

## What it does

1. Validates the request (`material`, `zip`, optional `thickness`, `pack_lb`, `length_ft`, `market` = `US`).
2. Asks providers for offers. Mock provider: synthetic fixtures. Live provider: a search API returns candidate URLs only, then each allowlisted merchant page is opened (robots.txt respected, fail-closed) and its schema.org JSON-LD `Offer` is parsed. **Search snippets are never prices.**
3. Normalises each offer to a per-unit price (lb, sq ft or linear ft) and rejects it with a counted reason if it is unverified, malformed, stale (>24 h), expired, unavailable, a different currency, tax- or delivery-inclusive, wrong product, wrong spec, an implausible unit price, or a duplicate.
4. Statistics: a **range is shown only with at least 5 comparable offers from at least 3 distinct sellers** (after removing outliers beyond 3 scaled MAD). With fewer, individual offers are shown and no range. With none, no price is shown.
5. Every result carries source links, retrieval time, rejection counts and disclosures.

Result `status`: `range`, `individual_offers`, `insufficient_evidence`, `provider_error`, `rate_limited`, `invalid_request` (HTTP 400).

## API

```
GET /api/price?material=portland-cement&zip=94101[&pack_lb=94]
GET /api/health
```

Materials: `portland-cement` (per lb), `concrete-mix` (per lb), `drywall-sheet` (per sq ft, `thickness` default 1/2), `osb-sheet` (per sq ft, default 7/16), `lumber-2x4` (per linear ft, optional `length_ft`).

From the site: `fetch('https://<worker-host>/api/price?material=drywall-sheet&zip=94101').then(r => r.json())`. Only origins in `ALLOWED_ORIGINS` are served.

## Run locally

```
cd workers/live-cost-engine
node cli.js drywall-sheet 94101                  # prints a synthetic result
node --test test/engine.test.js test/providers.test.js test/worker.test.js test/secrets.test.js
```

Needs Node 20 or newer. Local Worker: `npx wrangler dev` (mock mode without secrets).

## Adding a market

Markets are configuration (`config/markets.js`): currency, postcode pattern, tax policy (`exclude_tax` for US pre-tax prices, `include_tax` for VAT-inclusive prices), then enable merchants in `config/merchants.js`. The engine does not change. A test proves a GBP, VAT-inclusive market works from config alone. UK, CA, FR, DE, IT, ES and NL are **not enabled**: each still needs a source and terms review.

## Secrets and mode

- Names only, never values, never in Git (including private branches): `BRAVE_API_KEY`.
- Set with `npx wrangler secret put BRAVE_API_KEY`. `wrangler.toml` holds only `ALLOWED_ORIGINS` and `LIVE_MODE`.
- Live mode needs **both** `LIVE_MODE="true"` and the key. Otherwise the Worker stays in mock mode. A test fails the build if a credential-looking string or `.env` file appears in this folder.
- Errors are redacted of secret values before they leave the Worker.

## Cost and limits (checked 2026-12-17; re-read before enabling)

- **Search:** Brave Search API is $5 per 1,000 requests; third-party summaries disagree on the free allowance (a $5 monthly credit with a card on file versus 2,000 free queries), so read Brave's pricing page before relying on either. One search is made per price request, and at most 8 pages are opened per request.
- **Brave terms (updated 2026-09-01) prohibit storing or caching results** beyond transient use. This engine caches nothing. A cache or database of results would need a plan with storage rights.
- **Worker hosting:** Cloudflare's free plan has request and CPU limits; check the current page before launch.
- The in-Worker rate limit (20 requests/minute/IP) is per isolate and best-effort. Add a Cloudflare rate-limiting rule for real enforcement.

## Merchants: disabled until reviewed

All merchants in `config/merchants.js` ship `enabled: false`. A robots.txt check on 2026-12-17 found: Home Depot, Menards and Ace disallow search pages (product pages not disallowed); Lowe's returned 403 to a polite client, so it is treated as blocked. **Terms of use were not reviewed for any of them.** The fetcher never retries, never spoofs headers, never uses proxies and never tries to get past a login, CAPTCHA, bot check or rate limit: any such response ends that page with a recorded reason.

## Owner actions still needed (nothing was spent or deployed)

1. Decide the offer source for live data. Either review and enable specific merchants (terms of use, robots, written permission where required), or provide an official merchant feed or affiliate API; a feed is the cleaner route and would replace the page-fetch step.
2. If using Brave: create a key (a card and prepaid credit are involved) and run `wrangler secret put BRAVE_API_KEY`. This is a spend decision.
3. Create the Cloudflare Worker and deploy it; set `LIVE_MODE="true"` only after 1 and 2.
4. Add a Cloudflare rate-limiting rule.
5. Wire the site to call the Worker (no site files were changed here).

## What is proven and what is not

Proven by tests (synthetic fixtures): parsing, per-unit maths, spec and unit mismatch, duplicates, stale, expired and unavailable offers, currency, tax and delivery basis, malformed values, low sample counts, provider failure, rate limits, robots and blocking behaviour, CORS, secret absence and redaction, mock mode without secrets.
**Not proven:** any live merchant page parse, any live search call, JSON-LD coverage on real merchant pages, or deployment on Cloudflare.
