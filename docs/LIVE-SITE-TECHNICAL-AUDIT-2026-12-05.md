# Live-site technical audit, 5 December 2026 (evidence record)

**Status:** read-only audit; no site file, workflow or article was changed. Evidence class throughout: **deployed / verified on the published site**, unless a row says otherwise.
**Owner of this record:** Claude (technical lane). **Not an operations room:** the claim, scope and next actions are in `data/AI_COLLABORATION.md`; this file only holds the evidence.
**Audited state:** published site built by Pages run 47483711581 (main `05a6fd9`, 2026-12-05 05:25 UTC; 95 sitemap URLs, 63 articles). Since then PR #563 merged (article 64, Matter multi-admin) and the site was redeployed; the Guides crawl in section 4 was taken after that (64 cards). Links, JSON-LD and the sitemap were **not** re-crawled after #563; repository `main` at `6f16789` when this record was prepared (changes since the deploy: PR #563 article, its hero and SVG assets, two cross-link edits, and data/editorial index files).
**Method:** HTTP crawl of all 95 sitemap URLs (200 each); link, asset, canonical, JSON-LD and static accessibility checks on the live HTML; GitHub Actions history from 2026-11-20 (16 of 16 main deployments succeeded; all failures were pull-request branch gates, none on `main`); mobile Chromium results taken from the always-on visual QA log of `main`. External links were requested with browser-like headers from a cloud host, two header profiles, on 2026-12-05 UTC.

## 1. Corrections to Claude's first report

- The sitemap and Guides generator exist (`.github/workflows/pages.yml` + `scripts/rebuild_site_indexes.py`). The first report read a stale copy at the repository root and was wrong. Live sitemap: 95 URLs, 63 articles; Guides: 63 articles.
- The six "orphan" articles, the missing-date claim and the 22 MB image claim were source-only inferences and are withdrawn. The two large root images are not referenced by any published page.
- Two links to `/articles/` and one 503 on an SVG were not defects (JavaScript template strings; transient, 200 on retry).

## 2. Findings (real defects only)

| ID | Finding | Where | Evidence | Impact | Priority | Proposed small fix | Owner lane |
|---|---|---|---|---|---|---|---|
| F1 | 13 external source links return 404; 1 more cannot be checked (bot block) | Live articles (section 3) | Table in section 3 | Broken citations on sourced and safety articles | Medium-high | Replace only with editor-approved sources, one PR per batch, link check as test | Sources: ChatGPT/owner approve; Claude applies and tests |
| F2 | 32 of 64 Guides cards serve the 1600 px hero to phones (no width/height is **not** a defect: CSS reserves the space; layout shift measured 0 on 17 pages) | Source: asset gap (no `-640.jpg`); generator lacks dimensions. Live: confirmed in `guides.html` | `add_card_srcset` only adds `srcset` when `<name>-640.jpg` exists on disk; the 32 files in section 4 have none. 32 of 64 cards have `srcset`; 0 have `width`/`height`; 11.1 MB if all loaded (lazy-loaded). CLS not measured. | Phone data use; layout-shift risk | Medium | Add the 640 px variants (assets only); the generator then picks them up with no code change | Claude, technical |
| F3 | CI Chromium QA covers no article page | `scripts/visual_qa.py` `PAGES` (protected file) | Latest `main` run: 2726 checks pass, 0 fail, but pages are home, Guides, Tools, About, Search and calculators only | Article-page mobile overflow, console errors and broken images are unchecked in CI (static live checks found none) | Medium | Add 6 representative articles to `PAGES` | Claude; owner approval (protected) |
| F4 | Inert duplicate workflow files and a dormant Android project at repository root | Source only | Section 5 | Misleading to contributors (caused Claude's first-report error); no live effect | Low | Delete after owner approval, one PR | Owner decision (deletions are protected) |
| F5 | `og:site_name` absent on all 63 articles; one article lacks an icon link; two articles' first image lacks `fetchpriority` | Live | Static HTML checks | Minor | Low | Hand to ChatGPT lane (SEO/template); not implemented here | ChatGPT/owner |

Not defects (verified): sitemap and canonicals; JSON-LD parses on all 95 pages; no broken internal links or assets; no `alt` omissions; one H1 per page; CI mobile checks pass for the pages they cover; every `main` deployment since 2026-11-20 succeeded; the only open failing gate is draft PR #563 (hero pending), which is the gate working as designed.

Titles over 60 characters (49 of 63) and descriptions over 170 characters (6) were measured on the live site and are handed to ChatGPT. Not changed here.

## 3. F1: external sources returning 404 (tested 2026-12-05 UTC)

Evidence classes: **A** = independent corroboration of removal (Wayback captures showing 404 in Oct-Dec 2026 and/or press reports); **B** = reproducible 404 from the test host with two header profiles, last good capture shown; **C** = not a confirmed 404 (anti-bot block).
Root cause for the DOE rows: Grist, GovExec and Gizmodo reported in July 2026 that the Department of Energy removed more than 1,600 pages of its Energy Saver section; the Wayback captures above show the pages as 404 since at least October.
**No source has been replaced.** Candidates are proposals for editorial review. "Strong" = same topic and page type; "Partial" = same topic but a claim in the article is not shown to be covered; "Hub only" = a landing page, not the cited document.

| # | Article(s) | Original URL | Final URL after redirects | HTTP | Archive evidence | Claim it supports (per article source label) | Replacement candidate and match evidence | Match | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `where-to-store-small-kitchen-appliances` | https://www.breville.com/content/dam/breville/us/assets/miscellaneous/instruction-manual/ovens/BOV450-instruction-manual.pdf | https://www.breville.com/en-us/page-not-found | 404 | no capture | Toaster/air-fry oven placement and clearance (listed among oven manuals) | None verified | - | B |
| 2 | `organize-small-kitchen-without-pantry` | https://fda.gov/media/115466/download | https://www.fda.gov/apology_objects/abuse-detection-apology.html | 403 bot block (not a 404) | 2025-12-14 200 (PDF); 2026-09-07 403 | Safe food-storage guidance (excerpt) | FDA "Are You Storing Food Safely?" https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely (200, refrigerator content; no pantry content) | Partial | C |
| 3 | `organize-small-kitchen-without-pantry` | https://www.food.gov.uk/print/pdf/node/271 | https://www.food.gov.uk/print/pdf/node/271 | 404 | last 200: 2025-10-18 | Use-by relates to safety, best-before to quality; milk example | https://www.gov.uk/understanding-food-labelling (200; use-by and best-before present; milk example not found in text) | Partial | B |
| 4 | `how-to-read-your-water-meter-to-find-a-hidden-leak` | https://www.unitedutilities.com/faq/water-sewer-issues/how-do-i-do-a-leak-test | https://www.unitedutilities.com/your-questions-answered/water-sewer-issues/how-do-i-do-a-leak-test (old /faq/ path redirects here) | 404 | old URL last 200: 2019-09-19 | Water-meter leak test steps (UK) | None verified (site root and help pages are 200; leak-test page not found) | - | B |
| 5 | `how-to-find-and-operate-your-main-water-shutoff` | https://www.watersafe.org.uk/news/latest_news/avoid-burst-pipe | https://www.watersafe.org.uk/news/latest_news/avoid-burst-pipe/ | 404 | last 200: 2026-04-16 | Burst-pipe steps including electrics; stop-tap care (UK) | https://www.watersafe.org.uk/advice/ (200; hub page mentioning burst pipes and stop taps, not the same article) | Hub only | B |
| 6 | `what-to-do-first-when-you-discover-a-water-leak`, `protect-pipes-from-freezing-and-burst-pipe-response` | https://electricalsafetyfirst.org.uk/media-centre/press-releases/2022/08/what-should-i-do-if-my-home-is-flooded-vital-electrical-safety-flood-advice-as-severe-weather-hits-parts-of-the-uk | https://www.electricalsafetyfirst.org.uk/media-centre/press-releases/2022/08/what-should-i-do-if-my-home-is-flooded-... (404) | 404 | last 200: 2026-05-18 | Electrical advice for flooded homes / after a leak | https://www.electricalsafetyfirst.org.uk/safety-advice/home-and-people/house-maintenance/electrical-safety-after-a-flood/ (200; flood-safety content) | Strong | B |
| 7 | `how-to-fix-a-sticking-interior-door` | https://www.cdfdistributors.com/wp-content/uploads/2023/09/tech-care-and-handling_v3_rev10_17_f.pdf | https://www.cdfdistributors.com/wp-content/uploads/2023/09/tech-care-and-handling_v3_rev10_17_f.pdf | 404 | only capture 2025-02-18 200 | Door storage, humidity and handling care | None verified (masonite.com is 200; no matching document found) | - | B |
| 8 | `diy-home-energy-audit-walkthrough` | https://www.energy.gov/node/364609 | https://www.energy.gov/energysaver/do-it-yourself-home-energy-assessments | 404 | page archived 2026-06-07 (200) | Method for a DIY home energy audit | Archived copy only: https://web.archive.org/web/20260607180914/https://www.energy.gov/energysaver/do-it-yourself-home-energy-assessments (200, assessment text present) | Archive fallback | A |
| 9 | `macerating-toilet-basement-bathroom` | https://www.libertypumps.com/wp/dom/Products/Ascent-II | https://www.libertypumps.com/wp/dom/Products/Ascent-II | 404 | last 200: 2025-02-17 | Ascent II vertical and horizontal run limits (manufacturer figures) | None verified (libertypumps.com home is 200; no Ascent text on it) | - | B |
| 10 | `macerating-toilet-basement-bathroom` | https://www.saniflo.com/img/cms/JAW2024_CDN_EN_PMS_7683C_WEB_1.pdf | https://www.sfasaniflo.com/en/img/cms/JAW2024_CDN_EN_PMS_7683C_WEB_1.pdf (old saniflo.com path redirects here) | 404 | no capture | Model-specific connection and run limits | Hub only: https://www.sfasaniflo.com/en/ (200); exact data sheet not found | Hub only | B |
| 11 | `motion-lighting-that-actually-helps` | https://www.energy.gov/energysaver/lighting-controls | https://www.energy.gov/energysaver/lighting-controls | 404 | 404 captures 2026-10-12, 10-21, 11-14; archived 200 on 2026-06-17 | Motion sensors, occupancy sensors, timers: how they differ | Archived copy: https://web.archive.org/web/20260617170838/https://www.energy.gov/energysaver/lighting-controls (200, occupancy text present) | Archive fallback | A |
| 12 | `motion-lighting-that-actually-helps` | https://www.energy.gov/femp/articles/wireless-occupancy-sensors-lighting-controls-applications-guide-federal-facility | https://www.energy.gov/femp/articles/wireless-occupancy-sensors-lighting-controls-applications-guide-federal-facility | 404 | 404 captures 2026-05-01, 07-03, 10-12, 11-24 | Occupancy-sensor behaviour and savings ranges | Unverified: a DOE Better Buildings fact sheet (Wireless-Sensors-Guidance.pdf) appeared in search results but could not be reached from the test host | Unverified | A |
| 13 | `better-evening-home-lighting-without-overcomplicating-it`, `calm-room` | https://www.energy.gov/energysaver/lighting-choices-save-you-money | https://www.energy.gov/energysaver/lighting-choices-save-you-money | 404 | 404 captures 2026-11-09, 11-12, 11-30, 12-02; archived 200 on 2026-06-23 | General guidance on residential lighting and efficient choices | Archived copy (CDX shows 200 capture 20260623122429; not fetched by me) | Archive fallback | A |
| 14 | `smart-lighting` | https://www.iea-4e.org/publication_type/standby-power/ | https://www.iea-4e.org/publication_type/standby-power/ | 404 | last 200: 2024-04-17 | Standby draw of smart/no-neutral lighting | None verified (iea-4e.org home is 200; page not found) | - | B |

Claim mapping uses each article's own source label; where a source is cited only in a Sources list, the exact sentence it supports must be confirmed by the editor before any swap.

## 4. F2: Guides cards without a 640 px variant

Cause: `add_card_srcset` (`scripts/rebuild_site_indexes.py`, around lines 542-562) skips an image when `<name>-640.jpg` is missing. These 32 hero images have no sibling variant:

- `website/images/where-to-store-small-kitchen-appliances-hero.jpg`
- `website/images/organize-small-kitchen-without-pantry-hero.jpg`
- `website/images/wet-crawl-space-dry-out-hero.jpg`
- `website/images/replace-tub-caulk-hero.jpg`
- `website/images/regrout-shower-hero.jpg`
- `website/images/tv-mount-drywall-hero.jpg`
- `website/images/running-toilet-tank-hero.jpg`
- `website/images/floating-shelf-drywall-hero.jpg`
- `website/images/fixture-shutoff-valve-hero.jpg`
- `website/images/find-wall-stud-hero.jpg`
- `website/images/hang-heavy-mirror-drywall-hero.jpg`
- `website/images/water-meter-hidden-leak-hero.jpg`
- `website/images/main-water-shutoff-hero.jpg`
- `website/images/water-leak-first-steps-hero.jpg`
- `website/images/frozen-pipes-hero.jpg`
- `website/images/drywall-anchor-weight-hero.jpg`
- `website/images/sticking-interior-door-hero.jpg`
- `website/images/cracked-floor-tile-hero.jpg`
- `website/images/kitchen-drawer-slides-hero.jpg`
- `website/images/lvp-transition-strip-hero.jpg`
- `website/images/squeaky-wood-floor-hero.jpg`
- `website/images/adjust-cabinet-hinges-hero.jpg`
- `website/images/lvp-subfloor-straightedge-hero.jpg`
- `website/images/drywall-patch-hero.jpg`
- `website/images/share-matter-device-apple-home-google-home-alexa-hero.jpg`
- `website/images/matter-cameras-which-platforms-support-them-hero.jpg`
- `website/images/smart-locks-local-remote-no-internet-hero.jpg`
- `website/images/smart-home-away-mode-hero.jpg`
- `website/images/presence-vs-motion-sensor-hero.jpg`
- `website/images/smart-plug-vs-smart-power-strip-hero.jpg`
- `website/images/plug-in-power-meter-vs-smart-plug-hero.jpg`
- `website/images/thread-border-router-hero.jpg`

## 5. F4: repository-root configuration files

| File | Runs? | Referenced? | Verdict |
|---|---|---|---|
| `pages.yml`, `quality-gate.yml`, `site-health.yml` (root) | No. GitHub executes only `.github/workflows/`. The root copies are older and smaller (e.g. pages.yml 1073 vs 2040 bytes) | No reference in the 202 workflow, script, docs and editorial files scanned; room mentions refer to the `.github` versions. `gh workflow run pages.yml` resolves by file name inside `.github/workflows/` | Safe to delete after owner approval. Residual check before deletion: scan `website/` and `data/` |
| `build.gradle`, `settings.gradle`, `gradle.properties` + `app/` (4 files, `MainActivity.java`) | No CI builds it; no wrapper; no references | None | Not a stray config: a dormant Android project. Do not delete without an owner decision on the Android app |

## 6. Plans (not executed)

Each task is one small PR, independently testable and revertible; none changes published content without prior approval.

**T1 Source links (F1).** Prerequisite: ChatGPT/owner approve each replacement (or a labelled archive fallback) per article. Scope: only the URL and, if the editor requires, the link text; no wording changes. Test: script that requests every external link in the changed articles and fails on 404/410; `site-health` after merge. Rollback: revert the PR. Order: DOE group first (4 links, one root cause), then UK safety sources (WaterSafe, Electrical Safety First, United Utilities), then product documents.
**T2 Guides images (F2).** Step 1: asset-only PR adding the 32 `-640.jpg` files beside their originals (resize of existing heroes, no new imagery). Step 2: none for srcset (generator already handles it). Step 3 (optional, separate PR): emit `width`/`height` in `card()` using the image dimensions. Tests: after rebuild, cards with a JPEG of at least 700 px and no `srcset` must be 0; Playwright layout-shift measurement on `guides.html` at 390 px before and after. Rollback: revert; the generated pages rebuild on deploy. Constraint: image curation is an editorial lane; confirm with the owner that plain resizing is in scope.
**T3 Article QA in CI (F3).** Add to `PAGES`: `how-to-fix-damp-crawl-space-humidity`, `reduce-bathroom-condensation`, `where-to-put-water-leak-sensors`, `what-can-you-plug-into-a-smart-plug`, `choose-bathroom-exhaust-fan`, `macerating-toilet-basement-bathroom` (largest, table-heavy, interactive and recently published). The existing loop already checks overflow, console errors, H1, images and link names in light and dark at mobile and desktop (about 24 extra page loads). Requires owner approval (protected file). Test: workflow run on the PR head, then on `main`. Rollback: revert. If a new check fails, fix it in its own PR; do not weaken the check.
**T4 Root files (F4).** After owner approval: one PR deleting the three root workflow copies; first scan `website/` and `data/` for references. Rollback: revert.

## 7. Not verified, and what would verify it

- **Mobile performance (LCP, CLS, scores):** the free PageSpeed quota was exhausted from the audit host and no browser could run there. Needs a PageSpeed API key, a Lighthouse CI step, or a real-device run by the owner.
- **Search Console figures:** at 2026-12-05 ~08:35 UTC the Composio Search Console toolkit reported no active connection for this session (GitHub is active). No Search Console number in this record comes from a live query.
- **Article-page runtime errors in a real browser:** covered only by static checks until T3.

## 8. Status update (same day, after the owner delegated routine technical fixes)

| Finding | Action | PR | State when recorded |
|---|---|---|---|
| F2 | 32 `-640.jpg` thumbnails added (generator unchanged) | #567 | CI passed on head `d78a94e`; not merged |
| F3 | Six articles added to `visual_qa.py` | #568 | First run failed on a real defect (below); fix added; CI on head `4b00e5a` see PR |
| New | `what-can-you-plug-into-a-smart-plug` is 559 px wide at a 390 px viewport (bare URL link text without a break point); 17 articles use bare URL link text | #568 (CSS `overflow-wrap:anywhere`) | see PR |
| F4 | Two inert root workflow copies deleted; `site-health.yml` kept (6-hourly schedule never ran; owner decision) | #572 | CI see PR |
| Tables | Already fixed by #576-#578 (cards for 3+ columns, 2-column tables fit). Verified in Chromium on `main`: 0 of 124 tables need a swipe | - | verified |
| F1 | 6 of 14 dead sources repaired (1 live replacement, 4 archive captures of removed DOE pages incl. FEMP PDF); 8 left open with no verified source, 1 unverifiable (FDA) | #573 | CI see PR; content review required |

No PR has been merged by Claude.

### Later the same day

- F3 / #568 now covers 21 article pages at 390, 320 and 1280 px in light and dark; CI passed with 4,112 checks and 0 failures. The 16 articles that scrolled sideways on phones on `main` are all in the permanent coverage.
- F2: the optional width/height change is withdrawn. Card images have fixed CSS heights or aspect ratios, and a Chromium run measured layout shift 0 on Guides, four hubs and ten articles at 390 px (lab measurement, local server).
- F5: #586 adds the missing icon links to `small-bathroom-easier-to-clean` (all checks passed). `og:site_name`, titles and descriptions stay in the ChatGPT lane.

## 9. Search Console, first live read (2026-12-06; corrected 2026-12-07)

**Source and filters.** Search Console API `searchanalytics.query` through the connected Composio account `hpw-search-console`; property `https://home-project-wise.github.io/home-project-wise/` (owner permission); search type `web`; data state `final`; aggregation `auto`; no dimension filters; date range 2026-09-05 to 2026-12-04 (the property has data from 2026-10-01; a query from 2026-10-01 returns the same totals). Reports used: no dimension, `date`, `page`, `query`, `query+page`, `device`, `country`. Row limits (1,000 to 5,000) were not reached by any single-dimension report.

**Totals.** 35 clicks, 5,497 impressions, CTR 0.64%, average position 17.7. Weekly impressions: 150 (week 43), 397 (45), 562 (47), 1,230 (48), 2,392 (49); clicks 14 in each of the last two weeks.

**Devices (corrected).** Query with the single dimension `device`, three rows:

| Device | Impressions | Clicks | Average position |
|---|---|---|---|
| Mobile | 3,009 | 21 | 13.0 |
| Desktop | 2,415 | 13 | 24.0 |
| Tablet | 73 | 1 | 5.9 |
| Sum | 5,497 | 35 | |

The earlier version of this record said mobile 2,283 / desktop 2,022 / tablet 46. Cause: those numbers were added up from a two-dimension query (`device` x `country`) with `row_limit` 50; the API returns the top rows only, so about 1,146 impressions (21%) were missing. The country figures in the first version came from the same query. Corrected (single dimension `country`): USA 2,999 impressions / 18 clicks (unchanged), UK 518 / 5, Canada 435 / 3, India 117 / 2, Brazil 162 / 0, Australia 94 / 0.

**Pages (corrected count).** The page report has 53 rows. 52 of them are URLs in the 98-URL sitemap; the 53rd is the redirect stub `articles/stop-kitchen-counter-clutter.html` (48 impressions, 1 click), which is not in the sitemap. So 46 sitemap URLs have no impressions. Largest pages: `what-can-you-plug-into-a-smart-plug` 1,154 impressions (position 6.0, 8 clicks), `smart-devices-keep-going-offline` 626, `how-to-hang-large-wall-art-without-damage` 423, `macerating-toilet-basement-bathroom` 351, `where-to-put-water-leak-sensors` 312.

**Queries.** Crawl-space queries sit at positions 54-90 ("wet crawl space", "how to fix moisture crawlspace"), condensation queries at 62-89. Queries such as "smart plug vs hair dryer / electric grill / blender" rank at positions 1-3.6 with no clicks (about 50 impressions together). Only 8 queries have 20 or more impressions, so no ranking or CTR conclusion is statistically firm; the query report omits anonymised queries.

**Sitemap.** One sitemap, last submitted 2026-12-04, `isPending: true`, 0 errors, 0 warnings.

**URL inspection (corrected list).** Tool `GOOGLE_SEARCH_CONSOLE_INSPECT_URL`, property above, run once on 2026-12-06 for the 46 minus 14 = 32 sitemap URLs listed below: the 26 articles and the 6 other pages that had no impressions at that time. (Not inspected: the other 14 sitemap URLs without impressions.) Results: **10 indexed + 21 unknown to Google + 1 crawled, currently not indexed = 32.** The 21 unknown are 16 articles and 5 other pages (`rug-size-calculator`, `drywall-plaster-calculator`, `concrete-slab-calculator`, `budget-planner`, `home-checkup`). By group: articles 26 = 9 indexed + 16 unknown + 1 not indexed; other pages 6 = 1 indexed + 5 unknown. The first version of this record said 17 unknown, which was wrong.

| # | Page (path under the property) | Index status (coverageState) | Verdict | Last crawl | Google canonical = page |
|---|---|---|---|---|---|
| 1 | `articles/smart-switch-three-way-lighting-circuit.html` | Submitted and indexed | PASS | 2026-12-06 | yes |
| 2 | `articles/choose-a-smart-smoke-and-co-alarm.html` | Submitted and indexed | PASS | 2026-12-06 | yes |
| 3 | `articles/share-matter-device-apple-home-google-home-alexa.html` | Submitted and indexed | PASS | 2026-12-05 | yes |
| 4 | `articles/organize-small-kitchen-without-pantry.html` | URL is unknown to Google | NEUTRAL | - | - |
| 5 | `articles/matter-cameras-which-platforms-support-them.html` | URL is unknown to Google | NEUTRAL | - | - |
| 6 | `articles/smart-locks-local-remote-no-internet.html` | Submitted and indexed | PASS | 2026-12-03 | yes |
| 7 | `articles/how-to-install-a-floating-shelf-on-drywall.html` | URL is unknown to Google | NEUTRAL | - | - |
| 8 | `articles/plug-in-power-meter-vs-smart-plug-energy-monitoring.html` | Submitted and indexed | PASS | 2026-11-25 | yes |
| 9 | `articles/how-to-find-and-operate-your-main-water-shutoff.html` | Submitted and indexed | PASS | 2026-11-24 | yes |
| 10 | `articles/protect-pipes-from-freezing-and-burst-pipe-response.html` | URL is unknown to Google | NEUTRAL | - | - |
| 11 | `articles/how-much-weight-can-drywall-anchors-hold.html` | Submitted and indexed | PASS | 2026-11-24 | yes |
| 12 | `articles/how-to-fix-a-sticking-interior-door.html` | Submitted and indexed | PASS | 2026-11-26 | yes |
| 13 | `articles/how-to-replace-a-cracked-floor-tile.html` | URL is unknown to Google | NEUTRAL | - | - |
| 14 | `articles/how-to-repair-or-replace-kitchen-drawer-slides.html` | URL is unknown to Google | NEUTRAL | - | - |
| 15 | `articles/how-to-install-flooring-transition-strips.html` | URL is unknown to Google | NEUTRAL | - | - |
| 16 | `articles/how-to-fix-a-squeaky-wood-floor.html` | URL is unknown to Google | NEUTRAL | - | - |
| 17 | `articles/how-to-adjust-kitchen-cabinet-hinges.html` | URL is unknown to Google | NEUTRAL | - | - |
| 18 | `articles/how-to-prepare-a-subfloor-for-lvp.html` | URL is unknown to Google | NEUTRAL | - | - |
| 19 | `articles/do-you-need-a-thread-border-router.html` | URL is unknown to Google | NEUTRAL | - | - |
| 20 | `articles/how-to-calculate-wallpaper-rolls-pattern-repeat.html` | URL is unknown to Google | NEUTRAL | - | - |
| 21 | `articles/choose-bathroom-exhaust-fan.html` | Crawled - currently not indexed | NEUTRAL | 2026-10-29 | yes |
| 22 | `articles/right-rug-size-painters-tape-test.html` | URL is unknown to Google | NEUTRAL | - | - |
| 23 | `articles/what-size-dehumidifier-crawl-space.html` | Submitted and indexed | PASS | 2026-11-28 | yes |
| 24 | `articles/make-small-living-room-feel-bigger.html` | URL is unknown to Google | NEUTRAL | - | - |
| 25 | `articles/fix-wobbly-furniture.html` | URL is unknown to Google | NEUTRAL | - | - |
| 26 | `articles/quiet-entryway-storage.html` | URL is unknown to Google | NEUTRAL | - | - |
| 27 | `rug-size-calculator.html` | URL is unknown to Google | NEUTRAL | - | - |
| 28 | `drywall-plaster-calculator.html` | URL is unknown to Google | NEUTRAL | - | - |
| 29 | `budget-planner.html` | URL is unknown to Google | NEUTRAL | - | - |
| 30 | `home-checkup.html` | URL is unknown to Google | NEUTRAL | - | - |
| 31 | `concrete-slab-calculator.html` | URL is unknown to Google | NEUTRAL | - | - |
| 32 | `editorial-policy.html` | Submitted and indexed | PASS | 2026-11-29 | yes |

**Interpretation, not verified.** Unknown pages were published between 2026-09-24 and 2026-12-04 and are all linked from `guides.html`. A possible cause is that the live sitemap listed only part of the articles before the 2026-12-04 rebuild and Google has not yet processed the new sitemap. The data cannot confirm this, and some indexed pages were published after some unknown ones. Re-check once between 2026-12-09 and 2026-12-11.

**Limits.** Tiny volumes; inspection reflects Google's last crawl, not the live page; anonymised queries are not in the query report. No change was made to the site or to Search Console: no sitemap resubmission and no indexing request.

## 10. Deployment and live verification of bundle 2 (`8e82e98`), 2026-12-07 / 08

**Deployment (separate from verification).** GitHub Deployments API, environment `github-pages`, newest first:

| Deployment | Commit | Created (UTC) | Note |
|---|---|---|---|
| 8369686074 | `861e472` | 2026-12-08 05:24:55 | current live build (run 47994068807, success) |
| 8358551176 | `8e82e98` | 2026-12-07 19:44:53 | Claude's re-run, attempt 3 of run 47763264906: older build replaced newer content |
| 8345751385 | `3044237` | 2026-12-07 11:03:19 | success |
| 8345480474 | `53533d6` | 2026-12-07 10:50:59 | success |
| 8341521224 | `8e82e98` | 2026-12-07 07:38:36 | re-run attempt 2, failed at Deploy |
| 8340263632 | `8e82e98` | 2026-12-07 06:22:41 | attempt 1, failed at Deploy (GitHub: "Deployment failed, try again later") |

The older build was live from 19:44:53 on 7 December to 05:24:55 on 8 December. A GitHub Actions incident ("degraded availability for Actions", started 19:29 UTC on 7 December per the public status feeds) is why the re-run requested at 19:30 stayed queued and could not be cancelled. The cause of the rollback is Claude's re-run of a commit that was no longer the tip of `main`; the repair came from the later push.

**Verification of the live site (`861e472`).** Method and results are in the operations-room entry: HTTP (99 pages, 325 images), the 59 lines added by bundle 2 present in the served files, repository unit tests against the live code (13/13, 14/14, 81/0), and a Chromium probe of the published site (99 of 100 checks pass; the one failure is the known 390 px overflow of `what-can-you-plug-into-a-smart-plug`, fixed in #568, unmerged).
