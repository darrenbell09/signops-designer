#!/usr/bin/env python3
"""Bake brand social glyphs onto white rounded tiles for Outlook-safe contrast.

Target rendered look (CSS width/height attributes stay in CSS px):
  tile ~26px, corner radius ~7px, fill #FFFFFF, 1px edge #E1E5E3, icon ~18px.

Ships @2x PNGs (52x52). Requires Pillow. Reads untiled glyphs from scripts/social-glyphs/brand/ and writes
demo/assets/social/brand/*.png. Run from the repo root:

  python3 scripts/raster-brand-tiles.py
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
GLYPHS = ROOT / "scripts" / "social-glyphs" / "brand"
BRAND = ROOT / "demo" / "assets" / "social" / "brand"

# @2x of the ~26px rendered tile.
CANVAS = 52
RADIUS = 14  # 7px @1x
BORDER = 2  # 1px @1x
ICON = 36  # 18px @1x
FILL = (255, 255, 255, 255)
EDGE = (225, 229, 227, 255)  # #E1E5E3


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def make_tile(glyph: Image.Image) -> Image.Image:
    tile = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    # Outer edge plate, then inset white fill so the 1px rim stays visible on white.
    edge = Image.new("RGBA", (CANVAS, CANVAS), EDGE)
    edge.putalpha(rounded_mask(CANVAS, RADIUS))
    tile.alpha_composite(edge)

    inset = BORDER
    inner = CANVAS - inset * 2
    fill = Image.new("RGBA", (inner, inner), FILL)
    fill.putalpha(rounded_mask(inner, max(1, RADIUS - inset)))
    tile.alpha_composite(fill, (inset, inset))

    g = glyph.convert("RGBA")
    # Scale glyph to ICON, preserving aspect; center on the tile.
    g.thumbnail((ICON, ICON), Image.Resampling.LANCZOS)
    gx = (CANVAS - g.width) // 2
    gy = (CANVAS - g.height) // 2
    tile.alpha_composite(g, (gx, gy))
    return tile


def main() -> None:
    paths = sorted(GLYPHS.glob("*.png"))
    if not paths:
        raise SystemExit(f"no glyph PNGs under {GLYPHS}")
    BRAND.mkdir(parents=True, exist_ok=True)
    for path in paths:
        out = BRAND / path.name
        make_tile(Image.open(path)).save(out, format="PNG", optimize=True)
        print(f"wrote {out.relative_to(ROOT)} ({CANVAS}x{CANVAS})")


if __name__ == "__main__":
    main()
