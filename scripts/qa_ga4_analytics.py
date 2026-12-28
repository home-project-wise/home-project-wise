#!/usr/bin/env python3
"""GA4 install checks for HomeProjectWise.

Usage: python scripts/qa_ga4_analytics.py [SITE_DIR] [--real-gtag]

SITE_DIR is the output of `python scripts/rebuild_site_indexes.py` (default: website/).
Hermetic by default: the Google tag (gtag/js) is replaced by a stub and nothing is sent to Google or Awin.
With --real-gtag the real gtag.js is loaded but every Google collection request is intercepted, recorded
and answered with 204, so no test hit ever reaches the GA4 property. Awin URLs are always intercepted.
"""
import sys, re, json, mimetypes, threading, http.server, socketserver, functools
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

ID = "G-TYJ3R1ZWNJ"
PROD = "https://home-project-wise.github.io/home-project-wise/"
args = [a for a in sys.argv[1:] if not a.startswith("--")]
SITE = Path(args[0] if args else "website").resolve()
REAL = "--real-gtag" in sys.argv
FAILS = []


def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  -> " + str(detail)[:300]))
    if not ok:
        FAILS.append(name)


def serve_local(port):
    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    class Server(socketserver.ThreadingTCPServer):
        allow_reuse_address = True

    s = Server(("127.0.0.1", port), functools.partial(Q, directory=str(SITE)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s.server_address[1]


def make_context(browser, collected, gpc=False, consent=True):
    ctx = browser.new_context(viewport={"width": 1280, "height": 800})
    if consent:
        ctx.add_init_script("try{localStorage.setItem('hpw_analytics_consent_v1','granted')}catch(e){}")
    if gpc:
        ctx.add_init_script("Object.defineProperty(navigator,'globalPrivacyControl',{value:true})")

    def handle(route):
        url = route.request.url
        host = urlparse(url).hostname or ""
        if url.startswith(PROD):
            rel = urlparse(url).path[len("/home-project-wise/"):] or "index.html"
            p = SITE / rel
            if p.is_dir():
                p = p / "index.html"
            if not p.exists():
                route.fulfill(status=404, content_type="text/html", body=(SITE / "404.html").read_bytes())
                return
            route.fulfill(status=200, content_type=mimetypes.guess_type(str(p))[0] or "application/octet-stream", body=p.read_bytes())
        elif host.endswith("awin1.com"):
            collected["awin"].append(url)
            route.fulfill(status=200, content_type="text/html", body="<html><title>awin test stub</title></html>")
        elif host == "www.googletagmanager.com" and "/gtag/js" in url and not REAL:
            collected["gtag_js"] += 1
            route.fulfill(status=200, content_type="application/javascript", body="window.__stubGtag=(window.__stubGtag||0)+1;")
        elif "collect" in url and any(h in host for h in ("google-analytics.com", "analytics.google.com", "googletagmanager.com", "doubleclick.net")):
            collected["collect"].append(url)
            collected["bodies"].append(route.request.post_data or "")
            route.fulfill(status=204, body="")
        elif host == "gc.zgo.at" or "goatcounter" in host:
            route.abort()
        elif REAL and host.endswith(("googletagmanager.com", "google-analytics.com", "analytics.google.com", "googleadservices.com", "doubleclick.net")):
            route.continue_()
        elif host in ("127.0.0.1", "localhost"):
            route.continue_()
        else:
            route.abort()

    ctx.route("**/*", handle)
    return ctx


def fresh(browser, gpc=False, consent=True):
    c = {"awin": [], "collect": [], "bodies": [], "gtag_js": 0}
    return c, make_context(browser, c, gpc, consent)


def datalayer(page):
    return page.evaluate("(window.dataLayer||[]).map(a=>Array.prototype.slice.call(a)).filter(a=>a.length>0)")


def events(dl, name):
    return [x for x in dl if len(x) >= 2 and x[0] == "event" and x[1] == name]


def hit_events(c):
    """Every event sent to Google. GA4 batches events: the first is in the URL, the following ones in the POST body."""
    out = []
    for url, body in zip(c["collect"], c["bodies"]):
        shared = {k: v[0] for k, v in parse_qs(urlparse(url).query).items()}
        if shared.get("en"):
            out.append(dict(shared))
        for line in [l for l in (body or "").split("\n") if l.strip()]:
            ev = {k: v[0] for k, v in parse_qs(line).items()}
            out.append({**{k: v for k, v in shared.items() if k != "en"}, **ev})
    return out


def event_names(c):
    return [e.get("en", "") for e in hit_events(c)]


def hit_blob(c):
    return " ".join(c["collect"] + c["bodies"])


def nothing_loaded(pg, c):
    return (pg.evaluate("document.querySelectorAll('script[src*=\"googletagmanager\"]').length") == 0
            and not datalayer(pg) and not c["collect"] and c["gtag_js"] == 0)


def main():
    local_port = serve_local(0)
    wait = 2500 if REAL else 1500
    pages = ["index.html", "guides.html", "tools.html", "privacy.html", "articles/smart-devices-keep-going-offline.html",
             "bathroom-fan-size-calculator.html", "budget-planner.html", "concrete-slab-calculator.html"]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--no-sandbox"])
        # 0) automatic analytics: no banner or stored choice; GA4 starts on production pages.
        c, ctx = fresh(browser, consent=False); pg = ctx.new_page()
        pg.goto(PROD + "index.html", wait_until="load"); pg.wait_for_timeout(wait)
        dl = datalayer(pg)
        cfg = [x for x in dl if x[0] == "config" and x[1] == ID]
        defaults = [x for x in dl if x[0] == "consent" and x[1] == "default"]
        check("no consent banner or preference controls are shown",
              pg.locator(".hpw-consent, .hpw-consent__accept, .hpw-consent__reject").count() == 0)
        check("no legacy consent choice is stored",
              pg.evaluate("localStorage.getItem('hpw_analytics_consent_v1')") is None)
        check("GA4 starts automatically without a prior choice",
              len(cfg) == 1 and c["gtag_js"] == (0 if REAL else 1), (cfg, c["gtag_js"]))
        check("automatic analytics: analytics_storage granted, advertising storage denied",
              len(defaults) == 1
              and defaults[0][2].get("analytics_storage") == "granted"
              and all(defaults[0][2].get(k) == "denied" for k in ("ad_storage", "ad_user_data", "ad_personalization")),
              defaults)
        ctx.close()

        # 1) sampled pages: one tag, one config, explicit consent defaults
        for rel in pages:
            c, ctx = fresh(browser); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(PROD + rel, wait_until="load"); pg.wait_for_timeout(wait)
            n_tag = pg.evaluate("document.querySelectorAll('script[src*=\"analytics.js\"]').length")
            n_gtag = pg.evaluate("document.querySelectorAll('script[src*=\"googletagmanager.com/gtag/js\"]').length")
            dl = datalayer(pg)
            cfg = [x for x in dl if x[0] == "config"]
            cons = [x for x in dl if x[0] == "consent" and x[1] == "default"]
            check(f"{rel}: analytics.js tag exactly once", n_tag == 1, n_tag)
            check(f"{rel}: Google tag element exactly once", n_gtag == 1, n_gtag)
            check(f"{rel}: one config for {ID}", len(cfg) == 1 and cfg[0][1] == ID, cfg)
            updates = [x for x in dl if x[0] == "consent" and x[1] == "update"]
            check(f"{rel}: analytics starts automatically with advertising storage denied",
                  len(cons) == 1 and len(updates) == 0
                  and cons[0][2].get("analytics_storage") == "granted"
                  and all(cons[0][2].get(k) == "denied" for k in ("ad_storage","ad_user_data","ad_personalization")),
                  (cons, updates))
            check(f"{rel}: Google signals and ad personalisation off", bool(cfg) and cfg[0][2].get("allow_google_signals") is False and cfg[0][2].get("allow_ad_personalization_signals") is False, cfg)
            check(f"{rel}: no page errors", not errs, errs)
            if REAL:
                names = event_names(c)
                check(f"{rel}: exactly one page_view event (URL and POST body counted)", names.count("page_view") == 1, names)
                check(f"{rel}: hits carry the right measurement id", bool(c["collect"]) and all(parse_qs(urlparse(u).query).get("tid") == [ID] for u in c["collect"]))
            else:
                check(f"{rel}: stub Google tag requested once", c["gtag_js"] == 1, c["gtag_js"])
            ctx.close()

        # 2) 404 page served from a deep path
        c, ctx = fresh(browser); pg = ctx.new_page()
        pg.goto(PROD + "no/such/deep/page.html", wait_until="load"); pg.wait_for_timeout(wait)
        check("404 (deep path): analytics loads once via absolute URL",
              pg.evaluate("document.querySelectorAll('script[src*=\"analytics.js\"]').length") == 1 and len([x for x in datalayer(pg) if x[0] == "config"]) == 1)
        ctx.close()

        # 3) content journeys and tool usage: send only page/interaction metadata, never entered values.
        c, ctx = fresh(browser); pg = ctx.new_page()
        pg.goto(PROD + "articles/smart-devices-keep-going-offline.html", wait_until="load"); pg.wait_for_timeout(wait)
        pg.evaluate("""() => {
          const a = document.querySelector('a[href^="../"], a[href^="https://home-project-wise.github.io/home-project-wise/"]');
          if (a) { a.addEventListener('click', e => e.preventDefault(), {once:true}); const e = new MouseEvent('click', {bubbles:true, cancelable:true}); a.dispatchEvent(e); }
          window.scrollTo({top: document.documentElement.scrollHeight, behavior: 'instant'});
        }""")
        pg.wait_for_timeout(300)
        dl = datalayer(pg)
        check("article journey: internal link click is measured", len(events(dl, "internal_link_click")) >= 1)
        article_events = events(dl, "internal_link_click")
        check("article journey: page_type is article", any(e[2].get("page_type") == "article" for e in article_events), article_events)
        scroll_state = pg.evaluate("({scrollY: window.scrollY, viewport: window.innerHeight, documentHeight: document.documentElement.scrollHeight})")
        check("article journey: scroll milestones are measured without page text", len(events(dl, "content_scroll")) >= 1
              and all("text" not in str(e).lower() for e in events(dl, "content_scroll")),
              (scroll_state, events(dl, "content_scroll")))
        ctx.close()

        c, ctx = fresh(browser); pg = ctx.new_page()
        pg.goto(PROD + "bathroom-fan-size-calculator.html", wait_until="load"); pg.wait_for_timeout(wait)
        pg.locator("#len").fill("8")
        pg.locator("#wid").fill("10")
        pg.locator("#calc button[type=submit]").click()
        pg.wait_for_timeout(250)
        dl = datalayer(pg)
        check("calculator: start is measured without entered values", len(events(dl, "calculator_start")) == 1
              and "8" not in str(events(dl, "calculator_start"))
              and "10" not in str(events(dl, "calculator_start")))
        check("calculator: successful completion is measured", len(events(dl, "calculator_complete")) == 1)
        calc_events = events(dl, "calculator_start")
        check("calculator journey: page_type is tool", any(e[2].get("page_type") == "tool" for e in calc_events), calc_events)
        ctx.close()

        # 2b) every tool form is measured on its own. Dispatch a submit event on the form
        # rather than clicking its button: several legitimate calculator panels are hidden
        # until their tab is selected, and this QA is specifically testing listener coverage.
        tool_form_cases = [
            ("smart-plug-load-check.html", "energy-cost-form", ["calc"]),
            ("smart-plug-load-check.html", "calc", ["energy-cost-form"]),
            ("home-project-calculator.html", "measure-form", ["paint-form", "material-form", "energy-form", "project-form", "wp-form"]),
            ("home-project-calculator.html", "paint-form", ["measure-form", "material-form", "energy-form", "project-form", "wp-form"]),
            ("home-project-calculator.html", "material-form", ["measure-form", "paint-form", "energy-form", "project-form", "wp-form"]),
            ("home-project-calculator.html", "energy-form", ["measure-form", "paint-form", "material-form", "project-form", "wp-form"]),
            ("home-project-calculator.html", "project-form", ["measure-form", "paint-form", "material-form", "energy-form", "wp-form"]),
            ("home-project-calculator.html", "wp-form", ["measure-form", "paint-form", "material-form", "energy-form", "project-form"]),
            ("bulb-brightness-check.html", "brightness-form", []),
            ("picture-hanging-planner.html", "planner", []),
            ("room-lighting-planner.html", "rl-form", []),
        ]
        for rel, form_id, other_forms in tool_form_cases:
            c, ctx = fresh(browser); pg = ctx.new_page()
            pg.goto(PROD + rel, wait_until="load"); pg.wait_for_timeout(wait)
            form = pg.locator(f"#{form_id}")
            form.evaluate("""f => {
                const field = f.querySelector('input, select, textarea');
                if (field) field.dispatchEvent(new Event('input', {bubbles: true}));
                f.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
            }""")
            pg.wait_for_timeout(250)
            dl = datalayer(pg)
            starts = events(dl, "calculator_start")
            outcomes = events(dl, "calculator_complete") + events(dl, "calculator_submit")
            check(f"tool forms: {rel} measures the form that was used ({form_id})",
                  len(starts) == 1 and starts[0][2].get("form_id") == form_id and starts[0][2].get("page_type") == "tool", starts)
            check(f"tool forms: {rel} does not measure forms that were not used",
                  all(all(e[2].get("form_id") != other for e in starts + outcomes) for other in other_forms), starts + outcomes)
            check(f"tool forms: {rel} sends exactly one outcome event for the form",
                  len(outcomes) == 1 and outcomes[0][2].get("form_id") == form_id, outcomes)
            ctx.close()

        # 3) sensitive URLs: the Google tag is not loaded at all (it would report the real URL)
        c, ctx = fresh(browser); pg = ctx.new_page()
        pg.goto(PROD + "search.html?q=jane+doe+555-1234&email=a@b.co&utm_source=news#room=abc", wait_until="load"); pg.wait_for_timeout(wait)
        check("URL with search text / e-mail: nothing loaded, nothing sent", nothing_loaded(pg, c))
        ctx.close()
        c, ctx = fresh(browser); pg = ctx.new_page()
        pg.goto(PROD + "index.html?fbclid=abc123&utm_source=news#room=abc", wait_until="load"); pg.wait_for_timeout(wait)
        check("URL with only click ids / utm tags is measured", len([x for x in datalayer(pg) if x[0] == "config"]) == 1)
        if REAL:
            check("no URL fragment in any hit", "room" not in hit_blob(c), hit_blob(c)[:200])
        ctx.close()
        # the search page stops the typed text leaking through the Referer header
        c, ctx = fresh(browser); pg = ctx.new_page()
        pg.goto(PROD + "search.html?q=smart", wait_until="load"); pg.wait_for_timeout(800)
        check("search page declares referrer policy origin", pg.evaluate("(document.querySelector('meta[name=referrer]')||{}).content") == "origin")
        first = pg.locator("#results a").first
        if first.count():
            first.click(); pg.wait_for_load_state("load"); pg.wait_for_timeout(wait)
            ref = pg.evaluate("document.referrer")
            check("article reached from search results sees an origin-only referrer", ref == "https://home-project-wise.github.io/", ref)
            if REAL:
                check("no search text in any hit after leaving the search page", not re.search(r"q(=|%3D)smart", hit_blob(c)), hit_blob(c)[:200])
        else:
            check("search results rendered for the referrer test", False, "no result links")
        ctx.close()

        # 4) affiliate_click classification
        c, ctx = fresh(browser); pg = ctx.new_page()
        pg.goto(PROD + "articles/smart-devices-keep-going-offline.html", wait_until="load"); pg.wait_for_timeout(2500 if REAL else 1500)
        pg.evaluate("""() => { const d=document.createElement('div'); d.id='t'; d.innerHTML = [
          '<a id="ok" href="https://www.awin1.com/cread.php?awinmid=126513&awinaffid=3113845&clickref=SECRET&ued=https%3A%2F%2Fwww.example-shop.com%2Fproducts%2Fthing%3Femail%3Dme%40x.com%26token%3Dabc" target="_blank"><span id="inner"> Buy now </span></a>',
          '<a id="okpclick" href="https://www.awin1.com/pclick.php?awinmid=5&awinaffid=3113845&ued=https%3A%2F%2Fshop.test%2Fp">x</a>',
          '<a id="otheraff" href="https://www.awin1.com/cread.php?awinmid=1&awinaffid=999&ued=https%3A%2F%2Fshop.test">x</a>',
          '<a id="lookalike" href="https://www.awin1.com.evil.test/cread.php?awinmid=1&awinaffid=3113845">x</a>',
          '<a id="lookalike2" href="https://notawin1.com/cread.php?awinmid=1&awinaffid=3113845">x</a>',
          '<a id="badpath" href="https://www.awin1.com/other.php?awinmid=1&awinaffid=3113845">x</a>',
          '<a id="nomid" href="https://www.awin1.com/cread.php?awinaffid=3113845">x</a>',
          '<a id="external" href="https://www.example.com/page" target="_blank">x</a>',
          '<a id="internal" href="guides.html">x</a>',
          '<a id="internal2" href="../index.html#top">x</a>'].join(''); document.body.prepend(d);
          document.addEventListener('click', e => { const a=e.target.closest('a'); if(a && a.id!=='ok') e.preventDefault(); }); }""")

        def count():
            return len(events(datalayer(pg), "affiliate_click"))
        for aid in ["otheraff", "lookalike", "lookalike2", "badpath", "nomid", "external", "internal", "internal2"]:
            pg.evaluate(f"document.getElementById('{aid}').click()")
        check("non-Awin, other-publisher, look-alike and internal links are NOT affiliate clicks", count() == 0, count())
        with ctx.expect_page() as popup:
            pg.click("#inner")
        popup.value.close()
        ev = events(datalayer(pg), "affiliate_click")
        check("confirmed Awin link (click on a child element) sends exactly one affiliate_click", len(ev) == 1, len(ev))
        p = ev[0][2] if ev else {}
        check("event params: link_url, link_domain, merchant, destination, page_location, link_text",
              p.get("link_url") == "https://www.awin1.com/cread.php?awinmid=126513" and p.get("link_domain") == "www.awin1.com"
              and p.get("merchant_id") == "126513" and p.get("merchant_domain") == "www.example-shop.com"
              and p.get("destination_url") == "https://www.example-shop.com/products/thing"
              and p.get("page_location") == PROD + "articles/smart-devices-keep-going-offline.html" and p.get("link_text") == "Buy now", p)
        check("event params: network, advertiser, merchant and page title",
              p.get("affiliate_network") == "awin" and p.get("advertiser_id") == "126513"
              and p.get("merchant_name") == "Argendon" and bool(p.get("page_title")), p)
        check("unknown product sends no product_name", "product_name" not in p, p)
        check("event params contain no clickref, e-mail or token", not re.search(r"SECRET|clickref|me@x|token|email", json.dumps(p)), p)
        n0 = count()
        pg.evaluate("document.getElementById('okpclick').click(); document.getElementById('okpclick').click()")
        check("rapid double click on the same link is counted once", count() == n0 + 1, (n0, count()))
        pg.wait_for_timeout(1100)
        before = count()
        pg.evaluate("document.getElementById('ok').dispatchEvent(new MouseEvent('auxclick',{bubbles:true,button:1}))")
        check("middle click (auxclick) on an Awin link is recognised", count() == before + 1, (before, count()))
        check("pclick.php Awin links are recognised", any(e[2].get("link_url", "").endswith("/pclick.php?awinmid=5") for e in events(datalayer(pg), "affiliate_click")))
        unknown = events(datalayer(pg), "affiliate_click")[-1][2]
        check("unknown advertiser sends no merchant_name", "merchant_name" not in events(datalayer(pg), "affiliate_click")[n0][2], unknown)
        ctx.close()

        # 4b) every published Awin link, desktop and mobile: one event each with the right merchant and product
        published = [
            ("what-size-dehumidifier-crawl-space", "104549", "AlorairCrawlspace", "Alorair HS35 70-pint crawl-space dehumidifier"),
            ("macerating-toilet-basement-bathroom", "99013", "Simple Project", None),
            ("how-to-hang-large-wall-art-without-damage", "65850", "Big Wall Decor", None),
            ("how-to-fix-damp-crawl-space-humidity", "126513", "Argendon", "Argendon Shield 35M 70-pint crawl-space dehumidifier"),
            ("air-mattress-vs-sleeper-sofa", "115216", "King Koil", "King Koil Luxury Air Mattress"),
        ]
        for width, height in ((1280, 800), (390, 844)):
            for slug, mid, merchant, product in published:
                c, ctx = fresh(browser); pg = ctx.new_page()
                pg.set_viewport_size({"width": width, "height": height})
                pg.goto(PROD + f"articles/{slug}.html", wait_until="load"); pg.wait_for_timeout(wait)
                pg.evaluate("document.addEventListener('click', e => e.preventDefault()); document.querySelector('a[href*=\\'awin1.com\\']').click()")
                ev = events(datalayer(pg), "affiliate_click")
                p = ev[0][2] if ev else {}
                check(f"{slug} at {width}px: one event, merchant and product correct",
                      len(ev) == 1 and p.get("advertiser_id") == mid and p.get("merchant_name") == merchant
                      and p.get("product_name") == product, ev)
                ctx.close()

        # 4c) Do Not Track, and GoatCounter markup left in place
        c, ctx = fresh(browser)
        ctx.add_init_script("Object.defineProperty(navigator,'doNotTrack',{value:'1'})")
        pg = ctx.new_page()
        pg.goto(PROD + "articles/how-to-fix-damp-crawl-space-humidity.html", wait_until="load"); pg.wait_for_timeout(600)
        check("Do Not Track: nothing loaded, nothing sent", nothing_loaded(pg, c))
        check("GoatCounter tag still on the page", "goatcounter.com/count" in pg.content())
        ctx.close()

        # 5) a real Awin link from a real article (Awin itself is intercepted), and ordinary internal navigation
        c, ctx = fresh(browser); pg = ctx.new_page()
        pg.goto(PROD + "articles/how-to-fix-damp-crawl-space-humidity.html", wait_until="load"); pg.wait_for_timeout(2500 if REAL else 1500)
        link = pg.locator("a[href*='awin1.com']").first
        check("the real article has an Awin link to test", link.count() == 1)
        if link.count():
            with ctx.expect_page() as popup:
                link.click()
            popup.value.close(); pg.wait_for_timeout(1800 if REAL else 100)
            ev = events(datalayer(pg), "affiliate_click")
            check("real article Awin link produces one affiliate_click", len(ev) == 1 and ev[0][2]["merchant_id"].isdigit(), ev)
            if REAL:
                names = event_names(c)
                check("real gtag: exactly one affiliate_click event", names.count("affiliate_click") == 1, names)
                print("INFO event names seen by the real tag around that click:", names)
                ac = [e for e in hit_events(c) if e.get("en") == "affiliate_click"]
                if ac:
                    check("real gtag: affiliate_click carries the custom parameters",
                          bool(ac[0].get("ep.merchant_id")) and ac[0].get("ep.link_domain") == "www.awin1.com" and "ep.link_url" in ac[0], ac[0])
        ctx.close()
        c, ctx = fresh(browser); pg = ctx.new_page()
        pg.goto(PROD + "articles/how-to-fix-damp-crawl-space-humidity.html", wait_until="load"); pg.wait_for_timeout(2500 if REAL else 1500)
        internal = pg.locator("a[href]:not([href^='http']):not([href^='#']):not([href^='mailto'])").nth(3)
        internal.evaluate("a => a.addEventListener('click', e => e.preventDefault())")
        internal.click()
        check("ordinary internal link click sends no affiliate_click", len(events(datalayer(pg), "affiliate_click")) == 0)
        ctx.close()

        # 6) opt-outs
        c, ctx = fresh(browser, gpc=True); pg = ctx.new_page()
        pg.goto(PROD + "index.html", wait_until="load"); pg.wait_for_timeout(600)
        check("Global Privacy Control: nothing loaded, nothing sent", nothing_loaded(pg, c))
        ctx.close()
        c, ctx = fresh(browser); pg = ctx.new_page()
        pg.goto(f"http://127.0.0.1:{local_port}/index.html", wait_until="load"); pg.wait_for_timeout(600)
        check("non-production host (localhost / CI / preview): nothing loaded, nothing sent", nothing_loaded(pg, c))
        ctx.close()
        browser.close()
    print("\n" + ("ALL GA4 CHECKS PASSED" if not FAILS else f"{len(FAILS)} GA4 CHECK(S) FAILED: " + "; ".join(FAILS)))
    return 1 if FAILS else 0


if __name__ == "__main__":
    sys.exit(main())
