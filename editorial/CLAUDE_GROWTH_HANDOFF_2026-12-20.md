# HomeProjectWise — Growth and Editorial Handoff
**Date:** 2026-12-20  
**Prepared by:** ChatGPT editorial research  
**Audience:** Claude editorial / design / engineering  
**Owner:** HomeProjectWise owner has final approval

## 1. Decision summary

The immediate growth constraint is not simply a shortage of articles. HomeProjectWise already earns meaningful Google impressions, but click-through is weak and many high-value pages rank around positions 5–15. Work must therefore run on two tracks:

1. Improve existing pages and search snippets where first-party data supports the change.
2. Qualify genuinely missing topics through demand, live SERP, source and overlap checks.

Do not publish a new article from this handoff. The current Master Article Index still has no candidate marked QUALIFIED. Keep the owner's quality gate and uncapped quality-based publishing rule.

## 2. First-party measurement snapshot

### Google Search Console
Property: https://home-project-wise.github.io/home-project-wise/  
Search type: Web. All countries and devices.  
Window: 2026-11-19 to 2026-12-16 (latest complete 28-day window available at extraction on 2026-12-20).

- Clicks: 72
- Impressions: 11,865
- CTR: 0.6068% (about 0.61%)
- Average position: 14.38

Top pages in the same window:

| Page | Clicks | Impressions | CTR | Avg. position |
|---|---:|---:|---:|---:|
| Smart Devices Keep Going Offline | 14 | 1,959 | 0.71% | 8.78 |
| What Can You Plug Into a Smart Plug? | 9 | 1,289 | 0.70% | 5.88 |
| How to Patch a Large Hole in Drywall | 7 | 787 | 0.89% | 10.99 |
| Bathroom Exhaust Fan Dripping Water | 6 | 632 | 0.95% | 14.51 |
| How to Hang Large Wall Art | 5 | 548 | 0.91% | 6.21 |
| Where to Store Small Kitchen Appliances | 5 | 325 | 1.54% | 6.95 |
| Share a Matter Device Across Apple, Google and Alexa | 3 | 730 | 0.41% | 5.31 |
| Plug-in Power Meter vs Smart Plug | 4 | 177 | 2.26% | 7.56 |
| HVAC Air Filter Size | 2 | 242 | 0.83% | 8.82 |
| Where to Put Water-Leak Sensors | 2 | 359 | 0.56% | 12.99 |
| Smart Switch on a Three-Way Circuit | 2 | 142 | 1.41% | 11.72 |

The query export returned 1,000 rows, but its sampled top rows include machine-like or extremely rare searches. Do not treat these as reliable demand evidence. Search Console hides some low-volume queries. Use page-level performance as the stronger signal and inspect exact queries for one page at a time when deciding copy.

### Bing Webmaster Tools
Verified property: https://home-project-wise.github.io/home-project-wise/  
The daily report retrieved 76 dates from 2026-10-04 to 2026-12-18. Across the full returned series it shows 0 clicks and only 25 impressions. In the comparable 2026-11-19 to 2026-12-16 window, the daily rows sum to 23 impressions and 0 clicks.

Bing has verified the site, but organic discovery is negligible. This is a discovery and coverage issue, not evidence that Bing has rejected the site. Check sitemap processing, crawl diagnostics, internal links and IndexNow coverage. Do not resubmit a sitemap without checking its current state.

### Google Analytics 4
Connected property: properties/570771681  
Web stream: G-TYJ3R1ZWNJ  
Stream created: 2026-12-17. Enhanced measurement is enabled, including scrolls, outbound clicks, site search, video engagement, file downloads, page changes and form interactions. Measurement health returned 0 setup issues.

Three key events are configured: close_convert_lead, qualify_lead and purchase.

First complete report available for 2026-12-17 to 2026-12-18:
- Organic Search: 4 sessions, 4 active users, 2 engaged sessions, 50% engagement rate, 15 events.
- Direct: 2 sessions, 1 active user, 2 engaged sessions, 100% engagement rate, 22 events.
- Six landing-page rows were returned, each with one session. They included the homepage, security-update guide, French cleat guide, offline-device guide, Wi-Fi outage test and home project calculator.

The earlier 2026-11-19 to 2026-12-16 report returned no data because the GA4 web stream was only created on 2026-12-17. GA4 does not backfill the period before installation. Two days and six sessions are not enough to judge traffic quality or conversions. Continue collecting data. Do not infer sales or revenue from these events.

## 3. Competitor review: what strong pages do better

This is a qualitative sample of current competitor and official-support pages, not a claim that each is the number-one result for every query.

### Smart devices going offline
- Amazon's official Wi-Fi troubleshooting gives exact Alexa app navigation, checks the listed network, distinguishes the maker app from Alexa, and advises checking the router before resetting. It also calls out 2.4 GHz for Matter Wi-Fi devices.
- Google's official troubleshooting adds router proximity, interference, restarting the router and device, outage checks, and factory reset as a last resort.
- Their advantage is exact platform instructions and manufacturer authority. HomeProjectWise already has a useful 20-minute sequence and reset-last approach. Its title tag currently says “Smart Plug or Bulb Offline? 20-Minute Fix Order”, while H1 and social title say “Smart Plugs and Bulbs Keep Going Offline? A 20-Minute Fix Order”. Review this title mismatch after the existing measurement hold. Do not change it before the scheduled measurement.

Sources:
- https://digprjsurvey.amazon.com/csad/help/node/GGW5G2BQHDXT8HS4
- https://digprjsurvey.amazon.com/csad/help/node/GJRYAWXYCQKQF28E
- https://support.google.com/googlehome/answer/10165378

### Smart plug safety
HomeProjectWise already has a differentiated watt-check method and model-specific cautions. The page earns 9 clicks from 1,289 impressions at position 5.88, but CTR is 0.70%. Its current meta description is direct and useful. Do not make an unmeasured second title change before the scheduled 2026-12-21 title review. Check the exact query mix, title promise, and SERP features first. Keep safety advice tied to each plug's model and market.

### Drywall repair
This Old House uses a contractor-led, visual, size-based guide. It separates small, medium and large holes, includes materials, steps, finishing and video. Lowe's uses a similar size-based path and foregrounds checking for wiring before cutting. Ace gives a distinct extra-large repair path. These pages win reader confidence through a clear repair decision, visual demonstration, and safety stop points.

HomeProjectWise shipped IMP-014 on 2026-12-19: repair decision table, stud-gap guidance and FAQ. Do not edit again immediately. Measure after 2027-01-16.

Sources:
- https://www.thisoldhouse.com/walls/how-to-patch-drywall
- https://www.thisoldhouse.com/walls/how-to-patch-holes-in-drywall
- https://www.lowes.com/n/how-to/patch-and-repair-drywall
- https://www.acehardware.com/tips/maintenance-repair/how-to-patch-a-hole-in-drywall

### Bathroom fan dripping
Fine Homebuilding explains the main cause and the correct duct route in concrete terms. Lasko's current support article gives a practical checklist: run the fan long enough, seal the housing, insulate duct in unconditioned spaces, keep flexible duct tight, slope outward and use a proper vent cap. This reinforces the importance of a diagnostic sequence that helps readers distinguish condensation from roof or plumbing leaks.

HomeProjectWise added the reader-language FAQ on 2026-12-19. Hold until the 2027-01-16 measurement point.

Sources:
- https://www.finehomebuilding.com/project-guides/bathroom-design/bath-fan-condensation
- https://laskoproducts.zendesk.com/hc/en-us/articles/4414366752781-Moisture-is-dripping-through-the-grease-filter-where-is-it-coming-from

### Matter multi-admin
Google explains the Matter multi-admin concept and the requirement for a separate compatible hub for each ecosystem. TP-Link's August 28, 2026 guide gives concrete device-sharing steps, the same-network requirement and a clear note that the printed setup code is for first setup. This kind of exact, current platform detail is a competitive advantage.

HomeProjectWise already covers code expiry, sharing menus and separate hubs. Its page received 730 impressions at position 5.31 but only 3 clicks (0.41% CTR). Since it was updated on 2026-12-17, hold changes until around 2027-01-07. Then test title and snippet against the actual query set. Keep platform screenshots and instructions current.

Sources:
- https://support.google.com/googlehome/answer/13127223
- https://www.tp-link.com/us/support/faq/3573/

### Small-appliance storage
The Kitchn uses broad idea coverage and strong editorial imagery. Apartment Therapy gives concrete solutions such as rolling plant stands for frequently used appliances. IKEA provides product-specific pull-out and cabinet-storage ideas. Their advantage is breadth, visual inspiration and tangible storage solutions.

HomeProjectWise should not imitate another idea roundup. Its stronger angle is a practical appliance-by-appliance decision tool: keep out, cabinet, low shelf or mobile cart, based on frequency of use, weight, reach, cabinet depth, cord access, outlet location and heat/airflow clearances. The existing page already receives 325 impressions, 5 clicks and position 6.95. Improve the decision utility and internal links rather than creating a duplicate.

Sources:
- https://www.thekitchn.com/the-21-best-storage-ideas-for-small-kitchens-250395
- https://www.apartmenttherapy.com/kitchen-cabinet-organization-ideas-36685671
- https://www.ikea.com/us/en/rooms/kitchen/how-to/small-kitchen-appliance-storage-ideas-pxm2LSptOJEsDBihLAO4YbaUc/

### Security-update dates
Amazon publishes device-specific support-through dates and explains the purchase-date rule. Google publishes a minimum support period and a model table. Their advantage is an official, maintainable model-by-model reference. HomeProjectWise should keep the support-date guide current with dated maker pages, distinguish the start date of each policy, and avoid implying that support dates guarantee device lifespan.

Sources:
- https://digprjsurvey.amazon.com/csad/help/node/GMZQWNQRVENX4GTQ
- https://support.google.com/product-documentation/answer/10231940

## 4. Immediate work for Claude

### Priority A — finish open existing-page work
1. Complete the opening-answer tightening for the wall-stud guide and heavy-mirror guide. These remain open in the current roadmap. Preserve the existing links from the wall-art and French-cleat pages. Do not alter their titles unless a separate query review justifies it.
2. Extend the MERV decision section inside the existing HVAC filter-size guide, not a new URL. Explain how airflow, filter depth and pets/dust affect the choice. Use the EPA rule: choose MERV 13 or the highest rating the system fan and slot can handle. Do not recommend MERV 13 universally. Confirm the exact statement against the current EPA source and relevant equipment guidance before editing.
3. Improve the small-appliance-storage guide as a decision aid, not a generic roundup. Add a clear appliance-by-appliance table and a fit/safety checklist. Confirm current title and query performance before any metadata change.
4. Keep contextual links between the relevant guide, hub and calculator only where they help the reader. No forced link counts.

### Priority B — protect clean measurement windows
- Pages edited in PR #641 on 2026-12-17: smart devices offline, Matter sharing, smart plug vs power strip, security-update guide. Measure around 2027-01-07 before further edits.
- Smart plug safety guide: complete the scheduled title/query review on 2026-12-21. Make no second title change without comparing exact query intent and competing snippets.
- Pages updated 2026-12-19: crawl-space pair, large drywall hole, bathroom fan dripping and wall art. Measure after 2027-01-16.
- Do not change titles and descriptions repeatedly during these windows. Record before/after GSC windows.

### Priority C — new article gap research only, not publication approval
The current index says none of these is qualified. Continue in this order:

1. HIST-002 — Why Is My Water Heater Making Noise? Causes and Safe Checks.
   - Intent: troubleshoot a noisy water heater and decide whether it is normal sediment/thermal noise or a fault requiring service.
   - Candidate keyword cluster: water heater making noise, water heater popping, water heater rumbling, water heater banging, water heater whining.
   - SERP/overlap: strong competitors. Need a distinctive sound-to-cause diagnostic table and clear stop points. No direct GSC demand because there is no dedicated page.
2. HIST-017 — How to Stop Water From Seeping Into a Basement.
   - Intent: identify where water enters and choose safe first actions before interior repairs.
   - Candidate keyword cluster: water seeping into basement, basement wall leaking, water in basement after rain, basement seepage.
   - SERP/overlap: strong This Old House and Angi competition. Need distinguish seepage through walls/floor from plumbing leaks, surface runoff and acute flooding. No direct GSC demand.
3. HIST-005 — How to Fix a Slow-Draining Bathroom Sink.
   - Intent: diagnose a slow sink and choose a safe clearing method.
   - Candidate keyword cluster: bathroom sink draining slowly, slow bathroom sink drain, bathroom sink clogged but not blocked.
   - Status: defer until a distinct gap and reliable primary sources are demonstrated. Strong competition and possible overlap with the existing water-leak/plumbing cluster.

Other research leads are not ready. Air leaks around windows, doors and outlets currently overlap with the drafty-door and attic-air-sealing guides. Do not split MERV into a new article. GFCI keeps tripping remains RESEARCHING only, with no direct GSC evidence and no approval. Do not revive Thread Border Router as a new article; the guide already exists.

For each new candidate, complete the existing section H gate: exact US intent, primary and variant keywords, autocomplete/PAA, at least three current SERP competitors with exact URLs and gaps, source checks, complete overlap audit, a unique practical asset, internal-link plan and Value Before Publishing score >=85. No search volume may be invented. No candidate moves to QUALIFIED without the gate.

## 5. CTR and click-growth operating rules

For each high-impression page:
1. Pull exact page-level queries from GSC with the page filter. Separate genuine homeowner searches from anomalous one-impression or machine-like queries.
2. Group the genuine queries by intent. Identify the one primary promise the page should make in the title.
3. Compare the title and description with the actual first-page competitors. The snippet must answer why this result is the best next click, not merely repeat the topic.
4. Put the direct answer early in the page. Use a useful decision table, diagnostic order, worked example or calculator where it materially improves the task.
5. Keep title tag, H1, social title and structured-data headline consistent in meaning. They need not be character-for-character identical, but must not promise different topics.
6. Add internal links from relevant pages that already receive impressions and clicks. Use descriptive anchors and link to the next useful action.
7. Change one major snippet variable at a time and leave a clean measurement window. Record dates and before/after clicks, impressions, CTR and position.

Do not promise a fixed CTR or traffic uplift. The measured baseline is 0.61% across the whole property for the window above. Prioritize pages with both meaningful impressions and positions close to page one. Rankings and snippet relevance both matter.

## 6. Bing and Analytics follow-through

- Bing: check crawl diagnostics, sitemap processing and whether IndexNow is configured and working. Inspect a representative set of URLs. The retrieved daily totals show only 25 impressions and no clicks across 76 days.
- GA4: keep the stream running. Confirm real user sessions continue to arrive. Review landing pages, device, country, engagement and key events weekly after enough data accumulates. Do not treat the six sessions on 17–18 December as a performance baseline.
- Confirm key events are firing only for their intended user actions. A configured key event is not proof that it occurred.
- Use GA4 to understand journeys and tool usage, not only affiliate clicks or sales.

## 7. Required logging and handoff

Before implementation, Claude must read:
- editorial/MASTER_ARTICLE_INDEX.md
- data/AI_COLLABORATION.md
- this handoff

After each task, update the Master Article Index when status changes, and append the decision, evidence, PR, checks, deployment verification and next measurement date to the Operations Room. Keep the Work Log concise. Do not create a parallel topic register. Owner approval remains required for any new article to move to QUALIFIED or publication.

## 8. Research references

- Amazon Alexa connectivity: https://digprjsurvey.amazon.com/csad/help/node/GGW5G2BQHDXT8HS4
- Amazon Alexa device control: https://digprjsurvey.amazon.com/csad/help/node/GJRYAWXYCQKQF28E
- Google Wi-Fi troubleshooting: https://support.google.com/googlehome/answer/10165378
- This Old House drywall: https://www.thisoldhouse.com/walls/how-to-patch-drywall
- Lowe's drywall: https://www.lowes.com/n/how-to/patch-and-repair-drywall
- Ace drywall: https://www.acehardware.com/tips/maintenance-repair/how-to-patch-a-hole-in-drywall
- Fine Homebuilding bath-fan condensation: https://www.finehomebuilding.com/project-guides/bathroom-design/bath-fan-condensation
- Lasko condensation troubleshooting: https://laskoproducts.zendesk.com/hc/en-us/articles/4414366752781-Moisture-is-dripping-through-the-grease-filter-where-is-it-coming-from
- Google Matter multi-admin: https://support.google.com/googlehome/answer/13127223
- TP-Link Matter sharing: https://www.tp-link.com/us/support/faq/3573/
- The Kitchn small-kitchen storage: https://www.thekitchn.com/the-21-best-storage-ideas-for-small-kitchens-250395
- Apartment Therapy kitchen storage: https://www.apartmenttherapy.com/kitchen-cabinet-organization-ideas-36685671
- IKEA appliance storage: https://www.ikea.com/us/en/rooms/kitchen/how-to/small-kitchen-appliance-storage-ideas-pxm2LSptOJEsDBihLAO4YbaUc/
- Amazon Echo security updates: https://digprjsurvey.amazon.com/csad/help/node/GMZQWNQRVENX4GTQ
- Google Nest security updates: https://support.google.com/product-documentation/answer/10231940


## LIVE DATA CORRECTION — 2026-12-20 (supersedes the older 28-day snapshot above)
Direct refresh from Google Search Console and Bing Webmaster Tools on 2026-12-20:

### Google Search Console — latest available days
- GSC explicitly reports firstIncompleteDate = 2026-12-19. Therefore 2026-12-17 and 2026-12-18 are the latest complete daily rows; 2026-12-19 is provisional/incomplete. There is no daily row for 2026-12-20 yet.
- 2026-12-17: 7 clicks, 995 impressions, CTR 0.7035%, average position 10.54.
- 2026-12-18: 5 clicks, 946 impressions, CTR 0.5285%, average position 10.98.
- Latest complete 2-day total: 12 clicks / 1,941 impressions / 0.618% CTR. Impression-weighted average position approximately 10.75.
- Provisional 2026-12-19: 5 clicks / 833 impressions / 0.6002% CTR / average position 8.69.
- Provisional 3-day total (Dec 17–19): 17 clicks / 2,774 impressions / 0.613% CTR. Do not treat Dec 19 as final.
- Latest 7-day report (Dec 13–19, including incomplete Dec 19): 36 clicks / 5,914 impressions / 0.609% CTR / average position 11.73.

### GSC pages, Dec 17–19 (provisional range)
Top observed page rows: Smart Devices Keep Going Offline 3 clicks / 383 impressions / position 8.87; Large Drywall Hole 3 / 248 / 4.55; Bathroom Fan Dripping 2 / 200 / 8.09; French Cleat 2 / 126 / 5.16; Macerating Toilet 2 / 69 / 9.10; Smart Plug Safety 1 / 127 / 5.91; Toilet Running 1 / 75 / 6.39; Security Update End Date 1 / 71 / 7.35. Several pages have zero clicks despite fresh impressions, including Extension Cord 197 impressions, Matter Sharing 126, Squeaky Floor 106, Large Wall Art 80, Appliance Storage 76, Water Leak Sensors 75, Smart Plug vs Power Strip 71. These are three-day provisional rows, not stable CTR evidence.

### Bing — newest data available from the connected API
- The Bing daily_totals endpoint still returns 76 daily rows only, ending 2026-12-18. Its latest two dates, Dec 17 and Dec 18, both report 0 clicks and 0 impressions.
- The connected endpoint returned no Dec 19 or Dec 20 row, so Bing cannot yet provide a verified today/Dec 19–20 result. Do not describe the absence of rows as proof of zero impressions on those dates.
- Bing's latest query/page sample is stale (latest visible date Dec 11), so it is not suitable for today's keyword decisions.

### Reporting rule
For current status, use the latest complete GSC daily rows (Dec 17–18) plus clearly labelled provisional Dec 19. State the data freshness limitation for Bing. The older Nov 19–Dec 16 window remains historical context only and must not be called today's performance.
