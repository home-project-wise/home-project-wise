#!/usr/bin/env python3
"""Read-only check of the external links (sources) cited in the site's pages.

Usage:  python3 scripts/check_external_links.py [--strict] [--workers N]

It never edits a file. For every distinct http(s) link in website/**/*.html it asks the server (HEAD, then GET when
HEAD is refused), follows redirects by hand and reports:
  DEAD       404 / 410
  SOFT-DEAD  the link redirects to the home page of the same site (the page is gone; tracking and affiliate redirects to another site are not counted)
  UNREACHABLE  no answer (DNS failure, timeout, certificate error). Retry from another network before acting.
  MOVED      permanent redirect to another address (still works; the new address may be worth using)
  BLOCKED    401 / 403 / 429 (the site refuses bots; open it in a browser)
Each problem is listed with the pages that cite it. Exit code is 0, or 1 with --strict when DEAD or SOFT-DEAD is found.
Standard library only.
"""
import argparse
import re
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

WEBSITE = Path(__file__).resolve().parent.parent / "website"
OWN_HOST = "home-project-wise.github.io"
HREF = re.compile(r'<a\b[^>]*\bhref="(https?://[^"#]+)', re.I)
UA = {"User-Agent": "Mozilla/5.0 (compatible; HomeProjectWise-linkcheck)", "Accept": "*/*"}


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


OPENER = urllib.request.build_opener(_NoRedirect, urllib.request.HTTPSHandler(context=ssl.create_default_context()))


def _ask(url, method):
    return OPENER.open(urllib.request.Request(url, headers=UA, method=method), timeout=15)


def check(url):
    """Return (status, detail) after following up to 5 redirects."""
    current, permanent, hops = url, False, 0
    while hops <= 5:
        for method in ("HEAD", "GET"):
            try:
                resp = _ask(current, method)
                code, location = resp.status, None
            except urllib.error.HTTPError as err:
                code, location = err.code, err.headers.get("location")
                if method == "HEAD" and code in (400, 403, 404, 405, 406, 429, 501):
                    continue
            except Exception as err:  # DNS, timeout, certificate
                if method == "HEAD":
                    continue
                return "UNREACHABLE", type(err).__name__ + ": " + str(err)[:60]
            break
        if code in (301, 302, 303, 307, 308) and location:
            permanent = permanent or code in (301, 308)
            current = urllib.parse.urljoin(current, location)
            hops += 1
            continue
        if code in (404, 410):
            return "DEAD", str(code)
        if code in (401, 403, 429):
            return "BLOCKED", str(code)
        if code >= 400:
            return "UNREACHABLE", "HTTP " + str(code)
        a, b = urllib.parse.urlparse(url), urllib.parse.urlparse(current)
        if hops and b.path in ("", "/") and a.path not in ("", "/") and a.netloc.removeprefix("www.") == b.netloc.removeprefix("www."):
            return "SOFT-DEAD", "redirects to " + current
        if permanent and (a.netloc.removeprefix("www.") != b.netloc.removeprefix("www.") or a.path.rstrip("/") != b.path.rstrip("/")):
            return "MOVED", current
        return "OK", ""
    return "UNREACHABLE", "too many redirects"


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("--strict", action="store_true", help="exit 1 when a DEAD or SOFT-DEAD link is found")
    parser.add_argument("--workers", type=int, default=16)
    args = parser.parse_args()
    cited = {}
    for page in sorted(WEBSITE.rglob("*.html")):
        for url in HREF.findall(page.read_text(encoding="utf-8", errors="ignore")):
            if urllib.parse.urlparse(url).netloc != OWN_HOST:
                cited.setdefault(url, set()).add(str(page.relative_to(WEBSITE)))
    urls = sorted(cited)
    with ThreadPoolExecutor(args.workers) as pool:
        results = dict(zip(urls, pool.map(check, urls)))
    order = ["DEAD", "SOFT-DEAD", "UNREACHABLE", "MOVED", "BLOCKED"]
    counts = {k: 0 for k in order}
    for kind in order:
        for url in urls:
            status, detail = results[url]
            if status == kind:
                counts[kind] += 1
                print(f"{kind:11} {url}" + (f"  ({detail})" if detail else ""))
                for page in sorted(cited[url])[:4]:
                    print(f"            cited in {page}")
    ok = sum(1 for u in urls if results[u][0] == "OK")
    print(f"\n{len(urls)} distinct external links: {ok} OK, " + ", ".join(f"{counts[k]} {k}" for k in order))
    return 1 if args.strict and (counts["DEAD"] or counts["SOFT-DEAD"]) else 0


if __name__ == "__main__":
    sys.exit(main())
