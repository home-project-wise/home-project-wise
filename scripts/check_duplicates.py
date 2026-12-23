#!/usr/bin/env python3
"""Duplicate guard for articles (standard library only).

  python3 scripts/check_duplicates.py --idea "Proposed title"   before writing
  python3 scripts/check_duplicates.py --files a.html b.html     before merging
  python3 scripts/check_duplicates.py --all                     periodic audit
Similarity measures wording, not search intent: a person still reads the closest pages.
"""
import argparse, collections, glob, html, math, os, re, sys

WARN, FAIL = 0.45, 0.60
STOP = set("a an and are as at be before but by can do does for from how i if in is it its my no not of on or so that the their then this to use what when which why will with you your".split())

def words(text):
    w = [x.rstrip("s") for x in re.findall(r"[a-z0-9]+", text.lower()) if x not in STOP and len(x) > 1]
    return w + [a + "_" + b for a, b in zip(w, w[1:])]

def strip(s):
    return html.unescape(re.sub(r"<[^>]+>", " ", s))

def load(folder):
    docs = {}
    for path in sorted(glob.glob(os.path.join(folder, "*.html"))):
        raw = open(path, encoding="utf-8").read()
        if re.search(r'http-equiv=["\']refresh', raw, re.I):
            continue
        m = re.search(r"<main.*?</main>", raw, re.S)
        body = re.split(r"<h2[^>]*>(?:Sources|Official)", m.group(0) if m else raw)[0]
        heads = " ".join(strip(h) for h in re.findall(r"<h[12][^>]*>(.*?)</h[12]>", raw, re.S))
        docs[os.path.basename(path)] = (strip(body), heads)
    return docs

def vectors(docs):
    counts = {k: collections.Counter(words(v[0])) for k, v in docs.items()}
    df = collections.Counter(t for c in counts.values() for t in c)
    out = {}
    for k, c in counts.items():
        v = {t: (1 + math.log(n)) * (math.log((1 + len(docs)) / (1 + df[t])) + 1) for t, n in c.items() if df[t] > 1}
        norm = math.sqrt(sum(x * x for x in v.values())) or 1
        out[k] = {t: x / norm for t, x in v.items()}
    return out

def cos(a, b):
    return sum(x * b.get(t, 0) for t, x in a.items())

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--idea"); p.add_argument("--files", nargs="*"); p.add_argument("--all", action="store_true")
    p.add_argument("--dir", default="website/articles")
    a = p.parse_args()
    docs = load(a.dir)
    if a.idea:
        q = set(words(a.idea))
        scored = sorted(((len(q & set(words(h))) / (len(q) or 1), k) for k, (_, h) in docs.items()), reverse=True)
        print("Closest existing pages (read them before writing):")
        for s, k in scored[:5]:
            print(f"  {s:.0%}  {k}")
        return 0
    vec = vectors(docs)
    targets = list(vec) if a.all else [os.path.basename(f) for f in (a.files or [])]
    seen, failed = set(), False
    for t in targets:
        if t not in vec:
            continue
        for score, other in sorted(((cos(vec[t], vec[o]), o) for o in vec if o != t), reverse=True):
            pair = tuple(sorted((t, other)))
            if score < WARN or pair in seen:
                continue
            seen.add(pair)
            failed |= score >= FAIL
            print(f"{'FAIL' if score >= FAIL else 'WARN'} {score:.2f}  {t}  <->  {other}")
    print(f"Checked {len(targets)} page(s) against {len(docs)}. Matches at or above {WARN}: {len(seen)}.")
    return 1 if failed else 0

if __name__ == "__main__":
    sys.exit(main())
