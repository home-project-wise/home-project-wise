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



# J. Recovered historical candidate-title register

**Recovery result (2026-12-04):** Repository records confirm a 100-title working candidate portfolio in the 2026-11-10 Operating Charter, plus 12 later Smart Home expansion examples in section 14.4. This yields **112 recorded title entries**, not a verified 150-title master list. Some entries may overlap with one another or with published pages; they are preserved as historical leads, not as approved or qualified articles.

**Canonical source files:** [Operating Charter](https://github.com/home-project-wise/home-project-wise/blob/main/docs/HOMEPROJECTWISE-OPERATING-CHARTER-2026-11-10.md) and [100-title preliminary audit](https://github.com/home-project-wise/home-project-wise/blob/main/docs/HOMEPROJECTWISE-ARTICLE-PORTFOLIO-AUDIT-2026-11-10.md). The audit contains repository-level KEEP / MERGE / DUPLICATE / DEFER decisions for the 100-title list; those decisions are preliminary and must be checked against current live pages, current GSC, SERPs and the owner's latest reader-value rule.

## J1. Original 100-title candidate portfolio

| Historical ID | Exact recorded title | Current register status |
|---|---|---|
| HIST-001 | How to Fix a Running Toilet: Causes, Parts, and Repair Costs | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-002 | Why Is My Water Heater Making Noise? Causes and Safe Checks | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-003 | How to Find the Source of a Hidden Water Leak | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-004 | What to Do Immediately After Discovering a Water Leak | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-005 | How to Fix a Slow-Draining Bathroom Sink | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-006 | Why Does My Toilet Keep Clogging? Causes and Solutions | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-007 | How to Repair Cracked Drywall Before Painting | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-008 | How to Patch a Large Hole in Drywall Without Replacing the Wall | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-009 | How to Fix Peeling Paint on Walls and Ceilings | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-010 | Why Does Paint Bubble or Blister? Causes and Prevention | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-011 | How to Repair Cracked Caulk Around a Bathtub | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-012 | How to Remove and Replace Old Bathroom Caulk | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-013 | Why Is Grout Cracking and When Should You Replace It? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-014 | How to Fix Loose Floor Tiles Without Replacing the Entire Floor | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-015 | Why Does My Door Stick? How to Diagnose and Fix It | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-016 | How to Fix a Door That Will Not Latch Properly | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-017 | How to Stop Water From Seeping Into a Basement | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-018 | Why Is My Ceiling Stained? How to Identify the Cause | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-019 | How to Diagnose a Musty Smell Coming From a Crawl Space | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-020 | Home Maintenance Problems You Should Fix Before They Become Expensive | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-021 | Smart Thermostat Compatibility: How to Check Before You Buy | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-022 | C-Wire vs. No C-Wire: What Your Thermostat Actually Needs | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-023 | Matter vs. Zigbee vs. Thread vs. Wi-Fi: Which Smart Home Standard Should You Choose? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-024 | Why Do Smart Bulbs Disconnect and How Can You Fix Them? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-025 | Smart Switch vs. Smart Bulb: Which Is Better for Your Room? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-026 | How to Choose a Smart Dimmer for LED Lights | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-027 | Can You Use Smart Switches With Three-Way Lighting? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-028 | How to Build a Smart Lighting Schedule That Saves Energy | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-029 | Smart Home Hub vs. No Hub: What Do You Really Need? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-030 | How to Check Whether Smart Devices Work Together Before Buying | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-031 | Smart Door Sensors vs. Motion Sensors: Which Should You Use? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-032 | Where to Place Smart Motion Sensors for Reliable Detection | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-033 | Smart Water Shutoff Valves: Are They Worth Installing? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-034 | Smart Leak Detector vs. Automatic Water Shutoff: What's the Difference? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-035 | How to Make Smart Home Devices Work During an Internet Outage | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-036 | How to Secure a Smart Home Network Without Complicated Settings | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-037 | Smart Plug vs. Smart Power Strip: Which Is Safer? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-038 | How Much Electricity Do Smart Home Devices Use on Standby? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-039 | How to Choose a Smart Smoke and Carbon Monoxide Alarm | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-040 | A Practical Smart Home Upgrade Plan for Older Houses | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-041 | How to Perform a Home Energy Audit Without Special Equipment | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-042 | Where Does a House Lose the Most Heat? A Room-by-Room Guide | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-043 | How to Find Air Leaks Around Windows, Doors, and Outlets | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-044 | Attic Insulation vs. Air Sealing: What Should You Do First? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-045 | How Much Insulation Does Your Attic Need? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-046 | How to Choose the Right Insulation for Your Home | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-047 | Why Is One Room Colder Than the Rest of the House? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-048 | How to Reduce Heating Costs Without Replacing Your HVAC System | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-049 | Heat Pump vs. Furnace: Cost, Efficiency, and Home Compatibility | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-050 | How Often Should You Replace HVAC Filters? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-051 | How to Choose the Right HVAC Filter MERV Rating | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-052 | Why Does My Air Conditioner Run but Not Cool the House? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-053 | How to Reduce Indoor Humidity Without Overusing a Dehumidifier | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-054 | What Is the Ideal Indoor Humidity for Different Rooms? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-055 | How to Improve Bedroom Ventilation Without Losing Comfort | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-056 | Bathroom Fan vs. Open Window: Which Removes Moisture Better? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-057 | How to Stop Condensation on Windows in Winter | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-058 | Why Does My Attic Get Too Hot? Causes and Practical Fixes | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-059 | How to Calculate the Running Cost of a Space Heater | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-060 | Which Home Upgrades Reduce Energy Bills the Most? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-061 | How to Install a Bathroom Exhaust Fan: Planning, Wiring, and Venting | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-062 | How to Replace a Bathroom Faucet Without Damaging the Sink | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-063 | How to Install a Kitchen Backsplash: Materials, Layout, and Cost | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-064 | How to Prepare a Wall Before Painting | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-065 | How to Paint a Room Without Visible Roller Marks | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-066 | How to Choose and Apply Primer for Different Wall Surfaces | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-067 | How to Install Peel-and-Stick Wallpaper Without Common Mistakes | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-068 | How to Remove Wallpaper Without Damaging Drywall | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-069 | How to Plan a Tile Layout Before Cutting the First Tile | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-070 | How to Install Floor Tiles: Subfloor Preparation to Grouting | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-071 | How to Install Vinyl Plank Flooring Around Doorways | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-072 | Laminate vs. Vinyl Plank Flooring: Installation and Long-Term Costs | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-073 | How to Install Baseboards and Avoid Visible Gaps | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-074 | How to Replace Interior Door Weatherstripping | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-075 | How to Install a Door Sweep and Check the Seal | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-076 | How to Build a Simple Under-Sink Leak Protection Setup | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-077 | How to Install a Water Leak Sensor Near Appliances | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-078 | How to Plan Lighting Layers Before Renovating a Room | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-079 | How to Prepare a Basement for a Moisture-Safe Renovation | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-080 | How to Plan a Small Bathroom Renovation Before Buying Materials | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-081 | How Much Tile Do You Need? Waste, Cuts, and Box Coverage Explained | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-082 | How Much Paint Do You Need for Two Coats? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-083 | How Many Wallpaper Rolls Do You Need for Patterned Walls? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-084 | How to Calculate Flooring Waste Before Ordering | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-085 | How to Compare Flooring Quotes Apples to Apples | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-086 | How to Estimate the Total Cost of a Bathroom Renovation | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-087 | How to Compare Contractor Quotes Before Hiring | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-088 | How to Choose the Right Caulk for Bathrooms, Windows, and Trim | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-089 | Silicone vs. Acrylic Caulk: Where Each One Works Best | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-090 | Thinset vs. Mastic: Which Tile Adhesive Should You Use? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-091 | Grout Types Explained: Sanded, Unsanded, and Epoxy | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-092 | Primer vs. Paint-and-Primer: What Is the Real Difference? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-093 | Paint Sheen Guide: Flat, Eggshell, Satin, and Semi-Gloss | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-094 | How to Choose a Dehumidifier by Room Size and Moisture Level | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-095 | How to Choose an Exhaust Fan by Bathroom Size and Duct Length | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-096 | What Size Air Filter Does Your HVAC System Need? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-097 | How to Choose the Right Extension Cord for Home Appliances | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-098 | How to Calculate Appliance Electricity Costs Before Buying | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-099 | What Should a Home Renovation Estimate Include? | HISTORICAL CANDIDATE — REVALIDATE |
| HIST-100 | DIY vs. Hiring a Contractor: How to Compare the Real Cost | HISTORICAL CANDIDATE — REVALIDATE |

## J2. Later Smart Home expansion examples (12)

| Historical ID | Exact recorded title | Current register status |
|---|---|---|
| HIST-SH-01 | What Matter 1.6 Means for Homeowners: Setup, Sharing and Device Compatibility. | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-02 | Do You Need a Thread Border Router? How to Check Before Buying More Devices. | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-03 | Matter Multi-Admin: Share One Smart Home Across Apple, Google and Alexa. | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-04 | Matter Cameras: What Works Across Platforms, and What Still Depends on the Brand App? | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-05 | Smart Blinds and Garage Doors: Compatibility, Controls and Safety Checks. | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-06 | Smart Home Energy Management: Coordinate EV Charging, Solar, Batteries and Time-of-Use Rates. | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-07 | Smart Home Presence Sensors: mmWave vs PIR Motion Sensors and Where Each Works Best. | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-08 | Local vs Cloud Smart Home Automations: What Keeps Working When the Internet Is Down? | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-09 | Smart Irrigation and Soil Sensors: Automate Watering Without Overwatering. | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-10 | Smart Home Security Sensor History: What Event Logs Can and Cannot Tell You. | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-11 | How to Build a Reliable Smart Home Network: Wi-Fi Coverage, Thread Border Routers and Device Placement. | SMART HOME EXPANSION — REVALIDATE |
| HIST-SH-12 | A Practical Smart Home Retrofit Plan for Renters and Older Houses. | SMART HOME EXPANSION — REVALIDATE |

**Important:** Do not treat 112 entries as 112 new URLs. First map each title to current published URLs, improvements, merged ideas and the current research queue. The old 100-title list predates the owner's latest rule that every article must deliver a distinctive, non-obvious reader benefit; none is automatically qualified by historical inclusion.

## Change log

- **2026-12-04 (recovery):** Recovered 100 exact candidate titles from the 2026-11-10 Operating Charter and 12 later Smart Home expansion titles from section 14.4. Recorded as historical leads only; no automatic qualification or publication approval.
- **2026-12-04:** Initial recovery register created from `data/CONTENT_INVENTORY.md` (2026-11-10), `docs/ARTICLE-PRODUCTION-QUEUE.md`, Claude's 2026-12-01 Smart Home review, December handoff/PR notes and the direct GSC snapshot. Original 150-title source not yet recovered. Items requiring current deployment verification are explicitly labelled.
