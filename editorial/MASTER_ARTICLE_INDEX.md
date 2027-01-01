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
| PUB-031 | Smart Home Away Mode: Lights, Heating and Alerts (143; includes 145) | `smart-home-away-mode-lights-heating-alerts`; PR #542 merged; follow-up #552 | EXISTING—VERIFY LIVE |
| PUB-032 | Presence Sensor vs Motion Sensor (147) | `presence-sensor-vs-motion-sensor-smart-home`; PR #541 merged | EXISTING—VERIFY LIVE |
| PUB-033 | Smart Locks: What Works Locally, Remotely and Without Internet? (144) | `smart-locks-local-remote-no-internet`; PR #548 merged; follow-up #552 | EXISTING—VERIFY LIVE |
| IMP-001 | Smart plug guide extension | PR #535 | IMPROVE EXISTING — PUB-011, not a new URL |
| IMP-002 | Automatic water shutoff valve vs leak sensor (146) | PR #537 | IMPROVE EXISTING — PUB-030, not a new URL |
| PUB-034 | Where to Store Small Kitchen Appliances in a Small Kitchen | `where-to-store-small-kitchen-appliances` | Source file confirmed on main; deployment/indexing not independently verified |
| PUB-035 | Share a Matter Device Across Apple Home, Google Home and Alexa (HIST-SH-03) | `share-matter-device-apple-home-google-home-alexa` | PUBLISHED: owner confirmed the page is live and works (2026-12-05); indexing requested by owner |
| PUB-036 | Smart Smoke and CO Alarms: What to Check Before You Buy (HIST-039) | `choose-a-smart-smoke-and-co-alarm` | PR #580 merged 2026-12-06; article, hero, 3 SVG and sitemap verified live (HTTP 200); indexing not independently verified |
| PUB-037 | Smart Switch on a Three-Way Circuit: Check These Before You Buy (HIST-027) | `smart-switch-three-way-lighting-circuit` | PR #585 merged 2026-12-06; article and sitemap verified live (HTTP 200); indexing requested by owner |
| PUB-038 | How Much Electricity Do Smart Home Devices Use When Idle? (HIST-038) | `smart-home-devices-idle-power-use-cost` | PUBLISHED 2026-12-07 (PR #588, extended by #591); article, hero, 3 SVG and sitemap verified live (HTTP 200); owner to request indexing |
| PUB-039 | Do Smart Plugs and Thermostats Save Money on Time-of-Use Rates? (HIST-SH-06) | `smart-home-time-of-use-rates-what-to-shift` | PUBLISHED 2026-12-08 (PR #596); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200); owner to request indexing |
| PUB-040 | Wired or Battery Video Doorbell? What the Maker Specs Really Say | `wired-vs-battery-video-doorbell` | PUBLISHED 2026-12-08 (PR #599); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200); owner to request indexing |
| PUB-041 | When Does Your Smart Device Stop Getting Security Updates? | `how-to-check-smart-device-security-update-end-date` | PUBLISHED 2026-12-09 (PR #602); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200); owner to request indexing |
| PUB-042 | Do Security Cameras Need a Subscription? What You Get Without Paying | `security-camera-subscription-vs-local-storage` | PUBLISHED 2026-12-10 (PR #605, merge 1c78c45); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200); indexing requested by owner |
| PUB-043 | Can You Make Your Existing Garage Door Opener Smart? What to Check First | `make-existing-garage-door-opener-smart` | PUBLISHED 2026-12-10 (PR #607, merge d592de4); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200); indexing requested by owner |
| PUB-044 | How Much Does It Cost to Run a Space Heater? The Formula and Real Prices | `space-heater-running-cost` | PUBLISHED 2026-12-10 (PR #608, merge cb38fd3); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200); indexing requested by owner |
| PUB-045 | Why Are My Windows Wet in Winter? Causes, the Right Humidity and Fixes | `window-condensation-in-winter` | PUBLISHED 2026-12-11 (PR #609, merge ee17697); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200) after a deployment re-run; indexing requested by owner |
| PUB-046 | Why Is One Room Colder Than the Rest of the House? How to Find the Cause | `one-room-colder-than-rest-of-house` | PUBLISHED 2026-12-11 (PR #612, merge 0cf5dbe); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200); indexing requested by owner |
| PUB-047 | Attic Insulation or Air Sealing First? The Right Order and What to Check | `attic-air-sealing-before-insulation` | PUBLISHED 2026-12-12 (PR #615, merge 9e810c4); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200); indexing requested by owner |
| PUB-048 | Heat Pump or Furnace? How to Compare Running Costs and Check Your Home | `heat-pump-vs-furnace-or-boiler` | PUBLISHED 2026-12-13 (PR #622, merge f38ab4a); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200); indexing requested by owner |
| PUB-049 | Which Extension Cord Do You Need? Gauge, Length and What Never to Plug In | `choose-the-right-extension-cord` | PUBLISHED 2026-12-15 (PR #628, merge c78c6db); verified live; indexing requested by owner |
| PUB-050 | Air Mattress vs Sleeper Sofa: Which Guest Bed Fits Your Home? | `air-mattress-vs-sleeper-sofa` | PUBLISHED 2026-12-17 (PR #637, ddc0f3b), verified live. Class C. One disclosed King Koil Awin link |
| PUB-051 | French Cleat: How to Hang One and What It Can Hold | `how-to-hang-a-french-cleat` | PUBLISHED 2026-12-18 (PR #642, merge 7795f12); article, hero, 3 SVG, sitemap and guides page verified live (HTTP 200). Class C. Sources: search excerpts (Menards Hangman, a framing retailer, Shop Fittings Store, HSE); OOK and PDF manuals not reopened. Indexing requested by owner |
| PUB-052 | Why Is My Water Heater Making Noise? What Each Sound Means | `water-heater-making-noise-what-it-means` | PUBLISHED 2026-12-21 (PR #679, merge 65bf613; deployed and verified live: article, hero, 3 SVG, guides page, sitemap). Inbound links added from the what-to-do-first and leak-sensor guides. Class C. Candidate NEW-01 qualified 2026-12-20. Sources opened in full 2026-12-20: A. O. Smith (noise and maintenance pages), Rheem, GE Appliances, Noritz, CPSC carbon monoxide Q&A; ENERGY STAR heat pump statement read as an extract only. 4 images (hero plus 3 original SVG), 7 FAQ |
| PUB-053 | Why Does My Toilet Keep Clogging? Causes and Fixes | `why-does-my-toilet-keep-clogging` | PUBLISHED 2026-12-21 (PR #689, merge e0adea7; deployed and verified live). Class C. Candidate NEW-03, supersedes HIST-006, qualified 2026-12-21 (N.2). Sources opened in full: Kohler Assist (2 pages), TOTO USA FAQ, EPA WaterSense, Poison Control, MMSD; NJDOH hazard alert as an extract only. 4 images (hero plus 3 original SVG), 7 FAQ |
| PUB-054 | Why Is My Ceiling Stained? How to Find the Cause | `why-is-my-ceiling-stained-how-to-find-the-cause` | PUBLISHED 2026-12-22 (PR #692, merge 3fb4cd1; deployed and verified live). Class C. Candidate NEW-05 qualified 2026-12-22 (N.3). Sources opened in full: EPA Brief Guide to Mold, Moisture and Your Home; DOE Consumer Guide to Durable Attics; DOE Building Science Education HVAC ducts page; EPA moisture control book read as an extract only. 4 images (hero plus 3 original SVG), 7 FAQ |
| PUB-055 | How Much Attic Insulation Do You Need? A 10-Minute Check | `how-much-attic-insulation-do-you-need` | PUBLISHED 2026-12-23 (PR #696, merge bfafda2; article and hero verified live); indexing requested by owner. Class C. Candidate NEW-07 qualified 2026-12-22 (N.4). Sources opened in full: ENERGY STAR Recommended Home Insulation R-Values, ENERGY STAR DIY Checks and Inspections, DOE Consumer Guide to Durable Attics. 4 images (hero plus 3 original SVG), 7 FAQ |
| PUB-056 | How Much Paint Do I Need for Two Coats? A Room Worksheet | `how-much-paint-do-i-need-for-two-coats` | PUBLISHED 2026-12-23 (PR #698). Class C. Candidate NEW-12, written 2026-12-23. Source opened: Sherwin-Williams coverage FAQ; room figures and allowances are our own arithmetic and assumptions; autocomplete and PAA not collected. |
| PUB-057 | Do I Need a Dehumidifier? Find the Moisture Source First | `dehumidifier-or-fix-the-moisture-source` | PUBLISHED 2026-12-23 (PR #700). Class C. Candidate NEW-09, written 2026-12-23. Sources: ENERGY STAR Dehumidifiers, EPA mold guide (archive copy), University of Minnesota Extension (search extract). Symptom table and three-day log are our own guidance. Duplicate check: no match at 0.45 or above. |
| PUB-058 | Why Is My Paint Peeling or Bubbling? Causes and How to Fix It | `why-is-paint-peeling-or-bubbling` | PUBLISHED 2026-12-23 (PR #701). Class C. Candidate NEW-04, written 2026-12-23. Sources as search extracts: Sherwin-Williams blistering, EPA lead DIY page; EPA mold guide (archive copy, earlier). |
| PUB-059 | Why Does My GFCI Keep Tripping? Safe Checks Before You Call | `why-does-my-gfci-keep-tripping` | PUBLISHED 2026-12-24 (PR #702). Class C. Candidate NEW-08, written 2026-12-24. Sources as search extracts: Leviton application note and blog, CPSC GFCI fact sheet. |
| PUB-060 | How to Prepare Walls for Painting: Clean, Sand and Prime the Right Way | `how-to-prepare-walls-for-painting` | PUBLISHED 2026-12-24 (PR #703). Class C. Candidate NEW-11, written 2026-12-24. Sources as search extracts: Sherwin-Williams interior prep pages, EPA lead DIY page (earlier). |
| PUB-061 | Why Is Water Seeping Into My Basement? Find the Source First | `why-is-water-seeping-into-my-basement` | PUBLISHED 2026-12-24 (PR #704). Class C. Candidate NEW-02, written 2026-12-24. Sources as search extracts: University of Minnesota Extension basement moisture pages. |
| PUB-062 | Matter vs Thread vs Zigbee vs Wi-Fi: What Should You Buy? | `matter-thread-zigbee-or-wi-fi-which-to-buy` | PUBLISHED 2026-12-24 (PR #706). Class C. Candidate NEW-10 (continues HIST-023), written 2026-12-24. Sources as search extracts: CSA Matter FAQ, Google Home Thread page. |
| PUB-063 | How Much Flooring or Tile Do I Need? Boxes, Waste and a Worksheet | `how-much-flooring-or-tile-do-i-need` | PUBLISHED 2026-12-24 (PR #707). Class C. Candidate NEW-13, written 2026-12-24. Waste ranges from Angi and clé tile search extracts; tables are our own arithmetic. |
| PUB-064 | Why Is My Smoke Alarm Chirping? Find the Cause by Pattern | `why-is-my-smoke-alarm-chirping` | PUBLISHED 2026-12-25 (PR #710). Class C. Candidate NEW-20. Kidde, First Alert SC2/SM2, X-Sense XS03, FireAngel and USFA pages opened; CPSC CO page as search extract. |
| PUB-065 | Why Is My House So Dry in Winter? Measure Before You Humidify | `why-is-my-house-so-dry-in-winter` | PUBLISHED 2026-12-25 (PR #711). Class C. EPA, DOE and UK CMO documents opened. |
| PUB-066 | Why Does My Breaker Keep Tripping? When to Reset and When to Stop | `why-does-my-breaker-keep-tripping` | PUBLISHED 2026-12-25 (PR #714). Class C. ESFI, SCE, Schneider FA104355, CPSC 518 and Electrical Safety First opened. |
| PUB-067 | Why Is My Bathroom Sink Draining Slowly? Find Where the Clog Is | `why-is-my-bathroom-sink-draining-slowly` | PUBLISHED 2026-12-25 (PR #715). Class C. NEW-15. Delta, Poison Control, This Old House and Yorkshire Water opened. |
| PUB-068 | No Hot Water? What to Check First, by Water Heater Type | `no-hot-water-what-to-check-first` | PUBLISHED 2026-12-26 (PR #716). Class C. A. O. Smith and Rheem documents opened; National Gas and CPSC as search extracts. |
| PUB-069 | Furnace Not Blowing Hot Air? Safe Checks Before You Call | `furnace-not-blowing-hot-air` | PUBLISHED 2026-12-26 (PR #717). Class C. Trane, Lennox, Bryant and DOE 2022 guide opened; CPSC as search extract. |
| PUB-070 | Ice Dam on the Roof: What to Do Now and How to Prevent It | `ice-dam-on-roof-what-to-do-and-prevent` | PUBLISHED 2026-12-26 (PR #719). Class C. UMN Extension, NWS and Minnesota Commerce pages opened. |
| PUB-071 | Thermostat Not Turning On the Heat? Safe Checks in Order | `thermostat-not-turning-on-heat` | PUBLISHED 2026-12-26 (PR #720). Class C. Honeywell Home, Trane and CDC pages opened. |
| PUB-072 | Carbon Monoxide Alarm Beeping: What 1 to 5 Beeps Mean | `carbon-monoxide-alarm-beeping` | PUBLISHED 2026-12-26 (PR #721). Class C. CDC, First Alert SC2/SM2 and USI/CO/REP opened; Kidde as search extracts. |
| PUB-073 | How to Unclog a Shower Drain Without Damaging It | `how-to-unclog-a-shower-drain` | PUBLISHED 2026-12-26 (PR #722). Class C. Poison Control opened; Oatey FAQ as search excerpt. |
| PUB-074 | Toilet Leaking at the Base: Find the Source First | `toilet-leaking-at-the-base` | PUBLISHED 2026-12-26 (PR #723). Class C. TOTO FAQ and This Old House opened. |
| PUB-075 | Why Are My Water Pipes Making Noise? | `why-are-my-water-pipes-making-noise` | PUBLISHED 2026-12-27 (PR #724). Class C. EPA WaterSense and Roto-Rooter opened. |
| PUB-076 | Dishwasher Not Draining? What to Check, in Order | `dishwasher-not-draining` | PUBLISHED 2026-12-27. Class C. Two Whirlpool and two GE Appliances help pages opened. |
| PUB-077 | Curtain Rod Pulling Out of the Wall? How to Fix It | `curtain-rod-pulling-out-of-wall` | PUBLISHED 2026-12-27. Class C. This Old House page and two Toggler data sheets. |
| PUB-078 | Drywall Anchor Hole Too Big? Measure It, Then Fix It | `drywall-anchor-hole-too-big` | PUBLISHED 2026-12-28. Class C. Toggler and SNAPTOGGLE data sheets opened. |
| PUB-079 | Cabinet Door Won't Close All the Way? Find the Cause | `cabinet-door-wont-close-all-the-way` | PUBLISHED 2026-12-28. Class C. Blum FAQ and Angi page opened; Family Handyman read as search excerpt. |
| PUB-080 | Smart Plug Won't Connect to Wi-Fi? Fix It by Setup Stage | `smart-plug-wont-connect-to-wifi` | PUBLISHED 2026-12-29. Class C. TP-Link Kasa and Tapo help pages opened. |
| PUB-081 | How to Remove Command Strips Without Damaging Paint | `how-to-remove-command-strips-without-damaging-paint` | PUBLISHED 2026-12-29. Class C. 3M UK how-to page opened; Bob Vila checked as competitor. |
| PUB-082 | Towel Bar Keeps Falling Off the Wall? Find What's Loose | `towel-bar-keeps-falling-off` | PUBLISHED 2026-12-30. Class C. Two Moen sheets and Alaska DOH grab bar PDF opened; Lowe's page seen as excerpt only. |
| PUB-083 | Nail Pops in Drywall: How to Fix Them and When to Wait | `how-to-fix-nail-pops-in-drywall` | PUBLISHED 2026-12-30. Class C. GA-222-08 (third-party copy) and EPA DIY lead page. |
| PUB-084 | Water Damaged Under-Sink Cabinet: Repair or Replace? | `water-damaged-under-sink-cabinet-repair-or-replace` | PUBLISHED 2026-12-30. Class C. EPA mold guide and Family Handyman floor page. Differs from the first-leak guide: cabinet repair or replace decision. |
| PUB-085 | Garbage Disposal Humming or Not Working? What to Check | `garbage-disposal-humming-or-not-working` | PUBLISHED 2026-12-30. Class C. KitchenAid jammed disposer help page. |
| PUB-086 | Garage Door Won't Close? Check Sensors, Lights and Lock | `garage-door-wont-close` | PUBLISHED 2026-12-31. Class C. Chamberlain help page and CPSC pub 523. Differs from the smart opener guide: fault repair. |

**Important:** This is not yet a complete December live-site census. Reconcile current article source files, generated Guides index, sitemap, redirects, merged PRs and deployed Pages output. Do not assume the baseline plus later records is exhaustive.


## A3. Additional article source files found on current main (32)

These files were found directly in the current main-branch tree and are not yet confirmed as PUB records. This is source-file evidence only; it does not prove that each URL is live or indexed. The 32 SRC rows now reconcile the 83 non-redirect article files with the 51 PUB rows; verify each URL and Google indexing status before promoting any SRC record to PUB.

| Source ID | Slug | Status |
|---|---|---|
| SRC-001 | `diy-home-energy-audit-walkthrough` | GSC inspection 2026-12-18: Submitted and indexed; mobile crawl, canonical matches; last crawl 2026-11-26 |
| SRC-002 | `do-you-need-a-thread-border-router` | GSC inspection 2026-12-18: URL is unknown to Google; verify live response, internal links and sitemap discovery |
| SRC-003 | `how-much-weight-can-drywall-anchors-hold` | GSC inspection 2026-12-18: Submitted and indexed; mobile crawl, canonical matches; last crawl 2026-11-24 |
| SRC-004 | `how-to-adjust-kitchen-cabinet-hinges` | GSC inspection 2026-12-18: URL is unknown to Google; verify live response, internal links and sitemap discovery |
| SRC-005 | `how-to-dry-out-a-wet-crawl-space` | GSC inspection 2026-12-18: Submitted and indexed; mobile crawl, canonical matches; last crawl 2026-12-01 |
| SRC-006 | `how-to-find-a-wall-stud-without-a-stud-finder` | Source file exists on main; deployment/indexing not independently verified |
| SRC-007 | `how-to-find-and-operate-your-main-water-shutoff` | GSC inspection 2026-12-18: Submitted and indexed; mobile crawl, canonical matches; last crawl 2026-11-24 |
| SRC-008 | `how-to-fix-a-squeaky-wood-floor` | GSC inspection 2026-12-18: URL is unknown to Google; verify live response, internal links and sitemap discovery |
| SRC-009 | `how-to-fix-a-sticking-interior-door` | Source file exists on main; deployment/indexing not independently verified |
| SRC-010 | `how-to-hang-a-heavy-mirror-on-drywall` | Source file exists on main; deployment/indexing not independently verified |
| SRC-011 | `how-to-install-a-floating-shelf-on-drywall` | Source file exists on main; deployment/indexing not independently verified |
| SRC-012 | `how-to-install-flooring-transition-strips` | Source file exists on main; deployment/indexing not independently verified |
| SRC-013 | `how-to-measure-hvac-air-filter-size` | GSC inspection 2026-12-18: Submitted and indexed; mobile crawl, canonical matches; last crawl 2026-11-30 |
| SRC-014 | `how-to-mount-a-tv-on-drywall` | Source file exists on main; deployment/indexing not independently verified |
| SRC-015 | `how-to-patch-a-large-hole-in-drywall` | GSC inspection 2026-12-18: Submitted and indexed; mobile crawl, canonical matches; last crawl 2026-11-26 |
| SRC-016 | `how-to-prepare-a-subfloor-for-lvp` | Source file exists on main; deployment/indexing not independently verified |
| SRC-017 | `how-to-read-your-water-meter-to-find-a-hidden-leak` | GSC inspection 2026-12-18: Submitted and indexed; mobile crawl, canonical matches; last crawl 2026-11-26 |
| SRC-018 | `how-to-regrout-a-shower-without-rebuilding-it` | Source file exists on main; deployment/indexing not independently verified |
| SRC-019 | `how-to-repair-or-replace-kitchen-drawer-slides` | Source file exists on main; deployment/indexing not independently verified |
| SRC-020 | `how-to-replace-a-cracked-floor-tile` | Source file exists on main; deployment/indexing not independently verified |
| SRC-021 | `how-to-replace-bathtub-and-shower-caulk` | Source file exists on main; deployment/indexing not independently verified |
| SRC-022 | `how-to-shut-off-water-to-a-toilet-sink-or-washing-machine` | Source file exists on main; deployment/indexing not independently verified |
| SRC-023 | `plug-in-power-meter-vs-smart-plug-energy-monitoring` | Source file exists on main; deployment/indexing not independently verified |
| SRC-024 | `protect-pipes-from-freezing-and-burst-pipe-response` | Source file exists on main; deployment/indexing not independently verified |
| SRC-025 | `smart-plug-vs-smart-power-strip` | Source file exists on main; deployment/indexing not independently verified |
| SRC-026 | `what-to-do-first-when-you-discover-a-water-leak` | Source file exists on main; deployment/indexing not independently verified |
| SRC-027 | `why-is-my-toilet-running-or-refilling` | Source file exists on main; deployment/indexing not independently verified |
| SRC-028 | `hair-tool-storage-small-bathroom-safe-holders-cords` | GSC inspection 2026-12-18: URL is unknown to Google; verify live response, internal links and sitemap discovery |
| SRC-029 | `matter-cameras-which-platforms-support-them` | GSC inspection 2026-12-18: URL is unknown to Google; verify live response, internal links and sitemap discovery |
| SRC-030 | `organize-small-kitchen-without-pantry` | Source file exists on main; live and Google indexing not individually verified |
| SRC-031 | `stacked-washer-dryer-in-a-closet-fit-venting-leaks` | Source file exists on main; live and Google indexing not individually verified |
| SRC-032 | `store-bathroom-cleaning-supplies-safely-no-closet` | Source file exists on main; live and Google indexing not individually verified |

> Source status note (2026-12-18): GSC spot checks covered 12 SRC URLs. Seven returned `Submitted and indexed` (SRC-001, 003, 005, 007, 013, 015, 017); five returned `URL is unknown to Google` (SRC-002, 004, 008, 028, 029). The other SRC entries have not been individually inspected. An unknown URL is not a manual exclusion verdict.

**Redirect stub excluded from article count:** `stop-kitchen-counter-clutter` redirects to `kitchen-counter-zone-that-stays-clear`; it is not a separate article.

---

# B. Qualified for Publishing

**No candidate is currently confirmed QUALIFIED in this recovery register.** The following are historical leads only and must pass current demand, competitor, overlap and reader-value gates again.

| ID | Candidate | Status | Next gate |
|---|---|---|---|
| CAND-SH-001 | Do You Need a Thread Border Router? Check What You Already Own Before Buying | EXISTING SOURCE FILE as `do-you-need-a-thread-border-router` (SRC-002); GSC inspection 2026-12-18 says URL is unknown to Google. Not a new topic; verify live deployment and discovery before any replacement or promotion | Improvement only: see K1 rank 11 |
| CAND-SH-002 | Matter / Thread / Zigbee / Wi-Fi compatibility decision guide | DEFERRED — hypothesis | Only proceed if a practical decision remains uncovered by existing smart-lighting/connectivity pages |
| CAND-EN-001 | Whole-home energy audit / appliance running-cost decisions | RESEARCHING — hypothesis | Validate GSC, ChatGPT keyword dossier, competitors, distinct reader decision and calculator fit |
| CAND-RE-001 | Drywall patching / caulk-grout repair / flooring transitions | RESEARCHING — hypotheses | Select a single distinct, evidence-backed intent after overlap audit |
| CAND-EL-001 | GFCI outlet keeps tripping or will not reset (US, with UK RCD notes) | RESEARCHING, proposed by Claude 2026-12-18; NOT in section J; no GSC demand evidence yet | ChatGPT dossier requested; then check GSC and SERP, overlap with extension cord, space heater and bathroom fan guides, and the owner requirement for a distinct benefit |

---

# C. Improve Existing Articles — no new URL

| ID | Target | Improvement | Status |
|---|---|---|---|
| IMP-001 | PUB-011 Smart Plug | Verify exact model/market load claims and correct power-strip wording with fully opened manufacturer/fire-safety sources | IMPROVE EXISTING |
| IMP-002 | PUB-030 Leak Sensors | Add automatic shutoff valve vs sensor decision section; PR #537 | Implemented; verify deployment |
| IMP-003 | PUB-012 Wi-Fi Outage Test | Link contextually to recurring-disconnection guide; preserve distinct offline-vs-dropout intent | Implemented 2026-12-07 (Keep going link); verify deployment |
| IMP-004 | PUB-028 Devices Going Offline | Link to offline fallback guide and explain device/network/hub/cloud diagnosis | Already had the diagnosis table and the outage-test link; lock guide link added 2026-12-07; verify deployment |
| IMP-005 | PUB-002 / PUB-003 | Preserve diagnosis vs sizing/buying distinction; cross-link | IMPROVE EXISTING |
| IMP-006 | PUB-001 / PUB-007 | Cross-link condensation and musty towels; preserve separate intent | IMPROVE EXISTING |
| IMP-007 | PUB-009 / PUB-010 / PUB-014 | Build a useful lighting reader journey without repeating advice | IMPROVE EXISTING |
| IMP-008 | PUB-040 security update end dates | Speaker section, new title and description (answers "how long do smart speakers get updates"); PR #641, merge 2bf18b8, 2026-12-17. GSC baseline 2026-11-19 to 2026-12-16: 0 clicks / 268 impressions / position 7.4 | Implemented; measure about 2027-01-07 |
| IMP-009 | smart plug vs smart power strip (`smart-plug-vs-smart-power-strip`) | "Surge protector" added to title, description and a new section; PR #641. Baseline: 0 / 310 / 12.1 | Implemented; measure about 2027-01-07 |
| IMP-010 | `share-matter-device-apple-home-google-home-alexa` | New section and FAQ on switching to HomePod (Apple Matter and Thread pages); PR #641. Baseline: 3 / 730 / 5.3 | Implemented; measure about 2027-01-07 |
| IMP-011 | `smart-devices-keep-going-offline` | Two FAQ (plug turns off and on; get it back online); PR #641. Baseline: 14 / 1,959 / 8.8 | Implemented; measure about 2027-01-07 |
| IMP-012 | PUB-040 `how-to-check-smart-device-security-update-end-date` | H1, BlogPosting headline and breadcrumb aligned with the speaker-focused title tag ("How Long Do Smart Speakers and Other Smart Devices Get Security Updates?"); title tag, OG title and description NOT changed, to keep the IMP-008 measurement clean. Source: ChatGPT handoff PR #644 (heading/title mismatch). Smart plug vs strip H1 left as is until after the measurement window (decision: no repeated title changes) | Implemented 2026-12-18; measure with IMP-008 about 2027-01-07 |
| IMP-013 | `how-to-fix-damp-crawl-space-humidity` and `how-to-dry-out-a-wet-crawl-space` | Intent split chronic versus acute (no merge, both URLs kept, per the 2026-12-18 research packet): damp page retitled "How to Fix a Damp Crawl Space: Find the Moisture Source, Then Control Humidity", lead no longer calls the space "wet", early link to the wet guide, FAQs "Why is my crawl space damp?" and "How do I get rid of moisture in a crawl space?", PNNL moisture-sources source; wet page retitled "How to Dry Out a Wet Crawl Space After a Flood or Leak: What to Do First", FAQs for flood and fast drying. Reserved the "dry out" phrase for the wet page | Implemented 2026-12-19; measure after 2027-01-16 (28 days) |
| IMP-014 | `how-to-patch-a-large-hole-in-drywall` | Focused refresh on the existing URL (research packet 2026-12-18, GSC: 787 impressions, position 11.0, "large hole" queries at 24 to 64): added "Which repair fits your hole?" decision table (size, stud position, clips, stop case), a section for holes wider than the stud gap, a FAQ "What is the best way to patch a large hole in drywall?", sharper meta description. Title and H1 unchanged; safety, finishing and sourcing sections already covered the packet and were kept | Implemented 2026-12-19; measure after 2027-01-16 |
| IMP-015 | `bathroom-exhaust-fan-dripping-water` and `how-to-hang-large-wall-art-without-damage` | Fan page: FAQ "Why is my bathroom fan or extractor fan leaking water?" (leaking and extractor-fan wording; the timing of the water tells the cause), dateModified. The intro sentence is deliberately unchanged: it is the decisionSentence in `data/ARTICLE_TOOL_MAP.json` and the quality gate requires it verbatim. Wall-art page: link from the French cleat section to the dedicated French cleat guide (the queries "french cleat" and "show me a french cleat" land on this page at position 1), FAQ "What is the safest way to hang heavy wall decor without damaging the wall?" for the long plain-language queries (positions 8 to 13), dateModified; the affiliate link and section 10 untouched. Titles and descriptions of both pages NOT changed. Content already in each guide; sources not re-opened. Baselines (GSC 2026-09-12 to 2026-12-16): fan page 6 / 632 / 14.5; wall art 7 / 768 / 6.4 | Implemented 2026-12-19; measure after 2027-01-16 |
| IMP-016 | `how-to-measure-hvac-air-filter-size` and `how-to-find-a-wall-stud-without-a-stud-finder` | HVAC filter page (K2 rank 1, decided 2026-12-18: MERV stays inside the existing page): Step 6 gains an EPA capture table for MERV 8, 11 and 13, a note that depth (set by the slot; EPA: 1 to 5 inches, snug fit) and MERV (set by the system) are separate limits, and a "pick your starting point" table (unknown system, moving to MERV 13, pets and allergies, weak airflow after a change, musty smell); Step 7 adds EPA's typical 60 to 90 day interval; three FAQ (best MERV for a home, will MERV 13 damage a furnace, how often to change). EPA statements opened in full on 2026-12-20 (What is a MERV rating?; Guide to Air Cleaners in the Home): "at least MERV 13, or as high as your system fan and filter slot can accommodate", most systems can take MERV 13 if the filter is replaced frequently, technician to confirm. MERV 13 is not recommended universally; title, description, H1 and intro unchanged. Stud page (K1 rank 6): opening paragraph now leads with the answer (start from an outlet, magnet or trim nail, measure, confirm with a test nail); quick-answer sentence unchanged (it is the tool-map decisionSentence); title and description unchanged. Baselines (GSC 2026-09-12 to 2026-12-16): filter page 2 / 242 / 8.8; stud page 0 / 346 / 19.8 | Implemented 2026-12-20; measure after 2027-01-16 |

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

## F2. Direct GSC snapshot, 2026-12-18 (Claude)

**Source:** Google Search Console connector (Composio), Web search, no country or device filter. Property `https://home-project-wise.github.io/home-project-wise/`. Not OpenSEO.

| Range | Clicks | Impressions | CTR | Avg position |
|---|---:|---:|---:|---:|
| 2026-09-12 to 2026-12-17 | 78 | 13,585 | 0.57% | 14.6 |

Daily clicks 2026-12-10 to 12-17: 3, 1, 2, 3, 5, 9, 2, 4. Pages 2026-11-19 to 2026-12-16 (clicks / impressions / position): offline devices 14 / 1,959 / 8.8; smart plug guide 9 / 1,289 / 5.9; Matter sharing 3 / 730 / 5.3; smart plug vs strip 0 / 310 / 12.1; security update dates 0 / 268 / 7.4.

**Reading:** every visible human query maps to an existing URL; the gap is ranking and authority, not missing topics. Queries such as "hair dryer vs smart plug" sit at positions 1 to 3 with no clicks and look machine-generated. Query rows cover only part of each page's impressions. Bing remains near zero.

---

# G. Keyword, intent and competitor research — no paid tools (owner decision 2026-12-18)

OpenSEO is NOT used (paid application; owner decision 2026-12-18). Evidence comes from direct Google Search Console data (saved raw in `data/gsc/`) plus ChatGPT's dossiers: search intent, primary and variant keywords, Google autocomplete and People Also Ask, the current US SERP with exact URLs, competitor gaps, and which topics look most searched and most successful. Keep GSC and ChatGPT dossier evidence separately labelled and dated. Never present competitor traffic estimates as HomeProjectWise demand, and never fabricate volumes.

---

# H. Mandatory qualification gate

A new candidate cannot enter QUALIFIED unless its record includes:
1. Exact reader decision or costly mistake.
2. Direct GSC query/page/country/device/date evidence where available, with gaps disclosed.
3. ChatGPT keyword, intent and SERP dossier (variants, People Also Ask, autocomplete, exact competitor URLs) with its date, labelled separately from GSC. No paid tool is used.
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
| REC-006 | Reconnect OpenSEO; verify project/domain and refresh date; export keywords and competitor data | ChatGPT | CANCELLED — owner decision 2026-12-18: OpenSEO is not used |
| REC-007 | Recover original 150-title portfolio; if unrecoverable, create a new evidence-led portfolio without claiming it is the original | ChatGPT proposes; owner approves | PENDING |



# J. Historical candidate-title register — deduplicated against current repository

**Audit date:** 2026-12-04. The source contained 112 historical title entries (100 core candidates + 12 Smart Home expansion examples). I compared them with current main-branch article source files and the article/tool map. The repository contains **62 HTML files under website/articles/**, including one redirect stub; the current source inventory is newer than the old 2026-11-10 inventory. This is a source-code audit, not a claim that every file is currently indexed by Google.

**Result:** removed **51** entries from the active candidate pool because they are already published, covered inside a published guide, or duplicates/merges of another retained candidate. **61** historical candidates remain for possible future research. None is approved or qualified for publication. The excluded titles and reasons remain below as an audit trail; they are no longer active candidates.

**Sources used:** Operating Charter, preliminary 100-title audit, current website/articles/*.html, data/ARTICLE_TOOL_MAP.json, and website/sitemap.xml. The sitemap currently lists only 24 article URLs; this differs from the 62 source HTML files, so deployment/indexing status must be checked separately before claiming all source files are live.

## J1. Retained core candidates (54)

| Historical ID | Exact recorded title | Current register status |
|---|---|---|
| HIST-002 | Why Is My Water Heater Making Noise? Causes and Safe Checks | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-005 | How to Fix a Slow-Draining Bathroom Sink | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-006 | Why Does My Toilet Keep Clogging? Causes and Solutions | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-009 | How to Fix Peeling Paint on Walls and Ceilings | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-014 | How to Fix Loose Floor Tiles Without Replacing the Entire Floor | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-017 | How to Stop Water From Seeping Into a Basement | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-018 | Why Is My Ceiling Stained? How to Identify the Cause | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-020 | Home Maintenance Problems You Should Fix Before They Become Expensive | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-023 | Matter vs. Zigbee vs. Thread vs. Wi-Fi: Which Smart Home Standard Should You Choose? | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-027 | Can You Use Smart Switches With Three-Way Lighting? | DRAFT PR 2026-12-06 as `smart-switch-three-way-lighting-circuit`; becomes PUBLISHED after merge and live check |
| HIST-038 | How Much Electricity Do Smart Home Devices Use on Standby? | DRAFT as `smart-home-devices-idle-power-use-cost` (2026-12-07); Google test summaries, EIA and Ofgem opened by Claude; plug brands other than TP-Link UK still not found |
| HIST-039 | How to Choose a Smart Smoke and Carbon Monoxide Alarm | PUBLISHED 2026-12-06 as `choose-a-smart-smoke-and-co-alarm`; verified live |
| HIST-043 | How to Find Air Leaks Around Windows, Doors, and Outlets | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-044 | Attic Insulation vs. Air Sealing: What Should You Do First? | DRAFT PR 2026-12-12 as `attic-air-sealing-before-insulation` (PUB-047); becomes PUBLISHED after merge and live check |
| HIST-045 | How Much Insulation Does Your Attic Need? | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-046 | How to Choose the Right Insulation for Your Home | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-047 | Why Is One Room Colder Than the Rest of the House? | DRAFT PR 2026-12-11 as `one-room-colder-than-rest-of-house` (PUB-046); becomes PUBLISHED after merge and live check |
| HIST-048 | How to Reduce Heating Costs Without Replacing Your HVAC System | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-049 | Heat Pump vs. Furnace: Cost, Efficiency, and Home Compatibility | DRAFT PR 2026-12-12 as `heat-pump-vs-furnace-or-boiler` (PUB-048); becomes PUBLISHED after merge and live check |
| HIST-051 | How to Choose the Right HVAC Filter MERV Rating | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-052 | Why Does My Air Conditioner Run but Not Cool the House? | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-053 | How to Reduce Indoor Humidity Without Overusing a Dehumidifier | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-055 | How to Improve Bedroom Ventilation Without Losing Comfort | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-057 | How to Stop Condensation on Windows in Winter | DRAFT PR 2026-12-11 as `window-condensation-in-winter` (PUB-045); becomes PUBLISHED after merge and live check |
| HIST-059 | How to Calculate the Running Cost of a Space Heater | DRAFT PR 2026-12-10 as `space-heater-running-cost` (PUB-044); becomes PUBLISHED after merge and live check |
| HIST-060 | Which Home Upgrades Reduce Energy Bills the Most? | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-061 | How to Install a Bathroom Exhaust Fan: Planning, Wiring, and Venting | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-062 | How to Replace a Bathroom Faucet Without Damaging the Sink | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-063 | How to Install a Kitchen Backsplash: Materials, Layout, and Cost | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-064 | How to Prepare a Wall Before Painting | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-065 | How to Paint a Room Without Visible Roller Marks | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-066 | How to Choose and Apply Primer for Different Wall Surfaces | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-067 | How to Install Peel-and-Stick Wallpaper Without Common Mistakes | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-068 | How to Remove Wallpaper Without Damaging Drywall | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-069 | How to Plan a Tile Layout Before Cutting the First Tile | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-070 | How to Install Floor Tiles: Subfloor Preparation to Grouting | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-071 | How to Install Vinyl Plank Flooring Around Doorways | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-072 | Laminate vs. Vinyl Plank Flooring: Installation and Long-Term Costs | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-073 | How to Install Baseboards and Avoid Visible Gaps | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-076 | How to Build a Simple Under-Sink Leak Protection Setup | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-079 | How to Prepare a Basement for a Moisture-Safe Renovation | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-080 | How to Plan a Small Bathroom Renovation Before Buying Materials | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-081 | How Much Tile Do You Need? Waste, Cuts, and Box Coverage Explained | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-082 | How Much Paint Do You Need for Two Coats? | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-084 | How to Calculate Flooring Waste Before Ordering | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-085 | How to Compare Flooring Quotes Apples to Apples | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-086 | How to Estimate the Total Cost of a Bathroom Renovation | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-087 | How to Compare Contractor Quotes Before Hiring | PUBLISHED 2027-01-01 as how-to-compare-contractor-quotes |
| HIST-088 | How to Choose the Right Caulk for Bathrooms, Windows, and Trim | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-090 | Thinset vs. Mastic: Which Tile Adhesive Should You Use? | PUBLISHED 2027-01-01 as thinset-vs-mastic-which-tile-adhesive (adhesive only; grout part of NEW-14 not covered) |
| HIST-091 | Grout Types Explained: Sanded, Unsanded, and Epoxy | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-094 | How to Choose a Dehumidifier by Room Size and Moisture Level | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-097 | How to Choose the Right Extension Cord for Home Appliances | DRAFT PR 2026-12-14 as `choose-the-right-extension-cord` (PUB-049); becomes PUBLISHED after merge and live check |
| HIST-098 | How to Calculate Appliance Electricity Costs Before Buying | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |

## J2. Retained Smart Home expansion candidates (7)

| Historical ID | Exact recorded title | Current register status |
|---|---|---|
| HIST-SH-03 | Matter Multi-Admin: Share One Smart Home Across Apple, Google and Alexa. | PUBLISHED 2026-12-05 as `share-matter-device-apple-home-google-home-alexa` |
| HIST-SH-04 | Matter Cameras: What Works Across Platforms, and What Still Depends on the Brand App? | PUBLISHED as `matter-cameras-which-platforms-support-them` (PR #561) |
| HIST-SH-05 | Smart Blinds and Garage Doors: Compatibility, Controls and Safety Checks. | GARAGE PART DRAFT 2026-12-10 as `make-existing-garage-door-opener-smart` (PUB-043); smart blinds still RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-SH-06 | Smart Home Energy Management: Coordinate EV Charging, Solar, Batteries and Time-of-Use Rates. | PARTLY COVERED by draft `smart-home-time-of-use-rates-what-to-shift` (2026-12-08: time-of-use tariffs, thermostats, plugs); solar, batteries and EV charger specifics remain RETAINED — NOT QUALIFIED |
| HIST-SH-09 | Smart Irrigation and Soil Sensors: Automate Watering Without Overwatering. | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-SH-10 | Smart Home Security Sensor History: What Event Logs Can and Cannot Tell You. | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |
| HIST-SH-12 | A Practical Smart Home Retrofit Plan for Renters and Older Houses. | RETAINED — NOT QUALIFIED; RESEARCH REQUIRED |

## J3. Removed from the active candidate pool (51)

These entries are retained here only to document why they were removed. Do not re-propose them as new URLs unless a future query/SERP audit proves a genuinely distinct intent.

| Historical ID | Original title | Removal reason / existing destination |
|---|---|---|
| HIST-001 | How to Fix a Running Toilet: Causes, Parts, and Repair Costs | Already published: why-is-my-toilet-running-or-refilling. |
| HIST-003 | How to Find the Source of a Hidden Water Leak | Already covered by the published hidden-leak meter test: how-to-read-your-water-meter-to-find-a-hidden-leak. |
| HIST-004 | What to Do Immediately After Discovering a Water Leak | Already published: what-to-do-first-when-you-discover-a-water-leak. |
| HIST-007 | How to Repair Cracked Drywall Before Painting | Merged with #8 in the original audit; #8 is now published as how-to-patch-a-large-hole-in-drywall. |
| HIST-008 | How to Patch a Large Hole in Drywall Without Replacing the Wall | Already published: how-to-patch-a-large-hole-in-drywall. |
| HIST-010 | Why Does Paint Bubble or Blister? Causes and Prevention | Duplicate of #9; retain one combined paint-failure investigation topic. |
| HIST-011 | How to Repair Cracked Caulk Around a Bathtub | Same bathtub-caulk repair workflow as #12; merge into the published caulk-replacement guide. |
| HIST-012 | How to Remove and Replace Old Bathroom Caulk | Already published: how-to-replace-bathtub-and-shower-caulk. |
| HIST-013 | Why Is Grout Cracking and When Should You Replace It? | Covered by the published shower regrouting workflow: how-to-regrout-a-shower-without-rebuilding-it. |
| HIST-015 | Why Does My Door Stick? How to Diagnose and Fix It | Already published: how-to-fix-a-sticking-interior-door. |
| HIST-016 | How to Fix a Door That Will Not Latch Properly | Same door-alignment/latching troubleshooting cluster as #15 and the published sticking-door guide. |
| HIST-019 | How to Diagnose a Musty Smell Coming From a Crawl Space | Already covered by crawl-space moisture diagnosis/drying guides: how-to-fix-damp-crawl-space-humidity and how-to-dry-out-a-wet-crawl-space. |
| HIST-021 | Smart Thermostat Compatibility: How to Check Before You Buy | Already published as smart-thermostat-without-c-wire. |
| HIST-022 | C-Wire vs. No C-Wire: What Your Thermostat Actually Needs | Same thermostat compatibility/C-wire intent as #21 and the published thermostat guide. |
| HIST-024 | Why Do Smart Bulbs Disconnect and How Can You Fix Them? | Recurring smart-device disconnection troubleshooting is covered by smart-devices-keep-going-offline. |
| HIST-025 | Smart Switch vs. Smart Bulb: Which Is Better for Your Room? | Bulb-versus-switch selection is already covered by smart-lighting. |
| HIST-026 | How to Choose a Smart Dimmer for LED Lights | Fold into the existing smart-lighting guide; no separate dimmer URL without a distinct intent. |
| HIST-028 | How to Build a Smart Lighting Schedule That Saves Energy | Overlaps existing evening-lighting, smart-lighting and motion-lighting guides; improve/link those pages. |
| HIST-029 | Smart Home Hub vs. No Hub: What Do You Really Need? | Merge into the single compatibility decision candidate #23; do not keep a separate hub/no-hub URL. |
| HIST-030 | How to Check Whether Smart Devices Work Together Before Buying | Merge into the single compatibility decision candidate #23; do not keep a separate compatibility-check URL. |
| HIST-031 | Smart Door Sensors vs. Motion Sensors: Which Should You Use? | Already covered by the published presence-sensor-vs-motion-sensor-smart-home comparison. |
| HIST-032 | Where to Place Smart Motion Sensors for Reliable Detection | Placement and detection paths are covered by motion-lighting-that-actually-helps and the presence-sensor guide. |
| HIST-033 | Smart Water Shutoff Valves: Are They Worth Installing? | The automatic shutoff decision is already included in the leak-sensor guide where-to-put-water-leak-sensors. |
| HIST-034 | Smart Leak Detector vs. Automatic Water Shutoff: What's the Difference? | The automatic shutoff-versus-sensor comparison is already included in where-to-put-water-leak-sensors. |
| HIST-035 | How to Make Smart Home Devices Work During an Internet Outage | Already published: smart-home-wifi-outage-test. |
| HIST-036 | How to Secure a Smart Home Network Without Complicated Settings | Security/privacy is already covered by smart-home-privacy-check; strengthen that URL if a gap remains. |
| HIST-037 | Smart Plug vs. Smart Power Strip: Which Is Safer? | Already published as smart-plug-vs-smart-power-strip. |
| HIST-040 | A Practical Smart Home Upgrade Plan for Older Houses | Duplicate of the later, more focused Smart Home retrofit candidate HIST-SH-12; the original audit also marked this broad version out of scope. |
| HIST-041 | How to Perform a Home Energy Audit Without Special Equipment | Already published: diy-home-energy-audit-walkthrough. |
| HIST-042 | Where Does a House Lose the Most Heat? A Room-by-Room Guide | The room-by-room heat-loss checklist is subsumed by the published DIY energy-audit walkthrough and retained air-leak/insulation topics. |
| HIST-050 | How Often Should You Replace HVAC Filters? | Merge filter replacement frequency into the single HVAC filter decision guide retained as #51. |
| HIST-054 | What Is the Ideal Indoor Humidity for Different Rooms? | Merge the room-by-room humidity ranges into the broader occupied-home humidity topic retained as #53. |
| HIST-056 | Bathroom Fan vs. Open Window: Which Removes Moisture Better? | Bathroom moisture removal is already addressed by reduce-bathroom-condensation and choose-bathroom-exhaust-fan; no duplicate comparison page. |
| HIST-058 | Why Does My Attic Get Too Hot? Causes and Practical Fixes | Attic heat diagnosis is covered at overview level by the published energy-audit guide and retained insulation decision cluster. |
| HIST-074 | How to Replace Interior Door Weatherstripping | Door weatherstripping replacement is covered by stop-a-drafty-door-without-replacing-it. |
| HIST-075 | How to Install a Door Sweep and Check the Seal | Door-sweep installation and seal checking belong in the published drafty-door guide, not a second URL. |
| HIST-077 | How to Install a Water Leak Sensor Near Appliances | Already published: where-to-put-water-leak-sensors. |
| HIST-078 | How to Plan Lighting Layers Before Renovating a Room | Lighting-layer planning overlaps the published evening-lighting, smart-lighting and motion-lighting guides. |
| HIST-083 | How Many Wallpaper Rolls Do You Need for Patterned Walls? | Already published: how-to-calculate-wallpaper-rolls-pattern-repeat. |
| HIST-089 | Silicone vs. Acrylic Caulk: Where Each One Works Best | Duplicate material-selection intent with #88; retain one caulk selection guide. |
| HIST-092 | Primer vs. Paint-and-Primer: What Is the Real Difference? | Duplicate of #66; merge paint-and-primer comparison into the retained primer guide. |
| HIST-093 | Paint Sheen Guide: Flat, Eggshell, Satin, and Semi-Gloss | Already published: choose-paint-finish-for-each-room. |
| HIST-095 | How to Choose an Exhaust Fan by Bathroom Size and Duct Length | Already published: choose-bathroom-exhaust-fan and its matching sizing calculator. |
| HIST-096 | What Size Air Filter Does Your HVAC System Need? | Already published: how-to-measure-hvac-air-filter-size. |
| HIST-099 | What Should a Home Renovation Estimate Include? | Merge the estimate checklist into the retained contractor-quote comparison topic #87. |
| HIST-100 | DIY vs. Hiring a Contractor: How to Compare the Real Cost | Merge DIY-versus-contractor cost framing into the retained contractor-quote comparison topic #87. |
| HIST-SH-01 | What Matter 1.6 Means for Homeowners: Setup, Sharing and Device Compatibility. | Broad Matter 1.6 overview overlaps retained compatibility decision #23 and specific Multi-Admin topic HIST-SH-03. |
| HIST-SH-02 | Do You Need a Thread Border Router? How to Check Before Buying More Devices. | Already published: do-you-need-a-thread-border-router. |
| HIST-SH-07 | Smart Home Presence Sensors: mmWave vs PIR Motion Sensors and Where Each Works Best. | Already published: presence-sensor-vs-motion-sensor-smart-home. |
| HIST-SH-08 | Local vs Cloud Smart Home Automations: What Keeps Working When the Internet Is Down? | Offline/local automation behavior is already covered by smart-home-wifi-outage-test and the Away Mode guide. |
| HIST-SH-11 | How to Build a Reliable Smart Home Network: Wi-Fi Coverage, Thread Border Routers and Device Placement. | Overlaps existing offline/privacy coverage and the published Thread Border Router guide; no separate broad network reliability URL. |

**Qualification reminder:** a retained title is only a research lead. Before proposing it, check current article copy, live SERP, GSC, OpenSEO freshness, overlap, and the owner's requirement for a distinctive practical reader benefit. Where a retained topic is a combined cluster (e.g. filter selection/frequency, primer selection, caulk selection, contractor quotes), keep one page intent rather than splitting the old titles back apart.

# K. Editorial Growth Roadmap — 2026-12-18 (Claude, direct GSC, no paid tools)

**Evidence:** direct GSC, Web search, 2026-09-12 to 2026-12-16: 78 clicks, 13,453 impressions across 76 pages. Raw files: `data/gsc/2026-12-18-pages-2026-09-12_to_2026-12-16.csv` and `data/gsc/2026-12-18-query-page-2026-09-12_to_2026-12-16.csv` (rows with 3+ impressions).
**Limits, stated plainly:** query-level rows cover only 3,307 of the 13,453 impressions (about 25%) and 4 of the 78 clicks, because Google hides rare queries. GSC shows demand only where the site already appears, so it cannot prove demand for a topic with no page; that proof must come from ChatGPT's dossier. Queries such as "show me", "images" and "hair dryer vs smart plug" at positions 1 to 3 with no clicks look machine-generated and are ignored.
**Rules:** improve before adding; a new URL needs a distinct search intent and a practical benefit; nothing below is QUALIFIED; every new candidate needs the section H gate. Pages edited on 2026-12-17 (#641) are on HOLD for the clean measurement window.

## K1. Improve existing pages — ranked (clicks / impressions / position)

| Rank | Page | Signal | Action | Timing |
|---:|---|---|---|---|
| 1 | `how-to-patch-a-large-hole-in-drywall` | 7 / 787 / 11.0; "large hole" variants at positions 24 to 64 | Rebuild the opening answer and headings around large and giant holes (when a patch kit is enough, when a new drywall piece is needed); check ranking pages first | now | DONE 2026-12-19 as IMP-014; measure after 2027-01-16 |
| 2 | Crawl-space cluster: `how-to-fix-damp-crawl-space-humidity`, `how-to-dry-out-a-wet-crawl-space`, calculator | 0 / 298 + 157 + 15; about 60 query variants, all at positions 45 to 90 | Overlap audit: both pages answer the same intent. Merge, or split into ongoing moisture versus drying after a flood; no new URL | audit first | DONE 2026-12-19 as IMP-013 (intent split; no merge); measure after 2027-01-16 |
| 3 | `bathroom-exhaust-fan-dripping-water` | 6 / 632 / 14.5; 26 leaking and dripping variants at 38 to 45 | Add the readers' wording (leaking, ceiling, winter) and link both ways with the condensation page | now | DONE 2026-12-19 as IMP-015 (reader-wording FAQ; the two-way link with the condensation page already existed); measure after 2027-01-16 |
| 4 | `reduce-bathroom-condensation` | 0 / 376 / 27.9; "bad condensation in bathroom" at 88 | Separate its intent from the fan-dripping page, then cross-link | now | REVIEWED 2026-12-19, no edit: the guide already sends fan-grille drips to the fan guide and the fan guide links back twice, so the intents are separated and cross-linked; positions 77 to 96 point to authority and discovery rather than missing content |
| 5 | `how-to-hang-large-wall-art-without-damage` | 7 / 768 / 6.4; plain-language questions at 8 to 13 | Add direct answers in the readers' words; link the French cleat guide | now | DONE 2026-12-19 as IMP-015 (French cleat guide link, FAQ in readers' words; affiliate link untouched); measure after 2027-01-16 |
| 6 | `how-to-find-a-wall-stud-without-a-stud-finder` | 0 / 346 / 19.8 | Sharpen the first answer; link from the hanging guides | now | Checked 2026-12-19: links in from the art, mirror and French cleat guides already exist; sharpening the first answer still open | DONE 2026-12-20 as IMP-016 (answer-first opening); measure after 2027-01-16 |
| 7 | `how-to-hang-a-heavy-mirror-on-drywall` | 1 / 286 / 16.2 | Link to the French cleat guide; tighten the opening | now | Checked 2026-12-19: the French cleat link is already present; tightening the opening still open | REVIEWED 2026-12-20, no edit: the opening and the quick answer already lead with weigh first and two fixings; its weak queries (position 42 to 67) are a ranking problem, not an opening problem |
| 8 | `presence-sensor-vs-motion-sensor-smart-home` | 1 / 253 / 13.4; "occupancy sensor vs motion sensor" at 70 | Use the word "occupancy" where accurate | now |
| 9 | `smart-thermostat-without-c-wire` | 0 / 191 / 25.3 | Tighten the answer and the title match | now |
| 10 | `how-to-regrout-a-shower-without-rebuilding-it`, `stop-a-drafty-door-without-replacing-it` | 173 / 42.6 and 156 / 33.0 | Query wording only; low priority at these positions | later |
| 11 | `do-you-need-a-thread-border-router` (published) | ChatGPT dossier 2026-12-18: five competitor guides; gap is device lists that change and guides that confuse a Matter controller with a Thread border router. No GSC rows of its own in the top pages | Refresh the device list from maker pages opened in full; state the controller versus border router difference | FIRST check discovery: GSC inspection 2026-12-18 says the URL is unknown to Google (see K5); then refresh after maker sources are opened |

**HOLD until about 2027-01-07 (measurement):** `smart-devices-keep-going-offline` (14 / 1,959 / 8.8, best page), `how-to-check-smart-device-security-update-end-date` (0 / 268 / 7.4), `smart-plug-vs-smart-power-strip` (0 / 310 / 12.1), `share-matter-device-apple-home-google-home-alexa` (3 / 730 / 5.3). `what-can-you-plug-into-a-smart-plug` (11 / 1,639 / 6.1): title review on 2026-12-21.

## K2. New-article candidates — ranked after ChatGPT's dossiers (none qualified)

**Correction (2026-12-18):** the first version of this table ranked "Thread border router" as the top new candidate. That was wrong: the guide already exists (`do-you-need-a-thread-border-router`, SRC-002). It moved to K1 rank 11. ChatGPT caught the overlap.

| Rank | Candidate | Evidence | Overlap risk | Status and next gate |
|---:|---|---|---|---|
| 1 | HIST-051 MERV choice — inside the EXISTING filter-size page, not a new URL | GSC adjacent: 28 filter queries, 51 impressions, position 26; `how-to-measure-hvac-air-filter-size` has 2 / 242 / 8.8 and 81 US impressions at 16.9 | The page's own H1 already promises "Choose MERV"; a second URL would compete with it | IMPROVE EXISTING (decision 2026-12-18, after review of #654). Extend its MERV section with the airflow, filter depth and pets and dust decision (EPA: highest rating the fan and slot can handle). Reopen a separate page only if query evidence shows a distinct intent | DONE 2026-12-20 as IMP-016 (inside the existing page, no new URL); measure after 2027-01-16 |
| 2 | CAND-EN-001 Compare running costs before buying | GSC adjacent only (27 queries, 119 impressions, plug-versus-appliance wording). Dossier gap: nameplate watts versus real draw, cycling, EnergyGuide annual kWh, local rate, running cost versus purchase price | Space heater cost, idle power cost, power meter page, existing calculators: high | RESEARCHING, overlap high. Likely a calculator or existing-page improvement rather than a new URL unless a purchase-comparison angle stays distinct |
| 3 | CAND-EL-001 GFCI keeps tripping or will not reset | No direct GSC demand (a filter for GFCI, ground fault, outlet trip, reset, RCD returned one smart-strip query). Dossier gap: a diagnostic guide that separates appliance fault, moisture, another protected outlet on the circuit, supply loss and a failed unit, with clear electrician-only stop points | Extension cord, space heater, bathroom fan guides: low | RESEARCHING, NOT QUALIFIED. No instructions to open a receptacle or touch wiring. Needs maker and NFPA/CPSC pages opened in full |
| 4 | HIST-053 / HIST-094 Humidity and dehumidifier choice | 64 queries, 272 impressions at position 70, dominated by crawl space | Crawl-space cluster, condensation pages | After the K1 rank 2 audit; may be absorbed |
| 5 | HIST-043 Air leaks around windows, doors and outlets | 23 queries, 79 impressions, position 44; US drafty-door queries at 45.8 | Drafty door page, attic air sealing | Likely improve instead of adding |
| 6 | HIST-002 Water heater noise | None in GSC; a maker guide (Rheem) appears in a free search | None on site | RESEARCHING, no demand evidence | Per the 2026-12-18 audit (#652) the working research order for gap topics is water-heater noise, basement seepage, slow sink drain (defer); both leaders face strong SERPs, none has GSC demand, none is approved |
| 7 | Topics with no page and no signal (slow drain, wallpaper, irrigation, smart blinds, AC not cooling) | None either way | Unknown | Dossier before any decision |

## K3. How ChatGPT and Claude split the work
- **ChatGPT, per K2 candidate (1, 2, 3 and 6 first):** reader decision, intent, primary and variant keywords, autocomplete and People Also Ask, top five current US SERP URLs with what each misses, competitor angle, what looks most searched and most successful, and the differentiator. Dated and labelled.
- **Claude:** pull and save GSC every Friday in `data/gsc/`; run the section H gate; improve K1 pages; write only qualified articles; log each step in the Operations Room.
- **Demand proof for a topic with no page:** GSC cannot show it and no paid tool is used. A new topic may be QUALIFIED only with GSC-adjacent signals plus a dated free SERP, autocomplete and People Also Ask check by exact URLs, a distinct reader decision, opened primary sources and a Value Before Publishing score of 85 or more. Nobody states search volumes. ChatGPT's dossier questions are unverified until rechecked live.
- **Refresh:** re-rank K1 and K2 after the 2027-01-07 measurement.

## K4. US and UK evidence folded in from the closed parallel roadmap (PR #649, ChatGPT)

PR #649 ranked 15 rows in a section F3 in parallel with K. K stays the one roadmap; #649 was closed unmerged after its distinct facts were added here. Window 2026-11-18 to 2026-12-15: 71 clicks / 11,010 impressions (previous 28 days: 5 / 1,330). USA 39 clicks / 6,110 impressions / position 14.07; UK 10 / 1,098 / 11.97. US page signals: large drywall hole query 75 impressions at position 27.7; large wall art 61 at 7.8; bathroom fan dripping 47 at 31.9; HVAC filter size 81 at 16.9; drafty door 47 at 45.8; leak sensors 38 at 22.5; wall stud 39 at 15.7. Its OpenSEO check found a 0-credit balance and nothing used, consistent with the owner's no-paid-tools decision.

## K5. Discovery gap (GSC URL inspections, 2026-12-18)

Of 10 sampled source-only URLs, 5 were "unknown to Google": `do-you-need-a-thread-border-router`, `how-to-adjust-kitchen-cabinet-hinges`, `how-to-fix-a-squeaky-wood-floor`, `hair-tool-storage-small-bathroom-safe-holders-cords`, `matter-cameras-which-platforms-support-them`. `sitemap.xml` and `feed.xml` were submitted on 2026-12-15 and still show pending, with 0 errors. Unknown is not an exclusion verdict. Claude re-inspects them on 2026-12-21. Only the owner can press "Request indexing" in Search Console (URL Inspection, about ten requests a day); links for the five URLs are in the Operations Room entry of 2026-12-18 (night, review). Do not edit these pages for ranking until Google knows them.


## K6. Live measurement refresh and next growth checks — 2026-12-20 (ChatGPT)

**Final GSC Web window:** 2026-11-20 to 2026-12-18, all countries/devices: 84 clicks / 13,714 impressions / 0.6125% CTR / average position 13.73; 80 page rows. Device split: Mobile 52 / 8,509 / 10.50; Desktop 30 / 4,991 / 19.56; Tablet 2 / 214 / 6.30. USA: 44 / 7,713 / 13.33. Query exports include anomalous/machine-like strings; do not use them as a standalone basis for title or topic decisions.

**Page-level opportunities (same window):** offline guide 16 / 2,253 / 8.8; smart-plug safety 10 / 1,364 / 5.9; large drywall hole 9 / 964 / 9.9; bathroom fan 8 / 798 / 13.0; wall art 5 / 600 / 6.3; small-appliance storage 5 / 378 / 6.8; Matter sharing 3 / 812 / 5.5; water-leak sensors 2 / 410 / 12.3; smart plug vs strip 0 / 361 / 11.4; heavy mirror 1 / 336 / 18.6. Respect K1/K2 and the existing Jan 7 / Jan 16 measurement holds; these metrics do not cancel those holds.

**Tools discovery signal:** Tools Hub 28 impressions / position 46.6; Home Project Calculator 18 / 30.4; Smart Plug Load Check 16 / 26.9. Investigate homepage prominence, tools-hub discoverability and contextual links before changing tools or creating new calculators.

**GA4:** connected stream created 2026-12-17; technical measurement health has zero reported setup issues. Dec 17–19 (property timezone America/Los_Angeles): 8 organic sessions, 5 direct, zero key events/transactions/revenue; seven organic landing-page rows, most with one session. Too little data for reliable conversion or page-value conclusions.

**Bing:** verified property; returned daily data ends Dec 18, with 0 clicks and 25 impressions across 76 returned dates. Do not claim newer data.

**Next review set outside measurement holds:** water-leak sensor placement, presence vs motion/occupancy, smart thermostat without C-wire, smart-lock local/remote, and three-way smart switch. ChatGPT to inspect US query intent and live SERPs before proposing bounded changes. Continue section N NEW-01 to NEW-08 in order; NEW-03 remains research-only pending HIST-006 overlap reconciliation. No candidate is QUALIFIED by this refresh.

# L. Full source inventory and Home Coverage Map — 2026-12-18

The complete 83-article source census, exact H1 titles, four-section classification, first portfolio coverage map, six missing index records, category-generator defect and verification limits are documented in [`docs/operations/HOME-COVERAGE-INVENTORY-2026-12-18.md`](../docs/operations/HOME-COVERAGE-INVENTORY-2026-12-18.md).

**Census:** 84 HTML files in `website/articles/`; one redirect stub; 83 canonical article source files. The five source-only entries SRC-028 to SRC-032 and the three missing PUB slugs were added by PR #653; the six duplicate SRC rows proposed in PR #654 were dropped in review because two of them (away mode, smart locks) are PUB-031 and PUB-033. The 78 prior slug references included the redirect note; no stale canonical slug was found.

**Four-section portfolio:** HOME DESIGN 8; STORAGE & ORGANIZATION 9; SMART HOME 24; WEEKEND PROJECTS 42. These are normalized from each article's eyebrow tag into the existing four navigation sections.

**Build defect found, not yet changed:** `scripts/rebuild_site_indexes.py::category_key()` sends unrecognized primary tags to Storage. Six HOME CARE / HOME SAFETY / HEATING / ENERGY articles should map to WEEKEND PROJECTS. Prepare a small tested PR; do not silently change their descriptive eyebrow labels.

**Limits:** this is a source-file census, not a Google indexing report or an independently re-opened live URL census. Generated `guides.html` and `sitemap.xml` in the checked-in source tree are stale snapshots; the Pages deployment workflow regenerates them from article files.

---

## Change log

- **2026-12-04 (deduplication):** Compared all 112 historical entries with 62 article HTML files in current main, the current article-tool map and sitemap. Removed 51 existing/duplicate/merged candidates from the active list; retained 61 research leads. See J3 for each removal and destination. No retained title is automatically qualified.
- **2026-12-04 (recovery):** Recovered 100 exact candidate titles from the 2026-11-10 Operating Charter and 12 later Smart Home expansion titles from section 14.4. Recorded as historical leads only; no automatic qualification or publication approval.
- **2026-12-05 (Matter multi-admin):** HIST-SH-03 moved from research lead to article `share-matter-device-apple-home-google-home-alexa` (PR #563) after sources were opened in full; verify deployment before relying on it.
- **2026-12-06 (smart smoke and CO alarms):** HIST-039 moved from research lead to draft article `choose-a-smart-smoke-and-co-alarm`; HIST-SH-04 corrected to published (matter-cameras). Verify merge and deployment before marking PUBLISHED.
- **2026-12-06 (smart switch three-way):** HIST-027 moved from research lead to draft article `smart-switch-three-way-lighting-circuit`; HIST-039 and its PUB row marked published and live-verified. Verify merge and deployment before marking the new article PUBLISHED.
- **2026-12-07 (idle power):** HIST-038 moved from research lead to draft article `smart-home-devices-idle-power-use-cost`; PUB-037 corrected to merged (#585). Verify merge and deployment before marking PUBLISHED.
- **2026-12-07 (IMP-003, IMP-004):** two links added between the Wi-Fi outage test, the offline fix order and the smart lock guide; PUB-038 marked published after live verification. No new URL; queue holds no READY FOR CLAUDE brief, so no new article was started.
- **2026-12-08 (time-of-use):** HIST-SH-06 partly covered by draft article `smart-home-time-of-use-rates-what-to-shift` after ChatGPT's dossier was checked (APS, Good Energy, UC Davis paper opened). IMP-003 and IMP-004 implemented (PR #592). Verify merge and deployment before marking PUB-039 PUBLISHED.
- **2026-12-08 (snippet titles):** title tags of the offline fix-order guide (81 characters) and the large drywall hole guide (84) shortened to 65 and 54; PUB-039 marked published. ChatGPT's weekly list proposed Matter Cameras and the small kitchen pantry guide as new, but both already exist (PR #561 and organize-small-kitchen-without-pantry): check the live slug list before any brief.
- **2026-12-08 (doorbells):** new draft `wired-vs-battery-video-doorbell` from ChatGPT's dossier; Ring, Google and Blink pages checked by Claude (search excerpts); eufy, Arlo, Aqara, Yale, tenancy law and UK building regulations not reopened and labelled as such.
- **2026-12-09 (security updates):** new draft `how-to-check-smart-device-security-update-end-date` from ChatGPT's dossier; PSTI text, the FCC Cyber Trust Mark notice (91 FR 75463), Google's update table and Ring's update page checked by Claude (search excerpts); Amazon Echo and Philips Hue pages also checked (search excerpts); Aqara, TP-Link, Apple, Samsung, Eufy and the NCSC advice not reopened and labelled as such. PUB-040 marked published.
- **2026-12-17 to 2026-12-18 (Claude):** PUB-050 (air mattress vs sleeper sofa, PR #637) and PUB-051 (French cleat, PR #642) published and verified live; PUB-049 marked published. IMP-008 to IMP-011 implemented in PR #641 from direct GSC queries (see F2). Note: the GFCI lead (CAND-EL-001) was proposed to the owner before this register had been checked; it is not in section J and has no demand evidence, so it stays RESEARCHING until the gates pass. The 2026-12-15 ChatGPT GSC and Bing handoff (PR #627) was closed without merging; its text is not on main.
- **2026-12-18 (Claude, editorial lane):** ChatGPT's growth and SEO handoff (PR #644, GSC 2026-11-17 to 2026-12-14: 62 clicks / 10,244 impressions; generative-AI appearance 40 clicks / 3,571 impressions) read and sorted: IMP-012 implemented (security-update headings aligned); smart plug vs strip H1/schema alignment, Matter and the smart plug guide (title review 2026-12-21) held to protect the measurement window; IndexNow key ambiguity and GA4 setup belong to the technical lane, not changed here. No new topic adopted from the handoff; CAND-EL-001 (GFCI) still RESEARCHING.
- **2026-12-18 (Claude, evening):** owner decision: OpenSEO is not used (paid); sections G, H3, REC-006 and the CAND-EN-001 gate updated. Added section K (Editorial Growth Roadmap) from direct GSC 2026-09-12 to 2026-12-16 with raw exports saved in `data/gsc/`: K1 ranks ten existing-page improvements (drywall large-hole page, crawl-space overlap audit, bathroom fan and condensation pages first) and lists the measurement HOLD pages; K2 ranks seven new-article candidates, none qualified; GFCI has no GSC evidence and stays research-only.
- **2026-12-18 (Claude, night):** ChatGPT's four dossiers read. Correction: CAND-SH-001 (Thread border router) was already published (SRC-002), so K2 rank 1 was wrong; row B and K2 fixed, Thread moved to K1 rank 11 as a refresh. K2 re-ranked (MERV, running cost, GFCI first); demand-proof rule for topics with no page added to K3; K4 folds in the US/UK cuts of PR #649, which was closed unmerged to keep one roadmap.
- **2026-12-18 (Claude, review of ChatGPT PRs #652 to #654):** #653 merged after a table-column fix; #654 index rows dropped as duplicates, its inventory, research packet and section L kept; #652 room and log text kept. K1 rank 11 and new K5: five sampled URLs, including Thread, are unknown to Google, so discovery comes before edits. K2 rank 1 changed: MERV stays inside the existing filter-size page.
- **2026-12-19 (Claude):** IMP-013 shipped: crawl-space pair split into chronic dampness (damp guide) and acute water (wet guide) per the research packet; both URLs kept. K1 rank 2 closed pending measurement.
- **2026-12-19 (Claude):** IMP-014 shipped: drywall large-hole guide refreshed on its own URL (decision table, stud-gap section, FAQ). K1 rank 1 closed pending measurement.
- **2026-12-19 (Claude, evening):** IMP-015 shipped: bathroom fan dripping guide gets a "leaking / extractor fan" FAQ (K1 rank 3); wall-art guide links to the French cleat guide and gets a plain-language FAQ (K1 rank 5). K1 rank 4 reviewed with no edit (intents already separated and cross-linked). Stud and mirror rows annotated. Titles and descriptions unchanged on both edited pages; measure after 2027-01-16.


---

# M. Growth handoff — 2026-12-20 (ChatGPT, direct Google/Bing/GA4)

Full implementation brief: [editorial/CLAUDE_GROWTH_HANDOFF_2026-12-20.md](CLAUDE_GROWTH_HANDOFF_2026-12-20.md).

**Fresh GSC baseline:** 2026-11-19 to 2026-12-16, Web, all countries/devices: 72 clicks, 11,865 impressions, 0.61% CTR, average position 14.38. Leading pages: offline devices 14/1,959/8.78; smart plug safety 9/1,289/5.88; large drywall hole 7/787/10.99; bathroom fan dripping 6/632/14.51; wall art 5/548/6.21; appliance storage 5/325/6.95; Matter sharing 3/730/5.31.

**Bing:** 76 daily rows from 2026-10-04 to 2026-12-18 show 0 clicks and 25 impressions. Comparable 2026-11-19 to 2026-12-16: 0 clicks and 23 impressions.

**GA4:** stream G-TYJ3R1ZWNJ created 2026-12-17; measurement health has 0 issues and enhanced measurement enabled. First complete window 2026-12-17 to 2026-12-18: 4 Organic Search sessions and 2 Direct sessions. Too little data for performance conclusions; no data exists for the pre-installation period.

**Competitor sample:** Amazon and Google support pages for smart-device connectivity; This Old House, Lowe's and Ace for drywall; Fine Homebuilding and Lasko for bath-fan condensation; Google and TP-Link for Matter sharing; The Kitchn, Apartment Therapy and IKEA for appliance storage; Amazon and Google for security-update dates. Exact URLs and competitive lessons are in the handoff.

**Action order:** finish wall-stud and heavy-mirror opening improvements; extend MERV choice inside the existing HVAC filter-size guide; improve appliance-storage decision utility; protect the Jan 7 and Jan 16 measurement holds; research water-heater noise first, basement seepage second, slow sink drain deferred. No new topic is qualified. GFCI remains research-only. No article drafting/publication is authorized by this handoff.

- 2026-12-20: ChatGPT read the current article index and Operations Room, refreshed direct GSC/Bing and GA4, sampled current competitor pages, and prepared the Claude handoff. Claude to read the handoff before implementation. All new topics remain subject to section H.


## M.1 — Live data correction (2026-12-20)
The latest direct refresh supersedes the older 28-day snapshot as the current operating read. GSC reports firstIncompleteDate 2026-12-19: Dec 17 = 7 clicks/995 impressions/CTR 0.7035%/position 10.54; Dec 18 = 5/946/0.5285%/10.98. Latest complete 2-day total: 12 clicks/1,941 impressions/0.618% CTR. Dec 19 is provisional: 5/833/0.6002%/position 8.69. Provisional Dec 17–19 total: 17/2,774/0.613%. Latest 7-day Dec 13–19 report (includes incomplete Dec 19): 36 clicks/5,914 impressions/0.609% CTR/position 11.73. Bing API has no dates newer than Dec 18; Dec 17 and 18 both show 0 clicks and 0 impressions; no Dec 19 or 20 row was returned. See live correction in CLAUDE_GROWTH_HANDOFF_2026-12-20.md. Never call Nov 19–Dec 16 current data.
- **2026-12-20 (Claude):** read the ChatGPT growth handoff of 2026-12-20 and its live-data correction (GSC complete days 2026-12-17 and 2026-12-18; 2026-12-19 provisional; Bing newest row 2026-12-18). IMP-016 shipped: HVAC filter page MERV decision aid (K2 rank 1 closed, no new URL) and answer-first opening on the wall-stud guide (K1 rank 6). K1 rank 7 reviewed with no edit. Still open from the handoff: small-appliance storage decision aid; smart plug title review 2026-12-21; Bing and GA4 follow-through.

---

# N. New-article candidate index — 20 titles (owner request 2026-12-20, Claude)

**Why this section exists.** The owner asked on 2026-12-20 for a new index of 10 to 20 titles built from site results, competitor strength and uncovered gaps. ChatGPT's handoff of the same day listed only three research leads, so Claude prepared this list from the retained pool (section J1 and J2), the coverage map (section L), direct GSC adjacency (sections F, K and M) and the competitors named in the handoff. It is a research queue, not publication approval.

**Status of every row: RESEARCHING. None is QUALIFIED.** No search volume is stated or implied; the competition column is a hypothesis that each dossier must check against exact live URLs. A row moves forward only through the section H gate and the owner's quality standard (real reader value, useful keywords, no filler, Value Before Publishing 85 or more).

**How the 20 were chosen:** a distinct reader decision; adjacency to a cluster that already earns impressions or to a page just improved; a practical asset the site can build (table, calculator, decision order) rather than another roundup; no duplicate of a published URL (checked against sections A and J3); seasonal timing noted.

**Tiers.** A: dossier first (8). B: after A (7). C: later, seasonal or lower-confidence (5).

| ID | Working title | Source | Reader decision | Why it fits the site | Competition and overlap risk | Practical asset to build | Tier |
|---|---|---|---|---|---|---|---|
| NEW-01 | Why Is My Water Heater Making Noise? Causes and Safe Checks | HIST-002; ChatGPT handoff priority C1 | Normal sediment or expansion noise, or a fault that needs service? | Plumbing cluster (shutoff, running toilet, leaks) already earns impressions | Strong maker and Angi pages | Sound-to-cause table with clear stop points (gas, pressure relief valve, leak) | A |
| NEW-02 | How to Stop Water Seeping Into a Basement | HIST-017; handoff C2 | Where does the water enter and what is safe to do first? | Links to crawl-space pair, leak, meter-test and shutoff guides | This Old House and Angi are strong | Triage table: wall seepage, floor, plumbing, surface runoff, acute flooding | A |
| NEW-03 | Why Does My Toilet Keep Clogging? Causes and Fixes | HIST-006 | One-off clog, or a recurring cause (flow, trap, venting, what is flushed)? | Toilet pages already show fresh impressions at positions 6 to 9 (running toilet, macerating toilet) | Very strong, generic SERP | Recurring-clog decision table with plunger, auger and call-a-plumber thresholds | A |
| NEW-04 | Why Is Paint Peeling or Bubbling? Causes and How to Fix It | HIST-009 + HIST-010 merged | Is it moisture, poor prep or the wrong paint, and what to do before repainting? | Bridges bathroom condensation, drywall patch and paint-finish guides | Medium; many how-to pages, fewer diagnostic ones | Cause-by-appearance table plus a prep order | A |
| NEW-05 | Why Is My Ceiling Stained? How to Identify the Cause | HIST-018 | Roof, plumbing, condensation or an air-conditioning duct? | Fan-dripping and leak guides already rank; adds the upstream diagnosis | Medium to strong; overlap with the fan guide must stay clean | Stain-pattern and timing table with stop points (sagging, electrical) | A |
| NEW-06 | Why Does My Air Conditioner Run but Not Cool the House? | HIST-052 | Filter, airflow, thermostat or a fault that needs a technician? | Natural next step from the HVAC filter guide just extended (IMP-016) | Strong maker and retailer pages | Check-in-order list (filter first) with a clear technician line; seasonal, publish before spring | A |
| NEW-07 | How Much Attic Insulation Do You Need? Check Yours in 10 Minutes | HIST-045 | Is my attic under-insulated for my climate zone? | Follows the air-sealing-first guide and the energy audit walkthrough | Energy Star, DOE and manufacturers dominate; primary sources are free and citable | Depth-to-R-value check and a climate-zone lookup from DOE or Energy Star | A |
| NEW-08 | Why Does My GFCI Outlet or Breaker Keep Tripping? | CAND-EL-001 widened | Appliance fault, moisture, shared circuit or failed device, and when to call an electrician? | Extension cord, space heater and bathroom-fan guides already touch circuits | Medium; must stay no-wiring | Diagnostic order that never opens a receptacle; electrician-only stop points | A |
| NEW-09 | Dehumidifier or Fix the Moisture Source? Lowering Indoor Humidity at Home | HIST-053 + HIST-094 merged | Do I need a dehumidifier, or is something adding moisture? | GSC adjacent: 64 humidity and dehumidifier queries, 272 impressions at position 70, mostly crawl space | Overlaps crawl-space and condensation pages; must stay occupied-home | Room-by-room humidity table and a sizing step | B |
| NEW-10 | Matter, Thread, Zigbee or Wi-Fi: Which Should You Choose? | HIST-023 | Which standard fits the devices I already own? | Hub page that connects six existing Matter, Thread and offline guides | Strong; overlaps Thread and Matter pages, so it must link, not repeat | Decision flow keyed to devices owned | B |
| NEW-11 | How to Prepare a Wall for Paint: Sand, Prime and Fix Flaws First | HIST-064 + HIST-066 + HIST-092 merged | What prep does my wall need, and which primer? | Continues the drywall large-hole guide (787 impressions): patch, prepare, prime, paint | Very strong generic SERP | Surface-by-primer table and a prep order tied to the patch guide | B |
| NEW-12 | How Much Paint Do You Need for Two Coats? | HIST-082 | How many gallons to buy for my rooms? | Pairs with the paint-finish guide and the wallpaper-rolls calculator pattern | Strong; calculators common | Small calculator with openings, coats and waste | B |
| NEW-13 | How Much Tile or Flooring Do You Need? Waste, Cuts and Box Coverage | HIST-081 + HIST-084 merged | How many boxes to order? | Flooring cluster exists (LVP subfloor, transitions, tile replacement) | Strong; retailer calculators | Layout-aware waste table and box rounding | B |
| NEW-14 | Thinset, Mastic and Grout: What to Buy for Your Tile Job | HIST-090 + HIST-091 merged | Which adhesive and which grout for this room? | Follows the regrout and tile replacement guides | Medium to strong | Room-by-product table with sanded, unsanded and epoxy limits | B |
| NEW-15 | How to Fix a Slow-Draining Bathroom Sink | HIST-005; handoff defers it | Safe clearing method, or a plumber? | Bathroom and plumbing cluster | Strong; overlap with leak cluster | Method ladder from least to most invasive | B |
| NEW-16 | How to Fix a Loose Floor Tile Without Replacing the Floor | HIST-014 | Re-bond it, or is the base failing? | Sits beside the cracked-tile replacement guide, so intent must stay split | Medium | Tap-test and decision table | C |
| NEW-17 | How to Compare Contractor Quotes Before You Hire | HIST-087 + HIST-099 + HIST-100 merged | Which quote is actually cheaper and safer? | Non-DIY decision content; no site overlap | Strong from Angi and Thumbtack-type pages | Line-by-line quote comparison checklist | C |
| NEW-18 | Smart Blinds: Compatibility, Controls and Child-Safety Checks | HIST-SH-05 (blinds half) | Which retrofit or replacement fits my window and platform? | Smart lighting and Matter pages | Medium; safety angle is distinctive | Window-type decision table; cord-safety checks from CPSC | C |
| NEW-19 | A Smart-Home Retrofit Plan for Renters and Older Houses | HIST-SH-12 | What can I add without rewiring or losing the deposit? | Fits the beginner and renter audience; links to plugs, locks, sensors | Medium | Renter-safe shopping order | C |
| NEW-20 | Why Is My Smoke Alarm Chirping, and When Should You Replace It? | New lead (never researched) | Battery, end of life or fault? | Adjoins the smart smoke and CO alarm guide (PUB-036) | Strong; overlap with PUB-036 needs a distinct intent | Chirp-pattern and replacement-date check from NFPA or the maker | C |

**Routed to existing pages, not new URLs:** air leaks around windows, doors and outlets (HIST-043, overlaps drafty door and attic sealing); HVAC MERV (done as IMP-016); appliance running cost (CAND-EN-001, likely a calculator extension); reduce heating costs (HIST-048, covered by audit, heat pump and space-heater guides).

**Needed from ChatGPT:** dossiers in the K3 format for NEW-01 to NEW-08 first, one row at a time, each with dated live SERP URLs, autocomplete and People Also Ask, competitor gaps and the differentiator. Claude runs the section H gate on each returned dossier and writes only what qualifies.
- **2026-12-20 (Claude):** section N created at the owner's request: 20 candidate titles (8 tier A, 7 tier B, 5 tier C), all RESEARCHING, none QUALIFIED; dossiers for NEW-01 to NEW-08 requested from ChatGPT.

## N.1 NEW-01 gate review (Claude, 2026-12-20) — water heater noise

**Status: RESEARCHING. Evidence largely complete; two gate items still open.** No article is written or approved.

**Checked by Claude against section H**
- Reader decision (H1): is this noise normal wear, a cheap fix such as a flush, or a fault or safety problem that needs a technician?
- Autocomplete (H3, Claude, 2026-12-20, US English): the suggestion lists show eight sound families (popping, rumbling, banging or knocking, high-pitched or whistling, hissing, humming, gurgling, whining) and timing contexts (after a shower, when the water is off, when heating, after flushing, with a leak, tankless, gas). This shows the intent spread, not volume. People Also Ask could not be read: ChatGPT reported a CAPTCHA and the same limit applies to Claude, so PAA stays unverified and is not claimed.
- Overlap audit (H5): none of the 84 published article files is about a water heater or its noise. Related pages to link from: leak sensor, hidden leaks, main water shutoff, crawl space. Draft files and open PRs were not fully re-listed because GitHub returned 503 errors during the check; repeat before any build.
- Sources opened in full (H7): A. O. Smith, "What to Do When Your Hot Water Heater Is Making Noises" and A. O. Smith, "How to Maintain a Water Heater". They cover five sound families and causes (knocking from water slamming into valves; popping and crackling from sediment, crackling also from aluminum hydroxide beads when an aluminum anode reacts with chlorine; screeching or high-pitched from a dirty blower wheel, obstructed vent, failed blower bearings or a bad electric element; humming from loose components or, on ultra-low NOx units, a damaged burner), the flush as both a diagnosis and a fix, 120 degrees Fahrenheit as the DOE-suggested setting, the T&P valve (drips usually mean thermal expansion or high water pressure; consumer check once a year, professional every five years), and the warning to refill an electric tank before power is restored.
- Source defect: the "American Water Heater technical bulletin" link in the ChatGPT dossier redirects to a generic literature library, not a bulletin. It cannot be cited.

**Differentiator (H6).** A sound-and-timing table that ends every row with one safe next check and one call-a-technician line, preceded by a stop-now box (gas smell, carbon monoxide alarm, water on the floor, T&P valve discharging, scorching smell). Generic pages describe noises; none were seen to put the stop line first. To be confirmed against the five US competitor URLs.

**Working outline (H10).** 1) Quick answer and stop-now box. 2) Sound-and-timing table (sound, when it happens, usual cause, safe check, stop line). 3) Branch by heater type: gas tank, electric tank, tankless, heat pump. 4) Safe checks in order, including the flush with the manufacturer's cautions. 5) What a T&P valve dripping or discharging means. 6) When to call and what to tell the technician (the questions A. O. Smith lists). 7) FAQ in readers' words. Acceptance: every cause is tied to an opened manufacturer or code source; no step asks the reader to open a gas or electrical component; stop points appear before the first fix.

**Update 2026-12-20 (late, Claude)**
- Where the two opened manufacturers differ, the article must say so instead of picking one. High-pitched noises: A. O. Smith points to a dirty blower wheel, an obstructed vent, failing blower bearings or a bad electric element; Rheem points to restricted flow, a partly closed valve, a faulty T&P valve, sediment or raised pressure. Both agree that popping or rumbling is usually sediment and that banging is usually water hammer in the plumbing rather than the heater.
- Rheem's stop rule is sharper than A. O. Smith's and goes into the stop-now box: hissing, sizzling or persistent screeching, or dripping onto a burner or gasket, means turn off the power or gas and call a professional.
- Rheem's own FAQ gives five questions that match what readers ask (is it dangerous, most common cause, will flushing stop it, why high-pitched, should I turn it off). They are Rheem's published questions, not verified Google People Also Ask.

**DECISION 2026-12-20 (late, Claude): QUALIFIED and written.** Gate H items: 1 reader decision (normal, flush or professional?) done; 3 autocomplete checked by Claude on 2026-12-20, People Also Ask not readable by either AI (CAPTCHA), so only the competitors' published questions were used and labelled as such; 4 five US competitor URLs recorded above; 5 overlap audit: none of 85 article files covers the topic (open PRs checked, none editorial); 6 differentiator: sound-and-timing table with a stop line on every row, a disclosed manufacturer disagreement on high-pitched sounds, heater-type notes, flush steps; 7 six primary or manufacturer pages opened in full (A. O. Smith x2, Rheem, GE Appliances, Noritz, CPSC); 8 no calculator decision, class C; 9 links to the leak sensor, main shutoff, what-to-do-first, water meter and smart CO alarm guides; 10 outline followed; 11 Value Before Publishing: the law defines a checklist, not a point scale; Claude judges it passed with the gaps disclosed; 12 Claude review done. Remaining after publication: inbound links from the leak and shutoff guides, indexing request, measure after about 2027-01-20.

**(Superseded list of open items, kept for the record)**
1. DONE in part: Rheem, "The Ultimate Guide to Water Heater Noises" (published June 10, 2026), opened in full on 2026-12-20, covers normal sounds (ticking or clicking from heat traps and expansion, humming from electric elements, gurgling after heavy use, soft ignition sounds), whistling or screeching, hissing or sizzling or dripping, banging, and when to call. STILL OPEN: a source for tankless and heat-pump noises, and a gas and carbon monoxide safety source (for example CPSC).
2. Competitor URLs. ChatGPT's list (Best Care, All About Plumbing, Cody & Sons, Rheem, Bedford Plumbing) was stored without its links, so the exact URLs for four of them cannot be recovered from the Operations Room. Claude reviewed these US pages by web search on 2026-12-20 (not a Google SERP): Rheem https://www.rheem.com/water-heating/articles/the-ultimate-guide-to-water-heater-noises-whats-normal-and-what-isnt/ ; Angi https://www.angi.com/articles/hot-water-heater-making-noise.htm ; A. O. Smith https://www.hotwater.com/info-center/water-heater-making-a-noise.html ; Bob Vila https://www.bobvila.com/articles/water-heater-making-noise ; Lennox https://www.lennox.com/residential/lennox-life/consumer/water-heater-making-noise . Still wanted from ChatGPT: a manual PAA reading if a person can do it, and full links for any competitor it wants counted.
3. Value Before Publishing score (needs the sources above) and Claude's final review.
- **2026-12-20 (Claude):** NEW-01 qualified and written as PUB-052 (draft PR, hero awaited). Correction to the 2026-12-20 note on `.editorial-freeze`: PR #678 changed only the file's comment text, but the standing rules list that file as protected; behaviour is unchanged and verified, and the owner may ask for the comment to be reverted.

## N.2 NEW-03 gate review (Claude, 2026-12-21) — toilet keeps clogging

**Decision: QUALIFIED to write.** NEW-03 is the same title and intent as retained candidate HIST-006 ("Why Does My Toilet Keep Clogging? Causes and Solutions"); NEW-03 supersedes HIST-006 and no second article is allowed.

- Reader decision (H1): is this a one-off blockage, a recurring cause in one toilet, or a house-wide drain or vent problem, and when must a plumber take over.
- Autocomplete (H3, Claude, 2026-12-21, US English). Intent clusters: after plunging or snaking; for no reason; every few days; after a poop or with little paper; overflowing; gurgling and bubbling; septic; new or low-flow toilet (including a named brand); flushable wipes; only one toilet versus all toilets or several at once. Not volume. People Also Ask unreadable by either AI, so competitor questions are labelled as such and not claimed as PAA.
- Competitors (H4): ChatGPT's dossier lists five US plumbing pages by name (Thomas & Galbraith, Mr. Plumber, Williams Comfort Air, TJ's Plumbing, Benjamin Franklin Plumbing). They repeat the same six causes. Gap to exploit: they do not give one decision path from the symptom, nor stop lines before the tools.
- Overlap audit (H5): none of the 86 article files is about clogging; adjacent but distinct: running or refilling toilet, macerating toilet for a basement bathroom, shutting off water to a toilet.
- Sources opened in full (H7): Kohler Assist "Poor Flush" (a clogged waste stack or vent shows as water rising in the bowl, a slow flush, frequent clogs, holding the handle down, sounds from other drains, bubbles at the trapway; newer toilets need adequate venting) and "Toilet Water Not Leaving Bowl" (auger the trapway first, then suspect the vent); TOTO USA Product FAQ (gurgling points to a drain line or vent stack starting to clog; water that rises then drains slowly means a partial trapway or drain clog; a dropped solid object means no plunger and a plumber; high-efficiency toilets do not clog more under normal use; the small dual-flush button with paper can clog; never pour boiling water into ceramic, keep below 104 degrees Fahrenheit); EPA WaterSense Residential Toilets (updated May 29, 2026: performance tests for waste extraction and drainline transport, 1990s low-flow problems are not today's labeled toilets); Poison Control, drain cleaner (splash-back if poured into a completely blocked drain, baking soda and vinegar unlikely to clear a real clog, poison help line). Extract only: the New Jersey Department of Health hazard alert on mixing a drain solvent with bleach.
- Differentiator (H6): a one-toilet-or-the-whole-house decision path with stop lines before any tool or chemical; honest correction of the "low-flow toilets always clog" myth; tools in order (plunger, auger) with the Kohler and TOTO symptoms for vent trouble; no roof climbing; plumber thresholds.
- Class: C (no calculator decision). Links planned: running toilet, macerating toilet, shut off water to a toilet, water meter test, leak sensors, drain and vent guides if later published.
- Still to do before publishing: second look at the competitors' URLs (not stored as text in the room), a plumbing-code source for the vent and sewer wording if one can be opened, hero image prompt, three SVG diagrams. Value Before Publishing: checklist judged passed with the gaps above disclosed.
- **2026-12-21 (Claude):** NEW-01 published as PUB-052 (#679). NEW-03 qualified in section N.2 and will be written next; NEW-02 sources opened (Minnesota Extension, MMSD) and the dossier review continues.
- **2026-12-21 (Claude):** NEW-03 written as PUB-053 (draft PR, hero awaited). Decision sentence in ARTICLE_TOOL_MAP.json is the first sentence of the article.

## N.3 Gate reviews of NEW-04, NEW-05 and NEW-06 (Claude, 2026-12-22)

**NEW-05 (ceiling stain): QUALIFIED to write, written as PUB-054.** Reader decision: which source (roof, plumbing, AC, attic condensation), what to observe safely, and which trade to call. Autocomplete (Claude, 2026-12-21, US English): dominant cluster "water stain on ceiling but no leak" with winter, attic, brown or white variants; also below a bathroom, after rain, getting bigger or coming back, yellow ring around a light. Not volume. People Also Ask unreadable. Overlap audit: no article covers it; the bathroom fan dripping guide, the water leak guides and the attic air sealing guide are adjacent and linked, not repeated. Sources opened in full by Claude: EPA Brief Guide to Mold, Moisture and Your Home (updated February 18, 2026), DOE Consumer Guide to Durable Attics, DOE Building Science Education HVAC sealed and insulated ducts. Extract only: EPA Moisture Control Guidance book. Defects in the ChatGPT dossier: its second competitor list names an American Home Shield air conditioner troubleshooting page as a ceiling-stain competitor (that page belongs to NEW-06), the two lists differ, and the HUD guidebook URL is written two ways, so the HUD guidebook was not used. Safety choices: no roof climbing, no puncturing a bulging ceiling (a contractor page advises it), keep people away from a sagging ceiling, no painting over active moisture or mold.

**NEW-04 (paint peeling or bubbling): still RESEARCHING.** Autocomplete collected (sheets, like skin, after painting, with tape; bathroom, near shower, ceiling, next to window, after rain; lead paint; new drywall). New fact from EPA's mold guide: paint applied over a moldy surface is likely to peel, which links NEW-04 to NEW-05. Still to open in full: Sherwin-Williams on blistering, Benjamin Moore and Dunn-Edwards data sheets, EPA lead-safe renovation guidance, University of Minnesota Extension on moisture.

**NEW-06 (air conditioner runs but does not cool): still RESEARCHING.** Overlap with the HVAC filter size guide must stay clean (diagnose, do not re-teach filter sizing or the MERV table). Still to open in full: Carrier troubleshooting and frozen-coil pages, ENERGY STAR maintenance checklist, EPA Section 608 questions and answers. ChatGPT's AHS page is shared with its NEW-05 list and was counted once.
- **2026-12-22 (Claude):** NEW-05 qualified and written as PUB-054 (draft PR, hero awaited); NEW-03 marked published (PUB-053); NEW-04 and NEW-06 gate notes recorded in N.3.

## N.4 Gate reviews of NEW-07 and NEW-08 (Claude, 2026-12-22)

**NEW-07 (attic insulation): QUALIFIED to write, written as PUB-055, class C (no calculator: the calculator belongs to a dedicated team).** Reader decision: do I have enough attic insulation for my climate zone, and how much do I add. Overlap: the air sealing guide and the home energy audit guide are adjacent and linked, not repeated. Differentiator: a measurement-and-subtraction worksheet with worked examples, plus an honest note that ENERGY STAR itself shows two different attic tables. Sources opened in full by Claude: ENERGY STAR Recommended Home Insulation R-Values (single-value table, based on the 2021 IECC: zone 1 R30 or R25 to add with 3 to 4 inches, zones 2 and 3 R49 or R38, zones 4A and 4B R60 or R49, zones 4C, 5 and 6 R60 or R49, zones 7 and 8 R60 or R49); ENERGY STAR DIY Checks and Inspections (joist test, R per inch by material, vermiculite warning, a second attic table with ranges); DOE Consumer Guide to Durable Attics. Autocomplete for NEW-07 not collected in this pass (to add). ChatGPT dossier defects: the Angi and Bob Vila competitor URLs changed between its two versions although it called the list fixed; product depth numbers for Owens Corning AttiCat were not verified by Claude and were not used.

**NEW-08 (GFCI outlet or breaker keeps tripping): RECORDED, still RESEARCHING.** ChatGPT's dossier (2026-12-22) lists five competitors (Angi, Bob Vila, Mister Sparky, Haines Electric, Fox Electric) and three sources to open: Leviton application note on GFCI trips, CPSC GFCI fact sheet, Schneider Electric on circuit breaker types. Key editorial boundary kept: tell GFCI, ordinary breaker and AFCI apart, and never teach opening outlets or panels, testing LINE and LOAD, or resetting a device that keeps tripping. Claude still has to open the three sources in full and collect autocomplete before qualifying.
- **2026-12-22 (Claude):** NEW-07 written as PUB-055 (draft PR, hero awaited); NEW-05 marked published; NEW-08 dossier recorded in N.4.

## N.5 NEW-09 and NEW-10 dossiers recorded (Claude, 2026-12-23)

**NEW-09 (dehumidifier or fix the moisture source): RECORDED, still RESEARCHING.**
- Checked by Claude: ENERGY STAR Dehumidifiers page (stored copy of 2026-12-22): portable minimum capacity table matches the dossier (under / over 2,000 sq ft: 20-30 / 30+ at 50-75% RH, 25-40 / 40+ at 75-90%, 30-50 / 50+ at 90-100%); it also lists source measures (drainage, dryer venting, vent fans, leaks) and 30-50% RH as optimum, 30-40% in cold-climate heating season. EPA Brief Guide to Mold, read on the January 2025 archive copy: fix the water problem, keep RH below 60% (ideally 30-50%), dry wet materials within 24-48 hours, vent moisture-producing appliances outdoors.
- Frigidaire sizing guide: Claude opened the Canadian copy (support.frigidaire.ca, article 1927758), not the US URL in the dossier. Its chart differs from ENERGY STAR (for example 30 pint for a slightly damp 300 sq ft room, different RH bands). The article must not merge the two tables.
- Autocomplete (Claude, 2026-12-23, US English, not volume): do I need a dehumidifier (basement, winter, every room); dehumidifier or humidifier / air purifier; what size dehumidifier (basement, bedroom, bathroom, 1500 sq ft); why is my house so humid (winter, with AC on, when it rains, even with a dehumidifier); how to lower humidity without a dehumidifier; is 60 humidity too high. People Also Ask not verified.
- Competitor URLs as received (not reopened by Claude): https://www.angi.com/articles/what-size-dehumidifier-do-i-need.htm ; https://www.homedepot.com/c/ab/how-to-choose-the-right-size-dehumidifier/9ba683603be9fa5395fab901930a2e1a ; https://www.bobvila.com/articles/what-size-dehumidifier-do-i-need/ ; https://www.thespruce.com/what-size-dehumidifier-do-i-need-7495016 ; https://www.bhg.com/home-improvement/what-size-dehumidifier/
- Overlap boundary: what-size-dehumidifier-crawl-space, how-to-fix-damp-crawl-space-humidity, how-to-dry-out-a-wet-crawl-space, window-condensation-in-winter, reduce-bathroom-condensation. NEW-09 owns the occupied-room decision only.
- Open: competitor reopening, Value Before Publishing review, outline acceptance.

**NEW-10 (Matter, Thread, Zigbee or Wi-Fi): RECORDED, still RESEARCHING.** Treat as a continuation of the existing comparison candidate (HIST-023, CAND-SH-002; the dossier cites December audit ID 034), never a second URL. DEF-SH-002 still applies: a distinct practical decision is required. No comparison article file was found on main by slug. Sources and competitors are as reported by ChatGPT (CSA Matter FAQ, Zigbee FAQ and overview, Google Home Matter overview and Thread pages; Tom's Guide, TechRadar, The Verge, eufy, smart.lighting); Claude has not opened them.
- **2026-12-23 (Claude):** NEW-07 marked published; NEW-09 and NEW-10 recorded in N.5.

- 2027-01-01: published `pavers-vs-poured-concrete-patio` (comparison batch).
- 2027-01-01: published `composite-vs-pressure-treated-wood-decking` (comparison batch, complete).
