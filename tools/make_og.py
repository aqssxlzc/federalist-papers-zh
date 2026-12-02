#!/usr/bin/env python3
"""生成社交分享图 public/og.png（1200×630）。"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
BG = (31, 58, 95)
GOLD = (168, 130, 63)
PAPER = (240, 234, 220)
MUTED = (196, 186, 166)

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "og.png"

SERIF = "C:/Windows/Fonts/simsun.ttc"
SANS = "C:/Windows/Fonts/msyh.ttc"


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def main() -> None:
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    d.rectangle([36, 36, W - 36, H - 36], outline=GOLD, width=2)
    d.rectangle([48, 48, W - 48, H - 48], outline=GOLD, width=1)

    title = font(SERIF, 88)
    english = font(SANS, 30)
    authors = font(SERIF, 30)
    meta = font(SANS, 24)

    d.text((W / 2, 210), "联邦党人文集", font=title, fill=PAPER, anchor="mm")
    d.text((W / 2, 300), "THE FEDERALIST PAPERS", font=english, fill=GOLD, anchor="mm")

    d.line([(430, 350), (770, 350)], fill=GOLD, width=1)

    d.text(
        (W / 2, 405),
        "亚历山大·汉密尔顿　詹姆斯·麦迪逊　约翰·杰伊",
        font=authors,
        fill=MUTED,
        anchor="mm",
    )
    d.text((W / 2, 470), "八十五篇中文全译本", font=meta, fill=MUTED, anchor="mm")
    d.text(
        (W / 2, 545),
        "aqssxlzc.github.io/federalist-papers-zh",
        font=meta,
        fill=GOLD,
        anchor="mm",
    )

    OUT.parent.mkdir(parents=True, exist_ok=True)
    img.save(OUT, "PNG")
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
