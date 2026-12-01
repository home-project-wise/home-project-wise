"""Rendered mobile-first-input QA for market defaults, currency editability and collapsed quantity guidance."""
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

def context_for(browser, width, market=None):
    context = browser.new_context(viewport={"width": width, "height": 900})
    if market:
        context.add_init_script("sessionStorage.setItem('hpw_market', " + repr(market) + ");")
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    return context

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--no-sandbox"])
    for width in (320, 390, 1280):
        context = context_for(browser, width)
        page = context.new_page()
        errors = []
        failed_requests = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("requestfailed", lambda request: failed_requests.append(request.url))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.goto(BASE + "smart-plug-load-check.html", wait_until="load")
        currency = page.locator("#energy-currency")
        metrics = currency.evaluate("""el => {
          const s=getComputedStyle(el), c=document.createElement('canvas'), x=c.getContext('2d');
          x.font=s.font;
          return {value:el.value, placeholder:el.placeholder, editable:!el.readOnly,
            text:x.measureText(el.placeholder).width,
            room:el.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)};
        }""")
        check("Smart Plug currency blank without market, editable and placeholder fits at %dpx" % width,
              metrics["value"] == "" and metrics["editable"] and metrics["placeholder"] == "e.g. USD"
              and metrics["text"] <= metrics["room"], metrics)
        check("Smart Plug load-check has no horizontal overflow at %dpx" % width,
              page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        button = page.locator("#energy-cost-form button[type=submit]")
        button_text = button.inner_text()
        lines = button.evaluate("""el => { const r=document.createRange(); r.selectNodeContents(el); return r.getClientRects().length; }""")
        check("Running/standby CTA is concise and single-line at %dpx" % width,
              button_text == "Calculate energy cost" and lines == 1, {"text":button_text,"lineRects":lines})
        page.close()
        context.close()

        for market, code in (("US", "USD"), ("Germany", "EUR")):
            context = context_for(browser, width, market)
            page = context.new_page()
            page.goto(BASE + "smart-plug-load-check.html", wait_until="load")
            field = page.locator("#energy-currency")
            check("Smart Plug currency prefills %s and remains editable at %dpx" % (code, width),
                  field.input_value() == code and field.is_editable(), field.input_value())
            field.fill("CAD")
            check("Smart Plug currency accepts a visitor override at %dpx" % width, field.input_value() == "CAD")
            page.goto(BASE + "home-project-calculator.html", wait_until="load")
            for cid in ("paint-currency","material-currency","energy-currency","project-currency","plist-currency"):
                target = page.locator("#" + cid)
                check("Home Project Calculator %s prefills %s and is editable at %dpx" % (cid, code, width),
                      target.count() == 1 and target.input_value() == code and target.is_editable(),
                      {"count":target.count(),"value":target.input_value() if target.count() else None})
            # Every money-entry calculator must reject invalid ISO codes, accept lowercase valid codes,
            # and clear the old amount when the visitor changes currency.
            page.click("#tab-paint")
            page.locator("#paint-advanced").evaluate("(el) => { el.open = true; }")
            for selector, value in (("#paint-length","4"),("#paint-width","3"),("#paint-height","2.5"),
                                    ("#paint-coverage","10"),("#paint-price","25")):
                page.locator(selector).fill(value)
            paint_currency = page.locator("#paint-currency")
            paint_currency.fill("ABC"); paint_currency.press("Tab")
            page.locator("#paint-price").fill("25")
            page.locator("#paint-form button[type=submit]").click()
            check("Paint rejects invalid currency code at %dpx" % width,
                  "valid ISO 4217" in page.locator("#paint-error").inner_text())
            paint_currency.fill("tnd"); paint_currency.press("Tab")
            page.locator("#paint-price").fill("25")
            page.locator("#paint-form button[type=submit]").click()
            check("Paint accepts lowercase TND and labels the price correctly at %dpx" % width,
                  "TND " in page.locator("#paint-result").inner_text())
            paint_currency.fill("GBP"); paint_currency.press("Tab")
            check("Changing Paint currency clears the entered price at %dpx" % width,
                  page.locator("#paint-price").input_value() == "")
            page.locator("#paint-coverage").fill("")
            page.locator("#paint-form button[type=submit]").click()
            expected_market_currency = "USD" if market == "US" else "EUR"
            paint_reference = page.locator("#paint-result").inner_text()
            check("Paint hides sourced prices when edited currency differs from market at %dpx" % width,
                  ("Sourced rates are in " + expected_market_currency) in paint_reference and "Approximate sample price range" not in paint_reference,
                  paint_reference)

            page.click("#tab-material")
            page.locator("#material-advanced").evaluate("(el) => { el.open = true; }")
            for selector, value in (("#material-length","4"),("#material-width","3"),("#material-coverage","10")):
                page.locator(selector).fill(value)
            material_currency = page.locator("#material-currency")
            material_currency.fill("USS"); material_currency.press("Tab")
            page.locator("#material-price").fill("18")
            page.locator("#material-form button[type=submit]").click()
            check("Material rejects invalid currency code at %dpx" % width,
                  "valid ISO 4217" in page.locator("#material-error").inner_text())
            material_currency.fill("tnd"); material_currency.press("Tab")
            page.locator("#material-price").fill("18")
            page.locator("#material-form button[type=submit]").click()
            check("Material accepts lowercase TND and labels the price correctly at %dpx" % width,
                  "TND " in page.locator("#material-result").inner_text())
            material_currency.fill("GBP"); material_currency.press("Tab")
            check("Changing Material currency clears the entered price at %dpx" % width,
                  page.locator("#material-price").input_value() == "")

            page.click("#tab-energy")
            for selector, value in (("#energy-watts","100"),("#energy-hours","2"),("#energy-days","30"),("#energy-rate","0.2")):
                page.locator(selector).fill(value)
            energy_currency = page.locator("#energy-currency")
            energy_currency.fill("12A"); energy_currency.press("Tab")
            page.locator("#energy-rate").fill("0.2")
            page.locator("#energy-form button[type=submit]").click()
            check("Electricity calculator rejects invalid currency code at %dpx" % width,
                  "valid ISO 4217" in page.locator("#energy-error").inner_text())
            energy_currency.fill("tnd"); energy_currency.press("Tab")
            page.locator("#energy-rate").fill("0.2")
            page.locator("#energy-form button[type=submit]").click()
            check("Electricity calculator accepts lowercase TND at %dpx" % width,
                  "TND " in page.locator("#energy-result").inner_text())
            energy_currency.fill("GBP"); energy_currency.press("Tab")
            check("Changing Electricity currency clears the entered rate at %dpx" % width,
                  page.locator("#energy-rate").input_value() == "")

            page.click("#tab-project")
            page.locator(".quick-estimate").evaluate("(el) => { el.open = true; }")
            page.locator("#project-quantity").fill("2")
            page.locator("#project-unit-price").fill("3")
            page.locator("#project-extra").fill("0")
            page.locator("#project-contingency").fill("10")
            project_currency = page.locator("#project-currency")
            project_currency.fill("ABC"); project_currency.press("Tab")
            page.locator("#project-unit-price").fill("3")
            page.locator("#project-extra").fill("0")
            page.locator("#project-form button[type=submit]").click()
            check("Project estimate rejects invalid currency code at %dpx" % width,
                  "valid ISO 4217" in page.locator("#project-error").inner_text())
            project_currency.fill("tnd"); project_currency.press("Tab")
            page.locator("#project-unit-price").fill("3")
            page.locator("#project-extra").fill("0")
            page.locator("#project-form button[type=submit]").click()
            check("Project estimate accepts lowercase TND at %dpx" % width,
                  "TND " in page.locator("#project-result").inner_text())
            project_currency.fill("GBP"); project_currency.press("Tab")
            check("Changing Project currency clears entered amounts at %dpx" % width,
                  page.locator("#project-unit-price").input_value() == "")

            page.click("#tab-wallpaper")
            page.locator("#wp-price").fill("15")
            wallpaper_currency = page.locator("#wp-currency")
            wallpaper_currency.fill("GBP"); wallpaper_currency.press("Tab")
            check("Changing Wallpaper product currency clears its entered price at %dpx" % width,
                  page.locator("#wp-price").input_value() == "")
            page.locator("#wp-budget").evaluate("(el) => { el.hidden = false; }")
            page.locator("#wp-budget-amount").fill("100")
            page.locator("#wp-budget-currency").fill("TND")
            page.locator("#wp-budget-currency").press("Tab")
            check("Changing Wallpaper budget currency clears its old amount at %dpx" % width,
                  page.locator("#wp-budget-amount").input_value() == "")

            page.click("#tab-project")
            plist_currency = page.locator("#plist-currency")
            plist_currency.fill("CAD")
            plist_currency.press("Tab")
            check("Project List honors a visitor-edited currency code at %dpx" % width,
                  page.evaluate("window.hpwProjectListState.currency") == "CAD",
                  page.evaluate("window.hpwProjectListState.currency"))
            check("Home Project Calculator has no horizontal overflow at %dpx" % width,
                  page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            page.close()
            context.close()

        for market, expected in ((None, {"pavers-unit":"","roof-unit":"","ins-unit":""}),
                                 ("US", {"pavers-unit":"ft","roof-unit":"ft²","ins-unit":"ft"}),
                                 ("Germany", {"pavers-unit":"m","roof-unit":"m²","ins-unit":"m"})):
            context = context_for(browser, width, market)
            page = context.new_page()
            for filename, selector in (("pavers-quantity-calculator.html","#pavers-unit"),
                                       ("roof-covering-quantity-calculator.html","#roof-unit"),
                                       ("insulation-quantity-calculator.html","#ins-unit")):
                page.goto(BASE + filename, wait_until="load")
                value = page.locator(selector).input_value()
                wanted = expected[selector[1:]]
                check("%s unit default for %s is %s at %dpx" %
                      (filename, market or "no market", wanted or "blank", width),
                      value == wanted, "actual=" + value)
                if wanted:
                    alternate = "m" if wanted == "ft" else ("ft" if wanted == "m" else ("m²" if wanted == "ft²" else "ft²"))
                    page.locator(selector).select_option(alternate)
                    check("%s unit remains visitor-changeable at %dpx" % (filename, width),
                          page.locator(selector).input_value() == alternate)
                check("%s has no horizontal overflow at %dpx" % (filename, width),
                      page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            page.close()
            context.close()

        for filename, form, selectors in (
            ("roof-covering-quantity-calculator.html","#roof-form",("#roof-unit","#roof-coverage","#roof-area-1")),
            ("insulation-quantity-calculator.html","#ins-form",("#ins-unit","#ins-length-1","#ins-width-1")),
            ("baseboard-skirting-trim-calculator.html","#trim-form",("#trim-unit","#trim-stock","#trim-length-1")),
        ):
            context = context_for(browser, width)
            page = context.new_page()
            page.goto(BASE + filename, wait_until="load")
            details = page.locator("details.calc-help")
            check("%s guidance is collapsed after the form at %dpx" % (filename, width),
                  details.count() == 1 and not details.evaluate("(el)=>el.open")
                  and page.locator(form).evaluate("(el,d)=>!!(el.compareDocumentPosition(d)&Node.DOCUMENT_POSITION_FOLLOWING)", details.element_handle()))
            for selector in selectors:
                check("%s keeps %s visible before opening guidance at %dpx" % (filename,selector,width),
                      page.locator(selector).is_visible())
            check("%s has no horizontal overflow at %dpx" % (filename, width),
                  page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            page.close()
            context.close()
        expected_analytics_block = any("gc.zgo.at/count.v5.js" in url for url in failed_requests)
        unexpected_errors = [e for e in errors if not (expected_analytics_block and "Failed to load resource: net::ERR_FAILED" in e) and "gc.zgo.at/count.v5.js" not in e]
        unexpected_failed_requests = [url for url in failed_requests if "gc.zgo.at/count.v5.js" not in url]
        check("no application browser or console errors at %dpx" % width, not unexpected_errors, unexpected_errors)
        check("no unexpected failed resource requests at %dpx" % width, not unexpected_failed_requests, unexpected_failed_requests)
    browser.close()
if failures:
    raise SystemExit("Mobile text-first-input QA failed: " + ", ".join(failures))
print("Mobile text-first-input QA passed at 320, 390 and 1280 px")
