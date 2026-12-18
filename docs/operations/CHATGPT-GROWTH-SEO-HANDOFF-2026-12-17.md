# HomeProjectWise growth and SEO research handoff — 2026-12-17

**Prepared by:** ChatGPT research partner  
**Destination:** Operations room handoff  
**Evidence window:** Google Search Console, 2026-11-17 through 2026-12-14 (28 days), compared with 2026-10-20 through 2026-11-16  
**Scope:** Research and recommendations only. No article copy, repository implementation, deployment, or publishing approval is implied.

## Executive verdict

HomeProjectWise has a meaningful early increase in organic discovery. The immediate opportunity is to improve how high-impression pages answer specific search intent and earn clicks, while preserving pages already being tested. Keep publishing useful, differentiated content while improving existing URLs in parallel. Do not treat impressions or AI-feature appearances as proof of revenue.

## 1. First-party Search Console results

| Metric | 2026-11-17 to 2026-12-14 | Previous 28 days |
|---|---:|---:|
| Total clicks | 62 | 5 |
| Total impressions | 10,244 | 1,250 |
| CTR | 0.61% | 0.40% |
| US clicks | 33 | — |
| US impressions | 5,689 | — |
| US CTR | 0.58% | — |
| US average position | 14.3 | — |

### Google generative-AI search appearance

GSC's `searchAppearance=generativeAi` scope recorded **40 clicks / 3,571 impressions**, versus **3 clicks / 268 impressions** in the preceding 28-day period. The US subset recorded **19 clicks / 1,988 impressions**.

Interpretation: this is a promising and rapidly growing discovery source, but do not describe all these clicks as AI Overviews alone. The GSC generative-AI scope includes AI Overviews, AI Mode and other generative-AI search features. This is not a measurement of ChatGPT/Gemini referrals.

AI-feature page results:
- Smart Devices Keep Going Offline: 8 clicks / 318 impressions
- Large Wall Art: 6 / 332
- Drywall Patch: 6 / 399
- Smart Plug Guide: 4 / 654
- Small Appliance Storage: 3 / 92
- Matter Device Sharing: 2 / 309
- Security Updates: 0 / 107
- Smart Plug vs Power Strip: 0 / 53

Overall winners worth studying (correlation, not proven cause):
- Large Wall Art: 6 / 537 overall clicks/impressions; CTR 1.12%; average position 6.6
- Drywall Patch: 6 / 601; CTR 1.00%; average position 11.3
- Smart Devices Offline: 12 / 1,687; CTR 0.71%; average position 8.7

Patterns to inspect and reuse only where appropriate: direct early answers, concrete steps and decision tables, original diagrams, sourced facts, explicit limitations, and useful next steps/internal links. These are hypotheses from content review, not proven ranking factors.

## 2. Existing-page opportunities and guardrails

### A. Security-update article — improve existing URL, no new article

The changed page targets smart speakers in its title/OG title, but the H1, BlogPosting headline and breadcrumb still describe smart devices broadly. Align the visible title, title tag, OG title, structured data and breadcrumb with the actual page scope.

Relevant GSC queries:
- “how long do smart speakers usually keep getting software updates?” — 22 impressions, average position 4.8, 0 clicks
- “do cheaper smart speakers stop getting updates sooner?” — 15 impressions, average position 3.1, 0 clicks

Clarify the distinction between security updates, feature updates and general software support. Avoid implying that update duration is uniform across brands or product lines. Use manufacturer support policies and model-specific dates.

### B. Smart plug vs surge protector / power strip — improve existing URL, no new article

The title now includes “surge protector”, while H1/schema still use “Smart Plug or Smart Power Strip: Which Should You Buy?”. Align page metadata after the measurement window rather than repeatedly changing the title.

Relevant queries:
- “surge protector vs smart plug” — 23 impressions, average position 5.5
- “smart plug vs surge protector” — 5 impressions, average position 6.8
- “smart power strip” — 24 impressions, average position 14.9

The description was assessed as clear. Prioritize intent match and semantic consistency; do not keyword-stuff.

### C. Matter Device Sharing — hold and measure

GSC baseline: 603 impressions / 3 clicks / 0.50% CTR / average position 5.4. Generative-AI subset: 309 impressions / 2 clicks. The HomePod-switch query appeared 15 times at average position 3.9. Keep the recently added HomePod section and measure its effect; do not rewrite the article now.

### D. Smart Plug Guide — owner review date is 2026-12-21

Do not change the title before the owner's December 21 review. Baseline for 2026-11-17 to 2026-12-14: 1,225 impressions, 9 clicks, 0.73% CTR, average position 5.8; generative-AI subset 654 impressions / 4 clicks.

The main-branch source has a consistency gap: title tag says “What Can You Plug Into a Smart Plug?” while H1, OG title and BlogPosting headline say “What Can You Safely Plug Into a Smart Plug? The Watt-Check Method”. On December 21, review the actual deployed SERP title and query mix, then decide whether to align. Do not change merely because CTR is 0.73%.

### Measurement timing

PR #641 merged December 17, but the GSC dataset above ends December 14 and cannot measure its impact. Keep a clean test window. Early check around January 7, 2027; fuller 28-day check around January 14–15, subject to sufficient data.

## 3. Google SERP and AI-search operating guidance

- Google title links may be generated from the title tag, visible H1, OG title, prominent page text, links/anchors and structured data. Keep these semantically aligned; do not bulk-shorten titles to an arbitrary 60-character limit.
- Google snippets are generated primarily from page content and may vary by query. A page-specific meta description can help, but Google may select other text. Put the page's accurate short answer and differentiating value near the top.
- FAQ content can help readers, but FAQ rich results stopped appearing in Google Search on May 7, 2026. Do not add FAQ schema expecting extra SERP space or guaranteed CTR gains.
- Google's AI-search guidance emphasizes foundational SEO: crawlability, useful and distinctive content, accurate/current information, clear organization and helpful media. No special AI-only schema or `llms.txt` is required.
- A recrawl request is not a ranking boost or indexing guarantee. Use URL Inspection for a small number of materially changed URLs and the sitemap for broad discovery.

Official references:
- https://developers.google.com/search/docs/appearance/title-link
- https://developers.google.com/search/docs/appearance/snippet
- https://developers.google.com/search/updates
- https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl

## 4. IndexNow / Bing verification

The repository appears to contain two distinct IndexNow key values/files: documentation/data describe one value, while the Pages workflow uses another; `publisher.py` derives `keyLocation` from `INDEXNOW_KEY`.

This is an ambiguity to verify, not proof that notifications are failing. Check the configured secret, published verification file and actual Bing Webmaster Tools receipt. If safe, consolidate to one documented key and remove stale references through a reviewed change.

IndexNow notifies Bing and participating search engines; it does not submit URLs to Google. An HTTP 200 response confirms receipt, not indexing. For Google, maintain the sitemap and use Search Console URL Inspection / Request Indexing where appropriate. The URL Inspection API reports index status; it does not itself request indexing.

References:
- https://www.indexnow.org/documentation
- https://www4.bing.com/webmasters/help/url-submission-62f2860b
- https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl

## 5. GA4 and affiliate conversion measurement

An existing GA4 web stream is reported with measurement ID `G-TYJ3R1ZWNJ`, but OpenSEO reports Analytics disconnected and an earlier check found no usable analytics data. Finish the existing setup; do not create another GA4 property or stream.

Verification sequence:
1. Confirm exactly one live GA4 tag on the production site.
2. Open GA4 Realtime and verify a real `page_view`.
3. Implement/verify affiliate outbound-click events with page path, destination URL, merchant and placement.
4. Track calculator/tool starts and completions where technically meaningful.
5. Reconcile outbound clicks with Awin reports; distinguish clicks, advertiser-reported transactions, approved sales and commission.

Do not expand affiliate partnerships based only on advertiser-level EPC/CVR or unverified placements. Optimize for relevant recommendations and reader utility, not ad-like density.

## 6. Prioritized work queue

1. Preserve the clean measurement window for PR #641; do not keep changing the same titles.
2. Align metadata on the security-update and smart-plug-vs-surge-protector pages after the appropriate test window.
3. Keep the Matter HomePod addition and measure.
4. Conduct the Smart Plug Guide title review on December 21, as owner-directed.
5. Verify IndexNow key/verification/receipt for Bing; consolidate only after confirming the live configuration.
6. Finish existing GA4 setup and validate Realtime before implementing affiliate/tool conversion reporting.
7. Continue quality-gated publishing while improving existing pages in parallel. No daily publishing cap; the quality threshold is the gate.
8. Study successful pages for transferable reader-value patterns without assuming correlation proves causation.

## 7. Scope and limitations

This handoff records the GSC data and project findings available on December 17, 2026. It is not a fresh live-site crawl, not a new keyword-volume study, not a completed GA4 implementation, not proof of IndexNow delivery, and not a revenue report. No repository code, article content, PR merge, deployment, or indexing request was performed as part of this research.
