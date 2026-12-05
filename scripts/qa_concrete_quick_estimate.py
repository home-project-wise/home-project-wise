"""Rendered source-specific Concrete Quick Estimate QA at mobile and desktop widths."""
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
        errors, failed_requests = [], []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("requestfailed", lambda request: failed_requests.append(request.url))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.goto(BASE + "concrete-slab-calculator.html", wait_until="load")
        check("Concrete Slab page loads at %dpx" % width,
              page.locator("h1").inner_text() == "Concrete Slab Volume Calculator")
        check("manual mode remains the default and no product/yield/allowance is assumed at %dpx" % width,
              page.locator('input[name="slab-mode"][value="manual"]').is_checked()
              and not page.locator("#slab-quick-settings").is_visible()
              and page.locator("#slab-quick-product").input_value() == ""
              and page.locator("#slab-product-name").input_value() == ""
              and page.locator("#slab-bag-yield").input_value() == ""
              and page.locator("#slab-bag-yield-unit").input_value() == ""
              and page.locator("#slab-allowance").input_value() == "")
        check("page has no horizontal overflow at %dpx" % width,
              page.evaluate("document.documentElement.scrollWidth <= innerWidth"))

        page.locator("#slab-source-details summary").click()
        table_rows = page.locator("#slab-source-table tbody tr").count()
        table_text = page.locator("#slab-source-table").inner_text()
        expected_source_rows = (
            ("QUIKRETE Concrete Mix 1101", "40 lb", "0.30 ft³", "8.5 L"),
            ("QUIKRETE Concrete Mix 1101", "50 lb", "0.375 ft³", "10.6 L"),
            ("QUIKRETE Concrete Mix 1101", "60 lb", "0.45 ft³", "12.7 L"),
            ("QUIKRETE Concrete Mix 1101", "80 lb", "0.60 ft³", "17 L"),
            ("QUIKRETE Concrete Mix 1101", "90 lb", "0.675 ft³", "19.1 L"),
            ("SAKRETE High-Strength", "40 lb", "0.30 ft³", "0.008 m³"),
            ("SAKRETE High-Strength", "60 lb", "0.45 ft³", "0.012 m³"),
            ("SAKRETE High-Strength", "80 lb", "0.60 ft³", "0.016 m³"),
            ("SAKRETE High-Strength", "90 lb", "0.66 ft³", "0.02 m³"),
            ("SAKRETE High-Strength", "25 kg", "0.41 ft³", "0.012 m³"),
            ("SAKRETE High-Strength", "30 kg", "0.50 ft³", "0.014 m³"),
        )
        source_rows = page.locator("#slab-source-table tbody tr").all_inner_texts()
        exact_rows = all(any(all(part in row for part in expected) for row in source_rows) for expected in expected_source_rows)
        check("source table contains all 11 exact manufacturer package/yield rows at %dpx" % width,
              table_rows == 11 and exact_rows and "©2022" in table_text and "©2023" in table_text
              and "regional availability" in table_text and "25 kg (Canada)" in table_text, source_rows)
        check("source table links both manufacturer data sheets at %dpx" % width,
              page.locator('#slab-source-table a[href*="quikrete.com"]').count() == 5
              and page.locator('#slab-source-table a[href*="sakrete.com"]').count() == 6)
        if width == 320:
            metrics = page.locator(".dp-source-table-scroll").evaluate(
                "el => ({client:el.clientWidth, scroll:el.scrollWidth, page:document.documentElement.scrollWidth, viewport:innerWidth})")
            check("source table scrolls inside its container at 320px without page overflow",
                  metrics["scroll"] > metrics["client"] and metrics["page"] <= metrics["viewport"], metrics)

        page.locator('input[name="slab-mode"][value="quick"]').check()
        check("Quick Estimate reveals the product selector and its example-data label at %dpx" % width,
              page.locator("#slab-quick-settings").is_visible()
              and "Example data — not an endorsement" in page.locator("#slab-quick-settings").inner_text())
        check("selector offers 11 named package rows plus Other and no generic preset at %dpx" % width,
              page.locator("#slab-quick-product option").count() == 13)
        page.select_option("#slab-bag-yield-unit", "ft3")
        page.select_option("#slab-quick-product", "quikrete-1101-90")
        check("QUIKRETE 90 lb uses its exact published 0.675 ft³ and leaves yield editable at %dpx" % width,
              page.locator("#slab-bag-yield").input_value() == "0.675"
              and page.locator("#slab-bag-yield").is_editable()
              and not page.locator("#slab-product-name").is_editable()
              and "Copyright ©2022" in page.locator("#slab-quick-source-note").inner_text()
              and page.locator("#slab-quick-source-note a").get_attribute("href").startswith("https://www.quikrete.com/"))
        page.fill("#slab-thickness", "1.9")
        page.select_option("#slab-thickness-unit", "in")
        check("QUIKRETE 1101 shows its cited under-50-mm scope warning at %dpx" % width,
              "2 in (50 mm) or thicker" in page.locator("#slab-scope-warning").inner_text())
        page.fill("#slab-thickness", "2")
        check("QUIKRETE scope warning clears at 2 inches at %dpx" % width,
              page.locator("#slab-scope-warning").inner_text() == "")
        page.fill("#slab-thickness", "5")
        page.select_option("#slab-thickness-unit", "cm")
        check("QUIKRETE scope warning clears at 50 mm at %dpx" % width,
              page.locator("#slab-scope-warning").inner_text() == "")

        # 10 ft × 10 ft × 4 in = 33 1/3 ft³. The distinct published 90 lb yields
        # produce 50 QUIKRETE bags (0.675 ft³) versus 51 SAKRETE bags (0.66 ft³).
        page.fill("#slab-length", "10"); page.fill("#slab-width", "10")
        page.select_option("#slab-length-unit", "ft")
        page.fill("#slab-thickness", "4"); page.select_option("#slab-thickness-unit", "in")
        page.select_option("#slab-quick-product", "quikrete-1101-90")
        page.click('#concrete-slab-form button[type="submit"]')
        result = page.locator("#concrete-slab-result").inner_text()
        check("QUIKRETE 90 lb imperial hand case rounds 33⅓ ft³ ÷ 0.675 to 50 bags at %dpx" % width,
              "0.675 ft³ per bag" in result and "rounded up to 50 whole bags" in result
              and "without converting the yield" in result, result)
        page.select_option("#slab-quick-product", "sakrete-high-strength-90")
        check("SAKRETE 90 lb keeps its separate published 0.66 ft³ yield at %dpx" % width,
              page.locator("#slab-bag-yield").input_value() == "0.66")
        page.click('#concrete-slab-form button[type="submit"]')
        result = page.locator("#concrete-slab-result").inner_text()
        check("SAKRETE 90 lb imperial hand case rounds 33⅓ ft³ ÷ 0.66 to 51 bags at %dpx" % width,
              "rounded up to 51 whole bags" in result, result)

        # 3 m × 2 m × 10 cm = 0.6 m³. SAKRETE 25 kg prints 0.41 ft³ and a
        # separately rounded 0.012 m³. The count always uses the ft³ yield, so
        # the metric unit choice must not change it (52 bags, not 50).
        page.fill("#slab-length", "3"); page.fill("#slab-width", "2")
        page.select_option("#slab-length-unit", "m")
        page.fill("#slab-thickness", "10"); page.select_option("#slab-thickness-unit", "cm")
        page.select_option("#slab-quick-product", "sakrete-high-strength-25kg")
        page.select_option("#slab-bag-yield-unit", "m3")
        note = page.locator("#slab-quick-source-note").inner_text()
        check("SAKRETE 25 kg keeps the ft³ yield 0.41 even when metric is chosen at %dpx" % width,
              page.locator("#slab-bag-yield").input_value() == "0.41"
              and page.locator("#slab-bag-yield-unit").input_value() == "ft3"
              and "0.012 m³" in note and "reference only" in note, note)
        page.click('#concrete-slab-form button[type="submit"]')
        result = page.locator("#concrete-slab-result").inner_text()
        check("SAKRETE 25 kg metric slab 0.6 m³ ÷ 0.41 ft³ yields 52 bags and states the m³ figure was not used at %dpx" % width,
              "rounded up to 52 whole bags" in result and "0.012 m³ figure" in result and "was not used" in result, result)
        page.select_option("#slab-bag-yield-unit", "ft3")
        check("SAKRETE 25 kg imperial yield is exactly 0.41 ft³ at %dpx" % width,
              page.locator("#slab-bag-yield").input_value() == "0.41")
        page.click('#concrete-slab-form button[type="submit"]')
        check("SAKRETE 25 kg gives the same 52 bags with the ft³ unit chosen at %dpx" % width,
              "rounded up to 52 whole bags" in page.locator("#concrete-slab-result").inner_text())

        # Manual-override precedence: a visitor-edited yield survives a unit change.
        page.select_option("#slab-quick-product", "sakrete-high-strength-90")
        page.fill("#slab-bag-yield", "0.5")
        page.select_option("#slab-bag-yield-unit", "m3")
        check("visitor-edited SAKRETE yield and chosen unit survive a unit change at %dpx" % width,
              page.locator("#slab-bag-yield").input_value() == "0.5"
              and page.locator("#slab-bag-yield-unit").input_value() == "m3")
        page.click('#concrete-slab-form button[type="submit"]')
        result = page.locator("#concrete-slab-result").inner_text()
        check("after the unit change the visitor's 0.5 m³ is used and labelled as visitor data at %dpx" % width,
              "Yield entered or edited by you" in result and "0.5 m³ per bag" in result
              and "rounded up to 2 whole bags" in result and "was not used" not in result, result)
        page.select_option("#slab-quick-product", "sakrete-high-strength-90")
        check("choosing the product again restores the preset 0.66 ft³ at %dpx" % width,
              page.locator("#slab-bag-yield").input_value() == "0.66"
              and page.locator("#slab-bag-yield-unit").input_value() == "ft3")

        # QUIKRETE's metric figure is in litres, not m³. A missing unit is not
        # converted or invented; a visitor may type the yield shown on the bag.
        page.fill("#slab-length", "10"); page.fill("#slab-width", "10")
        page.select_option("#slab-length-unit", "ft")
        page.fill("#slab-thickness", "4"); page.select_option("#slab-thickness-unit", "in")
        page.select_option("#slab-quick-product", "quikrete-1101-90")
        page.select_option("#slab-bag-yield-unit", "L")
        check("QUIKRETE 90 lb uses its published 19.1 L yield at %dpx" % width,
              page.locator("#slab-bag-yield").input_value() == "19.1")
        page.select_option("#slab-bag-yield-unit", "m3")
        check("missing QUIKRETE m³ yield is not inferred and remains manually editable at %dpx" % width,
              page.locator("#slab-bag-yield").input_value() == ""
              and "No published m³ yield" in page.locator("#slab-quick-source-note").inner_text()
              and page.locator("#slab-bag-yield").is_editable())
        page.fill("#slab-bag-yield", "0.02")
        page.click('#concrete-slab-form button[type="submit"]')
        result = page.locator("#concrete-slab-result").inner_text()
        check("visitor-entered yield is labelled as visitor data at %dpx" % width,
              "Yield entered or edited by you" in result)

        page.select_option("#slab-quick-product", "other")
        check("Other product has no preset and permits a visitor product label at %dpx" % width,
              page.locator("#slab-product-name").is_editable()
              and page.locator("#slab-bag-yield").input_value() == ""
              and "Other product: no preset" in page.locator("#slab-quick-source-note").inner_text())
        page.fill("#slab-product-name", "Local bag mix")
        page.select_option("#slab-bag-yield-unit", "ft3")
        page.fill("#slab-bag-yield", "0.5")
        page.click('#concrete-slab-form button[type="submit"]')
        check("Other product uses only the visitor-entered yield and has no hidden allowance at %dpx" % width,
              "rounded up to 67 whole bags" in page.locator("#concrete-slab-result").inner_text()
              and "Yield entered or edited by you" in page.locator("#concrete-slab-result").inner_text()
              and page.locator("#slab-allowance").input_value() == "")

        check("no browser or console errors at %dpx" % width,
              not [e for e in errors if "gc.zgo.at/count.v5.js" not in e
                   and not ("Failed to load resource: net::ERR_FAILED" in e and any("gc.zgo.at/count.v5.js" in u for u in failed_requests))],
              errors)
        check("no unexpected failed resource requests at %dpx" % width,
              not [u for u in failed_requests if "gc.zgo.at/count.v5.js" not in u], failed_requests)
        check("page remains horizontally contained after all calculations at %dpx" % width,
              page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        page.close(); context.close()
    browser.close()
if failures:
    raise SystemExit("Concrete Quick Estimate QA failed: " + ", ".join(failures))
print("Concrete Quick Estimate QA passed at 320, 390 and 1280 px")
