"""C1 rendered QA: Decking Quantity and Rug Size, with hand-computed metric/imperial cases."""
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

        # Decking Quantity — normal, boundary, invalid, and imperial.
        page.goto(BASE + "decking-quantity-calculator.html", wait_until="load")
        check("Decking page loads at %dpx" % width, page.locator("h1").inner_text() == "Decking Quantity Calculator")
        check("Decking has no horizontal overflow at %dpx" % width, page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        page.select_option("#deck-unit", "m")
        page.fill("#deck-board-width", "0.1")
        page.fill("#deck-board-gap", "0.005")
        page.fill("#deck-stock-length", "2.5")
        page.fill("#deck-length-1", "4")
        page.fill("#deck-width-1", "2")
        page.select_option("#deck-orientation-1", "along-length")
        page.fill("#deck-edge-1", "0")
        page.click("button[type=submit]")
        result = page.locator("#deck-result").inner_text()
        check("Decking normal metric case: 2 m × 4 m, 0.1 m boards, 5 mm gap = 40 boards at %dpx" % width,
              "20 rows × 2 stock boards per row = 40 boards" in result and "Total stock boards: 40" in result, result)
        page.fill("#deck-length-1", "5.001")
        page.fill("#deck-width-1", "2")
        page.fill("#deck-board-gap", "0")
        page.click("button[type=submit]")
        result = page.locator("#deck-result").inner_text()
        check("Decking just-over-stock-length boundary: 5.001 m / 2.5 m = 3 boards per row, 60 total at %dpx" % width,
              "20 rows × 3 stock boards per row = 60 boards" in result and "Total stock boards: 60" in result, result)
        page.fill("#deck-board-width", "0")
        page.click("button[type=submit]")
        check("Decking invalid zero board width is rejected at %dpx" % width,
              "Actual board face width must be greater than zero." in page.locator("#deck-error").inner_text()
              and page.locator("#deck-result").inner_text() == "")
        page.fill("#deck-board-width", "0.5")
        page.select_option("#deck-unit", "ft")
        page.fill("#deck-board-gap", "0")
        page.fill("#deck-stock-length", "12")
        page.fill("#deck-length-1", "12")
        page.fill("#deck-width-1", "8")
        page.select_option("#deck-orientation-1", "along-length")
        page.fill("#deck-edge-1", "0")
        page.click("button[type=submit]")
        result = page.locator("#deck-result").inner_text()
        check("Decking imperial case: 8 ft × 12 ft with 0.5 ft face width = 16 boards at %dpx" % width,
              "16 rows × 1 stock boards per row = 16 boards" in result and "Total stock boards: 16" in result, result)

        # Rug Size — living-room geometry in feet/inches and centimetres.
        page.goto(BASE + "rug-size-calculator.html", wait_until="load")
        check("Rug page loads at %dpx" % width, page.locator("h1").inner_text() == "Rug Size Calculator")
        check("Rug has no horizontal overflow at %dpx" % width, page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        def set_dim(key, feet=None, inches=None, cm=None):
            group = page.locator('[data-key="%s"]' % key)
            if cm is not None:
                group.locator(".cm").fill(str(cm))
            else:
                group.locator(".ft").fill(str(feet))
                group.locator(".inch").fill(str(inches))
        set_dim("rw", 15, 0); set_dim("rl", 20, 0)
        set_dim("gw", 8, 0); set_dim("gd", 10, 0)
        page.click("button[type=submit]")
        result = page.locator("#calc-out").inner_text()
        check("Rug normal imperial living-room case: minimum 8×10 ft seating, 12 in border = 10×14 ft best fit at %dpx" % width,
              "Best fit: 10 x 14 ft" in result and "Minimum rug size for this layout" in result, result)
        page.locator('input[name="unit"][value="m"]').check()
        set_dim("rw", cm=500); set_dim("rl", cm=600)
        set_dim("gw", cm=180); set_dim("gd", cm=240)
        page.click("button[type=submit]")
        result = page.locator("#calc-out").inner_text()
        check("Rug metric case: 500×600 cm room and 180×240 cm seating = 240×340 cm minimum-fit standard rug at %dpx" % width,
              "Best fit: 240 x 340 cm" in result and "Minimum rug size for this layout" in result, result)
        for bval, bcm, wcm, lcm in (("8", 20, 460, 560), ("12", 30, 440, 540), ("18", 45, 410, 510)):
            page.select_option("#border", bval)
            page.click("button[type=submit]")
            result = page.locator("#calc-out").inner_text()
            check("Rug metric border uses exactly %d cm: largest rug %d x %d cm at %dpx" % (bcm, wcm, lcm, width),
                  ("Largest rug that keeps %d cm (" % bcm) in result and ("%d cm (" % wcm) in result and ("%d cm (" % lcm) in result, result)
            if bval == "12":
                check("Rug metric 30 cm border reads 540 cm (17 ft 9 in), not the 30.48 cm conversion at %dpx" % width,
                      "540 cm (17 ft 9 in)" in result and "Best fit: 240 x 340 cm" in result and "Minimum rug size for this layout: 220 cm" in result, result)
        page.select_option("#border", "18")
        page.click("button[type=submit]")
        check("Rug shared link keeps the nominal border value so older links still open at %dpx" % width,
              "b=18" in page.url and "b=18" in page.evaluate("location.search"), page.url)
        page.select_option("#border", "12")
        page.click("button[type=submit]")
        page.locator('input[name="unit"][value="us"]').check()
        set_dim("rw", 3, 0); set_dim("rl", 3, 0)
        set_dim("gw", 2, 0); set_dim("gd", 2, 0)
        page.select_option("#border", "18")
        page.click("button[type=submit]")
        result = page.locator("#calc-out").inner_text()
        check("Rug boundary case reports no standard rug when 18 in border leaves insufficient room at %dpx" % width,
              "No standard size meets the minimum" in result, result)
        page.locator('[data-key="rw"] .ft').fill("")
        page.click("button[type=submit]")
        check("Rug invalid blank room width is rejected at %dpx" % width,
              "Enter the room width and length" in page.locator("#calc-err").inner_text()
              and page.locator("#calc-out").inner_text() == "")
        expected_analytics_block = any("gc.zgo.at/count.v5.js" in url for url in failed_requests)
        unexpected_errors = [e for e in errors if not (expected_analytics_block and "Failed to load resource: net::ERR_FAILED" in e) and "gc.zgo.at/count.v5.js" not in e]
        unexpected_failed_requests = [url for url in failed_requests if "gc.zgo.at/count.v5.js" not in url]
        check("no application browser or console errors at %dpx" % width, not unexpected_errors, unexpected_errors)
        check("no unexpected failed resource requests at %dpx" % width, not unexpected_failed_requests, unexpected_failed_requests)

    browser.close()
if failures:
    raise SystemExit("C1 rendered QA failed: " + ", ".join(failures))
print("C1 rendered QA passed at 320, 390 and 1280 px")
