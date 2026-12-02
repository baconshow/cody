"""Where the mini Cody and its bubble go on the screen (cody/overlay.py draws them): pure arithmetic, without
tkinter, so it can be tested anywhere. The Cody's picture is in cody/sprite3d.py."""
from __future__ import annotations

COLOR = {"bubble": "#f2ece2", "ink": "#22151a"}             # the speech bubble and its text


def ease(t: float) -> float:
    return 1 - (1 - t) ** 3


def layout(spot: tuple[int, int], area: tuple[int, int, int, int], sprite: tuple[int, int],
           bubble: tuple[int, int], u: int, tip: tuple[int, int]) -> dict:
    """Where everything goes so the arm's tip lands on the spot: the Cody to the right of it (to the left near the
    right edge), the bubble above it (below near the top edge). tip: where the arm ends inside the picture that
    points left, in pixels; near the right edge the picture is mirrored (flip). Returns the window's corner and
    size and the sprite's and bubble's corners inside it, in pixels."""
    left, top, width, height = area
    sprite_w, sprite_h = sprite
    bubble_w, bubble_h = bubble
    win_w = max(sprite_w, bubble_w)
    flip = spot[0] + win_w + u > left + width
    tip_x, tip_y = (sprite_w - 1 - tip[0] if flip else tip[0]), tip[1]
    gap = 2 * u
    below = spot[1] - tip_y - bubble_h - gap < top
    win_h = sprite_h + bubble_h + gap
    sprite_x = win_w - sprite_w if flip else 0
    sprite_y = 0 if below else bubble_h + gap
    bubble_x = (sprite_x + sprite_w - bubble_w) if flip else sprite_x
    bubble_x = max(0, min(win_w - bubble_w, bubble_x))
    bubble_y = sprite_h + gap if below else 0
    return {"flip": flip, "x": spot[0] - sprite_x - tip_x, "y": spot[1] - sprite_y - tip_y, "w": win_w, "h": win_h,
            "sprite": (sprite_x, sprite_y), "bubble": (bubble_x, bubble_y), "below": below}
