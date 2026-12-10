# Deploy guard: no old run may replace a newer live site

**Status:** proposed in a pull request; not active until it is reviewed and merged by the owner.

## Why it exists

On 2026-12-07 a re-run of an old deployment run (the run for `8e82e98`) published an obsolete build over a newer live site.
The run was green: its own build, checks and image verification passed. Between 19:44:53 UTC on 7 December and 05:24:55 UTC on
8 December the live site served the older build (no idle-power guide) until a later push deployed `861e472`.
A successful deployment is not necessarily a correct one: *what* is published also has to be the newest content.
Neither the existing `concurrency` group (it only serialises runs) nor the page-level checks can notice this.

## What the guard does

`scripts/deploy_guard.py` compares the commit the run is about to publish (`GITHUB_SHA`) with the current tip of `main`
through the GitHub API, and decides:

| Decision | When | Effect |
|---|---|---|
| fresh | the commit is the tip of `main`; or `main` is ahead but none of its newer commits touches a deployed path | deployment proceeds |
| stale | the commit is not on `main`, or newer commits change deployed content, or too many files changed to prove they do not | deployment is skipped, nothing is published |
| error | GitHub cannot confirm (network, rate limit, malformed answer, `main` moving during the check) | the job fails, nothing is published; the commit is never assumed to be current |

*Deployed paths* are everything the build publishes, and they are exactly the paths that trigger a deployment in `pages.yml`:
`website/**`, `data/reference_prices.json`, `data/reference_assumptions.json`, `static/**`, `scripts/rebuild_site_indexes.py`,
`scripts/verify_live_images.py`, `automation/publish.py`, `.github/workflows/pages.yml`. Unit tests keep the two lists equal.
Equality with the trigger list is deliberate: a path that does not trigger a deployment must not be able to block one.
A literal "SHA differs, so skip" rule would skip valid deployments whenever a documentation or operations-room commit lands
after a site change (that happens routinely), and the site change would then never be published.

## What the build publishes (the sources behind the live site)

The site is not only `website/`. `scripts/rebuild_site_indexes.py` also publishes:

| Source in the repository | Published as | Why an older run must not replace it |
|---|---|---|
| `data/reference_prices.json` | `website/reference-prices.json` (copied byte for byte) | the shared price registry that the calculators read |
| `data/reference_assumptions.json` | `website/reference-assumptions.json` (copied byte for byte) | the owner-approved assumptions registry |
| `static/<32 hex>.txt` | the site root (search-engine verification keys) | a key file removed or replaced on `main` must not come back |

All of them are deployed paths in the guard and in the push trigger, so a commit that is older than a change to any of them is `STALE`.
Other files under `data/` (the operations room, metrics, logs) are not published and deliberately do not block a deployment.
`scripts/test_deploy_guard.py` reads the build script and fails if it starts reading any repository path outside `website/`
that is not covered, so the list cannot silently fall behind the build again.

The trigger uses `static/**` because GitHub path filters cannot express the 32-hex file-name rule the build applies. Any change under `static/` can therefore start an extra deployment even when the changed file is not published. That deployment publishes the current tip of `main` exactly as any other; it costs a run, it never blocks article publication.

**Behaviour change to know about:** before this change a commit touching only `data/reference_prices.json`,
`data/reference_assumptions.json` or `static/` did not trigger a deployment (such a change reached the live site only with the next
site change). It now does.

## Where it runs

1. **`guard` job (start of the run).** If stale, the `deploy` job is *skipped* (shown as "Skipped", no deployment record, summary and
   warning annotation explain why). If unconfirmed, the guard job fails and `deploy` is skipped.
2. **Late check (the step right before `Deploy`).** Repeats the decision after the build and artifact upload, so a commit that landed
   while the build ran is caught as close to publishing as possible. If stale or unconfirmed here, the step fails and `Deploy` does not run.

The guard job is read-only (`contents: read`), has no environment and cannot deploy. A dry run
(`workflow_dispatch` with `dry_run: true`) executes the guard and never deploys.

## Concurrency

The existing `concurrency: group: github-pages, cancel-in-progress: false` is kept. It serialises runs and never cancels a
deployment half way. It does not stop an old run from publishing after a newer one (that is how the incident happened), so it
complements the guard and cannot replace it. `cancel-in-progress: true` was rejected: cancelling a Pages deployment while it publishes is riskier than the problem.

## Limits to know

- **Runs that started before this change are not protected.** A re-run always uses the workflow file of the commit it belongs to,
  so re-running an old run (one created before the guard was merged) still deploys that old commit. Do not re-run old deployment runs.
- The guard decides on the state of `main` at the moment it runs; a push in the last second before the Pages API call cannot be excluded.
  The next push redeploys the newer commit.
- Merging a change to `pages.yml` triggers one normal deployment of `main` (the file is in the trigger list). From then on, commits that touch the reference registries or `static/` also trigger a deployment.

## How it is tested

- `scripts/test_deploy_guard.py` (run by `.github/workflows/deploy-guard-test.yml`, never deploys; it also runs when `scripts/rebuild_site_indexes.py` changes): 37 tests for the decision rules, API
  failures and retries, the exit codes and outputs, the 2026-12-07 incident replayed, and the structure of `pages.yml` (the late check is
  the step right before `Deploy`; `deploy` needs a fresh decision; the guard job cannot deploy; concurrency is kept; the path lists match).
- Mutation check: weakening the guard in 16 ways (removing `needs`, deleting or moving the late check, accepting "not fresh", letting a dry run
  deploy, reporting an unconfirmed state as success, treating "not on main" or an unreachable GitHub as fresh, and others) makes the tests fail every time.
- Real GitHub runs in dry-run mode on throw-away branches (see the pull request).

## Operating notes

- **If the guard reports UNCONFIRMED** (GitHub API outage or rate limit): nothing was published and the site keeps serving its previous version, so a publication may be delayed. When the service is back, re-run the run that belongs to the **current tip of `main`** (or push or dispatch on `main`). Never re-run an older run: that is the mistake that caused the 2026-12-07 incident, and runs created before this guard existed are not protected.
- **If the guard reports STALE** on a re-run: nothing to do; a newer commit is, or will be, deployed by its own run.

- Check a decision: open the run's *Stale-commit guard* job summary.
- Rehearse without deploying: Actions, *Manual HomeProjectWise Pages Deployment*, Run workflow, tick `dry_run`.
- After the pull request is merged, rehearse once with `dry_run` on `main` to see `FRESH`.
