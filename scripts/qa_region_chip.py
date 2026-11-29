"""Country chip QA (Calculator Owner decision, issue #415, 2026-11-29).

The market choice is kept in this browser tab only (sessionStorage), never sent. Expected values are hand-computed from the
market -> ISO currency contract (US USD, Canada CAD, UK GBP, Germany/France/Spain/Italy/Netherlands EUR), not read from the code:
  chip text = ISO country code + " · " + currency code, for example Germany -> "DE · EUR".
Cases: choose a market and the currency changes everywhere on the page; reload in the same tab keeps it; clearing it sticks;
blocked storage never breaks anything; the chip is a 44 px target at 320/390/1280 px; the real select keeps its label and a focus ring.
"""
import functools
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "website"
DOT = "\u00b7"


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = "http://127.0.0.1:%d/" % server.server_address[1]
failures = []
EXPECTED = {
    "US": ("US " + DOT + " USD", "USD"),
    "Canada": ("CA " + DOT + " CAD", "CAD"),
    "UK": ("UK " + DOT + " GBP", "GBP"),
    "Germany": ("DE " + DOT + " EUR", "EUR"),
    "France": ("FR " + DOT + " EUR", "EUR"),
    "Spain": ("ES " + DOT + " EUR", "EUR"),
    "Italy": ("IT " + DOT + " EUR", "EUR"),
    "Netherlands": ("NL " + DOT + " EUR", "EUR"),
}
CURRENCY_IDS = ("paint-currency", "material-currency", "energy-currency", "project-currency")
BLOCK_STORAGE = "Object.defineProperty(window,'sessionStorage',{configurable:true,get(){throw new DOMException('blocked','SecurityError');}});"


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else " | " + str(detail)[:400]))
    if not ok:
        failures.append(name)


def open_page(browser, width=1280, blocked=False):
    context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
    if blocked:
        context.add_init_script(BLOCK_STORAGE)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    page.goto(BASE + "home-project-calculator.html", wait_until="load")
    return context, page, errors


def chip_text(page):
    return page.inner_text("#region-chip-text")


def currencies(page):
    return [page.input_value("#" + field) for field in CURRENCY_IDS]


with sync_playwright() as p:
    browser = p.chromium.launch()

    # 1. Fresh tab: nothing assumed.
    context, page, errors = open_page(browser)
    check("fresh tab: chip says Choose country and no market is assumed", chip_text(page) == "Choose country" and page.evaluate("window.hpwRegion") == "", chip_text(page))
    check("fresh tab: the visible label and the real select are one control (accessible name Your country)", page.get_by_role("combobox", name="Your country").count() == 1)
    hint = page.inner_text("#region-country-hint")
    check("hint is true: tab-only, not sent, keeps the quantity guidance", "kept in this browser tab only" in hint and "nothing is sent" in hint and "Quantity calculations remain available" in hint and "Nothing is stored" not in hint, hint)

    # 2. Every market: hand-computed chip text and currency on every currency field of the page.
    for market, (label, code) in EXPECTED.items():
        page.select_option("#region-country", market)
        check("%s: chip shows %s" % (market, label), chip_text(page) == label, chip_text(page))
        check("%s: every currency field on the page shows %s" % (market, code), currencies(page) == [code] * len(CURRENCY_IDS), currencies(page))
    page.select_option("#region-country", "Germany")
    page.get_by_role("tab", name="Project cost").click()
    page.wait_for_selector("#plist-root #plist-add-form")
    check("Germany: the Project List currency note names EUR", "EUR" in page.inner_text("#plist-currency-note"), page.inner_text("#plist-currency-note"))

    # 3. Reload in the same tab keeps the market; the stored value is only the market name.
    stored = page.evaluate("sessionStorage.getItem('hpw_market')")
    check("only the market name is stored, in sessionStorage, not localStorage", stored == "Germany" and page.evaluate("localStorage.getItem('hpw_market')") is None, stored)
    page.reload(wait_until="load")
    check("reload in the same tab: chip, market and currencies are kept", chip_text(page) == EXPECTED["Germany"][0] and page.evaluate("window.hpwRegion") == "Germany" and currencies(page) == ["EUR"] * 4, (chip_text(page), currencies(page)))
    check("reload: the real select shows the kept market", page.input_value("#region-country") == "Germany")
    page.get_by_role("tab", name="Project cost").click()
    page.wait_for_selector("#plist-root #plist-add-form")
    check("reload: the Project List note still names EUR and does not claim the country just changed", "EUR" in page.inner_text("#plist-currency-note") and "Country changed" not in page.inner_text("#plist-currency-note"), page.inner_text("#plist-currency-note"))

    # 4. Clearing sticks.
    page.select_option("#region-country", "")
    check("cleared: chip says Choose country and the stored value is gone", chip_text(page) == "Choose country" and page.evaluate("sessionStorage.getItem('hpw_market')") is None)
    page.reload(wait_until="load")
    check("cleared then reloaded: still no market", chip_text(page) == "Choose country" and page.evaluate("window.hpwRegion") == "")
    check("no page errors in the normal case", not errors, errors)
    context.close()

    # 5. A second tab in the same browser context starts without a market (the choice is per tab).
    context, page, errors = open_page(browser)
    page.select_option("#region-country", "Canada")
    other = context.new_page()
    other.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    other.goto(BASE + "home-project-calculator.html", wait_until="load")
    check("a new tab starts without a market", other.inner_text("#region-chip-text") == "Choose country")
    context.close()

    # 6. Blocked storage: everything still works, nothing is kept, no errors.
    context, page, errors = open_page(browser, blocked=True)
    check("blocked storage: page loads with no market", chip_text(page) == "Choose country" and page.evaluate("window.hpwRegion") == "", chip_text(page))
    page.select_option("#region-country", "Canada")
    check("blocked storage: choosing a market still works (chip and currencies)", chip_text(page) == EXPECTED["Canada"][0] and currencies(page) == ["CAD"] * 4, (chip_text(page), currencies(page)))
    page.reload(wait_until="load")
    check("blocked storage: after a reload nothing is kept and nothing breaks", chip_text(page) == "Choose country" and page.evaluate("window.hpwRegion") == "")
    check("blocked storage: no page errors", not errors, errors)
    context.close()

    # 7. Target size, overflow and focus ring at 320 / 390 / 1280 px.
    for width in (320, 390, 1280):
        context, page, errors = open_page(browser, width=width)
        for market in ("", "Germany", "Netherlands"):
            page.select_option("#region-country", market)
            box = page.locator("#region-chip").bounding_box()
            sel_box = page.locator("#region-country").bounding_box()
            label = market or "none"
            check("%d px, market %s: chip is at least 44 px high and wide (%sx%s)" % (width, label, round(box["width"]), round(box["height"])), box["height"] >= 44 and box["width"] >= 44, box)
            check("%d px, market %s: the real select covers the whole chip" % (width, label), abs(sel_box["width"] - box["width"]) <= 1 and abs(sel_box["height"] - box["height"]) <= 1, (box, sel_box))
            check("%d px, market %s: no sideways scroll" % (width, label), page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.focus("#region-country")
        ring = page.evaluate("(function(){var s=getComputedStyle(document.getElementById('region-chip'));return [s.outlineStyle,parseFloat(s.outlineWidth)];})()")
        check("%d px: keyboard focus shows a 3 px ring on the chip" % width, ring[0] != "none" and ring[1] >= 3, ring)
        check("%d px: no page errors" % width, not errors, errors)
        context.close()

    browser.close()
server.shutdown()
if failures:
    raise SystemExit("Country chip QA failed: " + ", ".join(failures))
print("Country chip QA passed.")
