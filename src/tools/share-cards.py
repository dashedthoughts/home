#!/usr/bin/env python3
"""Preview cards (1200x630) for case files whose first page is a tall sheet: a chat app would crop it to a strip.
Same idea as the tiles on the site: the file's colour, its own pages set at an angle. Run once; needs Pillow.

    python3 src/tools/share-cards.py        # writes cases/<slug>/share.jpg, which build.mjs picks up
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

CASES = Path(__file__).resolve().parents[2] / "cases"
# slug: (deck folder, tile colour from CaseCard.jsx)
CARDS = {
    "nothing-frame": ("nothingincubator-sub", (107, 114, 128)),
    "zepto-teardown": ("zepto-teardown", (123, 47, 247)),
    "zerodha-teardown": ("zerodha-teardown", (255, 122, 26)),
}
W, H, S = 1200, 630, 2  # drawn at double size, then reduced


def field(c):
    im = Image.new("RGB", (60, 32))
    for y in range(32):
        for x in range(60):
            d = min(1, ((x - 51) ** 2 / 52 ** 2 + (y - 3) ** 2 / 30 ** 2) ** 0.5)
            im.putpixel((x, y), tuple(int(v + (255 - v) * 0.28 * (1 - 2 * d) if d < 0.5 else v * (1 - 0.5 * (d - 0.5) * 2)) for v in c))
    return im.resize((W * S, H * S), Image.BICUBIC)


def lay(base, page, width, xy, turn):
    im = Image.open(page).convert("RGB")
    im = im.resize((width * S, round(im.height * width * S / im.width)), Image.LANCZOS)
    im = im.crop((0, 0, im.width, min(im.height, 900 * S))).convert("RGBA").rotate(turn, Image.BICUBIC, expand=True)
    dark = Image.new("RGBA", im.size, (0, 0, 0, 0))
    dark.putalpha(im.getchannel("A").point(lambda a: a * 0.5))
    pad = Image.new("RGBA", base.size, (0, 0, 0, 0))
    pad.paste(dark, (xy[0] * S, (xy[1] + 14) * S))
    base.alpha_composite(pad.filter(ImageFilter.GaussianBlur(18 * S)))
    base.alpha_composite(im, (max(0, xy[0] * S), max(0, xy[1] * S)))


for slug, (deck, colour) in CARDS.items():
    d = CASES / slug / deck
    card = field(colour).convert("RGBA")
    pages = sorted(p for p in d.glob("p-*.jpg") if not p.stem.endswith("-800"))
    if len(pages) > 1:
        lay(card, pages[1], 430, (690, 90), -5)
    lay(card, pages[0], 560 if len(pages) > 1 else 820, (150, 44), 4)
    out = CASES / slug / "share.jpg"
    card.convert("RGB").resize((W, H), Image.LANCZOS).save(out, quality=84, optimize=True)
    print(out, out.stat().st_size // 1024, "KB")
