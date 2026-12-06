#!/usr/bin/env python3
"""THROWAWAY PROBE (test-only PR, never merged): Chromium sweep of every article at 390 and 320 px,
light mode. Prints PASS/FAIL checks and INFO TABLE lines for tables that need horizontal scrolling."""
from __future__ import annotations
import json, os, re, sys
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "website"
OUT = Path(os.environ.get("VISUAL_QA_OUT", ROOT / "visual-qa-results")); OUT.mkdir(parents=True, exist_ok=True)
arts = []
for p in sorted((SITE / "articles").glob("*.html")):
    t = p.read_text(encoding="utf-8", errors="ignore")
    if "<h1" in t: arts.append(p.name)
VIEWPORTS = [("mobile", 390, 844), ("mobile-small", 320, 740)]
CHANGED = {  # PR 573: expected new source link fragment per article
    "what-to-do-first-when-you-discover-a-water-leak.html": "electricalsafetyfirst.org.uk/safety-advice/home-and-people/house-maintenance/electrical-safety-after-a-flood/",
    "protect-pipes-from-freezing-and-burst-pipe-response.html": "electricalsafetyfirst.org.uk/safety-advice/home-and-people/house-maintenance/electrical-safety-after-a-flood/",
    "motion-lighting-that-actually-helps.html": "web.archive.org/web/20260617170838/",
    "better-evening-home-lighting-without-overcomplicating-it.html": "web.archive.org/web/20260623122429/",
    "calm-room.html": "web.archive.org/web/20260623122429/",
    "diy-home-energy-audit-walkthrough.html": "web.archive.org/web/20260607180914/",
}
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
os.chdir(SITE)
server = ThreadingHTTPServer(("127.0.0.1", 0), Q); Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}"
fails = []; npass = 0
def check(name, ok, detail=""):
    global npass
    if ok: npass += 1; print("PASS", name)
    else: fails.append(name); print("FAIL", name, str(detail)[:400])
TABLE_JS = """() => {
  const vw = document.documentElement.clientWidth; const out = [];
  document.querySelectorAll('table').forEach((t, i) => {
    let c = t.parentElement, wrap = null;
    while (c && c !== document.body) { const s = getComputedStyle(c); if (['auto','scroll'].includes(s.overflowX)) { wrap = c; break; } c = c.parentElement; }
    const r = t.getBoundingClientRect(); const need = Math.max(r.width, t.scrollWidth);
    const cw = wrap ? wrap.clientWidth : vw;
    const cols = Math.max(0, ...[...t.rows].map(x => x.cells.length));
    const cells = [...t.querySelectorAll('th,td')]; let minw = 9999, chopped = 0, fs = 0; const ex = [];
    for (const c of cells) { const rc = c.getBoundingClientRect(); minw = Math.min(minw, Math.round(rc.width)); const cs = getComputedStyle(c); fs = parseFloat(cs.fontSize);
      const inner = rc.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
      const walker = document.createTreeWalker(c, NodeFilter.SHOW_TEXT);
      let tn; while ((tn = walker.nextNode())) { const re = /\S+/g; let m; while ((m = re.exec(tn.data))) { const rg = document.createRange(); rg.setStart(tn, m.index); rg.setEnd(tn, m.index + m[0].length); const tops = new Set([...rg.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top))); if (tops.size > 1) { chopped++; if (ex.length < 3) ex.push(m[0].slice(0, 22)); } } } }
    const ths = [...t.querySelectorAll('th')].slice(0, 6).map(x => x.textContent.trim().slice(0, 16)).join('|');
    const card = getComputedStyle(t.rows[0] ? t.rows[0] : t).display === 'block' || getComputedStyle(t).display === 'block'; out.push({ex, card, minw, chopped, fs, i, cols, rows: t.rows.length, need: Math.round(need), cw: Math.round(cw), wrap: wrap ? ((wrap.className || wrap.tagName) + '').slice(0, 40) : 'none', tcls: ((t.className || '') + '').slice(0, 30), scroll: need > cw + 1, ths});
  });
  return out; }"""
try:
    with sync_playwright() as p:
        br = p.chromium.launch()
        for name in arts:
            for vp, w, h in VIEWPORTS:
                ctx = br.new_context(viewport={"width": w, "height": h}, color_scheme="light", reduced_motion="reduce")
                pg = ctx.new_page(); errs = []; cons = []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.on("console", lambda m: cons.append(m.text) if m.type == "error" else None)
                def route(rt):
                    req = rt.request; host = (urlparse(req.url).hostname or "").lower()
                    if req.resource_type == "document":
                        resp = rt.fetch(); body = re.sub(r'<script\b(?=[^>]*(?:gc\.zgo\.at|goatcounter))[^>]*>\s*</script>', '', resp.text(), flags=re.I); rt.fulfill(response=resp, body=body)
                    elif host == "gc.zgo.at" or "goatcounter" in host: rt.abort()
                    else: rt.continue_()
                pg.route("**/*", route)
                label = f"{name[:-5]}/{vp}"
                try:
                    r = pg.goto(f"{base}/articles/{name}", wait_until="domcontentloaded", timeout=30000)
                    check(f"{label}: HTTP 200", bool(r and r.status == 200), r.status if r else "none")
                    pg.wait_for_load_state("load", timeout=15000); pg.evaluate("() => document.fonts.ready")
                    st = pg.evaluate("""async () => { const im=[...document.images]; for (const i of im) i.loading='eager'; await Promise.all(im.map(i=>i.decode().catch(()=>null))); return {total: im.length, bad: im.filter(i=>!(i.complete&&i.naturalWidth>0)).map(i=>i.currentSrc||i.src).slice(0,5), h1: document.querySelectorAll('h1').length, sw: document.documentElement.scrollWidth, noalt: im.filter(i=>!i.hasAttribute('alt')).length}; }""")
                    check(f"{label}: all images loaded", not st["bad"], st["bad"])
                    check(f"{label}: exactly one H1", st["h1"] == 1, st["h1"])
                    check(f"{label}: no horizontal overflow", st["sw"] <= w + 1, st["sw"])
                    check(f"{label}: image alt present", st["noalt"] == 0, st["noalt"])
                    app = [c for c in cons if "gc.zgo.at" not in c and "goatcounter" not in c.lower()]
                    check(f"{label}: no page or console errors", not errs and not app, (errs + app)[:3])
                    for t in pg.evaluate(TABLE_JS):
                        print("INFO TABLE", json.dumps({"page": name[:-5], "vp": vp, **t}))
                except Exception as e:
                    check(f"{label}: navigation and render", False, repr(e))
                finally:
                    ctx.close()
        br.close()
finally:
    server.shutdown()
print(f"PROBE: {npass} pass, {len(fails)} fail, {len(arts)} articles")
(OUT / "visual-qa-report.json").write_text(json.dumps({"pass": npass, "fails": fails}), encoding="utf-8")
sys.exit(1 if fails else 0)
