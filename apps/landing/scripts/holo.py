# Our own holographic textures, drawn procedurally: a long thin strip of slanted
# light streaks on dark blue, and a square panel of vertical light bars.
import math
import random
import sys

import numpy as np
from PIL import Image, ImageFilter

OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
random.seed(11)


def streaks_strip(width=5760, height=128):
    x = np.arange(width, dtype=np.float32)[None, :]
    y = np.arange(height, dtype=np.float32)[:, None]
    base = np.zeros((height, width, 3), dtype=np.float32)
    # a slow dark-blue swell along the length
    swell = 0.5 + 0.5 * np.sin(x / 900.0 + 1.3)
    base[..., 0] = 2 + 4 * swell
    base[..., 1] = 18 + 40 * swell
    base[..., 2] = 40 + 80 * swell
    palette = [
        (40, 110, 255), (20, 215, 255), (10, 240, 160), (230, 60, 255), (235, 240, 110), (255, 255, 255), (30, 60, 230), (90, 250, 220),
    ]
    slant = math.tan(math.radians(20))
    streaks = []
    cx = 120.0
    while cx < width + 200:
        w = random.uniform(10, 120)
        col = random.choice(palette)
        amp = random.uniform(0.35, 1.0)
        streaks.append((cx, w, col, amp))
        # gaps of plain dark blue between groups
        cx += random.uniform(20, 90) if random.random() < 0.65 else random.uniform(250, 700)
    for cx, w, col, amp in streaks:
        d = (x - (cx + (y - height / 2) * slant)) / w
        g = np.exp(-d * d * 2.0) * amp
        for c in range(3):
            base[..., c] += g * col[c]
    # soft vertical shading, a touch darker at the edges
    shade = 0.82 + 0.18 * np.sin(np.pi * (y + 0.5) / height)
    base *= shade[..., None]
    # fine grain
    grain = np.random.normal(0, 4.0, size=base.shape).astype(np.float32)
    out = np.clip(base + grain, 0, 255).astype(np.uint8)
    im = Image.fromarray(out, 'RGB').filter(ImageFilter.GaussianBlur(1.1))
    return im


def bars_panel(size=720):
    x = np.arange(size, dtype=np.float32)[None, :]
    y = np.arange(size, dtype=np.float32)[:, None]
    img = np.zeros((size, size, 3), dtype=np.float32)
    # the hue runs from deep blue at the left to green at the right
    pos = 0.0
    bars = []
    while pos < size:
        w = random.uniform(14, 44)
        bars.append((pos, w))
        pos += w
    for start, w in bars:
        t = (start + w / 2) / size
        # colour stops: navy, blue, cyan, teal, green
        stops = [(8, 20, 90), (20, 70, 255), (20, 190, 255), (30, 235, 200), (80, 255, 120)]
        f = t * (len(stops) - 1)
        i = min(int(f), len(stops) - 2)
        k = f - i
        col = [stops[i][c] * (1 - k) + stops[i + 1][c] * k for c in range(3)]
        u = (x - start) / w
        inside = (u >= 0) & (u < 1)
        # bright in the middle of the bar, dark at its edges
        profile = np.where(inside, 0.18 + 0.82 * np.sin(np.clip(u, 0, 1) * np.pi) ** 1.6, 0)
        for c in range(3):
            img[..., c] += profile * col[c]
    # brighter towards the top, a dark base
    shade = 1.0 - 0.45 * (y / size) ** 1.4
    img *= shade[..., None]
    grain = np.random.normal(0, 3.0, size=img.shape).astype(np.float32)
    out = np.clip(img + grain, 0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGB').filter(ImageFilter.GaussianBlur(0.8))


strip = streaks_strip()
strip.save(f'{OUT}/holo-strip.webp', quality=82, method=6)
strip.crop((0, 0, 1920, 128)).resize((1920, 256)).save(f'{OUT}/holo-strip-preview.png')
panel = bars_panel()
panel.save(f'{OUT}/holo-bars.webp', quality=84, method=6)
panel.save(f'{OUT}/holo-bars-preview.png')
print('strip', strip.size, 'panel', panel.size)
