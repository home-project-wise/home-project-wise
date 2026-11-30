"""C2 rendered QA for Bathroom Exhaust Fan, Crawl Space Dehumidifier and Home Check-up."""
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

        # Bathroom Exhaust Fan. Expected rules copied from this page's HVI / ASHRAE explanation:
        # Source: HVI Bathroom Ventilation, https://www.hvi.org/resources/publications/bathroom-ventilation/\n        # <=100 sq ft: 1 CFM/sq ft; >100 sq ft: 50 CFM per standard fixture and 100 per jetted tub.
        # Intermittent minimum is 50 CFM; continuous minimum is 20 CFM.
        page.goto(BASE + "bathroom-fan-size-calculator.html", wait_until="load")
        check("Bathroom Fan page loads at %dpx" % width, page.locator("h1").inner_text() == "Bathroom Exhaust Fan Size Calculator")
        check("Bathroom Fan has no horizontal overflow at %dpx" % width, page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        page.fill("#len", "8"); page.fill("#wid", "10")
        page.fill("#nt", "0"); page.fill("#ns", "0"); page.fill("#nb", "0"); page.fill("#nj", "0")
        page.click("button[type=submit]")
        result = page.locator("#calc-out").inner_text()
        check("Bathroom Fan normal case: 8×10 ft = 80 sq ft, target 80 CFM and shop estimate 110 CFM at %dpx" % width,
              "Airflow target: 80 CFM" in result and "about 110 CFM" in result and "HVI" in result and "ASHRAE 62.2" in result, result)
        page.fill("#len", "10"); page.fill("#wid", "10")
        page.click("button[type=submit]")
        result = page.locator("#calc-out").inner_text()
        check("Bathroom Fan boundary at 100 sq ft: area rule gives 100 CFM at %dpx" % width,
              "Airflow target: 100 CFM" in result and "1 CFM per sq ft up to 100 sq ft" in result, result)
        page.fill("#len", "10"); page.fill("#wid", "10.01")
        page.fill("#nt", "1")
        page.click("button[type=submit]")
        result = page.locator("#calc-out").inner_text()
        check("Bathroom Fan just-over-100 boundary: one standard fixture gives 50 CFM under the over-100 rule at %dpx" % width,
              "Airflow target: 50 CFM" in result and "over 100 sq ft: 50 CFM per toilet" in result, result)
        page.fill("#nt", "1.5")
        page.click("button[type=submit]")
        check("Bathroom Fan invalid fractional fixture count is rejected at %dpx" % width,
              "Enter whole numbers from 0 to 5 for the fixtures." in page.locator("#calc-err").inner_text()
              and page.locator("#calc-out").inner_text() == "")
        page.fill("#nt", "0"); page.fill("#len", "25"); page.fill("#wid", "25")
        page.click("button[type=submit]")
        check("Bathroom Fan invalid area above 500 sq ft is rejected at %dpx" % width,
              "ordinary bathrooms of about 10 to 500 sq ft" in page.locator("#calc-err").inner_text())

        # Crawl Space Dehumidifier. Published benchmark stated on the page:
        # Source: 2018 IRC R408.3, https://codes.iccsafe.org/content/IRC2018P7/chapter-4-foundations\n        # 70 pints/day per 1,000 sq ft (option for sealed/unvented crawl spaces).
        page.goto(BASE + "crawl-space-dehumidifier-calculator.html", wait_until="load")
        check("Crawl Dehumidifier page loads at %dpx" % width,
              page.locator("h1").inner_text() == "Crawl Space Dehumidifier Size Calculator")
        check("Crawl Dehumidifier has no horizontal overflow at %dpx" % width,
              page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        page.fill("#len", "40"); page.fill("#wid", "25"); page.fill("#rh", "55")
        page.click("button[type=submit]")
        result = page.locator("#calc-out").inner_text()
        check("Crawl Dehumidifier normal case: 1,000 sq ft × 70/1,000 = 70 pints/day at %dpx" % width,
              "Benchmark capacity: about 70 pints per day" in result and
              "70 pints per day for every 1,000 sq ft" in result and
              "2018 International Residential Code" in result, result)
        page.fill("#len", "5"); page.fill("#wid", "10"); page.fill("#rh", "")
        page.click("button[type=submit]")
        result = page.locator("#calc-out").inner_text()
        check("Crawl Dehumidifier lower boundary: 50 sq ft × 0.07 = 3.5, rounded to 4 pints/day at %dpx" % width,
              "Benchmark capacity: about 4 pints per day" in result, result)
        page.fill("#len", "7"); page.fill("#wid", "7")
        page.click("button[type=submit]")
        check("Crawl Dehumidifier invalid 49 sq ft is rejected at %dpx" % width,
              "between 50 and 6,000 sq ft" in page.locator("#calc-err").inner_text()
              and page.locator("#calc-out").inner_text() == "")
        page.fill("#len", "40"); page.fill("#wid", "25"); page.fill("#rh", "9")
        page.click("button[type=submit]")
        check("Crawl Dehumidifier invalid humidity below 10%% is rejected at %dpx" % width,
              "Humidity should be a percentage between 10 and 100." in page.locator("#calc-err").inner_text())

        # Home Check-up. Public scoring rule: Often=2, Sometimes=1, Rarely=0.
        # Area level cutoffs (High/Medium/Low) are NOT stated in the public explanation;
        # test only the published answer-score ordering and incomplete-answer validation.
        page.goto(BASE + "home-checkup.html?a=2100000000", wait_until="load")
        check("Home Check-up page loads at %dpx" % width, page.locator("h1").inner_text() == "Home Check-up")
        check("Home Check-up has no horizontal overflow at %dpx" % width, page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        how = page.locator("main").inner_text()
        check("Home Check-up visibly publishes the 2/1/0 answer scoring at %dpx" % width,
              "Each answer scores 2 (often), 1 (sometimes) or 0 (rarely)." in how)
        top = page.locator(".quiz-top li").all_inner_texts()
        check("Home Check-up score ordering: Often (2) ranks before Sometimes (1) at %dpx" % width,
              len(top) == 2 and top[0].startswith("Mail, bills and papers pile up") and
              top[1].startswith("You often cannot find everyday things"), top)
        page.goto(BASE + "home-checkup.html?a=1000000000", wait_until="load")
        top = page.locator(".quiz-top li").all_inner_texts()
        check("Home Check-up low-score boundary: a Sometimes (1) response remains a scored priority at %dpx" % width,
              len(top) == 1 and top[0].startswith("Mail, bills and papers pile up"), top)
        page.goto(BASE + "home-checkup.html?a=0000000000", wait_until="load")
        result = page.locator("#calc-out").inner_text()
        check("Home Check-up zero-score case produces no scored priorities at %dpx" % width,
              "Your home looks in good shape" in result and "Your top priorities" not in result, result)
        page.goto(BASE + "home-checkup.html", wait_until="load")
        page.click("button[type=submit]")
        check("Home Check-up incomplete/invalid submission is rejected at %dpx" % width,
              "Please answer every question." in page.locator("#calc-err").inner_text()
              and page.locator("#calc-out").inner_text() == "")
        expected_analytics_block = any("gc.zgo.at/count.v5.js" in url for url in failed_requests)
        unexpected_errors = [e for e in errors if not (expected_analytics_block and "Failed to load resource: net::ERR_FAILED" in e) and "gc.zgo.at/count.v5.js" not in e]
        unexpected_failed_requests = [url for url in failed_requests if "gc.zgo.at/count.v5.js" not in url]
        check("no application browser or console errors at %dpx" % width, not unexpected_errors, unexpected_errors)
        check("no unexpected failed resource requests at %dpx" % width, not unexpected_failed_requests, unexpected_failed_requests)

    browser.close()
if failures:
    raise SystemExit("C2 rendered QA failed: " + ", ".join(failures))
print("C2 rendered QA passed at 320, 390 and 1280 px")
