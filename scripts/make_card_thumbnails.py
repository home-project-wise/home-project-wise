#!/usr/bin/env python3
"""Create the 640 px card thumbnails that scripts/rebuild_site_indexes.py uses for the Guides page.

For every website/images/<name>-hero.jpg that a page references and that has no <name>-hero-640.jpg next to it, write a
640x360 progressive JPEG (quality 75, the same settings as the existing variants). Existing variants are never
overwritten and unused images are skipped. Idempotent.

Usage: python3 scripts/make_card_thumbnails.py        (needs Pillow)
"""
import re
from pathlib import Path

from PIL import Image

WEBSITE = Path(__file__).resolve().parent.parent / "website"
HERO = re.compile(r"images/([A-Za-z0-9_.\-]+-hero)\.jpg")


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
    print(f"Created {len(created)} thumbnail(s)" + (": " + ", ".join(created) if created else "."))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
