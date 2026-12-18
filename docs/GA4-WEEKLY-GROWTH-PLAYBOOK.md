# HomeProjectWise GA4 Weekly Growth Playbook

## Purpose and order of priority

Use GA4 to grow qualified visits, improve the usefulness of the site, and help visitors reach the next useful step. Affiliate revenue is a downstream outcome, not the primary analytics objective.

1. Acquisition: discover which channels, landing pages and topics bring the right visitors.
2. Content usefulness: identify whether visitors engage with guides and reach the information they need.
3. Journeys: understand which internal links move visitors from a guide to another guide or a tool.
4. Tool usefulness: see whether visitors start and complete calculators and planners.
5. Conversion: measure relevant outbound merchant clicks, then compare them with confirmed sales and commission in Awin.

## Reports to review every week

### 1. Acquisition and landing pages
In GA4 Reports:
- Traffic acquisition: compare Organic Search, Direct, Referral, Organic Social and other channels. Review Sessions, Engaged sessions, Engagement rate and Key events only when a meaningful key event has been deliberately configured.
- Landing page: sort by Sessions and compare Engagement rate, Average engagement time per session and Views per session.
- Break down by device category and country when a change looks unusual.

Questions:
- Which pages gained or lost organic sessions?
- Which landing pages bring engaged visitors rather than only brief visits?
- Are mobile visitors behaving differently from desktop visitors?
- Which referral sources send useful visitors?

Use Search Console alongside GA4 for search impressions, queries, clicks, CTR and average position. GA4 does not replace Search Console and cannot tell us all search queries.

### 2. Guide usefulness
Use Pages and screens, then compare:
- Views and Active users
- Average engagement time
- Engagement rate
- `content_scroll` event counts by `percent_scrolled`
- Device category

Interpretation:
- A high 25% count but much lower 50% count can indicate an opening that does not answer the visitor's immediate question, a long introduction, or a mismatch between title and content.
- Strong 75%/90% depth plus low internal navigation can indicate a missing next-step link or related guide.
- Do not treat scroll milestones as unique readers or proof that every word was read. Compare them with engagement time and page views.

### 3. Internal journeys
Use Explore > Path exploration:
- Start from a landing page or page path.
- Inspect the next page paths and event nodes.
- Compare journeys by device category and source/medium.
- Use the custom `internal_link_click` event and its `destination_path` parameter to find which links are actually used.

Look for:
- Guides that attract visits but lead nowhere else.
- Repeated exits after a particular page.
- Useful paths from an article to a calculator or a closely related guide.
- Pages where the next step is unclear or buried.

A click event records an attempted navigation; it does not prove the destination fully loaded. Use path exploration and page views together.

### 4. Calculator and tool performance
Use event counts and event-scoped custom dimensions:
- `calculator_start`: first interaction with a tool form.
- `calculator_complete`: a submitted calculation produced a visible result.
- `calculator_submit`: a submission did not produce a detected successful result.

Calculate a practical completion ratio as calculator_complete / calculator_start for the same calculator and period. Treat it as directional, not a perfect funnel: a visitor may return, reload, or use a tool more than once.

If starts are high and completions are low:
- Test the tool on mobile.
- Check validation messages and unclear inputs.
- Check whether the result appears promptly and explains the next step.
- Do not collect the values entered by visitors.

### 5. Conversion and revenue
- Use `affiliate_click` to identify which guide and merchant link generated outbound interest.
- Compare those click trends with Awin's confirmed transactions, approved sales and commission.
- Do not treat outbound clicks as purchases or GA4's click count as Awin's billable click count.
- Keep affiliate links relevant to the visitor's task and avoid adding links merely to increase click volume.

## Custom dimensions to register in GA4

Register these as event-scoped custom dimensions after the property receives events:
- `page_type`
- `content_category`
- `percent_scrolled`
- `destination_path`
- `calculator_id`
- `merchant_id`
- `merchant_domain`
- `destination_url`
- `link_text`

GA4 has limits on custom dimensions. Prioritize the first five for site development; add affiliate dimensions after that. Standard parameters such as page path, page title, source/medium and device category should use GA4's standard reports where available.

## Weekly decision log

For each weekly review, record:
1. Observation: the page, channel, journey or tool and the measured change.
2. Evidence: date range, comparison period, device/country segment and metric.
3. Hypothesis: why visitors may be dropping off or progressing.
4. Action: one focused content, UX, performance or internal-link change.
5. Success measure: the metric expected to improve.
6. Review date: compare the same segment and date window after the change.

Do not make major decisions from a handful of sessions. Prefer repeated patterns over one-day fluctuations. Check tracking and consent rates before interpreting a sudden drop in analytics.

## Privacy and interpretation

- GA4 is activated only after the visitor accepts analytics.
- Never send form values, budgets, measurements, free text, email addresses or sensitive URL query values.
- Do not use individual-level profiling. Use aggregated page, channel, device and event data.
- A lower GA4 count after introducing opt-in consent may reflect consent choices rather than a real traffic decline. Compare GA4 with Search Console and server-side/first-party aggregate counts where available, while respecting consent and privacy requirements.

## First 30-day operating cycle after deployment

Week 1: verify events in DebugView and Realtime; confirm page views, source/medium, internal links, scroll milestones and calculator events. Confirm custom dimensions are registered.

Week 2: establish baseline landing pages, channel mix, device mix, engaged sessions and tool completion ratios. Avoid major changes until the data is stable.

Week 3: choose the top two content opportunities and one journey/tool friction point. Improve internal links, introductions, result explanations or mobile usability.

Week 4: compare against the baseline and Search Console. Keep changes that improve qualified engagement and useful next steps; revise or revert changes that do not.

The weekly output should be a short owner-facing decision list: publish, improve, investigate or leave unchanged.