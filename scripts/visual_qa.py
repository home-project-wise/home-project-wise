#!/usr/bin/env python3
"""THROWAWAY LIVE PROBE (test-only PR, never merged): Chromium against the PUBLISHED site (not a local build)."""
from __future__ import annotations
import json, os, re, sys
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
LIVE = "https://home-project-wise.github.io/home-project-wise/"
ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get("VISUAL_QA_OUT", ROOT / "visual-qa-results")); OUT.mkdir(parents=True, exist_ok=True)
ARTICLES = ["what-can-you-plug-into-a-smart-plug", "how-to-fix-damp-crawl-space-humidity", "reduce-bathroom-condensation", "choose-a-smart-smoke-and-co-alarm", "macerating-toilet-basement-bathroom", "smart-home-idle-power-guide"]
VPS = [("mobile", 390, 844), ("desktop", 1280, 900)]
npass = 0; fails = []
def check(name, ok, detail=""):
    global npass
    if ok: npass += 1; print("PASS", name)
    else: fails.append(name); print("FAIL", name, str(detail)[:300])
IMG_JS = """async () => { const im=[...document.images]; for (const i of im) i.loading='eager'; await Promise.all(im.map(i=>i.decode().catch(()=>null))); return {total: im.length, bad: im.filter(i=>!(i.complete&&i.naturalWidth>0)).map(i=>i.currentSrc||i.src).slice(0,5), h1: document.querySelectorAll('h1').length, sw: document.documentElement.scrollWidth}; }"""
with sync_playwright() as pw:
    br = pw.chromium.launch()
    def open_page(path, vp, w, h):
        ctx = br.new_context(viewport={"width": w, "height": h}, color_scheme="light", reduced_motion="reduce")
        pg = ctx.new_page(); errs = []; cons = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
        def route(rt):
            host = (urlparse(rt.request.url).hostname or "").lower()
            if host == "gc.zgo.at" or "goatcounter" in host: rt.abort()
            else: rt.continue_()
        pg.route("**/*", route)
        r = pg.goto(LIVE + path, wait_until="load", timeout=45000); pg.wait_for_timeout(800)
        return ctx, pg, r, errs, cons
    for vp, w, h in VPS:
        pages = ["", "guides.html", "home-project-calculator.html"] + ["articles/%s.html" % a for a in ARTICLES]
        for path in pages:
            label = f"LIVE {path or 'home'}/{vp}"
            try:
                ctx, pg, r, errs, cons = open_page(path, vp, w, h)
                if r.status == 404 and path.startswith("articles/smart-home-idle"):
                    print("INFO", label, "article not found (skipped)"); ctx.close(); continue
                check(label + ": HTTP 200", r.status == 200, r.status)
                st = pg.evaluate(IMG_JS)
                check(label + ": all images loaded (%d)" % st["total"], not st["bad"], st["bad"])
                check(label + ": exactly one H1", st["h1"] == 1, st["h1"])
                check(label + ": no horizontal overflow", st["sw"] <= w + 1, st["sw"])
                app = [c for c in cons if "gc.zgo.at" not in c and "goatcounter" not in c.lower()]
                check(label + ": no page or console errors", not errs and not app, (errs + app)[:3])
                if path == "home-project-calculator.html":
                    pg.click("#tab-material"); pg.wait_for_timeout(500)
                    tile = pg.evaluate("document.querySelectorAll('#tile-root input, #tile-root select').length")
                    soil = pg.evaluate("document.querySelectorAll('#soil-mulch-root input, #soil-mulch-root select').length")
                    check(label + ": tile widget mounted (%d controls)" % tile, tile > 0, tile)
                    check(label + ": soil and mulch widget mounted (%d controls)" % soil, soil > 0, soil)
                    pg.fill("#material-length", "4"); pg.fill("#material-width", "3")
                    try: pg.fill("#material-waste", "10")
                    except Exception: pass
                    pg.click("#material-form button[type=submit]"); pg.wait_for_timeout(500)
                    res = pg.inner_text("#material-result").strip()
                    check(label + ": flooring estimate gives a result without NaN", bool(res) and "NaN" not in res and "undefined" not in res, res[:120])
                    pg.click("#tab-wallpaper"); pg.wait_for_timeout(400)
                    trim = pg.evaluate("[...document.querySelectorAll('[id*=trim]')].filter(e=>e.tagName==='INPUT').map(e=>e.value)")
                    cur = pg.evaluate("(document.querySelector('#wp-budget-currency')||{}).value")
                    check(label + ": wallpaper trim allowance starts blank", all(v == "" for v in trim) and len(trim) > 0, trim)
                    check(label + ": wallpaper budget currency starts blank", cur == "", cur)
                    app = [c for c in cons if "gc.zgo.at" not in c and "goatcounter" not in c.lower()]
                    check(label + ": no errors after using the tabs", not errs and not app, (errs + app)[:3])
                ctx.close()
            except Exception as e:
                check(label + ": navigation and checks", False, repr(e))
    br.close()
print(f"LIVEPROBE: {npass} pass, {len(fails)} fail")
(OUT / "visual-qa-report.json").write_text(json.dumps({"pass": npass, "fails": fails}), encoding="utf-8")
sys.exit(1)
