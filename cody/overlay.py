"""The mini Cody on the computer screen: the real 3D Cody, small, that flies to a spot, leaving a trail of tiny
asterisks, and points at it with a speech bubble ("right here! click Export"), then leaves. Started by the voice
channel (cody/pointer.py), one JSON line per point on stdin:

    {"x": 812, "y": 64, "text": "Right here!", "seconds": 8}     screen pixels, all screens together

Two windows, both always on top, both let clicks through (WS_EX_TRANSPARENT) and never take the focus
(WS_EX_NOACTIVATE): a borderless Tk window for the bubble and the trail, painted with one key color that Windows
leaves see-through, and a window of its own for the Cody, whose picture (cody/sprite3d.py) carries its own
transparency. It exits when stdin ends, so it never outlives the voice session. What goes wrong is written to
overlay.log in Cody's data folder. Windows only; standard library only (tkinter and ctypes).
"""
from __future__ import annotations

import ctypes
import json
import math
import queue
import sys
import threading
import time
import tkinter as tk
import traceback
from ctypes import wintypes
from pathlib import Path
from tkinter import font as tkfont

if __package__ in (None, ""):          # started as a script by the voice channel: make the cody package importable
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

KEY = "#ff00fe"                       # the see-through color: nothing else is painted with it
FRAME_MS = 16
FLIGHT_S = 0.7
ARC_PX = 70                           # how high the flight curves, at 100% scale
BOB_PX = 3
BUBBLE_WIDTH = 240                    # where the text wraps, at 100% scale
MARGIN = 96                           # room around the Cody for its trail, at 100% scale
TRAIL_S = 0.45                        # how long an asterisk of the trail lasts
TRAIL_EVERY_S = 0.035
SPARK = ("#ff8a3d", "#ffb37d", "#ffd9a8")
GWL_EXSTYLE = -20
WS_EX_LAYERED, WS_EX_TRANSPARENT, WS_EX_TOOLWINDOW, WS_EX_NOACTIVATE = 0x80000, 0x20, 0x80, 0x08000000
WS_EX_TOPMOST, WS_POPUP = 0x8, 0x80000000
SW_HIDE, SW_SHOWNOACTIVATE = 0, 4
HWND_TOPMOST, SWP_NOSIZE, SWP_NOACTIVATE, SWP_SHOWWINDOW = -1, 0x1, 0x10, 0x40
ULW_ALPHA = 2

from cody import sprite3d  # noqa: E402
from cody.sprite import COLOR, ease, layout  # noqa: E402
from cody.store import data_dir  # noqa: E402


def rounded(x0: float, y0: float, x1: float, y1: float, r: float) -> list[float]:
    """The points of a rounded rectangle for a smooth polygon (each corner said twice keeps the sides straight)."""
    return [x0 + r, y0, x0 + r, y0, x1 - r, y0, x1 - r, y0, x1, y0, x1, y0 + r, x1, y0 + r, x1, y1 - r, x1, y1 - r, x1, y1,
            x1 - r, y1, x1 - r, y1, x0 + r, y1, x0 + r, y1, x0, y1, x0, y1 - r, x0, y1 - r, x0, y0 + r, x0, y0 + r, x0, y0]


class _Blend(ctypes.Structure):
    _fields_ = [("op", ctypes.c_ubyte), ("flags", ctypes.c_ubyte), ("alpha", ctypes.c_ubyte), ("format", ctypes.c_ubyte)]


class _BitmapHeader(ctypes.Structure):
    _fields_ = [("size", wintypes.DWORD), ("width", wintypes.LONG), ("height", wintypes.LONG), ("planes", wintypes.WORD),
                ("bits", wintypes.WORD), ("compression", wintypes.DWORD), ("image", wintypes.DWORD),
                ("x", wintypes.LONG), ("y", wintypes.LONG), ("used", wintypes.DWORD), ("important", wintypes.DWORD)]


class Figure:
    """The Cody itself: a window of its own whose every pixel carries its own transparency (UpdateLayeredWindow),
    so the 3D picture keeps its soft edges over anything. A key color (the bubble's window) would leave a jagged
    rim. Clicks pass through it and it never takes the focus, like the bubble's window."""

    def __init__(self):
        self.user32, self.gdi32 = ctypes.windll.user32, ctypes.windll.gdi32
        handle = ctypes.c_void_p
        for function, result, arguments in (
                (self.user32.CreateWindowExW, handle, [wintypes.DWORD, wintypes.LPCWSTR, wintypes.LPCWSTR, wintypes.DWORD,
                                                       ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, handle,
                                                       handle, handle, handle]),
                (self.user32.GetDC, handle, [handle]), (self.user32.ReleaseDC, ctypes.c_int, [handle, handle]),
                (self.user32.UpdateLayeredWindow, wintypes.BOOL, [handle, handle, ctypes.c_void_p, ctypes.c_void_p, handle,
                                                                  ctypes.c_void_p, wintypes.DWORD, ctypes.c_void_p,
                                                                  wintypes.DWORD]),
                (self.user32.SetWindowPos, wintypes.BOOL, [handle, handle, ctypes.c_int, ctypes.c_int, ctypes.c_int,
                                                           ctypes.c_int, wintypes.UINT]),
                (self.user32.ShowWindow, wintypes.BOOL, [handle, ctypes.c_int]),
                (self.user32.DestroyWindow, wintypes.BOOL, [handle]),
                (self.gdi32.CreateCompatibleDC, handle, [handle]), (self.gdi32.DeleteDC, wintypes.BOOL, [handle]),
                (self.gdi32.CreateDIBSection, handle, [handle, ctypes.c_void_p, wintypes.UINT,
                                                       ctypes.POINTER(ctypes.c_void_p), handle, wintypes.DWORD]),
                (self.gdi32.SelectObject, handle, [handle, handle]), (self.gdi32.DeleteObject, wintypes.BOOL, [handle])):
            function.restype, function.argtypes = result, arguments
        style = WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE | WS_EX_TOPMOST
        self.hwnd = self.user32.CreateWindowExW(style, "Static", None, WS_POPUP, 0, 0, 1, 1, None, None, None, None)
        if not self.hwnd:
            raise OSError("the mini Cody's window could not be made")
        self.shown = None                                    # the frame on the window now

    def paint(self, frame) -> None:
        if frame is self.shown:
            return
        screen = self.user32.GetDC(None)
        memory = self.gdi32.CreateCompatibleDC(screen)
        header = _BitmapHeader(ctypes.sizeof(_BitmapHeader), frame.width, -frame.height, 1, 32, 0, 0, 0, 0, 0, 0)
        bits = ctypes.c_void_p()
        bitmap = self.gdi32.CreateDIBSection(screen, ctypes.byref(header), 0, ctypes.byref(bits), None, 0)
        try:
            if not bitmap or not bits:
                raise OSError("no bitmap for the mini Cody")
            ctypes.memmove(bits, frame.pixels, len(frame.pixels))
            old = self.gdi32.SelectObject(memory, bitmap)
            size, origin = wintypes.SIZE(frame.width, frame.height), wintypes.POINT(0, 0)
            blend = _Blend(0, 0, 255, 1)                    # AC_SRC_OVER, the picture's own alpha (AC_SRC_ALPHA)
            ok = self.user32.UpdateLayeredWindow(self.hwnd, screen, None, ctypes.byref(size), memory, ctypes.byref(origin),
                                                 0, ctypes.byref(blend), ULW_ALPHA)
            self.gdi32.SelectObject(memory, old)
            if not ok:
                raise OSError("the mini Cody could not be painted")
            self.shown = frame
        finally:
            if bitmap:
                self.gdi32.DeleteObject(bitmap)
            self.gdi32.DeleteDC(memory)
            self.user32.ReleaseDC(None, screen)

    def move(self, x: int, y: int) -> None:
        self.user32.SetWindowPos(self.hwnd, HWND_TOPMOST, x, y, 0, 0, SWP_NOSIZE | SWP_NOACTIVATE | SWP_SHOWWINDOW)

    def hide(self) -> None:
        self.user32.ShowWindow(self.hwnd, SW_HIDE)

    def close(self) -> None:
        self.user32.DestroyWindow(self.hwnd)


class Overlay:
    def __init__(self, root: tk.Tk, commands: queue.Queue):
        self.root = root
        self.commands = commands
        self.canvas = tk.Canvas(root, bg=KEY, highlightthickness=0, bd=0)
        self.canvas.pack(fill="both", expand=True)
        self.scale = self._scale()
        self.u = max(2, round(3 * self.scale))
        self.font = tkfont.Font(family="Segoe UI", size=11, weight="bold")
        self.place = None              # the current layout; None while hidden
        self.flight = None             # (from x, from y, to x, to y, start time)
        self.until = 0.0
        self.yours = 0                 # the window you were typing in: it keeps the keyboard
        self.margin = round(MARGIN * self.scale)
        self.figure = Figure()
        left = sprite3d.pick(sprite3d.read(), self.scale)
        self.art = {False: left, True: sprite3d.mirrored(left)}   # by flip: pointing left, pointing right
        self.trail = []                # (screen x, screen y, born, seed) of each asterisk still alive
        self.dropped = 0.0

    def keep_focus(self) -> None:
        """Tk makes its own window the foreground one (an invisible window would take your typing): give it back."""
        user32 = ctypes.windll.user32
        front = user32.GetForegroundWindow()
        if front and front != self.hwnd():
            self.yours = front
        elif front and self.yours:
            user32.SetForegroundWindow(self.yours)

    def _scale(self) -> float:
        try:
            return ctypes.windll.user32.GetDpiForWindow(self.hwnd()) / 96
        except (AttributeError, OSError):
            return 1.0

    def hwnd(self) -> int:
        return ctypes.windll.user32.GetParent(self.root.winfo_id())

    def tick(self) -> None:
        try:
            while True:
                command = self.commands.get_nowait()
                if command is None:
                    self.figure.close()
                    self.root.destroy()
                    return
                try:
                    self.show(command)
                except Exception:  # noqa: BLE001 - one bad command must not freeze the overlay on screen
                    self.failed()
        except queue.Empty:
            pass
        try:
            self.move()
            self.keep_focus()
        except Exception:  # noqa: BLE001
            self.failed()
        self.root.after(FRAME_MS, self.tick)

    def failed(self) -> None:
        """Leaves the screen and writes down why (the last failure only), so "nothing appeared" has an answer."""
        reason = traceback.format_exc()
        self.hide()
        try:
            folder = data_dir()
            folder.mkdir(parents=True, exist_ok=True)
            (folder / "overlay.log").write_text(time.strftime("%Y-%m-%d %H:%M:%S\n") + reason, encoding="utf-8")
        except OSError:
            pass                                            # no place to write: the overlay still must not stay up

    def hide(self) -> None:
        self.canvas.delete("all")                           # all see-through: gone, and nothing to click through
        self.figure.hide()
        self.place = None
        self.trail = []

    def show(self, command: dict) -> None:
        try:
            spot = (int(command["x"]), int(command["y"]))
            seconds = max(1.0, min(30.0, float(command.get("seconds", 8))))
        except (KeyError, TypeError, ValueError, OverflowError):
            return
        text = str(command.get("text") or "")[:80]
        old = self.place
        self.draw(text, spot)
        start = (old["x"], old["y"]) if old else (self.place["x"] + 160 * self.scale, self.place["y"] + 160 * self.scale)
        self.flight = (*start, self.place["x"], self.place["y"], time.monotonic())
        self.until = time.monotonic() + FLIGHT_S + seconds

    def draw(self, text: str, spot: tuple[int, int]) -> None:
        u = self.u
        c = self.canvas
        c.delete("all")
        left = self.art[False]
        pad = 2 * u
        if text:
            lines_w = min(self.font.measure(text), int(BUBBLE_WIDTH * self.scale))
            probe = c.create_text(0, 0, text=text, font=self.font, width=lines_w, anchor="nw")
            x0, y0, x1, y1 = c.bbox(probe)
            c.delete(probe)
            bubble = (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)
        else:
            bubble = (0, 0)
        area = self._screen()
        self.place = layout(spot, area, (left.width, left.height), bubble, u, tip=left.tip)
        m = self.margin
        self.figure.paint(self.art[self.place["flip"]])
        if text:
            bx, by = self.place["bubble"][0] + m, self.place["bubble"][1] + m
            bw, bh = bubble
            tail_x = bx + (bw - 6 * u if self.place["flip"] else 6 * u)      # a small tail toward the Cody
            tail = (by, by - 2 * u) if self.place["below"] else (by + bh, by + bh + 2 * u)
            ink = max(2, u // 2)
            c.create_polygon(tail_x - 2 * u, tail[0], tail_x + 2 * u, tail[0], tail_x, tail[1],
                             fill=COLOR["bubble"], outline=COLOR["ink"], width=ink)
            c.create_polygon(rounded(bx, by, bx + bw, by + bh, min(4 * u, bh / 2)), smooth=True,
                             fill=COLOR["bubble"], outline=COLOR["ink"], width=ink)
            c.create_line(tail_x - 2 * u + ink, tail[0], tail_x + 2 * u - ink, tail[0], fill=COLOR["bubble"], width=ink + 1)
            c.create_text(bx + pad, by + pad, text=text, font=self.font, fill=COLOR["ink"], anchor="nw",
                          width=bw - 2 * pad)

    def sparkle(self, now: float, x: float, y: float) -> None:
        """The trail: tiny asterisks left where the Cody just was; each one shrinks until it is gone."""
        c = self.canvas
        c.delete("trail")
        self.trail = [t for t in self.trail if now - t[2] < TRAIL_S]
        for tx, ty, born, seed in self.trail:
            life = 1 - (now - born) / TRAIL_S
            radius = (1.5 + 4.5 * life) * self.scale
            cx, cy = tx - x, ty - y
            for ray in range(3):
                angle = seed + ray * math.pi / 3
                dx, dy = math.cos(angle) * radius, math.sin(angle) * radius
                c.create_line(cx - dx, cy - dy, cx + dx, cy + dy, fill=SPARK[int(seed * 10) % len(SPARK)],
                              width=max(1, round(1.5 * self.scale)), capstyle="round", tags="trail")
        c.tag_lower("trail")

    def _screen(self) -> tuple[int, int, int, int]:
        metrics = ctypes.windll.user32.GetSystemMetrics
        return metrics(76), metrics(77), metrics(78), metrics(79)

    def move(self) -> None:
        if self.place is None:
            return
        now = time.monotonic()
        if now > self.until:
            self.hide()
            return
        x0, y0, x1, y1, t0 = self.flight
        t = min(1.0, (now - t0) / FLIGHT_S)
        k = ease(t)
        x = x0 + (x1 - x0) * k
        y = y0 + (y1 - y0) * k - math.sin(math.pi * t) * ARC_PX * self.scale
        if t >= 1:
            y += math.sin((now - t0) * 3) * BOB_PX * self.scale
        m = self.margin
        if t < 1 and now - self.dropped > TRAIL_EVERY_S:              # in flight: leave an asterisk behind
            sx, sy = self.place["sprite"]
            box = (self.art[False].width, self.art[False].height)
            seed = (now * 7.3) % 6.28
            self.trail.append((x + sx + box[0] / 2 + math.cos(seed * 5) * box[0] / 3,
                               y + sy + box[1] / 2 + math.sin(seed * 3) * box[1] / 3, now, seed))
            self.dropped = now
        if self.trail:
            self.sparkle(now, x - m, y - m)
        self.root.geometry(f"{self.place['w'] + 2 * m}x{self.place['h'] + 2 * m}+{round(x) - m}+{round(y) - m}")
        self.figure.move(round(x) + self.place["sprite"][0], round(y) + self.place["sprite"][1])


def read_commands(commands: queue.Queue) -> None:
    for line in sys.stdin.buffer:
        try:
            command = json.loads(line)
        except ValueError:
            continue
        if isinstance(command, dict):
            commands.put(command)
    commands.put(None)                                      # stdin ended: the voice session closed


def main() -> None:
    if sys.platform != "win32":
        sys.exit("the overlay runs on Windows only")
    user32 = ctypes.windll.user32
    try:
        user32.SetProcessDpiAwarenessContext(ctypes.c_void_p(-4))   # real pixels, the same as the screenshot
    except (AttributeError, OSError):
        user32.SetProcessDPIAware()
    yours = user32.GetForegroundWindow()                    # before Tk starts and takes it
    root = tk.Tk()
    root.withdraw()
    root.overrideredirect(True)
    root.configure(bg=KEY)
    root.attributes("-topmost", True)
    root.attributes("-transparentcolor", KEY)
    root.geometry("1x1+-32000+-32000")
    root.update_idletasks()
    commands: queue.Queue = queue.Queue()
    overlay = Overlay(root, commands)
    hwnd = overlay.hwnd()
    style = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
    user32.SetWindowLongW(hwnd, GWL_EXSTYLE, style | WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE)
    user32.ShowWindow(hwnd, SW_SHOWNOACTIVATE)              # shown without taking the focus from what you are doing
    overlay.yours = yours
    overlay.keep_focus()
    threading.Thread(target=read_commands, args=(commands,), daemon=True).start()
    root.after(FRAME_MS, overlay.tick)
    root.mainloop()


if __name__ == "__main__":
    main()
