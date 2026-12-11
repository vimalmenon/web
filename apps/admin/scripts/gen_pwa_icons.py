#!/usr/bin/env python3
"""Generate Complete Automate admin PWA icons."""

from pathlib import Path
import sys

from PIL import Image, ImageDraw, ImageFont


ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "public" / "icons"
BRAND = "#0E7490"
WHITE = "#FFFFFF"
FONT_PATHS = (
    Path("/usr/share/fonts/truetype/lato/Lato-Bold.ttf"),
    Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
    Path("/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf"),
)


def load_font(size: int) -> ImageFont.FreeTypeFont:
    for path in FONT_PATHS:
        if path.is_file():
            return ImageFont.truetype(path, size)
    raise FileNotFoundError("No bold sans-serif font was found")


def draw_icon(size: int, maskable: bool = False) -> Image.Image:
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)

    if maskable:
        box = (0, 0, size, size)
        text_box_size = size * 0.8
        draw.rectangle(box, fill=BRAND)
    else:
        inset = round(size * 0.06)
        box = (inset, inset, size - inset, size - inset)
        text_box_size = box[3] - box[1]
        draw.rounded_rectangle(
            box,
            radius=round(size * 0.18),
            fill=BRAND,
        )

    font = load_font(round(text_box_size * 0.52))
    text = "CA"
    left, top, right, bottom = draw.textbbox((0, 0), text, font=font)
    text_width = right - left
    text_height = bottom - top
    center_x = (box[0] + box[2]) / 2
    center_y = (box[1] + box[3]) / 2
    draw.text(
        (center_x - (left + text_width / 2), center_y - (top + text_height / 2)),
        text,
        font=font,
        fill=WHITE,
    )
    return image


def main() -> int:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    outputs = (
        ("icon-192.png", 192, False),
        ("icon-512.png", 512, False),
        ("icon-512-maskable.png", 512, True),
        ("apple-touch-icon.png", 180, False),
    )
    for filename, size, maskable in outputs:
        path = OUTPUT_DIR / filename
        draw_icon(size, maskable).save(path, format="PNG")
        print(path.resolve())
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Error generating PWA icons: {error}", file=sys.stderr)
        raise SystemExit(1)
