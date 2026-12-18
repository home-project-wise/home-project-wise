# Claude Research Handoff — Crawl-Space Intent Audit + Large Drywall Hole Refresh
**Prepared:** 2026-12-18  
**Role:** Research packet only. This is not article copy and does not authorize publishing or changing article HTML.

## 1. Crawl-space pair — overlap audit

### Current pages and distinct jobs

**A. `how-to-fix-damp-crawl-space-humidity`**  
Current H1: “How to Fix a Damp Crawl Space: Find the Water First, Then Control the Humidity”  
Current lead: a musty smell, damp air or cold floors may indicate a wet crawl space; a dehumidifier can help only after the water source is found and fixed.  
Current H2 flow: measure first; match symptoms to causes; find the water source; cover exposed soil with a vapor barrier; add a dehumidifier only if humidity remains high; what not to buy; measure whether it worked; mistakes; professional escalation.  
**Best distinct intent:** chronic dampness / musty smell / elevated humidity / condensation and prevention.

**B. `how-to-dry-out-a-wet-crawl-space`**  
Current H1: “How to Dry Out a Wet Crawl Space: What to Do First”  
Current H2 flow: safety before entry; stop water coming in; remove standing water; remove wet insulation and open up wood; dry with air/fans/dehumidifier; measure wood moisture; mold/sewage and professional escalation.  
**Best distinct intent:** acute water intrusion, standing water, flooding, wet insulation/wood and safe drying/cleanup.

### GSC evidence (2026-09-12 to 2026-12-16 export)

- `how-to-fix-damp-crawl-space-humidity`: 298 impressions, 0 clicks, average position 67.3.
- `how-to-dry-out-a-wet-crawl-space`: 157 impressions, 0 clicks, average position 45.5.
- The query-page export contains overlapping terms routed to both pages:
  - “how to dry out a crawl space” → wet-crawl article: 30 impressions, position 63.1; damp-crawl article: 6 impressions, position 88.3.
  - “how to dry out crawl space” → wet-crawl article: 9 impressions, position 65.8; damp-crawl article: 6 impressions, position 77.5.
  - “wet crawl space” → damp-crawl article: 56 impressions, position 90.2.
  - “how to dry out a crawl space after a flood” → wet-crawl article: 19 impressions, position 73.5.
- This is enough to justify an intent-boundary audit. It is not a reason to create a third crawl-space page.

### Source-grounded distinction

- PNNL Building America Solution Center says crawl-space moisture can originate from ground vapor, plumbing leaks, dryer vents, HVAC condensate, open sump crocks and humid outdoor air. It recommends investigating and correcting sources, checking grading/gutters/downspouts, drainage, vents and vapor barriers; it also flags mold/rot and unsafe wiring or combustion appliances as professional/safety concerns.
- EPA flood-cleanup guidance is a different job: contaminated floodwater can expose occupants to biological hazards; remove standing water promptly, remove wet materials that cannot be thoroughly dried, and fully dry affected spaces. The EPA specifically warns about hazards during re-entry and cleanup.
- CDC flood-home guidance says to confirm electrical safety before using powered pumps or wet-area equipment, use fans/dehumidifiers carefully, and have flooded HVAC equipment checked before turning it on.

### Recommended boundary and editorial actions

1. Keep both URLs; do not merge/delete based only on shared “crawl space” wording.
2. Make the chronic-vs-acute distinction explicit in title, first paragraph, H2s and internal links:
   - Damp page: musty smell, humidity, condensation, ground vapor, drainage and long-term moisture source control.
   - Wet page: standing water/flooding, safe re-entry, water removal, wet materials, structural drying and contamination escalation.
3. The damp page should not promise that a dehumidifier fixes water intrusion. Its first decision remains source identification.
4. The wet page should not become a general vapor-barrier / long-term encapsulation guide. It should focus on immediate response and drying.
5. Add reciprocal contextual links with descriptive anchors that preserve the distinction (e.g. chronic dampness vs standing water/flooding).
6. Check whether the two pages' FAQs and titles are inadvertently targeting the same “how to dry out a crawl space” phrase. If so, reserve that phrase for the acute/wet page and use “damp/musty crawl space humidity” language on the chronic page.
7. Do not give homeowners instructions to enter an unsafe flooded crawlspace, work around energized wiring, handle sewage-contaminated water, or remediate extensive mold/rot themselves. Escalate when the source or structural/electrical safety is uncertain.

### Primary sources to open/use

- PNNL Building America Solution Center — [Pre-Retrofit Assessment of Crawlspaces and Basements](https://basc.pnnl.gov/information/pre-retrofit-assessment-crawlspaces-and-basements)
- US EPA — [Dealing with Debris and Damaged Buildings](https://www.epa.gov/natural-disasters/dealing-debris-and-damaged-buildings)
- CDC — [Safety Guidelines: Reentering Your Flooded Home](https://www.cdc.gov/floods/safety/reentering-your-flooded-home-safety.html)

## 2. Large drywall hole — refresh/rebuild brief

### Current page and GSC evidence

Page: `how-to-patch-a-large-hole-in-drywall`  
Current H1: “How to Patch a Large Hole in Drywall (Check Behind the Wall First)”  
GSC export: 787 impressions, 7 clicks, average position 11.0. The query “how to patch a large hole in drywall” has 94 impressions at position 24.2; “how to patch drywall large hole” has 21 impressions at 44.2; “large drywall patch” has 17 impressions at 45.3. This is a clear existing-page improvement opportunity, not a new URL.

### Current content coverage (already present)

- Check behind the wall before cutting.
- Defines what counts as a large hole.
- Plans the cut around studs.
- Includes two methods: backing strips between studs and fastening to a stud edge.
- Explains California patch and drywall clips.
- Covers tape/finishing, visible patches, when to call a pro, common mistakes and FAQs.

The refresh should improve the decision path and specificity rather than simply add more generic steps.

### Current free-SERP competitor patterns

- This Old House (updated 03 Jun 2026) separates small holes (<1/2 in), medium holes (1/2–6 in) and large holes (>6 in), then explains California patch/strapping and drywall clips.
- Home Depot's guide (updated 06 May 2025) covers holes larger than 4 in, checking utilities and studs, cutting to studs, backing supports, fitting the patch and multiple finishing coats. It explicitly flags power shutoff before cutting.
- USG's repair guidance says California patches work well for holes around 6 × 6 in and under; USG repair-kit instructions describe repair clips and screws for larger holes or water-damaged areas.
- These results are useful references, but HPW should not copy their wording or repeat generic steps without adding a clear decision tool.

### Recommended rebuild priorities

1. Start with a short decision tree based on **hole size, location, edge support and damage cause**:
   - small surface holes → compound/spackle;
   - medium holes → appropriate patch kit or supported patch;
   - roughly 6 × 6 in and under where conditions suit → California patch;
   - larger hole between studs → backing strips/strapping;
   - hole reaching a stud edge → cut back to sound material and fasten the patch to the stud;
   - very large/irregular opening or water-damaged drywall → remove compromised material and choose clips/backing or professional repair as appropriate.
   Do not present size thresholds as universal code rules; manufacturers and methods vary.
2. Keep “check behind the wall” before cutting. Make electrical, plumbing, HVAC and hidden-obstruction checks concrete; do not imply a stud finder detects every service. If the location is uncertain, stop and use a qualified professional.
3. Explain when to stop: active leak or dampness, mold, soft/crumbly board, structural movement, fire-rated assembly, ceiling overhead work, or wiring/plumbing in the cut zone.
4. Clarify wallboard thickness and matching the existing board; do not force a patch into an opening or assume every wall is 1/2-inch board.
5. Distinguish backing strips/strapping from repair clips and explain when each is useful. Avoid saying that a California patch is the right answer for every “large” hole.
6. Give finishing expectations honestly: multiple thin coats, drying time per product label, feathering, sanding dust control, primer and paint blending. A flat repair is not guaranteed by one coat.
7. Use the existing stud-finding, wall-hanging and drywall/plaster resources for relevant internal links only where they solve the reader's next question. Do not force a calculator link into a patch that does not require quantity estimation.
8. Review title/meta description against the exact query. The phrase “How to Patch a Large Hole in Drywall” should remain clear and early; the safety differentiator can remain as a secondary promise.

### Primary sources to open/use

- USG — [Surfaces and Finishes: How-To Repair Guides](https://assemblies-tools.usg.com/content/usgcom/en/blog/usg-surfaces-and-finishes-repair-how-to.html)
- USG — [Sheetrock Drywall Repair Kits Application Tips (PDF)](https://www.usg.com/content/dam/USG/pdpmovedocuments/sheetrock-drywall-repair-kits-application-tips-en-J1802.pdf)
- This Old House — [How to Patch Holes in Drywall](https://www.thisoldhouse.com/walls/how-to-patch-holes-in-drywall)
- Home Depot — [How to Patch and Repair Drywall](https://www.homedepot.com/c/ah/how-to-patch-and-repair-drywall/9ba683603be9fa5395fab90db38ddbf)

## 3. Handoff and status

- This packet is for Claude's design/editorial workflow. It is research and QA guidance only.
- Do not draft/publish a new crawl-space article.
- Do not change URLs or merge the crawl-space pages before the intent-boundary review.
- Drywall page is approved for a focused rebuild/refresh in the existing URL, subject to normal editorial review and QA.
- The GFCI topic remains research-only; MERV remains inside the existing HVAC filter-size page.
