# Google Analytics 4 on HomeProjectWise: install, events, privacy and consent

Date: 2026-12-17. Lane: technical analytics install (design / technical). No article, calculator, title, metadata or source was edited.
Measurement ID: `G-TYJ3R1ZWNJ`. Google Tag Manager is **not** used.

## What was installed and where

| Piece | Purpose |
|---|---|
| `website/analytics.js` (new) | The only place that loads the Google tag, sets Consent Mode, and sends `affiliate_click`. |
| `scripts/rebuild_site_indexes.py` (`ensure_head_tags`) | Adds `<script src="analytics.js" defer>` to every page at build time, exactly like the existing `header.js` and GoatCounter tags. 404.html gets the absolute URL because GitHub Pages serves it from any depth. `footer.html` (fragment) and `google-site-verification.html` are skipped. The pass is idempotent. |
| `scripts/rebuild_site_indexes.py` (`write_search`) | Search page gets `<meta name="referrer" content="origin">` so typed search text does not leave through the Referer header. |
| `scripts/qa_ga4_analytics.py` (new) | Browser checks (see "Tests"). Not wired into any workflow yet (workflows are protected). |

Because the tag is added by the build, no article or calculator source file changed, new articles get it automatically, and the IndexNow step (which follows the git diff) is not triggered for 80+ articles.
GoatCounter is unchanged and keeps running next to GA4.

## Events

* `page_view` (automatic, enhanced measurement): once per page load.
* `scroll` (90 %) and outbound `click` (`outbound=true`): automatic. An Awin click therefore produces **two** events: the automatic outbound `click` and the custom `affiliate_click`. Use `affiliate_click` for affiliate reporting.
* `affiliate_click` (custom). A confirmed Awin link is one whose host is `awin1.com` or a subdomain, path `/cread.php`, `/awclick.php` or `/pclick.php`, a numeric `awinmid` and `awinaffid=3113845`. Internal links, other external links, look-alike hosts and other publishers are ignored. Same-link clicks within one second count once; middle click counts.

| Parameter | Example | Note |
|---|---|---|
| `link_url` | `https://www.awin1.com/cread.php?awinmid=126513` | only the merchant id is kept |
| `link_domain` | `www.awin1.com` | |
| `merchant_id` | `126513` | |
| `merchant_domain` | `www.example-shop.com` | host of the `ued` destination |
| `destination_url` | `https://www.example-shop.com/products/thing` | origin + path, no query, max 100 chars |
| `link_text` | `Buy now` | trimmed, max 80 chars |
| `page_location`, `page_path` | article URL | utm_* kept, everything else removed |

`clickref`, `ued` queries, e-mail-like values and tokens are never sent. GA4 limits parameter values to 100 characters.

## GA4 admin actions that need the property owner (not done by this PR)

1. Register event-scoped custom dimensions if they are missing from reports: `merchant_id`, `merchant_domain`, `destination_url`, `link_text`.
2. Optionally mark `affiliate_click` as a key event.
3. Enhanced measurement (observed with the real tag on this stream): page views, scrolls, outbound clicks and **site search** are on. Keep the first three. Turn **site search** off: the search page is deliberately not measured (below) and the term would be personal data.
4. Data retention: 14 months. Google signals and ad personalisation: off (the code also disables them). Data sharing settings: off. No User-ID.
5. Data redaction (stream settings): add the query keys `q`, `s`, `search`, `email`, `name` as defence in depth.

## Privacy and consent

**What changes for visitors.** GoatCounter is cookie-free. GA4 sets first-party cookies (`_ga`, `_ga_*`, up to about 2 years) when analytics storage is granted, and Google receives the visitor's IP address and page data.

**Current privacy page (`website/privacy.html`) says** the site does not set its own cookies, has no consent pop-up and uses GoatCounter only. **That becomes untrue as soon as this PR is deployed.** It must be updated first. This PR does not edit the page (legal text, owner decision). Proposed content: GA4 is used for aggregated audience statistics and affiliate-click counts; cookies `_ga` and `_ga_*`; data is processed by Google; retention 14 months; no advertising features, no Google signals; how to opt out (browser Global Privacy Control or Do Not Track are honoured, or Google's opt-out add-on); GoatCounter remains.

**Behaviour implemented (owner can change it):**
* Consent Mode v2. Ads storage, user data and personalisation: always denied. Analytics storage: **denied by default in the EEA, UK and Switzerland**, granted elsewhere. With no banner, denied-region visitors send only cookieless pings and no cookies are set.
* Nothing is loaded on localhost, CI or preview hosts, or when the browser sends Global Privacy Control or Do Not Track.
* The Google tag is fetched after the page has finished loading (`load`, then idle). Fetching it immediately delayed LCP by 0.35 to 0.43 s on a slow-4G phone profile because it competes with the page's own content; deferred, the cost is about 0.03 to 0.05 s. A visitor who leaves before the page finishes loading is not counted.
* Nothing is loaded on a URL with a sensitive query key (`q`, `email`, `name`, `token`, ...). The real Google tag always reports the real URL for its automatic events and ignores `page_location` overrides, which was verified with the real library, so not loading it is the only reliable protection. Consequence: search-results page views are not measured by GA4.
* Search page: referrer policy `origin`, so an article opened from search results does not receive the typed text as referrer.

**Decision for the owner (consent).**
* A: keep as implemented (no banner). Lowest effort; EEA/UK/CH data is limited to cookieless pings. Some legal readings still want consent before any Google request for these visitors.
* B: add a consent banner (design work, needs approval) and call `window.hpwAnalytics.consent(true|false)`.
* C: deny analytics storage for everyone until a banner exists (most conservative; weakest measurement).

## Tests (run before merge)

`python scripts/qa_ga4_analytics.py <built-site-dir>` (stub Google tag) and `... --real-gtag` (real library, every collection request intercepted, nothing reaches GA4). They cover: exactly one tag per page, one config, one `page_view` (URL and POST body), consent defaults, sensitive-URL skip, fragment removal, referrer policy, affiliate classification (own link, child element, middle click, double click, other publisher, look-alike hosts, internal links), a real article Awin link, Global Privacy Control and non-production hosts.

Not testable before merge: GA4 Realtime and DebugView (they need the deployed site and access to the property). Plan after deploy: open the live site on mobile and desktop, confirm `page_view` in Realtime, click the Awin link on a live article and confirm `affiliate_click`, check DebugView with the Google Analytics Debugger extension.
