"""Regenerate the Open Graph font masks and masthead after a design change.

Run from the repository root after bun install. Requires Pillow, fonttools
and brotli. The checked-in artwork is sufficient for normal builds.
"""

import base64
import gzip
import io
import json
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFont


def encoded(data):
    return base64.b64encode(data).decode("ascii")


def glyphs(package, filename, size, weight):
    source = TTFont(Path("node_modules") / package / "files" / filename)
    # Every mask contains a single character. Kerning, substitutions and mark
    # positioning do not apply and need no variable layout-table instancing.
    for table in ("GPOS", "GSUB", "GDEF"):
        if table in source:
            del source[table]
    if "fvar" in source:
        source = instantiateVariableFont(source, {"wght": weight})
    source.flavor = None
    ttf = io.BytesIO()
    source.save(ttf)
    ttf.seek(0)
    font = ImageFont.truetype(ttf, size)
    chars = {}
    for char in "".join(chr(n) for n in range(32, 127)) + "£·–−’":
        left, top, right, bottom = font.getbbox(char, anchor="ls")
        width, height = right - left, bottom - top
        mask = Image.new("L", (width, height))
        ImageDraw.Draw(mask).text((-left, -top), char, font=font, anchor="ls", fill=255)
        # Each output ink has 64 antialiasing levels in the indexed PNG.
        alpha = mask.point(lambda a: round(a * 63 / 255))
        chars[char] = dict(left=left, top=top, width=width, height=height,
                           advance=font.getlength(char), mask=encoded(alpha.tobytes()))
    return {"size": size, "glyphs": chars}


def main():
    # Reuse the exact printed header from the original social card. The first
    # 110 rows contain only the masthead and rules, before any offer figures.
    with Image.open("scripts/og-raise-2026.png") as image:
        header = image.crop((0, 0, 1200, 110)).convert("L")
    paper = Image.new("RGB", (1, 1), "#F6F4EF").convert("L").getpixel((0, 0))
    ink = Image.new("RGB", (1, 1), "#141413").convert("L").getpixel((0, 0))
    header = header.point(lambda value: max(0, min(63, round(63 * (paper - value) / (paper - ink)))))
    fraunces = "@fontsource-variable/fraunces"
    karla = "@fontsource-variable/karla"
    mono = "@fontsource/space-mono"
    fonts = {
        "serif": glyphs(fraunces, "fraunces-latin-wght-normal.woff2", 42, 500),
        "italic": glyphs(fraunces, "fraunces-latin-wght-italic.woff2", 42, 450),
        "sans": glyphs(karla, "karla-latin-wght-normal.woff2", 34, 550),
        "mono": glyphs(mono, "space-mono-latin-400-normal.woff2", 64, 400),
    }
    art = {"header": encoded(header.tobytes()), "fonts": fonts,
           "licenses": {p: (Path("node_modules") / p / "LICENSE").read_text(encoding="utf8")
                        for p in [fraunces, karla, mono]}}
    target = Path("public/og/receipt-art-v2.bin")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(gzip.compress(json.dumps(art, separators=(",", ":")).encode(), mtime=0))


if __name__ == "__main__":
    main()
