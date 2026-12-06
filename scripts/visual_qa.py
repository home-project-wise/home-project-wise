#!/usr/bin/env python3
"""THROWAWAY PROBE (test-only PR, never merged): layout shift (CLS) while scrolling, guides + hubs + all articles."""
from __future__ import annotations
import json, os, re, sys
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]; SITE = ROOT / "website"
OUT = Path(os.environ.get("VISUAL_QA_OUT", ROOT / "visual-qa-results")); OUT.mkdir(parents=True, exist_ok=True)
pages = ["/", "/guides.html", "/tools.html", "/storage.html", "/home-design.html", "/smart-home.html", "/weekend-projects.html"]
for n in ["how-to-fix-damp-crawl-space-humidity", "reduce-bathroom-condensation", "where-to-put-water-leak-sensors", "choose-bathroom-exhaust-fan", "macerating-toilet-basement-bathroom", "how-to-patch-a-large-hole-in-drywall", "right-rug-size-painters-tape-test", "smart-lighting", "calm-room", "choose-a-smart-smoke-and-co-alarm"]:
    if (SITE / "articles" / (n + ".html")).exists(): pages.append("/articles/" + n + ".html")
VPS = [("mobile", 390, 844)]
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
os.chdir(SITE)
server = ThreadingHTTPServer(("127.0.0.1", 0), Q); Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}"
INIT = """window.__cls = 0; window.__shifts = [];
new PerformanceObserver(l => { for (const e of l.getEntries()) { if (!e.hadRecentInput) { window.__cls += e.value; const s = (e.sources || []).map(x => (x.node && (x.node.nodeName + (x.node.className ? '.' + String(x.node.className).split(' ')[0] : ''))) || '?').slice(0, 2); window.__shifts.push([Math.round(e.value * 1000) / 1000, s]); } } }).observe({type: 'layout-shift', buffered: true});"""
try:
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        for path in pages:
            for vp, w, h in VPS:
                ctx = br.new_context(viewport={"width": w, "height": h}, color_scheme="light", reduced_motion="reduce")
                pg = ctx.new_page(); pg.add_init_script(INIT)
                def route(rt):
                    req = rt.request; host = (urlparse(req.url).hostname or "").lower()
                    if host == "gc.zgo.at" or "goatcounter" in host: rt.abort()
                    else: rt.continue_()
                pg.route("**/*", route)
                try:
                    pg.goto(base + path, wait_until="load", timeout=30000); pg.wait_for_timeout(600)
                    total = pg.evaluate("document.documentElement.scrollHeight"); y = 0
                    while y < total:
                        y += int(h * 0.6); pg.evaluate(f"window.scrollTo(0,{y})"); pg.wait_for_timeout(180); total = pg.evaluate("document.documentElement.scrollHeight")
                    pg.wait_for_timeout(700)
                    r = pg.evaluate("({cls: window.__cls, shifts: window.__shifts.slice(0,3), imgs: document.images.length, nodim: [...document.images].filter(i => !i.getAttribute('width') && !i.getAttribute('height')).length})")
                    print("INFO CLS " + json.dumps({"page": path, "vp": vp, "cls": round(r["cls"], 4), "imgs": r["imgs"], "nodim": r["nodim"], "top": r["shifts"]}))
                except Exception as e:
                    print("INFO CLSERR " + json.dumps({"page": path, "vp": vp, "err": repr(e)[:160]}))
                finally:
                    ctx.close()
        br.close()
finally:
    server.shutdown()
print("PROBE: done", len(pages), "pages")
(OUT / "visual-qa-report.json").write_text("{}", encoding="utf-8")
sys.exit(0)

# rerun
