#!/usr/bin/env python3
"""Tests for scripts/deploy_guard.py and for how .github/workflows/pages.yml uses it."""
from __future__ import annotations

import io
import json
import re
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import deploy_guard as g  # noqa: E402
import rebuild_site_indexes as rsi  # noqa: E402

PAGES = (HERE.parent / ".github" / "workflows" / "pages.yml").read_text(encoding="utf-8")
REPO = "home-project-wise/home-project-wise"
OLD, MID, NEW, OTHER = "a" * 40, "b" * 40, "c" * 40, "d" * 40


class FakeApi:
    """Answers the two calls the guard makes. `tips` is the sequence of main tips returned (last one repeats)."""

    def __init__(self, tips, compare=None):
        self.tips, self.compare, self.calls = list(tips), compare, []

    def get(self, path):
        self.calls.append(path)
        if "/git/ref/heads/" in path:
            tip = self.tips.pop(0) if len(self.tips) > 1 else self.tips[0]
            return {"object": {"sha": tip}}
        if "/compare/" in path:
            if isinstance(self.compare, Exception):
                raise self.compare
            return self.compare
        raise AssertionError("unexpected call " + path)


class Moving(FakeApi):
    """main moves on every look: three different tips in a row."""

    def __init__(self):
        super().__init__([NEW], {"status": "ahead", "files": []})
        self.n = 0

    def get(self, path):
        if "/git/ref/heads/" in path:
            self.n += 1
            return {"object": {"sha": format(self.n, "x").rjust(40, "e")}}
        return {"status": "ahead", "files": []}


def ahead(*names, **kw):
    return {"status": "ahead", "files": [{"filename": n} for n in names], **kw}


class DecisionTests(unittest.TestCase):
    def run_decide(self, sha, api, ref="refs/heads/main"):
        return g.decide(api, REPO, sha, ref)

    def test_tip_of_main_is_fresh_without_a_comparison(self):
        api = FakeApi([NEW])
        decision, _, tip = self.run_decide(NEW, api)
        self.assertEqual((decision, tip), ("fresh", NEW))
        self.assertFalse([c for c in api.calls if "/compare/" in c])

    def test_identical_status_is_fresh(self):
        self.assertEqual(self.run_decide(OLD, FakeApi([NEW], {"status": "identical"}))[0], "fresh")

    def test_newer_commits_that_change_nothing_deployed_are_fresh(self):
        api = FakeApi([NEW], ahead("data/AI_COLLABORATION.md", "data/other.json", "data/reference_prices.json.bak", "docs/NOTES.md", "scripts/test_x.py", "website-notes/a.md", "statics/x.txt"))
        decision, reason, _ = self.run_decide(OLD, api)
        self.assertEqual(decision, "fresh", reason)

    def test_similar_looking_paths_are_not_deploy_paths(self):
        api = FakeApi([NEW], ahead("scripts/rebuild_site_indexes.py.bak", "automation/publish.pyc", "websites/x.html"))
        self.assertEqual(self.run_decide(OLD, api)[0], "fresh")

    def test_newer_site_content_makes_an_older_commit_stale(self):
        for changed in ("website/articles/new-guide.html", "website/style.css", "website/article-overrides.css",
                        "data/reference_prices.json", "data/reference_assumptions.json",
                        "static/0123456789abcdef0123456789abcdef.txt", "static/readme.txt",
                        "scripts/rebuild_site_indexes.py", "scripts/verify_live_images.py", "automation/publish.py",
                        ".github/workflows/pages.yml"):
            with self.subTest(changed=changed):
                decision, reason, _ = self.run_decide(OLD, FakeApi([NEW], ahead("docs/a.md", changed)))
                self.assertEqual(decision, "stale")
                self.assertIn(changed, reason)

    def test_a_rename_out_of_a_deployed_path_counts(self):
        api = FakeApi([NEW], {"status": "ahead", "files": [{"filename": "docs/moved.html", "previous_filename": "website/a.html"}]})
        self.assertEqual(self.run_decide(OLD, api)[0], "stale")

    def test_commit_not_on_main_is_stale(self):
        for status in ("diverged", "behind"):
            with self.subTest(status=status):
                self.assertEqual(self.run_decide(OLD, FakeApi([NEW], {"status": status}))[0], "stale")

    def test_too_many_files_cannot_be_proven_irrelevant(self):
        files = [f"docs/file-{i}.md" for i in range(g.MAX_FILES)]
        self.assertEqual(self.run_decide(OLD, FakeApi([NEW], ahead(*files)))[0], "stale")

    def test_a_run_on_another_ref_is_never_fresh(self):
        decision, reason, _ = self.run_decide(NEW, FakeApi([NEW]), ref="refs/heads/some-branch")
        self.assertEqual(decision, "stale")
        self.assertIn("not main", reason)

    def test_main_moving_during_the_check_is_decided_again_on_the_new_tip(self):
        api = FakeApi([MID, NEW], ahead("website/a.html"))
        decision, _, tip = self.run_decide(MID, api)
        self.assertEqual((decision, tip), ("stale", NEW))

    def test_main_that_never_settles_is_an_error(self):
        with self.assertRaises(g.GuardError):
            self.run_decide(OLD, Moving())

    def test_unusable_answers_are_errors_never_a_decision(self):
        cases = [
            ("malformed sha", "xyz", FakeApi([NEW])),
            ("empty sha", "", FakeApi([NEW])),
            ("invalid tip", OLD, FakeApi(["not-a-sha"])),
            ("unknown status", OLD, FakeApi([NEW], {"status": "weird"})),
            ("no file list", OLD, FakeApi([NEW], {"status": "ahead"})),
            ("compare failed", OLD, FakeApi([NEW], g.GuardError("HTTP 404"))),
        ]
        for name, sha, api in cases:
            with self.subTest(name=name):
                with self.assertRaises(g.GuardError):
                    self.run_decide(sha, api)

    def test_incident_rerun_of_an_old_commit_cannot_replace_a_newer_site(self):
        """2026-12-07: a re-run of the deployment of 8e82e98 published an obsolete build while main had moved on.
        The same situation (an older commit, main ahead with newer site files, a re-run attempt 3) must stop."""
        api = FakeApi([NEW], ahead("website/articles/smart-home-devices-idle-power-use-cost.html", "website/sitemap.xml", "data/AI_COLLABORATION.md"))
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp, "out")
            env = {"GITHUB_REPOSITORY": REPO, "GITHUB_SHA": OLD, "GITHUB_REF": "refs/heads/main", "GITHUB_RUN_ATTEMPT": "3",
                   "GITHUB_OUTPUT": str(out), "GITHUB_STEP_SUMMARY": str(Path(tmp, "summary"))}
            code = g.main(["--require-fresh"], env, api)
            self.assertEqual(code, 3)
            self.assertIn("decision=stale", out.read_text())
            self.assertNotIn("decision=fresh", out.read_text())
            self.assertIn("run attempt 3", Path(tmp, "summary").read_text())


class PublishedSourceTests(unittest.TestCase):
    """The build publishes more than website/: the reference registries and the search-engine key files.
    An older commit must never republish an older copy of them."""

    def test_older_run_cannot_replace_newer_reference_prices_assumptions_or_key_files(self):
        for changed in ("data/reference_prices.json", "data/reference_assumptions.json", "static/0123456789abcdef0123456789abcdef.txt"):
            with self.subTest(changed=changed):
                api = FakeApi([NEW], ahead("data/AI_COLLABORATION.md", changed))
                with tempfile.TemporaryDirectory() as tmp:
                    out = Path(tmp, "out")
                    env = {"GITHUB_REPOSITORY": REPO, "GITHUB_SHA": OLD, "GITHUB_REF": "refs/heads/main", "GITHUB_OUTPUT": str(out)}
                    self.assertEqual(g.main(["--require-fresh"], env, api), 3)
                    text = out.read_text()
                    self.assertIn("decision=stale", text)
                    self.assertIn(changed, text)

    def test_every_repository_path_the_build_reads_is_a_deployed_path(self):
        """Fails when scripts/rebuild_site_indexes.py starts reading a repository path outside website/ that the guard
        (and the deployment trigger) do not know about."""
        build = (HERE / "rebuild_site_indexes.py").read_text(encoding="utf-8")
        refs = re.findall(r'(?:ROOT|root)\s*/\s*"([\w.\-]+)"(?:\s*/\s*"([\w.\-]+)")?', build)
        self.assertTrue(refs, "the pattern found no path in the build script")
        probes = set()
        for first, second in refs:
            if first == "website":
                continue
            probe = f"{first}/{second or 'any-file.txt'}"
            probes.add(probe)
            self.assertTrue(g.is_deploy_relevant(probe), f"the build reads {probe}, which is not in DEPLOY_PATHS and the push trigger")
        self.assertIn("data/reference_prices.json", probes)
        self.assertIn("data/reference_assumptions.json", probes)
        self.assertTrue(any(p.startswith("static/") for p in probes))


class FakeResponse:
    def __init__(self, body=b"{}", status=200):
        self.body, self.status = body, status

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def read(self):
        return self.body


def opener_from(outcomes):
    outcomes = list(outcomes)
    calls = []

    def opener(request, timeout=None):
        calls.append(request.full_url)
        outcome = outcomes.pop(0) if len(outcomes) > 1 else outcomes[0]
        if isinstance(outcome, Exception):
            raise outcome
        return outcome

    opener.calls = calls
    return opener


def http_error(code):
    return urllib.error.HTTPError("https://api.github.com/x", code, "err", {}, io.BytesIO(b""))


class ApiTests(unittest.TestCase):
    def make(self, outcomes, attempts=3):
        sleeps = []
        opener = opener_from(outcomes)
        return g.Api("https://api.github.com", "token", opener, sleeps.append, attempts), opener, sleeps

    def test_ok_answer(self):
        api, opener, _ = self.make([FakeResponse(b'{"a": 1}')])
        self.assertEqual(api.get("/x"), {"a": 1})
        self.assertEqual(len(opener.calls), 1)

    def test_transient_server_error_is_retried_then_succeeds(self):
        api, opener, sleeps = self.make([http_error(502), FakeResponse(b'{"a": 1}')])
        self.assertEqual(api.get("/x"), {"a": 1})
        self.assertEqual((len(opener.calls), len(sleeps)), (2, 1))

    def test_persistent_failures_end_in_an_error(self):
        for outcome in (http_error(500), http_error(403), http_error(429), urllib.error.URLError("down"), TimeoutError("slow"), FakeResponse(b"<html>")):
            with self.subTest(outcome=repr(outcome)):
                api, opener, sleeps = self.make([outcome])
                with self.assertRaises(g.GuardError):
                    api.get("/x")
                self.assertEqual((len(opener.calls), len(sleeps)), (3, 2))

    def test_client_errors_fail_at_once(self):
        api, opener, _ = self.make([http_error(404)])
        with self.assertRaises(g.GuardError):
            api.get("/x")
        self.assertEqual(len(opener.calls), 1)

    def test_non_object_and_non_200_answers_are_errors(self):
        for outcome in (FakeResponse(b"[]"), FakeResponse(b"{}", status=204)):
            with self.subTest(outcome=outcome.body):
                api, _, _ = self.make([outcome])
                with self.assertRaises(g.GuardError):
                    api.get("/x")

    def test_missing_token_is_an_error(self):
        with self.assertRaises(g.GuardError):
            g.Api("https://api.github.com", "")


class MainTests(unittest.TestCase):
    def run_main(self, args, sha, api, ref="refs/heads/main", extra=None):
        with tempfile.TemporaryDirectory() as tmp:
            out, summary = Path(tmp, "out"), Path(tmp, "summary")
            env = {"GITHUB_REPOSITORY": REPO, "GITHUB_SHA": sha, "GITHUB_REF": ref, "GITHUB_OUTPUT": str(out),
                   "GITHUB_STEP_SUMMARY": str(summary), **(extra or {})}
            code = g.main(args, env, api)
            return code, dict(l.split("=", 1) for l in out.read_text().splitlines()), summary.read_text()

    def test_fresh_exits_zero(self):
        code, out, _ = self.run_main([], NEW, FakeApi([NEW]))
        self.assertEqual((code, out["decision"]), (0, "fresh"))

    def test_stale_skips_without_failing_the_guard_job(self):
        code, out, summary = self.run_main([], OLD, FakeApi([NEW], ahead("website/a.html")))
        self.assertEqual((code, out["decision"]), (0, "stale"))
        self.assertIn("deployment skipped", summary)

    def test_stale_stops_the_late_check(self):
        code, out, _ = self.run_main(["--require-fresh"], OLD, FakeApi([NEW], ahead("website/a.html")))
        self.assertEqual((code, out["decision"]), (3, "stale"))

    def test_unconfirmed_is_never_reported_as_fresh(self):
        for api in (FakeApi([NEW], g.GuardError("HTTP 500")), FakeApi(["bad"]), FakeApi([NEW], {"status": "ahead", "files": "oops"})):
            for args in ([], ["--require-fresh"]):
                with self.subTest(args=args):
                    code, out, summary = self.run_main(args, OLD, api)
                    self.assertEqual((code, out["decision"]), (1, "error"))
                    self.assertIn("deployment stopped", summary)

    def test_unexpected_exception_is_also_a_stop(self):
        class Boom:
            def get(self, path):
                raise RuntimeError("boom")
        code, out, _ = self.run_main([], OLD, Boom())
        self.assertEqual((code, out["decision"]), (1, "error"))

    def test_no_token_is_a_stop(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp, "out")
            code = g.main([], {"GITHUB_REPOSITORY": REPO, "GITHUB_SHA": OLD, "GITHUB_OUTPUT": str(out)})
            self.assertEqual(code, 1)
            self.assertIn("decision=error", out.read_text())

    def test_dry_run_is_shown_in_the_summary(self):
        _, _, summary = self.run_main([], NEW, FakeApi([NEW]), extra={"DRY_RUN": "true"})
        self.assertIn("dry run", summary)


def section(text, start, end=None):
    i = text.index(start)
    j = text.index(end, i + 1) if end else len(text)
    return text[i:j]


JOBS = PAGES.split("\njobs:\n", 1)[1]
GUARD_JOB = section(JOBS, "  guard:", "\n  deploy:")
DEPLOY_JOB = section(JOBS, "  deploy:")
DEPLOY_STEPS = re.split(r"\n      - ", DEPLOY_JOB)


class WorkflowTests(unittest.TestCase):
    """Structure of pages.yml: the guard cannot be skipped, bypassed or separated from the Deploy step."""

    def test_deploy_job_needs_a_fresh_decision_and_never_runs_in_a_dry_run(self):
        self.assertIn("needs: guard", DEPLOY_JOB)
        self.assertRegex(DEPLOY_JOB, r"if: needs\.guard\.outputs\.decision == 'fresh' && github\.event\.inputs\.dry_run != 'true'")

    def test_late_check_is_the_step_right_before_deploy(self):
        late = [i for i, s in enumerate(DEPLOY_STEPS) if "deploy_guard.py --require-fresh" in s]
        deploy = [i for i, s in enumerate(DEPLOY_STEPS) if "actions/deploy-pages" in s]
        self.assertEqual((len(late), len(deploy)), (1, 1))
        self.assertEqual(deploy[0], late[0] + 1)
        self.assertIn("GITHUB_TOKEN", DEPLOY_STEPS[late[0]])

    def test_only_one_step_in_the_workflow_deploys(self):
        self.assertEqual(PAGES.count("actions/deploy-pages"), 1)
        self.assertNotIn("actions/deploy-pages", GUARD_JOB)

    def test_guard_job_is_read_only_and_cannot_deploy(self):
        self.assertRegex(GUARD_JOB, r"permissions:\n      contents: read\n")
        for forbidden in ("environment:", "pages: write", "id-token", "deploy-pages"):
            self.assertNotIn(forbidden, GUARD_JOB)
        self.assertIn("python scripts/deploy_guard.py", GUARD_JOB)
        self.assertIn("decision: ${{ steps.guard.outputs.decision }}", GUARD_JOB)

    def test_verification_still_follows_the_deploy_step(self):
        deploy = [i for i, s in enumerate(DEPLOY_STEPS) if "actions/deploy-pages" in s][0]
        self.assertIn("Verify deployed homepage and all article images", DEPLOY_STEPS[deploy + 1])

    def test_concurrency_is_kept_and_never_cancels_a_running_deployment(self):
        self.assertRegex(PAGES, r"concurrency:\n  group: github-pages\n  cancel-in-progress: false")

    def test_push_trigger_covers_everything_the_build_publishes(self):
        block = section(PAGES, "  push:", "  workflow_dispatch:")
        for needed in ("'website/**'", "'data/reference_prices.json'", "'data/reference_assumptions.json'", "'static/**'",
                       "'scripts/rebuild_site_indexes.py'", "'scripts/verify_live_images.py'", "'.github/workflows/pages.yml'"):
            self.assertIn(needed, block)

    def test_dry_run_input_defaults_to_false(self):
        block = section(PAGES, "  workflow_dispatch:", "\npermissions:")
        self.assertRegex(block, r"dry_run:[\s\S]*type: boolean\n\s+default: false")

    def test_guard_paths_equal_the_push_trigger_paths(self):
        block = section(PAGES, "  push:", "  workflow_dispatch:")
        patterns = re.findall(r"- '([^']+)'", block)

        def normalise(items):
            prefixes = {p[:-2] for p in items if p.endswith("/**")} | {p for p in items if p.endswith("/")}
            out = set(prefixes)
            for p in items:
                if not p.endswith(("/**", "/")) and not any(p.startswith(x) for x in prefixes):
                    out.add(p)
            return out

        self.assertEqual(normalise(patterns), normalise(g.DEPLOY_PATHS))


class CategoryKeyTests(unittest.TestCase):
    """The guide library sorts each article by its eyebrow; six guides used to fall through to Storage."""

    def key(self, eyebrow):
        return rsi.category_key({"category": eyebrow})

    def test_home_care_safety_heating_and_energy_guides_are_projects(self):
        for eyebrow in ("HOME CARE · INSULATION", "HOME SAFETY · ELECTRICAL", "HEATING · COST", "HOME CARE · HEATING",
                        "ENERGY · HEATING", "HOME CARE · MOISTURE"):
            self.assertEqual(self.key(eyebrow), "projects", eyebrow)

    def test_storage_guides_stay_in_storage_even_with_safety_or_home_words(self):
        for eyebrow in ("STORAGE & ORGANIZATION · BATHROOM SAFETY", "STORAGE & ORGANIZATION · KITCHEN",
                        "STORAGE & ORGANIZATION · PAPER AND MAIL", "STORAGE & ORGANIZATION · CABLES"):
            self.assertEqual(self.key(eyebrow), "storage", eyebrow)

    def test_existing_routes_are_unchanged(self):
        self.assertEqual(self.key("SMART HOME · PLUGS"), "smart-home")
        self.assertEqual(self.key("HOME DESIGN · LIGHT"), "design")
        self.assertEqual(self.key("WEEKEND PROJECTS · BATHROOM"), "projects")
        self.assertEqual(self.key("WEEKEND PROJECT"), "projects")
        self.assertEqual(self.key("HOME PROJECTS"), "projects")


if __name__ == "__main__":
    unittest.main()
