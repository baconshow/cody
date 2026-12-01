"""The mini Cody on the computer screen: a small sticker of Cody that flies to a spot, leaving a trail of tiny
asterisks, and points at it with a speech bubble ("right here! click Export"), then leaves. Started by the voice
channel (cody/pointer.py), one JSON line per point on stdin:

    {"x": 812, "y": 64, "text": "Right here!", "seconds": 8}     screen pixels, all screens together

A borderless, always-on-top Tk window you can click through (WS_EX_TRANSPARENT) and that never takes the focus
(WS_EX_NOACTIVATE), painted with one key color that Windows leaves see-through. It exits when stdin ends, so it
never outlives the voice session. Windows only; standard library only (tkinter and ctypes).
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
STICKER = "#fffaf2"                   # the white edge of the sticker
SPARK = ("#ff8a3d", "#ffb37d", "#ffd9a8")
GWL_EXSTYLE = -20
WS_EX_LAYERED, WS_EX_TRANSPARENT, WS_EX_TOOLWINDOW, WS_EX_NOACTIVATE = 0x80000, 0x20, 0x80, 0x08000000
SW_SHOWNOACTIVATE = 4

from cody.sprite import COLOR, SPRITE_BOX, ease, layout  # noqa: E402


def rounded(x0: float, y0: float, x1: float, y1: float, r: float) -> list[float]:
    """The points of a rounded rectangle for a smooth polygon (each corner said twice keeps the sides straight)."""
    return [x0 + r, y0, x0 + r, y0, x1 - r, y0, x1 - r, y0, x1, y0, x1, y0 + r, x1, y0 + r, x1, y1 - r, x1, y1 - r, x1, y1,
            x1 - r, y1, x1 - r, y1, x0 + r, y1, x0 + r, y1, x0, y1, x0, y1 - r, x0, y1 - r, x0, y0 + r, x0, y0 + r, x0, y0]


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
                    self.root.destroy()
                    return
                try:
                    self.show(command)
                except Exception:  # noqa: BLE001 - one bad command must not freeze the overlay on screen
                    self.hide()
        except queue.Empty:
            pass
        try:
            self.move()
            self.keep_focus()
        except Exception:  # noqa: BLE001
            self.hide()
        self.root.after(FRAME_MS, self.tick)

    def hide(self) -> None:
        self.canvas.delete("all")                           # all see-through: gone, and nothing to click through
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
        sprite = ((SPRITE_BOX[2] - SPRITE_BOX[0]) * u, (SPRITE_BOX[3] - SPRITE_BOX[1]) * u)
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
        self.place = layout(spot, area, sprite, bubble, u)
        m = self.margin
        sx, sy = self.place["sprite"]
        self.cody(sx + m, sy + m, self.place["flip"])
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

    def cody(self, left: float, top: float, flip: bool) -> None:
        """The sticker: a rounded Cody with a white edge, both arms out and a little up, the near one on the spot.
        Drawn in the sprite's own voxels (x from the body's left edge, y from its top), so the arm's tip stays where
        cody/sprite.py says it is."""
        u, c = self.u, self.canvas

        def px(x: float) -> float:
            return left + ((24 - x if flip else x) - (24 - SPRITE_BOX[2] if flip else SPRITE_BOX[0])) * u

        def py(y: float) -> float:
            return top + (y - SPRITE_BOX[1]) * u

        def body(grow: float, fill: str) -> None:
            x0, x1 = sorted((px(0), px(24)))
            c.create_polygon(rounded(x0 - grow, py(0) - grow, x1 + grow, py(14) + grow, 4 * u + grow), smooth=True,
                             fill=fill, outline=fill)

        def limb(points: tuple, width: float, fill: str) -> None:
            flat = [v for x, y in points for v in (px(x), py(y))]
            c.create_line(*flat, fill=fill, width=width, capstyle="round", joinstyle="round")

        arms = (((1, 7), (-4.6, 3.4)), ((23, 7), (27, 4)))            # the pointing one ends on the tip
        legs = (((6, 13), (6, 17.4)), ((18, 13), (18, 17.4)))
        edge = 1.2 * u
        for points in (*arms, *legs):                                # the white edge first, under everything
            limb(points, 3 * u + 2 * edge, STICKER)
        c.create_oval(px(12) - 4 * u - edge, py(-4) - edge, px(12) + 4 * u + edge, py(0.5) + edge, fill=STICKER, outline=STICKER)
        body(edge, STICKER)
        for points in legs:
            limb(points, 3 * u, COLOR["leg"])
        for points in arms:
            limb(points, 3 * u, COLOR["base"])
        body(0, COLOR["body"])
        x0, x1 = sorted((px(3), px(21)))
        c.create_line(x0, py(1.2), x1, py(1.2), fill=COLOR["top"], width=max(2, u), capstyle="round")   # a light on top
        c.create_line(px(12), py(0), px(12), py(-2), fill=COLOR["stem"], width=max(2, u), capstyle="round")
        for side, color in ((-1, "leaf"), (1, "leafLight")):         # the sprout: two leaves
            ax, bx = sorted((px(12), px(12 + side * 3.6)))
            c.create_oval(ax, py(-3.9), bx, py(-1.6), fill=COLOR[color], outline=COLOR[color])
        for x in (6.5, 15.5):                                        # eyes turned toward the arm, with a glint
            ax, bx = sorted((px(x - 1.5), px(x + 1.5)))
            c.create_oval(ax, py(3), bx, py(8), fill=COLOR["eye"], outline=COLOR["eye"])
            gx, hx = sorted((px(x - 1.1), px(x - 0.1)))
            c.create_oval(gx, py(3.7), hx, py(5), fill=COLOR["glint"], outline=COLOR["glint"])
        for x in (3.2, 19):                                          # cheeks
            ax, bx = sorted((px(x - 1.4), px(x + 1.4)))
            c.create_oval(ax, py(8.6), bx, py(10.4), fill=COLOR["cheek"], outline=COLOR["cheek"])
        ax, bx = sorted((px(9.2), px(12.8)))                         # a smile
        c.create_arc(ax, py(7.2), bx, py(10.6), start=200, extent=140, style="arc", outline=COLOR["eye"], width=max(2, u * 0.7))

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
            box = ((SPRITE_BOX[2] - SPRITE_BOX[0]) * self.u, (SPRITE_BOX[3] - SPRITE_BOX[1]) * self.u)
            seed = (now * 7.3) % 6.28
            self.trail.append((x + sx + box[0] / 2 + math.cos(seed * 5) * box[0] / 3,
                               y + sy + box[1] / 2 + math.sin(seed * 3) * box[1] / 3, now, seed))
            self.dropped = now
        if self.trail:
            self.sparkle(now, x - m, y - m)
        self.root.geometry(f"{self.place['w'] + 2 * m}x{self.place['h'] + 2 * m}+{round(x) - m}+{round(y) - m}")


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
