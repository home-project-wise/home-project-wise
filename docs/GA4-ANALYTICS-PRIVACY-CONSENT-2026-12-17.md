# Google Analytics 4 on HomeProjectWise: install, events, privacy and consent

Date: 2026-12-18. Measurement ID: `G-TYJ3R1ZWNJ`. Google Tag Manager is not used.

## Installation

- `website/analytics.js` is the only file that initializes GA4 and emits `affiliate_click`.
- `scripts/rebuild_site_indexes.py` adds the deferred first-party loader to published HTML pages during the build. New articles receive it automatically; the source articles and calculators are not individually edited.
- GoatCounter remains unchanged and operates independently.
- The search-results page uses `referrer=origin`. GA4 is not initialized on URLs containing sensitive query keys.

## Consent behaviour — explicit opt-in everywhere

The previous regional default (analytics granted outside the EEA/UK/Switzerland) has been removed.

- A first-time visitor sees a privacy-choice notice with equally prominent **Reject** and **Accept** buttons.
- Until the visitor accepts, the Google tag is not requested, no GA4 `dataLayer` is initialized, no Google Analytics event is sent, and no cookieless Consent Mode ping is sent.
- Reject is the default when no choice has been made. A rejection is saved in local storage and persists across pages and reloads. No Google Analytics tag is loaded.
- Accept is saved in local storage. Only then does the page initialize Consent Mode v2 and load the Google tag. Analytics storage is updated to granted; advertising storage, ad user data and ad personalisation remain denied.
- The privacy page includes a **Change analytics choice** control. A visitor can reopen the notice. If they withdraw a previously granted choice, the page sends a denied consent update, removes GA4 click listeners, clears first-party `_ga` cookies where accessible, and reloads so the tag is no longer initialized.
- Global Privacy Control and Do Not Track signals prevent GA4 from loading and suppress the notice.
- Consent is stored in browser local storage, not in a new consent cookie. Clearing site data resets the choice.
- This is a technical implementation, not a legal determination. The site owner should confirm the notice and policy wording against the jurisdictions and business practices that apply.

## Events

- `page_view`: automatic, once per page load after consent.
- `scroll` (90%) and outbound `click`: if enabled in Enhanced Measurement. An Awin click can therefore also produce the automatic outbound `click`; use the custom event below for affiliate reporting.
- `affiliate_click`: emitted once for a confirmed Awin tracking link with host `awin1.com` (or subdomain), path `/cread.php`, `/awclick.php` or `/pclick.php`, numeric `awinmid`, and publisher id `awinaffid=3113845`. Other publishers, look-alike hosts, ordinary external links and internal links are ignored. Same-link rapid double clicks are de-duplicated; middle clicks are recognised.

Custom event parameters: `link_url` (Awin host/path plus merchant id only), `link_domain`, `merchant_id`, `merchant_domain`, `destination_url` (origin + path only), `link_text`, `page_location` and `page_path`. Awin click-reference tokens and destination query strings are not sent. Sensitive URL parameters and fragments are not included in the custom page URL.

**A click is not a sale.** Do not mark `affiliate_click` as a key event until the owner decides otherwise. Confirmed sales and commission remain measured in Awin.

## GA4 property-owner setup still required

These are account-level settings; a repository change cannot perform them:

1. Register event-scoped custom dimensions for `merchant_id`, `merchant_domain`, `destination_url` and `link_text`.
2. Keep site-search measurement disabled. Search terms can contain personal information, and search-result URLs are intentionally excluded from GA4.
3. Keep Google Signals and advertising personalisation off; do not configure User-ID.
4. Set data retention to 14 months if that is the owner's chosen retention period; confirm the actual setting in the GA4 property.
5. Add query-key redaction for `q`, `s`, `search`, `email` and `name` as defence in depth.
6. Keep the automatic page-view, scroll and outbound-click settings as intended, and avoid a second page_view configuration.

## Performance and verification

The original immediate-load version delayed LCP by roughly 0.35–0.43 seconds in the reported Slow-4G mobile test. The accepted-consent path continues to defer the Google tag until after page load/idle. A visitor who leaves before the tag is loaded may not be counted.

The Playwright QA script must test both consent states:
- no stored choice: notice visible, no Google tag, no dataLayer and no collection request;
- Reject: choice persists across reloads and no Google request is made;
- Accept: GA4 initializes only after the click and sends one page_view;
- GPC/DNT, sensitive query strings and non-production hosts: no GA4 tag or hits;
- Awin classification, parameter scrubbing, no duplicate events, and real gtag.js with all collection requests intercepted.

After merge and deployment, the owner must verify the live site in GA4 Realtime and test one real Awin click. DebugView needs the browser's Google Analytics Debugger or a manual check. No live-site or Realtime result should be claimed from pre-deployment tests.
