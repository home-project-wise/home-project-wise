#!/usr/bin/env python3
"""Create the smaller image variants that scripts/rebuild_site_indexes.py uses.

Cards (Guides and Home): 640x360 variants, <name>-hero-640.jpg.
Article hero images (the <img fetchpriority="high"> of each article): 960x540 variants, <name>-960.jpg, so a phone does not download the 1600 px photo to show it about 350 px wide.

For every website/images/<name>-hero.jpg that a page references and that has no <name>-hero-640.jpg next to it, write a
640x360 progressive JPEG (quality 75). For every article hero image without a <name>-960.jpg, write a 960x540
progressive JPEG (quality 76). Existing variants are never overwritten and unused images are skipped. Idempotent.

Usage: python3 scripts/make_card_thumbnails.py        (needs Pillow)
"""
import re
from pathlib import Path

from PIL import Image

WEBSITE = Path(__file__).resolve().parent.parent / "website"
HERO = re.compile(r"images/([A-Za-z0-9_.\-]+-hero)\.jpg")
PRIORITY_IMG = re.compile(r'<img\b[^>]*fetchpriority="high"[^>]*src="\.\./images/([A-Za-z0-9_.\-]+)\.jpg"|<img\b[^>]*src="\.\./images/([A-Za-z0-9_.\-]+)\.jpg"[^>]*fetchpriority="high"')


def main() -> int:
    referenced = set()
    for page in list(WEBSITE.glob("*.html")) + list((WEBSITE / "articles").glob("*.html")):
        referenced.update(HERO.findall(page.read_text(encoding="utf-8", errors="ignore")))
    created = []
    for name in sorted(referenced):
        hero = WEBSITE / "images" / f"{name}.jpg"
        variant = WEBSITE / "images" / f"{name}-640.jpg"
        if not hero.exists() or variant.exists():
            continue
        with Image.open(hero) as im:
            im.convert("RGB").resize((640, 360), Image.LANCZOS).save(
                variant, "JPEG", quality=75, optimize=True, progressive=True
            )
        created.append(variant.name)
    heroes = set()
    for page in (WEBSITE / "articles").glob("*.html"):
        m = PRIORITY_IMG.search(page.read_text(encoding="utf-8", errors="ignore"))
        if m:
            heroes.add(m.group(1) or m.group(2))
    for name in sorted(heroes):
        hero = WEBSITE / "images" / f"{name}.jpg"
        variant = WEBSITE / "images" / f"{name}-960.jpg"
        if not hero.exists() or variant.exists():
            continue
        with Image.open(hero) as im:
            im.convert("RGB").resize((960, 540), Image.LANCZOS).save(
                variant, "JPEG", quality=76, optimize=True, progressive=True
            )
        created.append(variant.name)
    print(f"Created {len(created)} variant(s)" + (": " + ", ".join(created) if created else "."))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
