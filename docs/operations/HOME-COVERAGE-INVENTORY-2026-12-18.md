# HomeProjectWise — Full Article Inventory and Home Coverage Map
**Audit date:** 2026-12-18  
**Source of truth inspected:** `home-project-wise/home-project-wise`, branch `main`, `website/articles/`, `editorial/MASTER_ARTICLE_INDEX.md`, `scripts/rebuild_site_indexes.py`, and generated library/sitemap source files.  
**Purpose:** reconcile every article source file, classify the portfolio into the four existing site sections, and establish a defensible starting point for the home-coverage gap analysis.

## 1. Census result and evidence limits

- GitHub `website/articles/` contains **84 HTML files**.
- One file, `stop-kitchen-counter-clutter.html`, is a redirect stub, not a canonical article.
- The source census therefore contains **83 canonical article HTML files**.
- Every article file was opened and its H1 and eyebrow category read; the redirect was identified separately.
- This is a **source-file census**, not a claim that all 83 pages were independently opened on the live Pages deployment or indexed by Google. Indexing must be checked separately in Search Console / URL Inspection.
- `data/ARTICLE_TOOL_MAP.json` currently reports articleCount 84. That count appears to include the redirect stub; do not use it as the canonical article count without correcting the convention.
- The Master Article Index contains 78 distinct article-slug references. Six canonical source files are absent from it (listed in section 3).

## 2. Complete census, classified into the four existing site sections

The first label is the site's primary navigation section. The more specific eyebrow label remains useful as a subtopic, but it does not create a fifth top-level category.

### HOME DESIGN — 8 articles

- Air Mattress vs Sleeper Sofa: Which Guest Bed Fits Your Home? — `air-mattress-vs-sleeper-sofa`
- Better Evening Home Lighting Without Overcomplicating It — `better-evening-home-lighting-without-overcomplicating-it`
- How to make a room feel calmer without buying everything new — `calm-room`
- How to Choose a Paint Finish: Which Sheen for Walls, Trim and Bathrooms — `choose-paint-finish-for-each-room`
- How to Calculate Wallpaper Rolls: Pattern Repeat, Drops and Waste — `how-to-calculate-wallpaper-rolls-pattern-repeat`
- How to Hang Large Wall Art Without Damaging Your Walls — `how-to-hang-large-wall-art-without-damage`
- How to Make a Small Living Room Feel Bigger Without Buying New Furniture — `make-small-living-room-feel-bigger`
- How to Choose the Right Rug Size: The Painter's-Tape Test — `right-rug-size-painters-tape-test`

### STORAGE & ORGANIZATION — 9 articles

- Hair Tool Storage in a Small Bathroom: Safe Spots, Holders and Cords — `hair-tool-storage-small-bathroom-safe-holders-cords`
- Kitchen Counter Zone That Stays Clear — `kitchen-counter-zone-that-stays-clear`
- How to Organize a Small Kitchen Without a Pantry — `organize-small-kitchen-without-pantry`
- Quiet Entryway Storage — `quiet-entryway-storage`
- Reduce Cable Clutter: A Simple System That Stays Serviceable — `reduce-cable-clutter`
- Simple Home Reset That Prevents Weekend Chaos — `simple-home-reset-that-prevents-weekend-chaos`
- How to Stop the Mail and Paper Pile at Home — `stop-mail-and-paper-pile`
- Where to Store Cleaning Supplies in a Bathroom With No Closet — `store-bathroom-cleaning-supplies-safely-no-closet`
- Where to Store Small Kitchen Appliances in a Small Kitchen — `where-to-store-small-kitchen-appliances`

### SMART HOME — 24 articles

- Smart Smoke and CO Alarms: What to Check Before You Buy — `choose-a-smart-smoke-and-co-alarm`
- Do You Need a Thread Border Router? Check What You Already Own Before Buying — `do-you-need-a-thread-border-router`
- How Long Do Smart Speakers and Other Smart Devices Get Security Updates? — `how-to-check-smart-device-security-update-end-date`
- Can You Make Your Existing Garage Door Opener Smart? What to Check First — `make-existing-garage-door-opener-smart`
- Matter Cameras: Which Smart Home Platforms Support Them? — `matter-cameras-which-platforms-support-them`
- Where Motion Lighting Helps — and Where It Just Gets Annoying — `motion-lighting-that-actually-helps`
- Plug-In Power Meter vs Smart Plug Energy Monitor: Which to Buy? — `plug-in-power-meter-vs-smart-plug-energy-monitoring`
- Presence Sensor vs Motion Sensor: Which Is Better for Smart Home Automation? — `presence-sensor-vs-motion-sensor-smart-home`
- Do Security Cameras Need a Subscription? What You Get Without Paying — `security-camera-subscription-vs-local-storage`
- Share a Matter Device Across Apple Home, Google Home and Alexa — `share-matter-device-apple-home-google-home-alexa`
- Smart Plugs and Bulbs Keep Going Offline? A 20-Minute Fix Order — `smart-devices-keep-going-offline`
- How to Set Up a Smart Home Away Mode: Lights, Heating and Alerts — `smart-home-away-mode-lights-heating-alerts`
- How Much Electricity Do Smart Home Devices Use When Idle? — `smart-home-devices-idle-power-use-cost`
- Smart Home Privacy Check: Lock Down Your Devices in 10 Minutes — `smart-home-privacy-check`
- Do Smart Plugs and Thermostats Save Money on Time-of-Use Rates? — `smart-home-time-of-use-rates-what-to-shift`
- What Happens to Your Smart Home When the Internet Goes Down? A 15-Minute Test — `smart-home-wifi-outage-test`
- Smart Bulb or Smart Switch? How to Choose — `smart-lighting`
- Smart Locks: What Works Locally, Remotely and Without Internet? — `smart-locks-local-remote-no-internet`
- Smart Plug or Smart Power Strip: Which Should You Buy? — `smart-plug-vs-smart-power-strip`
- Smart Switch on a Three-Way Circuit: Check These Before You Buy — `smart-switch-three-way-lighting-circuit`
- Smart Thermostat Without a C-Wire: Check First, Then Pick the Fix — `smart-thermostat-without-c-wire`
- What Can You Safely Plug Into a Smart Plug? The Watt-Check Method — `what-can-you-plug-into-a-smart-plug`
- Where to Put Water Leak Sensors: Six Spots That Catch Leaks Early — `where-to-put-water-leak-sensors`
- Wired or Battery Video Doorbell? What the Maker Specs Really Say — `wired-vs-battery-video-doorbell`

### WEEKEND PROJECTS — 42 articles

- Attic Insulation or Air Sealing First? The Right Order and What to Check — `attic-air-sealing-before-insulation`
- Water Dripping From a Bathroom Exhaust Fan? Causes and Fixes — `bathroom-exhaust-fan-dripping-water`
- How to Choose a Bathroom Exhaust Fan: CFM, Noise and Duct Size — `choose-bathroom-exhaust-fan`
- Which Extension Cord Do You Need? Gauge, Length and What Never to Plug In — `choose-the-right-extension-cord`
- DIY Home Energy Audit: A Room-by-Room Walkthrough to Find What to Fix First — `diy-home-energy-audit-walkthrough`
- A Simple Way to Fix Wobbly Furniture Without Guessing — `fix-wobbly-furniture`
- Heat Pump or Furnace? How to Compare Running Costs and Check Your Home — `heat-pump-vs-furnace-or-boiler`
- How Much Weight Can Drywall Anchors Hold? A Manufacturer-Based Guide — `how-much-weight-can-drywall-anchors-hold`
- How to Adjust Kitchen Cabinet Hinges (Gaps, Rubbing and Sag) — `how-to-adjust-kitchen-cabinet-hinges`
- How to Dry Out a Wet Crawl Space: What to Do First — `how-to-dry-out-a-wet-crawl-space`
- How to Find a Wall Stud Without a Stud Finder — `how-to-find-a-wall-stud-without-a-stud-finder`
- How to Find and Operate Your Main Water Shutoff — `how-to-find-and-operate-your-main-water-shutoff`
- How to Fix a Squeaky Wood Floor (Find the Cause First) — `how-to-fix-a-squeaky-wood-floor`
- How to Fix a Sticking Interior Door (Find Where It Rubs) — `how-to-fix-a-sticking-interior-door`
- How to Fix a Damp Crawl Space: Find the Water First, Then Control the Humidity — `how-to-fix-damp-crawl-space-humidity`
- French Cleat: How to Hang One and What It Can Hold — `how-to-hang-a-french-cleat`
- How to Hang a Heavy Mirror on Drywall — `how-to-hang-a-heavy-mirror-on-drywall`
- How to Install a Floating Shelf on Drywall: Studs vs Anchors — `how-to-install-a-floating-shelf-on-drywall`
- How to Install Flooring Transition Strips (T-Molding, Reducer, End Cap) — `how-to-install-flooring-transition-strips`
- What Size HVAC Air Filter Do I Need? Measure the Slot, Check the Fit and Choose MERV — `how-to-measure-hvac-air-filter-size`
- How to Mount a TV on Drywall: Studs, Limits and Wires — `how-to-mount-a-tv-on-drywall`
- How to Patch a Large Hole in Drywall (Check Behind the Wall First) — `how-to-patch-a-large-hole-in-drywall`
- How to Prepare a Subfloor for LVP (Flatness, Moisture, Concrete Tests) — `how-to-prepare-a-subfloor-for-lvp`
- How to Read Your Water Meter to Find a Hidden Leak — `how-to-read-your-water-meter-to-find-a-hidden-leak`
- How to Regrout a Shower Without Rebuilding It — `how-to-regrout-a-shower-without-rebuilding-it`
- How to Repair or Replace Kitchen Drawer Slides (Measure First) — `how-to-repair-or-replace-kitchen-drawer-slides`
- How to Replace One Cracked Floor Tile Without Redoing the Floor — `how-to-replace-a-cracked-floor-tile`
- How to Replace Bathtub and Shower Caulk (Remove, Prep, Seal) — `how-to-replace-bathtub-and-shower-caulk`
- How to Shut Off Water to a Toilet, Sink or Washing Machine — `how-to-shut-off-water-to-a-toilet-sink-or-washing-machine`
- Macerating Toilet in a Basement: How It Works and Its Limits — `macerating-toilet-basement-bathroom`
- How to Protect Pipes From Freezing and Respond to a Burst Pipe — `protect-pipes-from-freezing-and-burst-pipe-response`
- How to Reduce Bathroom Condensation: A Step-by-Step Fix — `reduce-bathroom-condensation`
- How to Make a Small Bathroom Easier to Clean Without Remodeling — `small-bathroom-easier-to-clean`
- How Much Does It Cost to Run a Space Heater? The Formula and Real Prices — `space-heater-running-cost`
- Stacked Washer and Dryer in a Closet: Fit, Venting and Leak Checks — `stacked-washer-dryer-in-a-closet-fit-venting-leaks`
- Stop a Drafty Door Without Replacing It — `stop-a-drafty-door-without-replacing-it`
- How to Stop Bathroom Towels Smelling Musty — `stop-musty-bathroom-towels`
- What Size Dehumidifier Does a Crawl Space Need? A Simple 10-Minute Check — `what-size-dehumidifier-crawl-space`
- What to Do First When You Discover a Water Leak — `what-to-do-first-when-you-discover-a-water-leak`
- Why Your Toilet Keeps Running or Refilling: How to Find the Cause — `why-is-my-toilet-running-or-refilling`
- Why Is One Room Colder Than the Rest of the House? How to Find the Cause — `one-room-colder-than-rest-of-house`
- Why Are My Windows Wet in Winter? Causes, the Right Humidity and Fixes — `window-condensation-in-winter`

## 3. Reconciliation against the Master Article Index

The current Master Article Index contains 78 distinct slug references. The following **six canonical source files are missing from its published/source inventory** and need durable PUB records with exact title, category, status, PR and deployment evidence:

1. `hair-tool-storage-small-bathroom-safe-holders-cords`
2. `organize-small-kitchen-without-pantry`
3. `smart-home-away-mode-lights-heating-alerts`
4. `smart-locks-local-remote-no-internet`
5. `stacked-washer-dryer-in-a-closet-fit-venting-leaks`
6. `store-bathroom-cleaning-supplies-safely-no-closet`

No stale slug references were found in the current index: all 78 indexed slugs correspond to current article source files. The redirect stub `stop-kitchen-counter-clutter` is not a separate canonical article and must not be counted as one.

## 4. Category-generator defect

The current `scripts/rebuild_site_indexes.py` function `category_key()` explicitly maps SMART, DESIGN and PROJECT/REPAIR/MAINTENANCE labels, but sends **every other category to Storage**. Six current articles therefore land in the wrong navigation hub and receive the wrong breadcrumb/related-guide category:

- `attic-air-sealing-before-insulation` — HOME CARE
- `choose-the-right-extension-cord` — HOME SAFETY
- `heat-pump-vs-furnace-or-boiler` — HEATING
- `one-room-colder-than-rest-of-house` — HOME CARE
- `space-heater-running-cost` — ENERGY
- `window-condensation-in-winter` — HOME CARE

Under the owner's four-section taxonomy, these six belong in WEEKEND PROJECTS, not STORAGE & ORGANIZATION. The source census by intended top-level section is 8 / 9 / 24 / 42. The generator's current fallback would instead produce 8 / 15 / 24 / 36. A follow-up PR should make the mapping explicit and fail closed on unknown labels; do not change the article's descriptive eyebrow text merely to satisfy the navigation function.

## 5. Home coverage map — first portfolio-level view

| Home area / reader job | Existing coverage | Initial assessment |
|---|---|---|
| Home design and room planning | Paint finish, wallpaper quantity, rug sizing, lighting, room calm/layout, small living room, guest-bed choice, wall-art hanging | Good basic room-planning coverage; limited breadth in room-by-room renovation decisions. |
| Storage and organization | Entryway, kitchen counters, small kitchen/pantry, appliance storage, bathroom storage, cable and paper control, hair tools, home reset | Strong practical organization cluster; avoid adding generic decluttering topics without demand evidence. |
| Smart home setup and compatibility | Smart lighting/switches, Matter/Thread, sensors, doorbells, cameras, locks, garage opener, smoke/CO alarms, away mode | Broadest buyer-decision cluster; several product/platform pages need freshness checks because compatibility and support change. |
| Smart home reliability, privacy and safety | Offline devices, Wi-Fi outage, privacy, security-update dates, smart-plug load limits, smart power strips | Strong base; prioritize evidence-led maintenance rather than another generic reliability article. |
| Bathroom moisture and ventilation | Fan choice, fan dripping, condensation, musty towels, shower grout/caulk, small-bathroom cleaning | Useful cluster but needs clear intent boundaries between fan leakage, general condensation and crawl-space moisture. |
| Crawl spaces and humidity | Damp-crawl diagnosis, wet-crawl drying, dehumidifier sizing guide and calculator | **Known overlap risk:** the two crawl-space articles may answer the same intent; audit before creating another humidity page. |
| Walls, hanging and drywall | Drywall anchors, stud finding, large-hole repair, TV, shelf, mirror, wall art and French cleat | Strong practical cluster; link paths and distinct jobs should be checked before adding another wall-fixing topic. |
| Floors and surfaces | Subfloor prep, LVP transitions, squeaky floor, cracked tile, regrouting and wallpaper planning | Good DIY execution coverage; buying/selection and whole-room planning are thinner. |
| Water and plumbing response | Main shutoff, fixture shutoffs, water meter, leak first response, leak sensors, running toilet, burst/frozen pipes, macerating toilet | Strong incident-response cluster; avoid duplicate generic leak articles. |
| Heating, insulation and home energy | Home energy audit, attic air sealing, one cold room, heat pump vs furnace, space-heater cost, window condensation, HVAC filter/MERV | Coverage is growing but dispersed across categories; needs a coherent journey and careful overlap checks. |
| Electrical and home safety | Extension-cord choice, smart-plug load, smart power strip, smart smoke/CO alarms | Comparatively thin for common household electrical troubleshooting; GFCI remains research-only until demand, SERP and primary-source gates pass. |
| Kitchen repairs | Cabinet hinges, drawer slides, kitchen storage | Repair coverage is narrow; assess demand before expanding. |
| Laundry and appliance placement | Stacked washer/dryer closet, hair-tool storage, appliance storage | A few useful guides, not yet a full appliance-maintenance cluster. |
| Exterior and outdoor projects | Tools exist for fence, deck, pavers, roof covering, siding and insulation quantities | Article coverage appears thin relative to the tool portfolio; compare tool pages, article links and demand before selecting topics. |

## 6. Immediate conclusions and next sequence

1. Treat 83 as the canonical article-source count at this census date; keep the 84-file count explicitly labelled as files including one redirect.
2. Add the six missing source files to the Master Article Index; reconcile each to a live URL and a PR/deployment record before marking PUBLISHED.
3. Correct the category generator's fallback before the next deployment; otherwise six non-storage guides are placed under Storage.
4. Complete the portfolio map at the cluster level, then compare each gap with GSC, dated free US SERPs/autocomplete/PAA, competitor page quality and opened primary sources.
5. Continue the existing roadmap order: crawl-space overlap audit, then drywall large-hole rewrite. MERV remains the strongest new-topic research lead only if it is distinct from the HVAC filter sizing guide. Running-cost remains high-overlap; GFCI remains RESEARCHING / not qualified.
6. Do not use paid OpenSEO. Do not start a new article from a topic suggestion alone. Keep calculator work with its separate team.

**Verification still required:** direct live-page census / sitemap count, URL Inspection status, and the actual current category output after the last successful Pages deployment. The repository's checked-in `website/guides.html` and `website/sitemap.xml` are generated artifacts and currently show only 24 article URLs; the Pages workflow rebuilds them from article source files at deploy time, so these checked-in snapshots are not proof of the live count.


## 7. Demand and performance comparison using the latest committed GSC export

**Export:** `data/gsc/2026-12-18-pages-2026-09-12_to_2026-12-16.csv` and `data/gsc/2026-12-18-query-page-2026-09-12_to_2026-12-16.csv`.

- Page export: 76 rows, 78 clicks, 13,453 impressions, calculated CTR 0.58%. This is the committed export through 2026-12-16, not a live pull taken during this audit.
- Query-page export: 275 rows. It contains no query text matching `MERV`, `GFCI` or `ground fault`. This export is not a complete search-demand universe, so absence here is not proof of zero demand.
- Strongest existing pages by clicks: Smart Devices Keep Going Offline (14 clicks / 1,959 impressions / position 8.8); What Can You Plug Into a Smart Plug? (11 / 1,639 / 6.1); Large Drywall Hole (7 / 787 / 11.0); Large Wall Art (7 / 768 / 6.4); Bathroom Fan Dripping Water (6 / 632 / 14.5).
- High-impression improvement candidates: Matter Device Sharing (730 / 3 / 5.3); Water Leak Sensors (493 / 2 / 13.2); Macerating Toilet (488 / 1 / 12.7); Bathroom Condensation (376 / 0 / 27.9); Find a Wall Stud (346 / 0 / 19.8); Smart Plug vs Power Strip (310 / 0 / 12.1); Damp Crawl Space (298 / 0 / 67.3); Smart Device Security Updates (268 / 0 / 7.4); HVAC Filter Size (242 / 2 / 8.8).

### MERV candidate — do not create a separate article now

The existing `how-to-measure-hvac-air-filter-size` already has a dedicated “Step 6: Choose MERV within your system's limits”, an original decision graphic, a comparison table row for MERV vs filter size/depth/pressure drop, and an FAQ asking “Should I use MERV 13?”. It explicitly warns against assuming a higher MERV suits every system and advises checking the manual or a technician. The page already has 242 impressions, 2 clicks and average position 8.8 in the GSC export. The query-page export contains five filter-related query rows but no MERV-specific query. A separate MERV page would have substantial intent overlap and cannibalization risk.

Free web research found EPA guidance that recommends MERV 13 or the highest rating the system fan and filter slot can accommodate, with professional confirmation where needed; EPA's technical bulletin also explains the static-pressure, blower-limit and airflow trade-offs. Carrier's current guide covers much the same comparison of MERV 8/11/13, filtration needs and HVAC compatibility. Sources: EPA consumer guide, EPA Indoor airPLUS filtration bulletin, Carrier MERV guide. The correct next action is to keep MERV coverage inside the existing filter-size article and monitor its query data; only consider a new URL if a genuinely distinct query cluster appears.

### GFCI candidate — keep RESEARCHING, not approved for writing

The GSC query-page export has no `GFCI` or `ground fault` query rows and no dedicated GFCI page. Free web search shows a real troubleshooting topic, but the visible results include NFPA guidance, CPSC safety information, manufacturer guidance from Leviton, Fluke technical material and several local electrician pages. The potential value is a safe homeowner decision path, not DIY electrical repair.

Safe editorial boundaries if the topic later qualifies: explain the difference between a GFCI trip and an ordinary breaker overload; safe checks only (unplug connected loads, look for an upstream GFCI, check the breaker, follow the exact device instructions); do not instruct readers to open the receptacle, move LINE/LOAD conductors, bypass protection or repeatedly reset a device that trips again. Refer persistent trips, no-power conditions, heat, moisture, damage or uncertain wiring to a licensed electrician. NFPA says to unplug devices and check nearby/upstream GFCIs and the panel; CPSC says to test GFCIs at least monthly and contact a qualified electrician when the test fails; Leviton instructions show that no incoming power, reversed LINE/LOAD and device lockout can prevent reset. Sources: NFPA, CPSC, Leviton.

### Existing overlap confirmed: crawl-space pair

The two current articles have distinguishable intended jobs:
- `how-to-fix-damp-crawl-space-humidity`: find the water source, cover exposed soil, and add dehumidification only if humidity remains high.
- `how-to-dry-out-a-wet-crawl-space`: acute water entry / standing water, safety, removal, wet insulation/wood, drying and mold/sewage escalation.

However, the GSC query-page export sends overlapping “how to dry out a crawl space” phrases to both pages. The damp-space page has 298 impressions at position 67.3; the wet-space page 157 impressions at position 45.5; both have zero clicks in this export. This supports the already-planned intent-boundary and internal-link audit, not another crawl-space article. Consider making the titles and introductions distinguish chronic dampness/humidity from flooding/standing water after the content audit.

### Updated priority order from this evidence

1. Keep Claude's next task order: crawl-space overlap audit, then the large drywall-hole rewrite. The drywall page has 787 impressions / 7 clicks / position 11.0 and a direct large-hole query with 94 impressions at position 24.2.
2. Review the Matter-sharing page's title/snippet and value proposition: 730 impressions, 3 clicks, position 5.3.
3. Review Bathroom Fan Dripping Water (632 / 6 / 14.5) and Water Leak Sensors (493 / 2 / 13.2) for CTR and intent alignment.
4. Keep MERV inside the existing HVAC filter-size article; no new MERV URL now.
5. Keep GFCI in RESEARCHING; no writing approval yet.
6. Compare thinner home-coverage areas (exterior/outdoor projects, kitchen repairs, broader electrical troubleshooting) against free keyword/SERP evidence before approving any new topic.



## 8. Exterior/outdoor and tool-to-article coverage check

- The public tool registry contains 26 entries. Six tools have explicit supporting-article associations; the other 20 do not. This is not automatically a defect: the Article Tool Map's contract only allows a link when a tool genuinely supports a calculation/check (class A), while class C explicitly says no tool is justified. Do not bulk-add calculator links to unrelated articles.
- The thin exterior/outdoor article coverage is real at the source level: the registry includes decking, fence, pavers, roof-covering and siding/cladding quantity tools, while the current article inventory has no dedicated guides for deck-board repair/maintenance, fence-post repair, vinyl-siding repair or roof-leak diagnosis.
- A first-pass free web search found established how-to coverage for vinyl siding repair (This Old House, updated 28 May 2026), leaning fence posts (HGTV, Home Depot and Angi), and deck maintenance/board replacement (HGTV). This establishes competitor presence and a potentially useful content cluster, not search volume or a qualified publishing opportunity. Further keyword demand and SERP-quality checks are required before any topic is approved.
- Kitchen repair currently has two narrow guides (cabinet hinges and drawer slides). Electrical safety/troubleshooting is also relatively thin beyond extension-cord selection and smart-plug load safety. Keep GFCI research-only until query demand and a distinct, safe editorial gap are demonstrated.
- The next broad coverage research pass should compare exterior/outdoor, roof/siding/fence/deck, electrical troubleshooting and kitchen repairs against the actual US query language, competition quality and internal-link/tool fit. Do not infer demand from the existence of a calculator or competitor article alone.



## 9. Research handoff
A detailed research-only handoff for Claude's next assigned tasks (crawl-space intent-boundary audit, then large drywall-hole refresh) is in [`docs/operations/RESEARCH-PACKET-CRAWLSPACE-DRYWALL-2026-12-18.md`](RESEARCH-PACKET-CRAWLSPACE-DRYWALL-2026-12-18.md). It includes current page structures, GSC query overlap, primary-source boundaries, competitor patterns and editorial/QA guardrails. No new crawl-space URL is approved; the drywall work stays on its existing URL.
