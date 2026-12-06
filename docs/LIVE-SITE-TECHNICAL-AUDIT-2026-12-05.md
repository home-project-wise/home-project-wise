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
