# HomeProjectWise — Smart Home Article Packets (reissued)
**Date:** 1 December 2026  
**Prepared by:** ChatGPT — editorial research and packet preparation  
**Source review:** Claude's review in PR #533, `docs/SMART-HOME-PACKETS-CLAUDE-REVIEW-2026-12-01.md`  
**Scope:** Five packets, research and editorial specifications only. No article copy for publication, no website edits, no calculators, no prices, no generated images or SVG files.

## How to use this file

- This file is the consolidated replacement for the earlier five packet messages. The first two packets are the smart-plug extension and the revised 146 leak-valve decision, as requested.
- Each claim table uses the required columns: **claim | source | URL | OPENED-FULL or EXTRACT-ONLY | exact wording**.
- **OPENED-FULL** means the source's relevant complete article/manual was read. **EXTRACT-ONLY** means only the cited section, result excerpt, or relevant pages were inspected. A page being opened in a browser does not automatically make it OPENED-FULL.
- No specific model rating, numeric limit, or performance number may be copied into article copy from an EXTRACT-ONLY source. Claude must reopen the source fully and confirm the exact hardware model, region and revision before using any such number.
- Exact wording cells contain short source excerpts, not rewritten summaries. The source excerpt is intentionally brief; do not treat it as permission to copy more text.
- The owner-provided Search Console export is the only ranking/traffic evidence used. The title phrases below do **not** have exact matching queries in that export. Adjacent queries are labelled as adjacent; strategic priority is not presented as proof of demand.
- No article is approved for publication by this file. Claude must reopen the primary sources, write the final article/update, run the quality gate, merge only after green checks, verify the live page, and record the result.

## Packet 1 — Smart-plug appliance verdict extension

**Work type:** Update the existing guide, not a new article.  
**Existing title:** What Can You Plug Into a Smart Plug?  
**Existing slug:** `what-can-you-plug-into-a-smart-plug`  
**Canonical URL:** https://home-project-wise.github.io/home-project-wise/articles/what-can-you-plug-into-a-smart-plug.html  
**Priority:** Highest evidence in this batch; the page recorded 5 clicks / 670 impressions in the owner export (24 Sep–29 Nov 2026).

### Intent and target queries

**One intent:** Help a homeowner decide whether a named appliance belongs on a smart plug, using the exact plug maker's instructions and the appliance/plug labels, without blanket claims that a device is “safe”.

Owner-export query examples associated with this page (positions/clicks as recorded in the operations-room summary; some may be machine-generated and are signals, not proof):

- “hair dryer vs smart plug” — position 1.0, 4 clicks.
- “smart plug vs hair dryer” — position 1.0, 4 clicks.
- “smart plug vs electric grill” — position 4.0, 5 clicks.
- “electric grill vs smart plug” — position 7.0, 2 clicks.
- “blender vs smart plug” — position 6.0, 2 clicks.
- “refrigerator vs smart plug” — position 1, 1 click.
- “smart plug vs tea kettle” — 1 click.
- “smart plug vs toaster oven” — 1 click.
- “treadmill vs smart plug” — 1 click.
- “smart plug vs curling iron” — position 11, 1 click.

These queries do not establish that every searcher has a real appliance-safety question. Keep the article's core intent broad and practical; do not create separate pages for each appliance comparison.

### Overlap and live-page audit

- The existing guide already has a “Quick verdicts for common appliances” table, a green/amber/red table, watt-check advice, and FAQs for heaters, hair dryers/curling irons, fridges/freezers and power strips.
- The current verdict table marks space heaters, kettles, toasters, irons, hair dryers and electric grills Red; motors/compressors such as treadmills and blenders are Amber.
- The current FAQ says a power strip can be connected if the total watts are added. This is too permissive for Amazon Smart Plug instructions and conflicts with TP-Link UK's “not recommended” wording. Replace this general permission.
- Keep space heaters Red as the site's conservative editorial verdict. USFA guidance says portable heaters should be plugged directly into wall outlets, never extension cords or power strips, and turned off when leaving the room or going to bed. Do not let a plug-maker load table override fire-safety advice. The cited USFA source is US guidance; do not present it as a UK regulator's statement.
- For kettles, toasters, irons and coffee makers, add a qualification that some manufacturers list these loads for specific plug models and regions. Do not add per-model watt figures to the public table from the currently EXTRACT-ONLY TP-Link pages.
- For hair dryers, electric grills, blenders, treadmills and curling irons, no supporting maker entry was located in the reviewed extracts. This is not proof that no manufacturer anywhere supports them. Do not label them “supported” or “safe”; retain the label/rating check and say that the sources checked do not establish model-specific support.
- Do not conflate a household iron with a hair straightener/curling iron, or a toaster with a toaster oven.
- The article's current power-strip FAQ and “Common mistakes” wording must be corrected together so the page does not contradict itself.

### Claim table

| Claim | Source | URL | Status | Exact wording |
|---|---|---|---|---|
| TP-Link publishes model-specific load tables; some table entries include kettles, toasters, irons and coffee makers. This supports a qualified “some models list these loads” statement only, not a universal verdict. | TP-Link US, FAQ 4821 | https://www.tp-link.com/us/support/faq/4821/ | EXTRACT-ONLY | “Supported Load Types”; table entries include “Kettle”, “Toaster”, “Iron” and “Coffee Maker”. |
| TP-Link UK says a plug-to-power-strip arrangement for multiple loads is not recommended. | TP-Link UK, FAQ 3814 | https://www.tp-link.com/uk/support/faq/3814/ | EXTRACT-ONLY | “not recommended” (power strip); “may damage the device” (USB adapter); “EV charging is not supported”. |
| TP-Link UK warns that some 60–75 W USB power adapters may damage the plug due to inrush current when they lack PFC. Do not publish this numeric range until Claude reads the full FAQ and confirms the relevant model table/revision. | TP-Link UK, FAQ 3814 | https://www.tp-link.com/uk/support/faq/3814/ | EXTRACT-ONLY | “may damage the device due to excessive current”. |
| TP-Link UK says EV charging is unsupported for the listed plug range because of the required power/current. Confirm the exact plug model and regional rating before using the claim. | TP-Link UK, FAQ 3814 | https://www.tp-link.com/uk/support/faq/3814/ | EXTRACT-ONLY | “EV charging is not supported”. |
| Amazon US says its Smart Plug is not intended to power or control medical/life-support equipment. | Amazon US, Safety and Compliance Information | https://digprjsurvey.amazon.com/csad/help/node/G7G62UBRDKWDK5K7 | EXTRACT-ONLY | “not intended for use with medical or life support equipment”. |
| Amazon US says the plug must go directly into an electrical outlet, not an extension cord or power strip. | Amazon US, Safety and Compliance Information | https://digprjsurvey.amazon.com/csad/help/node/G7G62UBRDKWDK5K7 | EXTRACT-ONLY | “not into an extension cord or a power strip”. |
| Amazon UK gives the same direct-to-wall and power-strip prohibition for its UK Smart Plug. | Amazon UK, Safety and Compliance Information | https://digprjsurvey.amazon.co.uk/csad/help/node/G7G62UBRDKWDK5K7 | EXTRACT-ONLY | “not into an extension cord or a power strip”. |
| Amazon UK says the plug is not intended for medical/life-support equipment. | Amazon UK, Safety and Compliance Information | https://digprjsurvey.amazon.co.uk/csad/help/node/G7G62UBRDKWDK5K7 | EXTRACT-ONLY | “not intended for use with medical or life support equipment”. |
| USFA says portable space heaters should be plugged directly into a wall outlet, not an extension cord or power strip; it also says to turn heaters off when leaving the room or going to bed. | US Fire Administration / FEMA, Best Practices in Community Risk Reduction, section 9.2 | https://apps.usfa.fema.gov/ax/sm/sm_0635.pdf#page=266 | EXTRACT-ONLY | “Plug space heaters directly into wall outlets and never into an extension cord or power strip.” |

### Required editorial changes

1. Keep the existing page and slug. Do not create a new “smart plug vs appliance” article.
2. Add one short explanation before the verdict table: manufacturer load lists are model- and region-specific; a listed appliance type is not a blanket approval for every smart plug.
3. Revise kettle/toaster/iron/coffee-maker rows to point readers to the exact model's supported-load table. Do not copy any watt or amp number until Claude has read the complete manufacturer page and identified the model/version.
4. Keep the space-heater row Red and explain the USFA direct-wall advice for US readers. For UK readers, do not attribute the USFA rule to UK authorities; keep the conservative site recommendation and ask Claude to check current UK fire-safety guidance before making a UK regulatory statement.
5. Keep hair dryer, electric grill, blender, treadmill and curling iron out of any “supported” category unless a maker's exact model documentation is found and read in full.
6. Replace the current power-strip FAQ answer. Do not say watt summation makes a power strip acceptable behind any smart plug. State that Amazon explicitly prohibits it and TP-Link UK does not recommend it; follow the exact plug maker's instructions.
7. Add the USB-adapter/PFC and EV-charging cautions only after Claude reopens TP-Link's full regional FAQ and confirms the exact device/model scope.
8. Add a medical/life-support warning tied to Amazon's product instructions; do not generalize it as a statement made by every smart-plug manufacturer.

### Suggested section outline (existing article update)

1. Why appliance verdicts depend on the exact smart-plug model
2. Read the smart plug and appliance labels first
3. Kettles, toasters, irons and coffee makers: check the maker's model list
4. Space heaters: keep the conservative direct-wall recommendation
5. Hair dryers, curling irons and other heating appliances
6. Motors and compressors: do not infer support from watts alone
7. Power strips and extension cords: follow the plug maker's instructions
8. USB power adapters and inrush-current cautions
9. Medical equipment and devices that must not lose power
10. US and UK model/plug differences
11. The final check before connecting an appliance

### FAQs to add or revise

- Can I use any smart plug with a kettle, toaster or iron?
- Can I plug a power strip into a smart plug?
- Why do some smart-plug makers list different appliance limits?
- Can a smart plug control medical or life-support equipment?
- Does a smart-plug watt rating alone tell me whether a motor or compressor is supported?

### Internal links

- `plug-in-power-meter-vs-smart-plug-energy-monitoring`
- `smart-plug-vs-smart-power-strip`
- `smart-home-wifi-outage-test`
- `what-can-you-plug-into-a-smart-plug` (self-reference not needed in page copy; omit from actual links)

### Hero and visual specifications

**Hero:** Reuse the current smart-plug hero. No replacement image is required for this update.

**SVG 1 — Appliance verdict matrix:** Redraw the current green/amber/red chart so the visual explicitly says “check your exact plug model” and does not imply blanket approvals. Use text labels, not color alone.

**SVG 2 — Plug-strip connection:** Simple side-by-side diagram showing the Amazon-prohibited plug → power strip chain versus the manufacturer's required direct-to-wall arrangement. Label it as Amazon-specific guidance, not a universal wiring diagram.

**SVG 3 — Model-specific check sequence:** Flow diagram: identify plug model/region → open maker's supported-load table → identify appliance type/model → compare both labels/rating → stop if the maker does not document support.

### Risks and stop conditions

- Do not use “safe”, “approved” or “supported” as a generic adjective for an appliance. State the exact maker, plug model, region and documented limit.
- No per-model watt/amp figures from EXTRACT-ONLY sources.
- Do not imply that USFA's US guidance is UK regulation.
- Do not imply the absence of a row in a partial search proves a device is prohibited by every manufacturer.
- Do not alter the Smart Plug Load Check calculator; it belongs to the calculator lane.
- **Packet status: READY FOR CLAUDE SOURCE RE-OPEN AND EDIT.** Not approved for publication until the key maker pages are reopened in full and the final article wording is checked.

---

## Packet 2 — Revised title 146: automatic shutoff valve vs leak sensor

**Work type:** Expand the existing leak-sensor guide first; do not create a new URL unless the owner later approves a distinct standalone intent.  
**Approved title concept:** Do You Need an Automatic Water Shutoff Valve? When a Leak Sensor Is Enough  
**Existing page to extend:** `where-to-put-water-leak-sensors`  
**Existing slug:** `where-to-put-water-leak-sensors`  
**Canonical URL:** https://home-project-wise.github.io/home-project-wise/articles/where-to-put-water-leak-sensors.html  
**Priority:** P2 (strategic; adjacent GSC evidence only).

### Intent and target queries

**One intent:** Help a homeowner decide whether a local leak sensor, a whole-home automatic shutoff system, or a combination better fits their home and response needs.

Adjacent owner-export evidence only:

- The existing leak-sensor page had about 250 impressions and no clicks in the review used for title decisions.
- “where to place water leak sensors” — 5 impressions, average position 71.6.
- “water leak sensor installation” — reported around position 74 in Claude's review.
- “washing machine water leak sensor” — reported around position 29 in Claude's review.
- **No query in the export mentions an automatic shutoff valve.** Do not claim proven valve-specific demand.

### Overlap audit — read before drafting

The existing article already covers this decision in several places. Its title and meta description explicitly mention whether a shut-off valve is needed. The page's quick answer says a basic sensor warns but does not turn water off; Step 3 compares a sensor with a shut-off valve; its table has a “Sensor plus shut-off valve” row; the FAQ asks “Will a leak sensor turn the water off?” The phrase “valve” appears 29 times in the current HTML (including metadata and structured FAQ content).

Therefore:
- Do not write a new article that repeats “a sensor alerts; a valve closes water”.
- Extend the existing Step 3 with a more useful model-neutral decision guide, and add only the missing distinctions: point sensor vs flow-monitoring valve vs combined sensor-and-valve system; monitoring coverage; manual override; power/connectivity; installation/compatibility; and false or missed shutoffs.
- If the live guide already answers a proposed subsection adequately after the edit diff is prepared, omit it rather than pad the article.
- The page already links to the main water shutoff, first leak response and Wi-Fi outage guides. Preserve those links and avoid repeating their instructions.

### Claim table

| Claim | Source | URL | Status | Exact wording |
|---|---|---|---|---|
| A basic Aqara leak sensor sends an alert through its hub; an automatic shutoff requires a separate compatible valve controller. | Aqara, Water Leak Sensor (US product page) | https://us.aqara.com/products/water-leak-sensor | EXTRACT-ONLY | “An Aqara hub is required”; “Valve Controller T1”. |
| Aqara describes the Water Leak Sensor working with the separately purchased Valve Controller T1 to close water flow. Do not imply the sensor alone closes a valve. | Aqara, Water Leak Sensor (US product page) | https://us.aqara.com/products/water-leak-sensor | EXTRACT-ONLY | “needs to be purchased separately”. |
| Moen Flo says it automatically closes the home's water supply when it detects a critical leak; the app or the device knob can override the shutoff. | Moen Solutions, Does the Moen Flo Shutoff automatically shut off the water? | https://solutions.moen.com/Moen_Flo_Shutoff/Get_to_know_your_Product/Does_the_Moen_Flo_Shutoff_automatically_shut_off_the_water%3F | OPENED-FULL | “automatically shut off the water to your home”. |
| Moen says Flo continuously monitors water use and can detect major and minor leaks/slow drips. Do not imply every drip always triggers an automatic shutoff. | Moen Solutions, same FAQ | https://solutions.moen.com/Moen_Flo_Shutoff/Get_to_know_your_Product/Does_the_Moen_Flo_Shutoff_automatically_shut_off_the_water%3F | OPENED-FULL | “detect both major and minor leaks”. |
| Phyn Plus monitors only the plumbing downstream of its installation point; upstream pipes/fixtures are not monitored. This is a material coverage limitation. | Phyn Help Center, Where should I install my Phyn Plus? | https://helpcenter.phyn.com/help/choosing-where-to-install-phyn-plus | OPENED-FULL | “Phyn monitors only the plumbing downstream (after) the device.” |
| Phyn says Protect should be installed by a licensed plumber. Do not turn this into DIY pipe-cutting instructions. | Phyn, Phyn Protect Installation | https://phyn.com/pages/installation | OPENED-FULL | “installed by a licensed plumber”. |
| Phyn Plus can be operated from its app, on the device, or manually during a power outage; exact procedure differs by generation. | Phyn Help Center, How do I operate the Shutoff valve on the Phyn Plus? | https://helpcenter.phyn.com/help/how-do-i-operate-the-shutoff-valve-on-the-phyn-plus | EXTRACT-ONLY | “manually during a power outage”. |
| Resideo describes a paired L1 detector and L5 valve: the L1 alerts while the L5 shuts the water line. Do not imply the L1 sensor alone closes the main valve. | Resideo, L5 WiFi Water Leak Shutoff Valve product information | https://customer.resideo.com/products/s-vws01y032e | EXTRACT-ONLY | “the L5 automatically shuts off the water line”. |

### Suggested section outline (existing page update)

1. Leak sensor vs automatic shutoff: what each actually does
2. Point sensors: what they detect and what they cannot detect
3. Flow-monitoring shutoff valves: what they monitor
4. Combined systems: sensor triggers a separate valve controller
5. When a local sensor may be enough
6. When whole-home shutoff is worth considering
7. What the valve can miss — upstream lines and unmonitored branches
8. Power, Wi-Fi, app access and manual override
9. False shutoffs, missed leaks and what happens after an alert
10. Main-line compatibility and why installation may need a plumber
11. US and UK plumbing/product availability: check the exact model and local rules
12. A simple decision checklist

### Editorial decision guide

Use conditional language, not a one-size-fits-all recommendation:

- **Local sensor:** alerts only when water reaches its sensing surface; it does not close the supply by itself.
- **Whole-home monitoring/shutoff:** may detect abnormal flow or critical leak patterns and close a valve, but only within the system's documented monitoring coverage and response rules.
- **Sensor plus valve controller:** a point sensor can trigger a compatible separate valve actuator; confirm the exact hub, controller and valve compatibility.
- A system's ability to close water is not a guarantee that it detects every leak, covers every branch, or remains connected during every outage.
- For renters, shared buildings, flats and homes with unusual plumbing, direct the reader to the landlord/building manager or a qualified local plumber rather than suggesting a DIY main-line installation.

### FAQs

- Will a basic leak sensor shut off the water?
- Does an automatic shutoff valve detect every leak?
- Can a whole-home valve monitor pipes before its installation point?
- What happens if the power or Wi-Fi goes out?
- Can I install an automatic shutoff valve myself?
- Is a leak sensor enough if I live in a rental?

### Internal links

- `how-to-find-and-operate-your-main-water-shutoff`
- `what-to-do-first-when-you-discover-a-water-leak`
- `smart-home-wifi-outage-test`
- `how-to-shut-off-water-to-a-toilet-sink-or-washing-machine`
- `how-to-read-your-water-meter-to-find-a-hidden-leak`

### Hero and visual specifications

**Hero:** Reuse the existing leak-sensor hero. No replacement hero is needed for a section expansion.

**SVG 1 — Three system types:** Point sensor (alert only), whole-home flow-monitoring shutoff, and sensor + compatible valve controller. Label which component detects and which component physically closes water.

**SVG 2 — Monitoring boundary:** A simplified main-water-line diagram showing a valve/sensor installed after the main shutoff and the downstream area monitored; mark upstream branches as outside that example device's monitoring coverage. Use Phyn as a labelled example, not a universal plumbing layout.

**SVG 3 — Decision tree:** “Need an alert only?” → point sensor; “Need automatic water closure?” → check a compatible shutoff system; “Need both local leak detection and main-line monitoring?” → evaluate a combined system and professional installation.

### Risks and stop conditions

- Do not call any valve “safe”, “complete protection” or guaranteed to stop all leaks.
- Do not claim a flow monitor sees upstream pipes; Phyn explicitly says it does not.
- Do not claim a local sensor closes water unless the exact paired controller/valve combination is documented.
- Do not give installation steps for cutting or modifying mains plumbing.
- Do not claim all valves require the same power, Wi-Fi, Hub, pipe size or installation position.
- Do not use Resideo's US product listing as proof of UK product availability or UK plumbing compatibility.
- **Packet status: READY FOR CLAUDE SOURCE RE-OPEN AND EXISTING-PAGE EXPANSION.** Do not create a separate article unless a distinct query intent is later established.

---

## Packet 3 — Title 147: presence sensor vs motion sensor

**Decision:** APPROVE  
**Title:** Presence Sensor vs Motion Sensor: Which Is Better for Smart Home Automation?  
**Slug:** `presence-sensor-vs-motion-sensor-smart-home`  
**Priority:** P1 (adjacent evidence and a clear content gap; no exact title-matching query).

### Intent and target queries

**One intent:** Explain the practical difference between motion detection and presence detection, and help a beginner choose the right type for a room and automation.

Adjacent owner-export queries:
- “lighting motion” — position 18, 2 impressions.
- “motion sensitive lighting” — position 26, 1 impression.
- “what is motion lighting” — position 11, 1 impression.
- “the ordinary motion sensor review” — position 10, 1 impression.

The existing `motion-lighting-that-actually-helps` page earned 1 click / 73 impressions and does not discuss presence sensors. `smart-lighting` mentions presence once. This is a complementary topic, not a new version of the lighting guide.

### Overlap audit

- Existing motion-lighting guide: placement, timing and practical lighting use; no presence-sensor comparison.
- Existing smart-lighting guide: one brief presence mention; no PIR/mmWave explanation or selection guide.
- No presence-sensor article is in the production queue or the open editorial PR list checked for this packet.
- Link to both existing lighting guides and keep this page focused on sensor behaviour and selection.

### Claim table

| Claim | Source | URL | Status | Exact wording |
|---|---|---|---|---|
| Aqara Motion Sensor P1 uses PIR technology; its table distinguishes it from a radar presence sensor. | Aqara, Motion Sensor P1 (US product page) | https://www.aqara.com/us/product/motion-sensor-p1/ | EXTRACT-ONLY | “Technology” — “PIR”. |
| The P1's function is motion detection and ambient-light sensing; its app integration requires an Aqara Zigbee hub for the documented setup. | Aqara, Motion Sensor P1 product page | https://eu.aqara.com/en-eu/products/aqara-motion-sensor-p1 | EXTRACT-ONLY | “Required Hub: Aqara Zigbee 3.0 hub”. |
| Aqara FP2 uses millimeter-wave radar and can detect very slight movements; the maker contrasts it with PIR motion detection for still/sitting occupants. | Aqara, Presence Sensor FP2 (US product page) | https://www.aqara.com/us/product/presence-sensor-fp2 | EXTRACT-ONLY | “millimeter-wave radar technology”. |
| Aqara describes FP2 as detecting presence even when the person is not moving; this is a maker claim for FP2, not a promise about every presence sensor. | Aqara, Presence Sensor FP2 product page | https://www.aqara.com/us/product/presence-sensor-fp2 | EXTRACT-ONLY | “Detects presence even if you are not moving”. |
| Aqara warns that curtains, fans, moving plants and hanging clothes can create false alarms unless configured as interference sources. | Aqara, Presence Sensor FP2 User Manual | https://cdn.aqara.com/cdn/website/mainland/static/docs/Presence-Sensor-FP2_User-Manual.pdf | EXTRACT-ONLY | “a false alarm may easily occur”. |
| Aqara says FP2 local automations can continue without internet, but its own note limits that claim to compatible Aqara or Apple Home devices. | Aqara, Presence Sensor FP2 product page | https://www.aqara.com/us/product/presence-sensor-fp2 | EXTRACT-ONLY | “they will keep working even in case of no internet connection”. |

### Suggested H2 outline

1. Motion sensor vs presence sensor: the quick difference
2. How a PIR motion sensor detects movement
3. What happens when someone sits still
4. How mmWave presence sensing works
5. Why presence sensors can still give false readings
6. Where a motion sensor is usually enough
7. Where presence detection can improve automation
8. One room, multiple zones and multiple people
9. Hub, Wi-Fi, local automation and platform compatibility
10. Power, placement and setup checks
11. Can you combine PIR and presence sensing?
12. Which sensor should you choose?

### FAQs

- Can a motion sensor detect someone sitting still?
- Is a presence sensor the same as an occupancy sensor?
- Can mmWave presence sensors give false alarms?
- Does a presence sensor need a hub or internet connection?
- Is a presence sensor better for a bedroom or home office?

### Internal links

- `motion-lighting-that-actually-helps`
- `smart-lighting`
- `smart-home-wifi-outage-test`
- `smart-devices-keep-going-offline`

### Hero image prompt

Realistic editorial 16:9 photograph of a calm home office in the early evening, a small unobtrusive PIR motion sensor mounted high on one wall and a compact presence sensor mounted on another, a person seated reading at a desk, soft natural lighting, no brand logos, no labels, no text, no visible camera, composition that makes the two sensor placements understandable without suggesting either device can identify a person.

### SVG specifications

**SVG 1 — Detection principle:** Side-by-side conceptual diagram: PIR detects movement across its sensing field; mmWave presence sensor can maintain a presence state with very small movement. Label as simplified principles, not a guarantee of every model.

**SVG 2 — Room decision map:** Hallway/stairs, bathroom, office, living room and bedroom with recommended *considerations* (not universal product recommendations) for motion vs presence.

**SVG 3 — False-trigger map:** Curtains, fan, moving plant, reflective wall/mirror and pets as setup/interference considerations, based on the FP2 manual.

### Risks and stop conditions

- Do not say every PIR sensor behaves identically or every mmWave sensor detects all still occupants.
- Distinguish sensor technology from the automation platform and hub requirements.
- Do not imply FP2 is battery-powered; the maker describes it as wired and continuously powered.
- Do not imply all presence sensors work locally without internet; the FP2 claim is conditional on compatible devices.
- Do not use medical, fall-detection or surveillance claims as core selling points.
- **Packet status: READY FOR CLAUDE SOURCE RE-OPEN AND FINAL DRAFT.** The search evidence is adjacent, not an exact query match.

---

## Packet 4 — Title 143 (absorbs 145): smart-home Away Mode

**Decision:** APPROVE; absorb title 145's thermostat/geofencing content into this guide.  
**Title:** How to Set Up a Smart Home Away Mode: Lights, Heating and Alerts  
**Slug:** `smart-home-away-mode-lights-heating-alerts`  
**Priority:** P2 (strategic gap; adjacent evidence only).

### Intent and target queries

**One intent:** Help a homeowner create and test a coordinated Away routine for lighting, heating and security alerts when the household leaves.

Adjacent owner-export queries only:
- “evening lighting” — position 1.9, 7 impressions in the title review.
- “evening home” — position 2, 1 impression.
- “smart plug timer” — position 3, 1 impression.

No query in the export matches “Away Mode”, “vacation mode” or “geofencing”. Do not present this as query-validated demand.

### Overlap audit

- `smart-lighting` covers lighting control and scheduling, not a whole-home departure routine.
- `smart-home-wifi-outage-test` covers what remains available during an internet outage, not the setup of Away Mode.
- `smart-thermostat-without-c-wire` covers thermostat compatibility/installation, not the Away routine.
- Title 145 is merged into this article's heating/geofencing section; do not create a separate thermostat-away article.
- The article should explain concepts and test logic, not reproduce every current app menu. Platform instructions must be dated and checked immediately before publication.

### Claim table

| Claim | Source | URL | Status | Exact wording |
|---|---|---|---|---|
| Apple Home can trigger an automation when people arrive or leave a location. | Apple Support, Use automations in Home on iPhone | https://support.apple.com/en-gb/guide/iphone/iph6d50ec543/27/ios/27 | EXTRACT-ONLY | “People Arrive or People Leave”. |
| Apple says Thread-based accessories need a Thread-enabled home hub for automations, notifications and control while away. | Apple Support, same guide | https://support.apple.com/en-gb/guide/iphone/iph6d50ec543/27/ios/27 | EXTRACT-ONLY | “require a Thread-enabled home hub”. |
| Google Nest Home/Away Assist can use phone/tablet location and activity sensors in some Nest products to infer whether someone is home. | Google Home/Nest Help, Change Home/Away Assist settings | https://support.google.com/googlehome/answer/9261489?hl=en | EXTRACT-ONLY | “The location of any phones or tablets”; “activity sensors”. |
| Nest can be configured to switch to Eco Temperatures when the home is Away. | Google Home/Nest Help, same page | https://support.google.com/googlehome/answer/9261489?hl=en | EXTRACT-ONLY | “Away - Eco Temperatures”. |
| Nest's Safety Temperature is intended to help prevent pipes freezing and the home being damaged by excessive heat. Do not generalize this protection to other thermostat brands. | Google Home/Nest Help, Learn about Eco Temperatures | https://support.google.com/googlehome/answer/9245535/learn-about-eco-temperatures-and-how-to-change-settings-iphone-amp-ipad | EXTRACT-ONLY | “helps ensure your pipes won’t freeze”. |
| Philips Hue says the Bridge enables remote access and Away Mode automations; without a Bridge, control is local Bluetooth and away access/automations are unavailable. | Philips Hue, What is the Hue Bridge? | https://www.philips-hue.com/en-us/explore-hue/faq/controls/what-is-the-hue-bridge | EXTRACT-ONLY | “no automations”; “no access when away from home”. |
| Ring Away Mode monitors all configured sensors and issues an alert if one is triggered; some app features require a subscription/monitoring plan. | Ring Support, Arming and disarming Ring Alarm | https://ring.com/support/articles/8fscc/Arming-and-disarming-Ring-Alarm?redirect=true | EXTRACT-ONLY | “Your sensors are all monitored”. |

### Suggested H2 outline

1. What a smart-home Away Mode actually does
2. Decide what should happen when everyone leaves
3. Choose how the home knows people have left
4. Set lights to switch off or simulate occupancy
5. Set thermostat Away Mode and geofencing (merged title 145)
6. Keep a suitable heating/cooling safety setting
7. Arm security devices and choose alerts
8. Avoid false Away triggers when family or guests remain
9. What happens when Wi-Fi, power or a hub goes offline
10. Test the routine before relying on it
11. How to make a simple Away routine without buying more devices

### FAQs

- Does Away Mode work without internet?
- Does geofencing know when everyone has left?
- Can the thermostat switch to an energy-saving setting automatically?
- Should I turn the heating off when I go away?
- Can lights turn on and off while I am travelling?
- What happens if one family member stays home?

### Internal links

- `smart-lighting`
- `smart-home-wifi-outage-test`
- `smart-thermostat-without-c-wire`
- `what-can-you-plug-into-a-smart-plug`
- `where-to-put-water-leak-sensors`

### Hero image prompt

Realistic editorial 16:9 image of a modest modern home seen from the entryway at dusk just after the occupants have left: one warm lamp on a schedule, thermostat visible but without readable screen text, a subtle security keypad near the door, calm lived-in interior, no people, no logos, no text, natural composition and believable lighting.

### SVG specifications

**SVG 1 — Away routine timeline:** Leave home → confirm everyone is away → lights/security/heating actions → return home → restore normal settings. Show that triggers and device behaviour vary by platform.

**SVG 2 — Presence inputs:** Phone location, motion/activity sensors, manual mode and time schedule as separate possible inputs. Avoid implying all platforms use all inputs.

**SVG 3 — Outage fallback matrix:** Internet unavailable / hub unavailable / power unavailable, with “check the exact device and local-control path” rather than universal pass/fail promises.

### Risks and stop conditions

- Date platform claims “checked 1 Dec 2026”; recheck all platform pages before publication because menus, subscription requirements and device support change.
- Do not say a thermostat should be switched off entirely. Nest's safety temperature is product-specific; never apply it to other systems.
- Do not promise a home will detect every occupant accurately; account for shared users, guests, children, pets and phones left at home.
- Do not claim Hue away access works without the Bridge.
- Do not imply Ring professional monitoring is included in every plan or market.
- **Packet status: READY FOR CLAUDE SOURCE RE-OPEN AND FINAL DRAFT.** Search evidence remains adjacent, not direct.

---

## Packet 5 — Title 144: smart locks local, remote and offline

**Decision:** APPROVE  
**Title:** Smart Locks: What Works Locally, Remotely and Without Internet?  
**Slug:** `smart-locks-local-remote-no-internet`  
**Priority:** P2 (strategic gap; no matching query in the owner export).

### Intent and target queries

**One intent:** Explain what a smart lock can still do without internet, what needs nearby Bluetooth, and what needs Wi-Fi, a cloud service, a hub or Matter/Thread.

**Search evidence:** No query in the export matches the title or a clearly equivalent lock-offline phrase. The rationale is strategic adjacency to the site's existing “what works without internet” content, especially `smart-home-wifi-outage-test`. Do not claim direct search demand or invent a target query. Recheck the query export when fresh data is available.

### Overlap audit

- `smart-home-wifi-outage-test` explains the general outage test, not lock-specific keypad, physical-key, Bluetooth and remote-access behaviour.
- `do-you-need-a-thread-border-router` explains Thread infrastructure; this article should link to it rather than repeat the protocol primer.
- No standalone smart-lock article is listed in the production queue checked for this packet.
- Schlage's documentation provides a useful US example. Aqara U200 provides a Matter/Thread and Bluetooth example. Do not present either as representative of every lock or of all US/UK door hardware.
- Claude's review noted a conflict between two Yale Linus L2 pages about built-in Wi-Fi. Exclude Yale claims from this packet until the exact model, region and hardware generation are reconciled.

### Claim table

| Claim | Source | URL | Status | Exact wording |
|---|---|---|---|---|
| Schlage Encode series does not require Wi-Fi for basic lock operation; keypad and physical key/manual programming remain available. | Schlage Residential, Do Schlage Encode Series Locks Require Wi-Fi? | https://schlage-res.zendesk.com/hc/en-us/articles/37429496430996-Do-Schlage-Encode-Series-Locks-Require-Wi-Fi | OPENED-FULL | “keypad or a physical key”. |
| Schlage says its app falls back to Bluetooth without Wi-Fi, with reduced functionality and faster battery drain. | Schlage Residential, same article | https://schlage-res.zendesk.com/hc/en-us/articles/37429496430996-Do-Schlage-Encode-Series-Locks-Require-Wi-Fi | OPENED-FULL | “only support Bluetooth connectivity”. |
| Schlage says loss of cloud connectivity can prevent remote lock/unlock, access-code management and notifications. | Schlage Residential, “Unreachable Error” — Encode Series Locks | https://schlage-res.zendesk.com/hc/en-us/articles/34791809071252--Unreachable-Error-Encode-Series-Locks | EXTRACT-ONLY | “remote locking/unlocking”. |
| Aqara U200 can provide Aqara Home features without a hub while the phone is within Bluetooth range. | Aqara, U200 User Manual | https://www.aqara.com/wp-content/uploads/2024/07/EN_U200-User-Manual-.pdf | EXTRACT-ONLY | “without needing a hub, within Bluetooth range”. |
| For third-party Matter ecosystems, Aqara says a combined Matter Controller and Thread Border Router are required for binding. | Aqara, U200 User Manual | https://www.aqara.com/wp-content/uploads/2024/07/EN_U200-User-Manual-.pdf | EXTRACT-ONLY | “Matter Controller and Thread Border Router”. |
| Aqara's manual warns that platform feature support can vary in the early Matter ecosystem; some platforms may not support adding door-lock passwords. | Aqara, U200 User Manual | https://www.aqara.com/wp-content/uploads/2024/07/EN_U200-User-Manual-.pdf | EXTRACT-ONLY | “different platforms support varying features”. |

### Suggested H2 outline

1. Local, remote and offline: three different smart-lock capabilities
2. What still works at the door without internet
3. Keypads, physical keys and stored access credentials
4. Bluetooth control when you are near the lock
5. Wi-Fi and cloud services: what remote access adds
6. Matter over Thread: when a controller and border router are needed
7. What happens during an internet outage
8. What happens during a power outage or low battery
9. Guest codes, schedules, activity history and notifications
10. US deadbolts and UK door/cylinder compatibility
11. How to test your lock before relying on it

### FAQs

- Will a smart lock still work if the internet goes down?
- Can I unlock a smart lock with my phone without Wi-Fi?
- Do keypad codes keep working offline?
- Does Matter over Thread need an internet connection for local control?
- What happens to remote access and notifications during an outage?
- Should I keep a physical key or another entry method?

### Internal links

- `smart-home-wifi-outage-test`
- `do-you-need-a-thread-border-router`
- `smart-home-privacy-check`
- `smart-devices-keep-going-offline`

### Hero image prompt

Realistic editorial 16:9 close-up of a modern keypad smart deadbolt on a residential front door, a phone held nearby but with no readable app text, a traditional physical key visible on a small keyring, neutral daylight, no brand marks, no logos, no security claims, no text, composition that suggests local and remote access without implying the lock is invulnerable.

### SVG specifications

**SVG 1 — Three access paths:** Mechanical key/keypad, nearby Bluetooth/app, and remote app/cloud/hub, with clear labels that capabilities vary by model.

**SVG 2 — Outage capability matrix:** Internet outage vs home Wi-Fi outage vs hub/border-router outage vs lock battery failure. Populate only the exact features supported by the cited model manuals; use “check model” where evidence is absent.

**SVG 3 — Matter/Thread relationship:** Smart lock ↔ Thread network ↔ Thread Border Router / Matter Controller ↔ home platform. Make clear that a hub/controller requirement is ecosystem- and feature-specific, not universal for all locks.

### Risks and stop conditions

- Never say a lock is “secure” or “unhackable”. Describe the documented access method and its limits.
- Keep Schlage claims tied to Encode series models covered by the cited support article.
- Do not imply every lock's keypad, saved codes, app, Bluetooth or mechanical key behaves the same way.
- Do not infer Yale Linus L2 Wi-Fi capability from the conflicting pages; exclude Yale until reconciled.
- Do not treat Matter certification as proof that all lock features are available in every ecosystem.
- Do not promise a UK cylinder or door fit based on a US deadbolt example; direct readers to the exact manufacturer's fitment guide.
- **Packet status: STRATEGIC PACKET — NOT READY TO CLAIM SEARCH DEMAND.** Claude may proceed only after confirming the intent against a current SERP/query source and reopening the cited manuals.

---

## Consolidated handoff for Claude

1. **Start with Packet 1:** correct the smart-plug power-strip wording and rebuild the appliance verdict table around manufacturer-specific model/region evidence. Keep the heater Red. Do not copy numerical limits from the current EXTRACT-ONLY sources.
2. **Then Packet 2:** extend `where-to-put-water-leak-sensors`; do not create a new URL. The page already covers the basic sensor-vs-valve distinction, so add only the deeper decision and documented system limitations.
3. **Then Packet 3 (147):** new presence-vs-motion article. Reopen Aqara P1/FP2 documentation and preserve the distinction between PIR motion and mmWave presence.
4. **Then Packet 4 (143 + 145):** one Away Mode article, with thermostat Away/geofencing inside it. Recheck Apple, Google, Hue and Ring feature pages immediately before writing.
5. **Then Packet 5 (144):** smart-lock offline behaviour. Reopen Schlage and Aqara manuals; keep Yale excluded until the source conflict is resolved.

**No packet is a publication approval.** Claude's final article/update must use only claims supported by fully reopened primary sources, preserve US/UK distinctions, run the quality gate, and be live-checked after merge.
