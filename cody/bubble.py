"""The mini Cody's speech bubble (cody/overlay.py shows it): a soft rounded shape with a small tail, the text in the
site's own font (Varela Round, cody/VarelaRound.ttf: the two files of web/fonts merged into one TrueType file with
fontTools; license in web/fonts/OFL.txt).

Windows draws only the letters (ink), white on black, so their gray levels say how much of each pixel a letter
covers. The shape, its rim and the mixing are plain arithmetic here (compose), which gives every pixel its own
transparency: soft edges over anything, where a key color would leave a jagged rim. Standard library only.
"""
from __future__ import annotations

import ctypes
import math
from ctypes import wintypes
from pathlib import Path

from cody.sprite3d import Frame

FONT_FILE = Path(__file__).resolve().with_name("VarelaRound.ttf")
FACE = "Varela Round"
FONT_PX = 15                           # the letters' height at 100% scale
FILL, INK = (0xF2, 0xEC, 0xE2), (0x22, 0x15, 0x1A)          # red, green, blue
RIM = 0.5                              # how much of the ink the rim takes
PAD_X, PAD_Y, RADIUS = 11, 7, 13       # at 100% scale
EDGE = 2                               # clear pixels around the shape, so its soft edge is never cut
FR_PRIVATE, ANTIALIASED = 0x10, 4
DT_WORDBREAK, DT_CALCRECT, DT_NOPREFIX = 0x10, 0x400, 0x800


class BitmapHeader(ctypes.Structure):
    _fields_ = [("size", wintypes.DWORD), ("width", wintypes.LONG), ("height", wintypes.LONG), ("planes", wintypes.WORD),
                ("bits", wintypes.WORD), ("compression", wintypes.DWORD), ("image", wintypes.DWORD),
                ("x", wintypes.LONG), ("y", wintypes.LONG), ("used", wintypes.DWORD), ("important", wintypes.DWORD)]


def body(text: tuple[int, int], scale: float) -> tuple[int, int]:
    """The bubble's size without its tail, for a text of this size."""
    return text[0] + 2 * round(PAD_X * scale), text[1] + 2 * round(PAD_Y * scale)


def compose(ink: bytes, text: tuple[int, int], scale: float, u: int, flip: bool, below: bool) -> tuple[Frame, tuple[int, int]]:
    """The whole bubble as a picture for a see-through window, and where its body starts inside the picture.
    ink: one byte per pixel of the text, row by row (0 nothing, 255 a letter); u: the overlay's unit (the tail is
    2 u long and sits 6 u from the side the Cody is on); flip: the Cody points right; below: the bubble hangs under
    the Cody, so its tail points up."""
    text_w, text_h = text
    pad_x, pad_y = round(PAD_X * scale), round(PAD_Y * scale)
    wide, tall = body(text, scale)
    tail = 2 * u
    width, height = wide + 2 * EDGE, tall + tail + 2 * EDGE
    left, top = EDGE, EDGE + (tail if below else 0)
    radius = min(tall / 2, RADIUS * scale)
    rim = max(1.0, scale)
    half = min(2.0 * u, max(1.0, wide / 2 - radius))        # half the tail's width where it leaves the body
    tail_x = min(max(left + (wide - 6 * u if flip else 6 * u), left + radius + half), left + wide - radius - half)
    base_y, toward = (top, -1) if below else (top + tall, 1)
    slope = math.hypot(tail, half)
    mid_x, mid_y, flat_x, flat_y = left + wide / 2, top + tall / 2, wide / 2 - radius, tall / 2 - radius
    rim_color = tuple(f + (i - f) * RIM for f, i in zip(FILL, INK))

    def distance(px: float, py: float) -> float:
        """How far the point is outside the shape (negative inside): the rounded body joined with the tail."""
        qx, qy = abs(px - mid_x) - flat_x, abs(py - mid_y) - flat_y
        d = math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - radius
        along = (py - base_y) * toward                      # 0 where the tail leaves the body, `tail` at its point
        side = (abs(px - tail_x) * tail + along * half - half * tail) / slope
        return min(d, max(side, -along - 3.0))

    out = bytearray(width * height * 4)
    solid = bytes((FILL[2], FILL[1], FILL[0], 255))
    for y in range(height):
        inside_rows = top + rim + 1 <= y < top + tall - rim - 1
        text_row = (y - top - pad_y) * text_w if 0 <= y - top - pad_y < text_h else -1
        for x in range(width):
            at = (y * width + x) * 4
            letter = ink[text_row + x - left - pad_x] if text_row >= 0 and 0 <= x - left - pad_x < text_w else 0
            if inside_rows and left + radius <= x < left + wide - radius and not letter:
                out[at:at + 4] = solid                      # most of the bubble: plain fill, nothing to work out
                continue
            d = distance(x + 0.5, y + 0.5)
            cover = min(1.0, max(0.0, 0.5 - d))
            if cover <= 0.0:
                continue
            edge = min(1.0, max(0.0, d + rim + 0.5))
            k = letter / 255
            for channel in range(3):                        # blue, green, red: the color times its transparency
                color = FILL[2 - channel] + (rim_color[2 - channel] - FILL[2 - channel]) * edge
                color += (INK[2 - channel] - color) * k
                out[at + channel] = round(color * cover)
            out[at + 3] = round(255 * cover)
    return Frame(scale, width, height, (0, 0), bytes(out)), (left, top)


class Writer:
    """Asks Windows for the letters. One per overlay: it loads the font once."""

    def __init__(self, scale: float):
        self.user32, self.gdi32 = ctypes.windll.user32, ctypes.windll.gdi32
        handle = ctypes.c_void_p
        for function, result, arguments in (
                (self.gdi32.AddFontResourceExW, ctypes.c_int, [wintypes.LPCWSTR, wintypes.DWORD, ctypes.c_void_p]),
                (self.gdi32.CreateFontW, handle, [ctypes.c_int] * 5 + [wintypes.DWORD] * 8 + [wintypes.LPCWSTR]),
                (self.gdi32.CreateCompatibleDC, handle, [handle]), (self.gdi32.DeleteDC, wintypes.BOOL, [handle]),
                (self.gdi32.CreateDIBSection, handle, [handle, ctypes.c_void_p, wintypes.UINT,
                                                       ctypes.POINTER(ctypes.c_void_p), handle, wintypes.DWORD]),
                (self.gdi32.SelectObject, handle, [handle, handle]), (self.gdi32.DeleteObject, wintypes.BOOL, [handle]),
                (self.gdi32.SetTextColor, wintypes.DWORD, [handle, wintypes.DWORD]),
                (self.gdi32.SetBkMode, ctypes.c_int, [handle, ctypes.c_int]),
                (self.gdi32.GetTextFaceW, ctypes.c_int, [handle, ctypes.c_int, wintypes.LPWSTR]),
                (self.gdi32.GdiFlush, wintypes.BOOL, []),
                (self.user32.DrawTextW, ctypes.c_int, [handle, wintypes.LPCWSTR, ctypes.c_int,
                                                       ctypes.POINTER(wintypes.RECT), wintypes.UINT])):
            function.restype, function.argtypes = result, arguments
        self.gdi32.AddFontResourceExW(str(FONT_FILE), FR_PRIVATE, None)   # for this process only; a miss falls back
        self.font = self.gdi32.CreateFontW(-round(FONT_PX * scale), 0, 0, 0, 400, 0, 0, 0, 1, 0, 0, ANTIALIASED, 0, FACE)
        if not self.font:
            raise OSError("no font for the bubble")

    def face(self) -> str:
        """The font Windows really chose (Varela Round, unless its file did not load)."""
        dc = self.gdi32.CreateCompatibleDC(None)
        try:
            self.gdi32.SelectObject(dc, self.font)
            name = ctypes.create_unicode_buffer(64)
            self.gdi32.GetTextFaceW(dc, 64, name)
            return name.value
        finally:
            self.gdi32.DeleteDC(dc)

    def ink(self, text: str, max_width: int) -> tuple[bytes, tuple[int, int]]:
        """The text wrapped at max_width: one byte per pixel (how much a letter covers it) and the size."""
        dc = self.gdi32.CreateCompatibleDC(None)
        bitmap = None
        try:
            self.gdi32.SelectObject(dc, self.font)
            box = wintypes.RECT(0, 0, max(1, max_width), 0)
            self.user32.DrawTextW(dc, text, -1, ctypes.byref(box), DT_CALCRECT | DT_WORDBREAK | DT_NOPREFIX)
            width, height = max(1, box.right), max(1, box.bottom)
            header = BitmapHeader(ctypes.sizeof(BitmapHeader), width, -height, 1, 32, 0, 0, 0, 0, 0, 0)
            bits = ctypes.c_void_p()
            bitmap = self.gdi32.CreateDIBSection(dc, ctypes.byref(header), 0, ctypes.byref(bits), None, 0)
            if not bitmap or not bits:
                raise OSError("no bitmap for the bubble's text")
            self.gdi32.SelectObject(dc, bitmap)              # new bitmaps start black
            self.gdi32.SetTextColor(dc, 0xFFFFFF)
            self.gdi32.SetBkMode(dc, 1)                      # TRANSPARENT
            box = wintypes.RECT(0, 0, width, height)
            self.user32.DrawTextW(dc, text, -1, ctypes.byref(box), DT_WORDBREAK | DT_NOPREFIX)
            self.gdi32.GdiFlush()
            return ctypes.string_at(bits, width * height * 4)[1::4], (width, height)
        finally:
            self.gdi32.DeleteDC(dc)
            if bitmap:
                self.gdi32.DeleteObject(bitmap)
