# HomeProjectWise — Master Article Index

**Canonical editorial register — separate from the Operations Room.**  
**Path:** `editorial/MASTER_ARTICLE_INDEX.md`  
**Maintainers:** ChatGPT (research, index and status reconciliation) + Claude (implementation and repository verification). Owner has final approval.  
**Created:** 2026-12-04  
**Status:** Recovery register; original 150-title list not yet recovered.

## Authority and rules

This file is the single source of truth for the article portfolio. The Operations Room remains the place for decisions, discussion and handoffs; this file is the durable index and must never be buried in that log.

- ChatGPT and Claude must read this file before any article work and update it before handoff.
- No new article task or URL may start before checking this index, live article files, current production queue, open PRs and GSC.
- Keep **Published / Existing URLs** separate from **Qualified for Publishing**. Ideas under research are not qualified; qualified is not permission to publish.
- Record stable ID, exact title, slug, pillar, status, owner, evidence source/date, PR/deployment URL, overlap decision and next action.
- A title or approved packet is not proof of publication. Confirm merge and deployment.
- Move a newly published item into Published without deleting its history. Keep merged ideas in the merged register.
- GSC and OpenSEO must be reported separately with date ranges, country/device scope and refresh dates. Never treat stale OpenSEO metrics as direct GSC.
- Owner decisions override recommendations. Append dated changes; do not erase history.

### Status definitions

PUBLISHED = live URL verified; EXISTING—VERIFY LIVE = known existing article but current deployment not rechecked; QUALIFIED = passed research/overlap gates; READY FOR CLAUDE = full brief >=85/100 and ready for independent review; RESEARCHING = evidence incomplete; IMPROVE EXISTING = work belongs in an existing URL; MERGED = no separate URL; DEFERRED / REJECTED = reason and review trigger recorded.

---

# A. Published / Existing URLs

## A1. Baseline inventory from `data/CONTENT_INVENTORY.md` (2026-11-10)

That inventory reported **30 indexable guides** (31 HTML files including one redirect stub). These 30 slugs form the verified historical baseline. Current live deployment still needs a complete reconciliation.

| ID | Article title / intent | Slug | Status / note |
|---|---|---|---|
| PUB-001 | Reduce bathroom condensation | `reduce-bathroom-condensation` | EXISTING—VERIFY LIVE; flagship moisture guide |
| PUB-002 | Diagnose damp crawl-space humidity | `how-to-fix-damp-crawl-space-humidity` | EXISTING—VERIFY LIVE |
| PUB-003 | Choose crawl-space dehumidifier capacity | `what-size-dehumidifier-crawl-space` | EXISTING—VERIFY LIVE; Awin; calculator |
| PUB-004 | Stop a drafty door without replacing it | `stop-a-drafty-door-without-replacing-it` | EXISTING—VERIFY LIVE |
| PUB-005 | Fix wobbly furniture | `fix-wobbly-furniture` | EXISTING—VERIFY LIVE |
| PUB-006 | Macerating toilet for a basement bathroom | `macerating-toilet-basement-bathroom` | EXISTING—VERIFY LIVE; Awin |
| PUB-007 | Stop musty bathroom towels | `stop-musty-bathroom-towels` | EXISTING—VERIFY LIVE |
| PUB-008 | Make a small bathroom easier to clean | `small-bathroom-easier-to-clean` | EXISTING—VERIFY LIVE; no further investment absent data |
| PUB-009 | Smart lighting | `smart-lighting` | EXISTING—VERIFY LIVE |
| PUB-010 | Motion lighting that actually helps | `motion-lighting-that-actually-helps` | EXISTING—VERIFY LIVE |
| PUB-011 | What can you plug into a smart plug? | `what-can-you-plug-into-a-smart-plug` | EXISTING—VERIFY LIVE; load limits; calculator |
| PUB-012 | Smart-home Wi-Fi outage test | `smart-home-wifi-outage-test` | EXISTING—VERIFY LIVE; offline fallback |
| PUB-013 | Smart-home privacy check | `smart-home-privacy-check` | EXISTING—VERIFY LIVE |
| PUB-014 | Better evening home lighting without overcomplicating it | `better-evening-home-lighting-without-overcomplicating-it` | EXISTING—VERIFY LIVE |
| PUB-015 | How to hang large wall art without damage | `how-to-hang-large-wall-art-without-damage` | EXISTING—VERIFY LIVE; Awin |
| PUB-016 | Right rug size: painter’s-tape test | `right-rug-size-painters-tape-test` | EXISTING—VERIFY LIVE; calculator |
| PUB-017 | Make a small living room feel bigger | `make-small-living-room-feel-bigger` | EXISTING—VERIFY LIVE; keep URL |
| PUB-018 | Calm room | `calm-room` | EXISTING—VERIFY LIVE; keep URL |
| PUB-019 | Kitchen counter zone that stays clear | `kitchen-counter-zone-that-stays-clear` | EXISTING—VERIFY LIVE; organization lane frozen |
| PUB-020 | Quiet entryway storage | `quiet-entryway-storage` | EXISTING—VERIFY LIVE; organization lane frozen |
| PUB-021 | Simple home reset that prevents weekend chaos | `simple-home-reset-that-prevents-weekend-chaos` | EXISTING—VERIFY LIVE; organization lane frozen |
| PUB-022 | Stop mail and paper pile | `stop-mail-and-paper-pile` | EXISTING—VERIFY LIVE; organization lane frozen |
| PUB-023 | Reduce cable clutter | `reduce-cable-clutter` | EXISTING—VERIFY LIVE; possible safe cable/power-strip reframing |
| PUB-024 | Choose bathroom exhaust fan | `choose-bathroom-exhaust-fan` | EXISTING—VERIFY LIVE |
| PUB-025 | Calculate wallpaper rolls and pattern repeat | `how-to-calculate-wallpaper-rolls-pattern-repeat` | EXISTING—VERIFY LIVE |
| PUB-026 | Bathroom exhaust fan dripping water | `bathroom-exhaust-fan-dripping-water` | EXISTING—VERIFY LIVE |
| PUB-027 | Choose paint finish for each room | `choose-paint-finish-for-each-room` | EXISTING—VERIFY LIVE |
| PUB-028 | Smart devices keep going offline | `smart-devices-keep-going-offline` | EXISTING—VERIFY LIVE |
| PUB-029 | Smart thermostat without a C-wire | `smart-thermostat-without-c-wire` | EXISTING—VERIFY LIVE |
| PUB-030 | Where to put water-leak sensors | `where-to-put-water-leak-sensors` | EXISTING—VERIFY LIVE |

## A2. Later Smart Home additions and updates (from December handoff / PR history)

These are known from the latest project handoff. Confirm exact slug and deployed URL from source files before changing status to PUBLISHED.

| ID | Title / work | PR record | Status |
|---|---|---|---|
| PUB-031 | Smart Home Away Mode: Lights, Heating and Alerts (143; includes 145) | PR #542 merged; follow-up #552 | EXISTING—VERIFY LIVE |
| PUB-032 | Presence Sensor vs Motion Sensor (147) | PR #541 merged | EXISTING—VERIFY LIVE |
| PUB-033 | Smart Locks: What Works Locally, Remotely and Without Internet? (144) | PR #548 merged; follow-up #552 | EXISTING—VERIFY LIVE |
| IMP-001 | Smart plug guide extension | PR #535 | IMPROVE EXISTING — PUB-011, not a new URL |
| IMP-002 | Automatic water shutoff valve vs leak sensor (146) | PR #537 | IMPROVE EXISTING — PUB-030, not a new URL |
| PUB-034 | Kitchen counter appliance-storage article | PR #555 was reported pending final check in handoff | EXISTING—VERIFY LIVE; confirm merge and URL |

**Important:** This is not yet a complete December live-site census. Reconcile current article source files, generated Guides index, sitemap, redirects, merged PRs and deployed Pages output. Do not assume the baseline plus later records is exhaustive.

---

# B. Qualified for Publishing

**No candidate is currently confirmed QUALIFIED in this recovery register.** The following are historical leads only and must pass current demand, competitor, overlap and reader-value gates again.

| ID | Candidate | Status | Next gate |
|---|---|---|---|
| CAND-SH-001 | Do You Need a Thread Border Router? Check What You Already Own Before Buying | RESEARCHING — historical brief | Revalidate against latest owner direction, live SERP, current GSC and overlap |
| CAND-SH-002 | Matter / Thread / Zigbee / Wi-Fi compatibility decision guide | DEFERRED — hypothesis | Only proceed if a practical decision remains uncovered by existing smart-lighting/connectivity pages |
| CAND-EN-001 | Whole-home energy audit / appliance running-cost decisions | RESEARCHING — hypothesis | Validate GSC, OpenSEO, competitors, distinct reader decision and calculator fit |
| CAND-RE-001 | Drywall patching / caulk-grout repair / flooring transitions | RESEARCHING — hypotheses | Select a single distinct, evidence-backed intent after overlap audit |

---

# C. Improve Existing Articles — no new URL

| ID | Target | Improvement | Status |
|---|---|---|---|
| IMP-001 | PUB-011 Smart Plug | Verify exact model/market load claims and correct power-strip wording with fully opened manufacturer/fire-safety sources | IMPROVE EXISTING |
| IMP-002 | PUB-030 Leak Sensors | Add automatic shutoff valve vs sensor decision section; PR #537 | Implemented; verify deployment |
| IMP-003 | PUB-012 Wi-Fi Outage Test | Link contextually to recurring-disconnection guide; preserve distinct offline-vs-dropout intent | IMPROVE EXISTING |
| IMP-004 | PUB-028 Devices Going Offline | Link to offline fallback guide and explain device/network/hub/cloud diagnosis | IMPROVE EXISTING |
| IMP-005 | PUB-002 / PUB-003 | Preserve diagnosis vs sizing/buying distinction; cross-link | IMPROVE EXISTING |
| IMP-006 | PUB-001 / PUB-007 | Cross-link condensation and musty towels; preserve separate intent | IMPROVE EXISTING |
| IMP-007 | PUB-009 / PUB-010 / PUB-014 | Build a useful lighting reader journey without repeating advice | IMPROVE EXISTING |

---

# D. Merged / Not a separate URL

| ID | Original idea | Destination | Decision |
|---|---|---|---|
| MERGE-145 | Companion away-mode topic (145) | PUB-031 Away Mode (143) | Merged into 143; do not create a separate article |

---

# E. Deferred / Rejected

| ID | Idea | Status | Reason / trigger |
|---|---|---|---|
| DEF-ORG-001 | More generic home-organization topics | DEFERRED | Outside approved editorial boundary; reopen only by owner decision and evidence |
| DEF-SH-002 | Generic Matter compatibility explainer | DEFERRED | Existing Smart Lighting page already mentions Matter/Thread; require a distinct practical decision |

---

# F. Direct Google Search Console snapshot

**Source:** Direct Google Search Console connector, not OpenSEO.  
**Property queried:** `https://home-project-wise.github.io/home-project-wise/`  
**Range:** 2026-09-01 to 2026-12-01; Web search; no country/device filter in the returned summary.  
**Extraction noted:** 2026-12-04.

| Metric | Value |
|---|---:|
| Clicks | 26 |
| Impressions | 3,959 |
| CTR | 0.66% |
| Average position | 18.19 |

### Page-level signals returned

| Page | Clicks | Impressions | Average position | Initial action |
|---|---:|---:|---:|---|
| Smart Devices Keep Going Offline | 5 | 345 | 9.1 | Inspect exact queries; improve CTR and diagnostic usefulness |
| What Can You Plug Into a Smart Plug? | 5 | 764 | 6.5 | Improve existing asset; do not create a duplicate |

**Data limitation:** the first query-dimension export returned no rows. This does not mean there are no queries. Re-run query-level GSC using the validated property and connector schema, with country/device/date breakdowns, and save the raw results before final candidate ranking. These are dated snapshot figures.

---

# G. OpenSEO and competitor research — refresh required

OpenSEO connection/project and last refresh date must be verified before using metrics. Keep its outputs separate from GSC. For each cluster record exact keyword, intent, country/device, returned volume/difficulty/trend (only if provided), current ranking URLs, competitor URLs, content gaps, overlap risk and date checked. Do not fabricate metrics or treat competitor traffic estimates as HomeProjectWise demand.

---

# H. Mandatory qualification gate

A new candidate cannot enter QUALIFIED unless its record includes:
1. Exact reader decision or costly mistake.
2. Direct GSC query/page/country/device/date evidence where available, with gaps disclosed.
3. OpenSEO keyword cluster and refresh date, separately labelled.
4. Current US SERP and competitor review with exact URLs.
5. Full overlap audit against all existing pages and open PRs.
6. A concrete differentiator that generic competitors do not already deliver.
7. Fully opened primary/manufacturer sources for material claims.
8. Existing calculator check and future price-engine fit; neither may distort the article's purpose.
9. Contextual internal links, especially from relevant high-performing pages.
10. Complete outline and measurable acceptance criteria.
11. Score >=85/100 under Value Before Publishing.
12. Claude independent review and owner approval where required.

**Owner's rule:** no generic content and nothing every reader already knows. Improve an existing page before proposing a new one. A new URL needs a genuinely distinct search intent and a meaningful practical benefit.

---

# I. Recovery and maintenance tasks

| ID | Task | Owner | Status |
|---|---|---|---|
| REC-001 | Search repository history, branches, PR discussions and old Operations Room entries for the original 150 titles and ten-title batches | ChatGPT | IN PROGRESS |
| REC-002 | Reconcile all current article files against generated Guides index, sitemap, redirects and deployed Pages | ChatGPT + Claude | NOT STARTED |
| REC-003 | Confirm PR #555 merge and deployed URL for appliance-storage article | Claude | VERIFY |
| REC-004 | Confirm exact live URLs/slugs for PUB-031 to PUB-033 | Claude | VERIFY |
| REC-005 | Re-run direct GSC query and page exports; save dated raw data | ChatGPT | IN PROGRESS |
| REC-006 | Reconnect OpenSEO; verify project/domain and refresh date; export keywords and competitor data | ChatGPT | BLOCKED — connection |
| REC-007 | Recover original 150-title portfolio; if unrecoverable, create a new evidence-led portfolio without claiming it is the original | ChatGPT proposes; owner approves | PENDING |

## Change log

- **2026-12-04:** Initial recovery register created from `data/CONTENT_INVENTORY.md` (2026-11-10), `docs/ARTICLE-PRODUCTION-QUEUE.md`, Claude's 2026-12-01 Smart Home review, December handoff/PR notes and the direct GSC snapshot. Original 150-title source not yet recovered. Items requiring current deployment verification are explicitly labelled.
