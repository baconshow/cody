"""Builds the two icons the Windows build needs. Build-time only: needs Pillow.

    packaging/cody.ico    the app's icon, from web/icon-512.png (the same icon the phone uses)
    packaging/setup.ico   the installer's icon, from packaging/art/: the 3D Cody inside a dark plate with ".exe"
                          pressed into it; the sizes too small to read the letters use the art without them
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / "packaging" / "art"
SIZES = (16, 24, 32, 48, 64, 256)
READABLE_FROM = 64                      # below this the pressed letters are only noise


def setup_icon() -> list[Image.Image]:
    """One picture per size, the largest first (the .ico is written from the first one plus the others)."""
    full = Image.open(ART / "setup-icon.png").convert("RGBA")
    small = Image.open(ART / "setup-icon-small.png").convert("RGBA")
    return [(full if size >= READABLE_FROM else small).resize((size, size), Image.LANCZOS) for size in reversed(SIZES)]


if __name__ == "__main__":
    sizes = [(size, size) for size in SIZES]
    Image.open(ROOT / "web" / "icon-512.png").convert("RGBA").save(ROOT / "packaging" / "cody.ico", sizes=sizes)
    first, *others = setup_icon()
    first.save(ROOT / "packaging" / "setup.ico", sizes=sizes, append_images=others)
    print("packaging/cody.ico packaging/setup.ico")
