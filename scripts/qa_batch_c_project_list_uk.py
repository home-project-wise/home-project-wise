"""Batch C: rendered Project List UK/GBP market-switch and arithmetic QA.

This adds the explicitly requested second-market browser case from operations issue #415.
The expected result is hand-calculated independently: 2 × GBP 7.50 = GBP 15.00.
"""
import functools
import http.server
import threading
import os
import re
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "website")

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:%d/" % server.server_address[1]
failures = []

def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else " | " + str(detail)[:500]))
    if not ok:
        failures.append(name)

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--no-sandbox"])
    for width in (320, 390, 1280):
        context = browser.new_context(viewport={"width": width, "height": 1000}, reduced_motion="reduce")
        context.route(
            "**/*",
            lambda route: route.fulfill(status=200, content_type="application/javascript", body="")
            if "gc.zgo.at" in route.request.url
            else (route.continue_() if route.request.url.startswith(BASE) else route.abort())
        )
        page = context.new_page()
        page_errors, console_errors = [], []
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" and "gc.zgo.at" not in msg.text else None)

        page.goto(BASE + "home-project-calculator.html#panel-project", wait_until="load")
        page.locator("#region-country").select_option("US")
        page.get_by_role("tab", name="Project cost").click()
        page.wait_for_selector("#plist-root #plist-add-form")

        page.locator("#plist-name").fill("UK market test item")
        page.locator("#plist-qty").fill("2")
        page.locator("#plist-unit").fill("tin")
        page.get_by_role("button", name="Add item", exact=True).click()
        row = page.locator("#plist-items fieldset").filter(has=page.get_by_text("UK market test item", exact=True))
        item_id = row.locator("[data-field='quantity']").get_attribute("data-id")
        row.locator("[data-field='mode']").select_option("known")
        page.locator("#pl-p-" + item_id).fill("9.00")
        check("US market sets USD before first known price at %dpx" % width,
              page.locator("#plist-currency").input_value() == "USD" and
              row.locator("[data-field='mode']").input_value() == "known")

        # Changing market must clear a prior manual price, not reinterpret USD as GBP.
        page.locator("#region-country").select_option("UK")
        check("UK market maps to GBP at %dpx" % width,
              page.locator("#plist-currency").input_value() == "GBP")
        check("changing US to UK resets the price mode to unknown at %dpx" % width,
              row.locator("[data-field='mode']").input_value() == "unknown",
              row.locator("[data-field='mode']").input_value())
        check("changing US to UK removes the prior manual price field at %dpx" % width,
              page.locator("#pl-p-" + item_id).count() == 0,
              {"remaining_price_fields": page.locator("#pl-p-" + item_id).count()})
        check("UK currency remains GBP after the market switch at %dpx" % width,
              page.locator("#plist-currency").input_value() == "GBP",
              page.locator("#plist-currency").input_value())

        # Independent expected arithmetic: 2 × GBP 7.50 = GBP 15.00.
        row.locator("[data-field='mode']").select_option("known")
        page.locator("#pl-p-" + item_id).fill("7.50")
        page.locator("#plist-calc-form button[type='submit']").click()
        try:
            page.wait_for_function(
                "() => { const el = document.querySelector('#plist-result'); return !!el && el.innerText.trim().length > 0; }",
                timeout=5000
            )
        except Exception as exc:
            current_result = page.locator("#plist-result").inner_text()
            check("UK/GBP result renders after submit at %dpx" % width, False,
                  {"wait_error": repr(exc), "actual_plist_result": current_result[:800]})
        result = page.locator("#plist-result").inner_text()
        flat_result = " ".join(result.split())
        check("UK/GBP priced subtotal is GBP 15.00 at %dpx" % width,
              "Priced items: GBP 15.00" in flat_result, flat_result[:800])
        check("UK/GBP total is GBP 15.00 at %dpx" % width,
              bool(re.search(r"Total(?: with contingency)?:\\s*GBP\\s*15\\.00", flat_result)),
              flat_result[:800])
        check("UK/GBP result contains no stale USD currency at %dpx" % width,
              "USD" not in flat_result, flat_result[:800])
        check("one known line is calculated without an error at %dpx" % width,
              page.locator("#plist-items fieldset").count() == 1 and page.locator("#plist-error").inner_text().strip() == "")
        check("no horizontal overflow at %dpx" % width,
              page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
        check("no page or console errors at %dpx" % width, not page_errors and not console_errors,
              {"page": page_errors, "console": console_errors})
        context.close()
    browser.close()

server.shutdown()
if failures:
    raise SystemExit("Batch C Project List UK/GBP browser QA failed: " + ", ".join(failures))
print("Batch C Project List UK/GBP browser QA passed at 320, 390 and 1280 px.")
