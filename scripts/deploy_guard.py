#!/usr/bin/env python3
"""Stale-commit guard for the GitHub Pages deployment workflow.

A deployment run must never publish a commit that is older than what `main` would publish, even when
its own build and checks pass. This happened on 2026-12-07: a re-run of an old run published an obsolete
build over a newer site. This script is the check; `.github/workflows/pages.yml` runs it twice (at the
start in the `guard` job, and again immediately before the Deploy step).

Decision for the commit being deployed (GITHUB_SHA) against the current tip of `main`:

  fresh  - the commit is the tip of main, or main is ahead of it but every newer commit changes nothing that
           is deployed (the paths below), so publishing this commit publishes exactly what the tip would.
  stale  - the commit is not on main, or newer commits on main change deployed content (or too many files
           changed to prove they do not). Nothing is deployed.
  error  - GitHub could not confirm the state of main (network, rate limit, malformed answer, main moving).
           The commit is NEVER assumed to be current: the job fails and nothing is deployed.

Exit codes: 0 fresh (or stale without --require-fresh), 3 stale with --require-fresh, 1 error.
Only the standard library is used.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

# Everything the build publishes: a change to any of these makes an older commit publish different content than
# the tip would. This list must equal the `paths:` filter of the push trigger in pages.yml: a path that does not
# trigger a deployment must not block one, or a valid deployment could be skipped forever. Unit tests enforce the
# equality and that every repository path read by scripts/rebuild_site_indexes.py is covered.
DEPLOY_PATHS = (
    "website/",
    "data/reference_prices.json",       # copied byte for byte to website/reference-prices.json by the build
    "data/reference_assumptions.json",  # copied byte for byte to website/reference-assumptions.json by the build
    "static/",                          # search-engine key files (static/<32 hex>.txt) copied to the site root
    "scripts/rebuild_site_indexes.py",
    "scripts/verify_live_images.py",
    "automation/publish.py",
    ".github/workflows/pages.yml",
)
SHA_RE = re.compile(r"^[0-9a-f]{40}$")
MAX_FILES = 100          # the compare call asks for this many files; reaching it means "cannot prove irrelevant"
MAX_TIP_MOVES = 3        # times main may move while the check runs before the check gives up
RETRY_STATUSES = (403, 429, 500, 502, 503, 504)


class GuardError(Exception):
    """GitHub could not confirm the state of main. The caller must not deploy."""


def is_deploy_relevant(path: str) -> bool:
    return any(path == p or (p.endswith("/") and path.startswith(p)) for p in DEPLOY_PATHS)


class Api:
    """Minimal GitHub REST client with bounded retries. Any failure raises GuardError."""

    def __init__(self, base: str, token: str, opener=urllib.request.urlopen, sleep=time.sleep, attempts: int = 3):
        if not token:
            raise GuardError("no GITHUB_TOKEN available")
        self.base, self.token, self.opener, self.sleep, self.attempts = base.rstrip("/"), token, opener, sleep, attempts

    def get(self, path: str) -> dict:
        last = "no attempt made"
        for attempt in range(1, self.attempts + 1):
            try:
                request = urllib.request.Request(
                    self.base + path,
                    headers={
                        "Authorization": "Bearer " + self.token,
                        "Accept": "application/vnd.github+json",
                        "X-GitHub-Api-Version": "2022-11-28",
                        "User-Agent": "homeprojectwise-deploy-guard",
                    },
                )
                with self.opener(request, timeout=20) as response:
                    status = getattr(response, "status", 200)
                    body = response.read()
                if status != 200:
                    raise GuardError(f"HTTP {status} for {path}")
                data = json.loads(body)
                if not isinstance(data, dict):
                    raise GuardError(f"unexpected answer for {path}")
                return data
            except GuardError:
                raise
            except urllib.error.HTTPError as error:
                last = f"HTTP {error.code} for {path}"
                if error.code not in RETRY_STATUSES:
                    raise GuardError(last) from error
            except (urllib.error.URLError, TimeoutError, OSError, ValueError) as error:
                last = f"{type(error).__name__} for {path}: {error}"
            if attempt < self.attempts:
                self.sleep(2 * attempt)
        raise GuardError(f"cannot reach GitHub after {self.attempts} attempts ({last})")


def read_tip(api, repo: str, branch: str) -> str:
    data = api.get(f"/repos/{repo}/git/ref/heads/{branch}")
    tip = (data.get("object") or {}).get("sha")
    if not isinstance(tip, str) or not SHA_RE.match(tip):
        raise GuardError("GitHub returned no valid commit SHA for main")
    return tip


def decide(api, repo: str, sha: str, ref: str = "refs/heads/main", branch: str = "main"):
    """Return (decision, reason, tip) with decision 'fresh' or 'stale'. Raises GuardError when unsure."""
    if not isinstance(sha, str) or not SHA_RE.match(sha):
        raise GuardError("the workflow commit SHA is missing or malformed")
    for _ in range(MAX_TIP_MOVES):
        tip = read_tip(api, repo, branch)
        if sha == tip:
            decision, reason = "fresh", "this commit is the tip of main"
        else:
            cmp = api.get(f"/repos/{repo}/compare/{sha}...{tip}?per_page={MAX_FILES}")
            status = cmp.get("status")
            if status == "identical":
                decision, reason = "fresh", "this commit is the tip of main"
            elif status == "ahead":
                files = cmp.get("files")
                if not isinstance(files, list):
                    raise GuardError("GitHub returned no file list for the comparison")
                if len(files) >= MAX_FILES:
                    decision, reason = "stale", f"main is ahead and {len(files)}+ files changed: cannot prove that none is deployed"
                else:
                    names = []
                    for item in files:
                        for key in ("filename", "previous_filename"):
                            value = item.get(key) if isinstance(item, dict) else None
                            if isinstance(value, str) and is_deploy_relevant(value):
                                names.append(value)
                    if names:
                        shown = ", ".join(sorted(set(names))[:5])
                        decision, reason = "stale", f"main is ahead of this commit and newer commits change deployed content ({shown})"
                    else:
                        decision, reason = "fresh", "main is ahead, but its newer commits change nothing that is deployed"
            elif status in ("diverged", "behind"):
                decision, reason = "stale", f"this commit is not on main (comparison status: {status})"
            else:
                raise GuardError(f"unknown comparison status: {status!r}")
        if read_tip(api, repo, branch) != tip:
            continue  # main moved while we were checking: decide again against the new tip
        if decision == "fresh" and ref != f"refs/heads/{branch}":
            decision, reason = "stale", f"the run is on {ref or 'an unknown ref'}, not {branch}"
        return decision, reason, tip
    raise GuardError("main kept moving while the check ran; cannot confirm")


def _write(path: str, text: str) -> None:
    if path:
        with open(path, "a", encoding="utf-8") as handle:
            handle.write(text)


def main(argv=None, env=None, api=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--require-fresh", action="store_true", help="exit 3 when stale (used right before the Deploy step)")
    parser.add_argument("--branch", default="main")
    args = parser.parse_args(argv)
    env = os.environ if env is None else env
    repo, sha, ref = env.get("GITHUB_REPOSITORY", ""), env.get("GITHUB_SHA", ""), env.get("GITHUB_REF", "")
    attempt, dry = env.get("GITHUB_RUN_ATTEMPT", "1"), env.get("DRY_RUN", "") == "true"
    tip, decision, reason = "unknown", "error", ""
    try:
        if not repo:
            raise GuardError("GITHUB_REPOSITORY is not set")
        if api is None:
            api = Api(env.get("GITHUB_API_URL", "https://api.github.com"), env.get("GITHUB_TOKEN", ""))
        decision, reason, tip = decide(api, repo, sha, ref, args.branch)
    except GuardError as error:
        decision, reason = "error", str(error)
    except Exception as error:  # anything unexpected is also "cannot confirm": never assume the commit is current
        decision, reason = "error", f"unexpected {type(error).__name__}: {error}"
    reason = " ".join(reason.split())
    _write(env.get("GITHUB_OUTPUT", ""), f"decision={decision}\nreason={reason}\ntip={tip}\n")
    label = {"fresh": "FRESH - allowed to deploy", "stale": "STALE - deployment skipped, nothing published",
             "error": "UNCONFIRMED - deployment stopped, nothing published"}[decision]
    lines = [f"## Stale-commit guard: {label}", "",
             f"- Commit in this run: `{sha[:12] or 'unknown'}` (run attempt {attempt}{', dry run' if dry else ''})",
             f"- Current tip of {args.branch}: `{tip[:12]}`", f"- Reason: {reason}", ""]
    _write(env.get("GITHUB_STEP_SUMMARY", ""), "\n".join(lines) + "\n")
    print("\n".join(lines))
    if decision == "stale":
        print(f"::warning title=Deployment skipped - stale commit::{reason}")
    elif decision == "error":
        print(f"::error title=Deployment stopped - cannot confirm the current commit of main::{reason}")
    if decision == "fresh":
        return 0
    if decision == "stale":
        return 3 if args.require_fresh else 0
    return 1


if __name__ == "__main__":
    sys.exit(main())
