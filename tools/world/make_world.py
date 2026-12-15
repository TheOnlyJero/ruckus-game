"""Draws the parallax hill strips (pixel by pixel, seamless horizontally).
Run from the repo root:  python3 tools/world/make_world.py   -> assets/world/
"""
import numpy as np, math, os
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'world'); os.makedirs(OUT, exist_ok=True)

def hills(name, width, height, base, amps, col, rim):
    """amps = [(wave count across the width, amplitude px, phase)]. Whole waves only, so the strip tiles seamlessly."""
    a = np.zeros((height, width, 4), np.uint8)
    for x in range(width):
        h = base + sum(amp * math.sin(2 * math.pi * k * x / width + ph) for k, amp, ph in amps)
        top = height - int(round(h))
        for y in range(max(0, top), height):
            a[y, x] = rim if y == top else col + (255,)
    Image.fromarray(a).save(os.path.join(OUT, name))

hills('hills_far.png', 240, 110, 70, [(1, 18, 0.4), (2, 8, 1.9), (3, 4, 0.7)], (176, 202, 218), (190, 213, 227, 255))
hills('hills_near.png', 240, 80, 40, [(1, 12, 2.2), (3, 6, 0.3), (5, 3, 1.1)], (150, 182, 202), (167, 196, 213, 255))
print('world art written to', os.path.abspath(OUT))
