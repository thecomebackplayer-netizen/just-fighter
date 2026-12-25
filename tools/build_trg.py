"""Painted textures for Trg kralja Tomislava: python3 tools/build_trg.py -> src/assets/trg/*.jpg"""
import os
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter
OUT = os.path.join(os.path.dirname(__file__), '../src/assets/trg'); os.makedirs(OUT, exist_ok=True); R = np.random.default_rng(12)
hexc = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)]) / 255
def fbm(h, w, s, oct=4):   # tileable noise, 0..1
    o = np.zeros((h, w)); a = 1.
    for _ in range(oct): n = gaussian_filter(R.standard_normal((h, w)), s, mode='wrap'); o += a * n / (n.std() + 1e-9); a *= .55; s = max(s / 2, .5)
    return np.clip(.5 + o / o.std() * .18, 0, 1)
def save(a, n, q=86): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(f'{OUT}/{n}.jpg', quality=q, optimize=True); print(n, a.shape, os.path.getsize(f'{OUT}/{n}.jpg') // 1024, 'KB')

# the paving: small granite setts laid in rows, crossed by bands of large pale slabs. One picture covers 3.2 m
S = 1024; col = Image.new('RGB', (S, S), (58, 54, 56)); hgt = Image.new('L', (S, S), 0); c, h = ImageDraw.Draw(col), ImageDraw.Draw(hgt)
tones = ['#8f8a88', '#9c9692', '#837f82', '#a39a90', '#77757c', '#938a80', '#a8a19a']; pale = ['#cfc4b0', '#d8cdb8', '#c6baa6']
def stone(x0, y0, x1, y1, t, r):
    q = hexc(t) * R.uniform(.88, 1.10); q = tuple(int(v * 255) for v in np.clip(q, 0, 1))
    for ox in (0, -S): c.rounded_rectangle([x0 + ox, y0, x1 + ox, y1], r, fill=q); h.rounded_rectangle([x0 + ox, y0, x1 + ox, y1], r, fill=int(R.integers(170, 255)))
rows = 22; y = 0; band = 118
for x in range(0, S, 256): stone(x + 3, 3, x + 253, band - 3, pale[int(R.integers(3))], 5)
H = (S - band) / rows
for i in range(rows):
    x = R.uniform(0, 40); end = x + S
    while x < end - 12:
        w = R.uniform(36, 52)
        if end - x - w < 26: w = end - x
        stone(x + 2.2, band + i * H + 2, x + w - 2.2, band + (i + 1) * H - 2, tones[int(R.integers(7))], 9); x += w
a = np.asarray(col, float) / 255; k = gaussian_filter(np.asarray(hgt, float) / 255, 2.4, mode='wrap'); gy, gx = np.gradient(k)
a = a * np.clip(1 + (-gx * .5 - gy) * 5, .5, 1.6)[..., None] * (.55 + .5 * k[..., None]) * (.84 + .32 * fbm(S, S, 5)[..., None]) * (.86 + .28 * fbm(S, S, 90, 3)[..., None]); save(a, 'setts', 84)
# lime plaster: nearly white, so every house can have its own colour
p = fbm(512, 512, 60, 5); gy, gx = np.gradient(fbm(512, 512, 14, 5)); drip = gaussian_filter(R.standard_normal((512, 512)), (70, 3), mode='wrap'); drip /= drip.std()
save(((.86 + .20 * p) * np.clip(1 + (-gx - gy) * 1.6, .8, 1.2) * (1 - .035 * np.clip(drip, 0, 3)))[..., None] * np.array([1., .985, .96]), 'plaster', 80)
