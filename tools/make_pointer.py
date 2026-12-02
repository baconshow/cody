"""The mini Cody that points on the screen, as pixels the overlay can paint without any library.

Reads packaging/art/pointer-3d.png (the real 3D figure, pointing left, rendered over nothing) and writes
cody/pointer3d.dat: one picture per screen scale, each already in the form Windows wants for a see-through window
(blue, green, red, alpha; the colors multiplied by the alpha). Build-time only: needs Pillow. Run it again when the
art changes:

    python tools/make_pointer.py
"""
from __future__ import annotations

import json
import sys
import zlib
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "packaging" / "art" / "pointer-3d.png"
OUT = ROOT / "cody" / "pointer3d.dat"
WIDTH = 120                             # the figure's width at 100% scale, in pixels
SCALES = (1, 1.5, 2)
SOLID = 128                             # alpha from which a pixel counts as part of the figure


def tip_of(figure: Image.Image) -> tuple[int, int]:
    """The arm's tip: the middle of the figure's leftmost column."""
    alpha = figure.getchannel("A").point(lambda v: 255 if v >= SOLID else 0)
    left = alpha.getbbox()[0]
    column = [y for y in range(figure.height) if alpha.getpixel((left, y))]
    return left, (column[0] + column[-1]) // 2


def frame(art: Image.Image, scale: float) -> tuple[dict, bytes]:
    width = round(WIDTH * scale)
    figure = art.resize((width, round(art.height * width / art.width)), Image.LANCZOS)
    pad = round(6 * scale)                                  # room for the soft shadow that lifts it off the screen
    canvas = Image.new("RGBA", (figure.width + 2 * pad, figure.height + 2 * pad), (0, 0, 0, 0))
    shade = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    shade.paste(Image.new("RGBA", figure.size, (0, 0, 0, 255)), (pad, pad + round(2 * scale)), figure)
    shade = shade.filter(ImageFilter.GaussianBlur(2.5 * scale))
    shade.putalpha(shade.getchannel("A").point(lambda v: round(v * 0.45)))
    canvas = Image.alpha_composite(canvas, shade)
    canvas.alpha_composite(figure, (pad, pad))
    tip = tip_of(figure)
    r, g, b, a = canvas.split()
    r, g, b = (ImageChops.multiply(band, a) for band in (r, g, b))
    pixels = Image.merge("RGBA", (b, g, r, a)).tobytes()
    return {"scale": scale, "w": canvas.width, "h": canvas.height, "tip": [tip[0] + pad, tip[1] + pad]}, pixels


def build(art: Image.Image) -> bytes:
    frames = [frame(art, scale) for scale in SCALES]
    header = json.dumps({"frames": [head for head, _ in frames]}).encode("ascii")
    return zlib.compress(header + b"\n" + b"".join(pixels for _, pixels in frames), 9)


def main() -> int:
    data = build(Image.open(ART).convert("RGBA"))
    OUT.write_bytes(data)
    print(f"cody/pointer3d.dat {len(data)} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
