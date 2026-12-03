# HomeProjectWise — Awin Affiliate Catalog

**Purpose:** Prevent duplicate affiliate recommendations and make every future Awin review start by checking what is already published on the site.

**Status:** Initial verified catalog, based on the article placements confirmed in the HomeProjectWise editorial conversation on 2026-12-03. This is not yet a complete site-wide audit. Do not describe it as exhaustive until all published articles and outbound affiliate destinations have been crawled and checked.

## Existing advertiser relationships and article placements

| Advertiser | Topic / product category | Published article | Existing CTA / placement | Catalog status |
|---|---|---|---|---|
| AlorAir | Crawl-space and basement dehumidifiers | What Size Dehumidifier Does a Crawl Space Need? A Simple 10-Minute Check | “Compare Alorair crawl space dehumidifiers →” | Existing placement; do not report as a new advertiser |
| Argendon | Crawl-space dehumidifiers | How to Fix a Damp Crawl Space: Find the Water First, Then Control the Humidity | “Compare Argendon crawl-space dehumidifiers →” | Existing placement; do not report as a new advertiser |
| Simple Project | Macerating toilets | Macerating Toilet in a Basement: How It Works and Its Limits | “See Simple Project's macerating toilets (affiliate link) →” | Existing placement; do not report as a new advertiser |
| Simple Project | Macerating toilets | Macerating Toilet for a Basement Bathroom: Is It Worth It? | “See Simple Project's macerating toilets (affiliate link) →” | Second existing placement for same advertiser |
| BIG Wall Décor | Oversized wall art | How to Hang Large Wall Art Without Damaging Your Walls | “See BIG Wall Décor's oversized art (affiliate link) →” | Existing placement; do not report as a new advertiser |

## Advertiser-level deduplication keys

- AlorAir
- Argendon
- Simple Project
- BIG Wall Décor (also normalize “Big Wall Decor” and “BIG Wall Décor” to this same advertiser)

A new email, campaign, coupon, or commission notice from one of these advertisers is an **update to an existing relationship**, not a new advertiser opportunity.

## Monitoring workflow for every Awin email review

1. Extract advertiser, Awin program ID (if present), campaign/product, commission, coupon, start/end dates, eligibility, restrictions, and required promotional method.
2. Normalize advertiser name and compare against the advertiser-level keys above.
3. If matched, classify as **EXISTING ADVERTISER — UPDATE ONLY**. Report only a material change: commission, coupon, product availability, campaign dates, program terms, tracking, or compliance rules.
4. If not matched, classify as **POTENTIAL NEW ADVERTISER**. Check relevance to HomeProjectWise topics and existing editorial pages before recommending anything.
5. Never recommend a new article or duplicate placement merely because a merchant sent a new campaign. First assess whether an existing page can be improved.
6. Do not treat an invitation's advertised commission as the account's active commission. Confirm the live rate in Awin before recording it as verified.
7. Do not mark a campaign active unless its dates and terms have been checked. Expired campaigns remain in history but must not be promoted as current.
8. Do not accept or reject programs, change links, or publish offers without the owner's approval.

## Data still to verify

The following fields must be filled from the live Awin account and site crawl; do not guess:

- Awin advertiser/program ID for each merchant.
- Current approved commission rate and any tier conditions.
- Current coupon codes, discount, eligibility, and expiry date.
- Exact destination URL and whether the published link is still live and correctly attributed.
- Canonical URL of each article.
- Whether additional published articles contain links to these advertisers or other Awin merchants.

## Audit boundary

The five placements above are confirmed from the article text supplied by the site owner. They establish four existing advertiser relationships. They do **not** prove that these are the only affiliate links across the website. A full inventory requires crawling all published article pages and extracting outbound links, then reconciling those destinations with Awin advertiser records.

## Reporting format

Every future Awin report must separate:
- **Existing advertiser — material update**
- **Existing advertiser — no material change (omit from owner-facing report)**
- **Potential new advertiser — relevance assessment**
- **Expired / inactive campaign**
- **Compliance or tracking issue requiring attention**

The owner-facing report should contain only actionable changes and genuinely new, relevant opportunities.