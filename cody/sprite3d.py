"""The mini Cody's picture (cody/overlay.py paints it): the real 3D figure, pointing left, ready for a see-through
Windows window. Read from cody/pointer3d.dat, which tools/make_pointer.py writes. Standard library only."""
from __future__ import annotations

import json
import zlib
from dataclasses import dataclass
from pathlib import Path

FILE = Path(__file__).resolve().with_name("pointer3d.dat")


@dataclass(frozen=True)
class Frame:
    scale: float
    width: int
    height: int
    tip: tuple[int, int]               # the arm's tip inside the picture, in pixels from its top-left corner
    pixels: bytes                      # rows from the top; blue, green, red, alpha, the colors times the alpha


def read(path: Path = FILE) -> tuple[Frame, ...]:
    """Every size in the file, the smallest first. Raises ValueError if the file is not what the tool wrote."""
    head, _, body = zlib.decompress(path.read_bytes()).partition(b"\n")
    frames, at = [], 0
    for item in json.loads(head)["frames"]:
        size = item["w"] * item["h"] * 4
        frames.append(Frame(float(item["scale"]), item["w"], item["h"], (item["tip"][0], item["tip"][1]),
                            body[at:at + size]))
        at += size
    if not frames or at != len(body):
        raise ValueError("pointer3d.dat does not match its own header")
    return tuple(frames)


def pick(frames: tuple[Frame, ...], scale: float) -> Frame:
    """The size made for the nearest screen scale."""
    return min(frames, key=lambda f: abs(f.scale - scale))


def mirrored(frame: Frame) -> Frame:
    """The same Cody pointing right."""
    words = memoryview(frame.pixels).cast("I")              # one pixel per item, so reversing keeps the channels
    rows = [words[y * frame.width:(y + 1) * frame.width][::-1].tobytes() for y in range(frame.height)]
    return Frame(frame.scale, frame.width, frame.height, (frame.width - 1 - frame.tip[0], frame.tip[1]), b"".join(rows))
