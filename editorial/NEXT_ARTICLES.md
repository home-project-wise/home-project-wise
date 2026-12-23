# Next articles (one queue)

Take the first row that is not blocked. Update this file when an article is published. Details and evidence stay in MASTER_ARTICLE_INDEX.md, section N.

## Four gates (all must pass before writing)
1. Real need: the question shows in Google autocomplete or in our Search Console queries.
2. No duplicate: `python3 scripts/check_duplicates.py --idea "Title"`, then read the closest pages. Same decision means improve the old page.
3. Added value: a practical asset competitors lack (decision table, worked example, checklist).
4. Provable: official sources Claude can open, and a competition level we can realistically meet.

Order: season first, then links to pages that already earn clicks, then how ready the research is.

| Order | ID | Topic | State on 2026-12-23 | Next step |
|---|---|---|---|---|
| 1 | NEW-09 | Dehumidifier or fix the moisture source (winter) | Sources and autocomplete checked | Reopen competitors, write |
| 2 | NEW-04 | Paint peeling or bubbling | Gate reviewed (N.3) | Finish sources, write |
| 3 | NEW-08 | GFCI keeps tripping | Gate reviewed (N.4) | Open maker and CPSC pages |
| 4 | NEW-11 | Prepare a wall for paint | Dossier received, not verified | Verify sources |
| 5 | NEW-06 | AC runs but does not cool (publish in spring) | Gate reviewed (N.3) | Hold until spring |
| 6 | NEW-02 | Water seeping into a basement (spring) | Not researched | Request dossier |
| 7 | NEW-10 | Matter, Thread, Zigbee or Wi-Fi | Dossier recorded, sources not opened | Verify sources |
| 8 | NEW-13 | How much tile or flooring | Not researched | Request dossier |

Published from this list: NEW-01, NEW-03, NEW-05, NEW-07, NEW-12.
Monthly: run `python3 scripts/check_duplicates.py --all`; in Search Console, look for one query landing on two of our pages.
