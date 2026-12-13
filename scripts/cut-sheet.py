"""Cut the 12-emotion sticker sheet into one transparent WebP per pose.

    python scripts/cut-sheet.py assets/source-sheet.png

Needs: pip install opencv-python-headless numpy pillow
Writes assets/mochi/<emotion>.webp and assets/fx/<effect>.webp, then run
`node scripts/build-sprites.mjs` to inline them into src/sprites-data.ts.
"""
import sys, cv2, numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else 'assets/source-sheet.png'
OUT_H = 208          # final cat height in px (about 2x the on-screen size)
OUTLINE = 3          # soft cartoon outline, px at source scale
OUTLINE_RGB = (58, 38, 64)

im = cv2.imread(SRC, cv2.IMREAD_UNCHANGED)
A = im[..., 3]
core = (A > 150).astype(np.uint8)
HSV = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2HSV)
H, S_, V_ = HSV[..., 0], HSV[..., 1], HSV[..., 2]
yy, xx = np.mgrid[0:im.shape[0], 0:im.shape[1]]
lavender = H > 100          # the hoodie and cushion are purple, the fur is tan

# Per-pose pixel filters for the few spots where two drawings touch.
# 'Curious': its name label touches an ear tip, so inside the label box keep only brown ear pixels.
in_label = (xx >= 355) & (xx <= 515) & (yy <= 72)
ear = (H < 30) & (S_ > 70) & (V_ < 200)
# 'Sleeping' sits on a cushion that runs behind 'Shy': split them along the seam at x=358..390.
seam = (xx >= 358) & (xx < 390)
FILTER = {
    'curious': ~(in_label & ~ear),
    'sleeping': ((xx < 358) | (seam & lavender)) * np.clip((392 - xx) / 14.0, 0, 1),
    'shy': (xx >= 390) | (seam & ~lavender) | (xx >= 358) & ~lavender,
}

# (name, x0, y0, x1, y1) search rectangles on the sheet
CELLS = [
    ('happy', 0, 0, 305, 430), ('curious', 305, 0, 605, 430),
    ('sad', 605, 0, 905, 430), ('angry', 905, 0, 1214, 430),
    ('sleeping', 0, 430, 392, 830), ('shy', 340, 430, 625, 830),
    ('excited', 625, 430, 905, 830), ('thinking', 905, 430, 1214, 830),
    ('surprised', 0, 830, 300, 1295), ('hungry', 300, 830, 605, 1295),
    ('love', 605, 830, 905, 1295), ('working', 905, 830, 1214, 1295),
]

def grab(x0, y0, x1, y1, min_area, name=None):
    """Keep the real figures in a rectangle: drop speech-bubble labels and tiny icons."""
    m = np.zeros_like(core)
    m[y0:y1, x0:x1] = core[y0:y1, x0:x1]
    if name in FILTER:
        m = m * (FILTER[name] > 0.5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    keep = np.zeros_like(core)
    biggest = max((st[i][4] for i in range(1, n)), default=0)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        pill = h < 95 and w / max(h, 1) > 1.7          # the lavender name labels
        if pill or a < min_area or a < 0.04 * biggest:
            continue
        keep[lab == i] = 1
    return keep

def cut(keep, scale, outline, name=None):
    grown = cv2.dilate(keep, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    alpha = np.where(grown > 0, A, 0).astype(np.float32)
    if name in FILTER:
        alpha = alpha * FILTER[name].astype(np.float32)
    alpha = np.clip((alpha - 25) / (230 - 25), 0, 1) * 255          # drop faint shadows
    ys, xs = np.where(alpha > 8)
    pad = OUTLINE + 4
    y0, y1, x0, x1 = max(ys.min() - pad, 0), ys.max() + pad, max(xs.min() - pad, 0), xs.max() + pad
    rgb = im[y0:y1, x0:x1, :3].astype(np.float32)
    a = alpha[y0:y1, x0:x1]
    # a touch more cartoon: richer colour, a little contrast
    hsv = cv2.cvtColor(np.clip(rgb, 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[..., 1] = np.clip(hsv[..., 1] * 1.10, 0, 255)
    rgb = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
    rgb = np.clip((rgb - 128) * 1.06 + 128, 0, 255)
    out = np.dstack([rgb, a])
    if outline:
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (OUTLINE * 2 + 1,) * 2)
        ring = cv2.dilate((a > 40).astype(np.uint8), k).astype(np.float32)
        ring_a = cv2.GaussianBlur(ring, (0, 0), 0.8) * 235
        ring_rgb = np.zeros_like(rgb); ring_rgb[...] = OUTLINE_RGB[::-1]
        oa = ring_a + a * (1 - ring_a / 255.0)
        orgb = (ring_rgb * (ring_a / 255.0)[..., None] * (1 - a / 255.0)[..., None] + rgb * (a / 255.0)[..., None]) / np.maximum(oa / 255.0, 1e-3)[..., None]
        out = np.dstack([np.clip(orgb, 0, 255), np.clip(oa, 0, 255)])
    h, w = out.shape[:2]
    out = cv2.resize(out, (max(1, round(w * scale)), max(1, round(h * scale))), interpolation=cv2.INTER_AREA)
    rgba = cv2.cvtColor(out[..., :3].astype(np.uint8), cv2.COLOR_BGR2RGB)
    return Image.fromarray(np.dstack([rgba, np.clip(out[..., 3], 0, 255).astype(np.uint8)]), 'RGBA')

# one scale for every pose so they stay the same size next to each other
figs = {n: grab(x0, y0, x1, y1, 3000, n) for n, x0, y0, x1, y1 in CELLS}
ref = [np.where(figs[n] > 0)[0] for n in ('curious', 'thinking', 'happy', 'surprised')]
cat_h = np.median([r.max() - r.min() for r in ref])
scale = OUT_H / cat_h
print('reference cat height', cat_h, 'scale', round(scale, 3))
for n, keep in figs.items():
    img = cut(keep, scale, True, n)
    img.save(f'assets/mochi/{n}.webp', 'WEBP', quality=80, method=6)
    print(n, img.size)

# little effect icons from the same sheet (hearts, zzz, "!!")
FX = [('heart', 232, 30, 290, 82), ('zzz', 205, 462, 300, 535), ('exclaim', 225, 855, 300, 940)]
for n, x0, y0, x1, y1 in FX:
    keep = grab(x0, y0, x1, y1, 150)
    img = cut(keep, 1.0, False)
    img.save(f'assets/fx/{n}.webp', 'WEBP', quality=85, method=6)
    print('fx', n, img.size)
