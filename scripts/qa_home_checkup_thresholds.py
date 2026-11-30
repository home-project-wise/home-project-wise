"""Rendered boundary QA for Home Check-up's disclosed site-defined area thresholds."""
import functools, http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website")
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
server = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:%d/" % server.server_address[1]
failures = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else " | " + str(detail)[:350]))
    if not ok: failures.append(name)

AREAS = {
    "Storage and organization": (0, 3, 6),
    "Home design": (3, 2, 4),
    "Repairs and moisture": (5, 3, 6),
    "Smart home": (8, 2, 4),
}
def answers_for(start, count, score):
    answers = [0] * 10
    remaining = score
    for i in range(start, start + count):
        value = min(2, remaining)
        answers[i] = value
        remaining -= value
    if remaining:
        raise ValueError("Score exceeds area's maximum")
    return "".join(str(x) for x in answers)

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--no-sandbox"])
    for width in (320, 390, 1280):
        context = browser.new_context(viewport={"width": width, "height": 900})
        context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
        page = context.new_page()
        errors = []
        failed_requests = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("requestfailed", lambda request: failed_requests.append(request.url))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.goto(BASE + "home-checkup.html", wait_until="load")
        copy = page.locator("main").inner_text()
        check("Home Check-up publishes the rounded site-defined threshold disclaimer at %dpx" % width,
              "rounded to the nearest whole percent" in copy and
              "above 66% is High, above 33% is Medium" in copy and
              "not a standard or a clinical scale" in copy, copy)

        # Maxima are derived from the current Q/AREAS source: storage 3×2=6,
        # design 2×2=4, projects 3×2=6, smart 2×2=4.
        # The implementation rounds percentage to a whole number BEFORE applying >66 / >33.
        for label, (start, count, maximum) in AREAS.items():
            below_33 = 2 if maximum == 6 else 1
            above_33 = 3 if maximum == 6 else 2
            below_66 = above_33
            above_66 = 4 if maximum == 6 else 3
            cases = [
                (below_33, "Low", "at/below 33%"),
                (above_33, "Medium", "above 33% and at/below 66%"),
                (below_66, "Medium", "below 66%"),
                (above_66, "High", "above 66%"),
            ]
            for score, expected, boundary in cases:
                encoded = answers_for(start, count, score)
                page.goto(BASE + "home-checkup.html?a=" + encoded, wait_until="load")
                row = page.locator(".quiz-areas li").filter(has_text=label)
                actual = row.locator(".quiz-level").inner_text()
                check("%s: score %d/%d => %s (%s) at %dpx" %
                      (label, score, maximum, expected, boundary, width),
                      actual == expected, "actual=" + actual + "; answers=" + encoded)
        expected_analytics_block = any("gc.zgo.at/count.v5.js" in url for url in failed_requests)
        unexpected_errors = [e for e in errors if not (expected_analytics_block and "Failed to load resource: net::ERR_FAILED" in e) and "gc.zgo.at/count.v5.js" not in e]
        unexpected_failed_requests = [url for url in failed_requests if "gc.zgo.at/count.v5.js" not in url]
        check("no application browser or console errors at %dpx" % width, not unexpected_errors, unexpected_errors)
        check("no unexpected failed resource requests at %dpx" % width, not unexpected_failed_requests, unexpected_failed_requests)
    browser.close()
if failures:
    raise SystemExit("Home Check-up threshold QA failed: " + ", ".join(failures))
print("Home Check-up threshold QA passed at 320, 390 and 1280 px")
