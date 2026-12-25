"""Painted textures for the Vanda bar: python3 tools/build_vanda.py -> src/assets/vanda/*.jpg"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
OUT = os.path.join(os.path.dirname(__file__), '../src/assets/vanda'); os.makedirs(OUT, exist_ok=True); R = np.random.default_rng(7)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); hexc = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)]) / 255
def fbm(h, w, sy, sx, oct=4):   # tileable noise, 0..1
    o = np.zeros((h, w)); a = 1.
    for _ in range(oct): n = gaussian_filter(R.standard_normal((h, w)), (sy, sx), mode='wrap'); o += a * n / (n.std() + 1e-9); a *= .55; sy, sx = max(sy / 2, .5), max(sx / 2, .5)
    return np.clip(.5 + o / o.std() * .18, 0, 1)
def save(a, n, q=86): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(f'{OUT}/{n}.jpg', quality=q, optimize=True); print(n, a.shape, os.path.getsize(f'{OUT}/{n}.jpg') // 1024, 'KB')
def grain(h, w, base, dark, stretch=60):
    g = fbm(h, w, 1.6, stretch); f = fbm(h, w, .7, stretch / 2, 2); v = np.sin((g * 9 + fbm(h, w, 24, stretch * 1.6) * 7) * np.pi) * .5 + .5; k = (.55 * g + .25 * f + .20 * v)[..., None]; return hexc(dark) * (1 - k) + hexc(base) * k
def light(h, k): gy, gx = np.gradient(h); return np.clip(1 + (-gx * .6 - gy) * k, .35, 1.7)[..., None]

# floor: long dark red-brown boards, worn along the middle, black gaps
S = 1024; rows = 8; H = S // rows; fl = np.zeros((S, S, 3)); hgt = np.zeros((S, S))
for i in range(rows):
    x = 0; off = int(R.integers(0, S)); cut = sorted(R.choice(np.arange(1, 5), 2, replace=False) * 205 + off)
    g = grain(H, S, ['#8a4f33', '#7c452d', '#93583a', '#6f3d29'][i % 4], '#33190f'); tone = np.ones(S)
    a_, b_ = sorted(c % S for c in cut); tone = np.where((np.arange(S) >= a_) & (np.arange(S) < b_), R.uniform(.82, 1.12), R.uniform(.86, 1.08))
    y = np.arange(H)[:, None]; e = np.minimum(y, H - 1 - y) * 1.; b = sm(0, 3.2, e) * np.ones((1, S))
    for c in cut: d = np.abs((np.arange(S) - c + S // 2) % S - S // 2); b = b * sm(0, 2.4, d)[None]
    for c in cut:
        for dy in (28, H - 28): b = b * (1 - .8 * np.exp(-(((np.arange(S)[None] - (c + 14) % S) ** 2 + (y - dy) ** 2) / 9.)))
    fl[i * H:(i + 1) * H] = g * tone[None, :, None] * (.16 + .84 * b[..., None])
wear = fbm(S, S, 60, 90, 3); fl = fl * (.80 + .40 * wear[..., None]) + .05 * sm(.62, .85, wear)[..., None] * hexc('#d9a878'); scr = np.zeros((S, S)); im = Image.new('L', (S, S)); d = ImageDraw.Draw(im)
for _ in range(90): x, y = R.integers(0, S, 2); l = R.integers(12, 90); a = R.normal(0, .5); d.line([x, y, x + l * np.cos(a), y + l * np.sin(a)], fill=int(R.integers(40, 120)), width=1)
save(fl + np.asarray(im, float)[..., None] / 255 * .10, 'floor')
# plaster: the loud yellow walls, trowelled and a little smoky
h = fbm(512, 512, 18, 26, 5); y = hexc('#e9c22c') * (.80 + .32 * fbm(512, 512, 70, 70, 3)[..., None]) * light(h, 2.2); st = sm(.66, .9, fbm(512, 512, 40, 14, 3))[..., None]; save(y * (1 - st * .14 * np.array([.6, .8, 1.])), 'plaster')
# dark boards for the wainscot
P = np.zeros((512, 512, 3)); 
for i in range(6):
    a, b = i * 512 // 6, (i + 1) * 512 // 6; g = np.swapaxes(grain(b - a, 512, '#4a2c1e', '#170c08', 50), 0, 1); x = np.arange(b - a); e = np.minimum(x, b - a - 1 - x); P[:, a:b] = g * R.uniform(.85, 1.15) * (.12 + .88 * sm(0, 5, e))[None, :, None] * (1 + .25 * np.exp(-((e - 7) / 2.) ** 2))[None, :, None]
save(P * 1.25, 'boards')
# burl: the red swirling veneer of the pool table
q = fbm(512, 512, 26, 26, 4); r = fbm(512, 512, 9, 9, 3); yy, xx = np.mgrid[:512, :512]; w = map_coordinates(q, [(yy + r * 60) % 512, (xx + q * 80) % 512], order=1, mode='wrap'); v = (np.sin(w * 46) * .5 + .5) * .5 + r * .5; eye = np.zeros((512, 512))
for _ in range(70): cy, cx, s = R.integers(0, 512), R.integers(0, 512), R.uniform(3, 9); dy, dx = (yy - cy + 256) % 512 - 256, (xx - cx + 256) % 512 - 256; eye = np.maximum(eye, np.exp(-(dy * dy + dx * dx) / (2 * s * s)))
save((hexc('#5a1a0c') * (1 - v[..., None]) + hexc('#c4562a') * v[..., None]) * (1 - .6 * eye[..., None]), 'burl')
# carved panel: frames, zigzags, faces
Z = 512; im = Image.new('L', (Z, Z), 90); d = ImageDraw.Draw(im); 
for cx in (0, 256):
    for cy in (0, 256):
        d.rectangle([cx + 8, cy + 8, cx + 248, cy + 248], fill=170); d.rectangle([cx + 22, cy + 22, cx + 234, cy + 234], fill=80)
        if (cx + cy) % 512 == 0:   # a round face
            d.ellipse([cx + 52, cy + 30, cx + 204, cy + 226], fill=190); d.ellipse([cx + 78, cy + 90, cx + 118, cy + 116], fill=60); d.ellipse([cx + 138, cy + 90, cx + 178, cy + 116], fill=60); d.polygon([(cx + 128, cy + 84), (cx + 114, cy + 156), (cx + 142, cy + 156)], fill=250); d.ellipse([cx + 100, cy + 172, cx + 156, cy + 196], fill=60); d.arc([cx + 66, cy + 60, cx + 126, cy + 120], 200, 330, fill=250, width=7); d.arc([cx + 130, cy + 60, cx + 190, cy + 120], 210, 340, fill=250, width=7)
        else:
            for k in range(6): d.line([(cx + 30 + j * 20, cy + 46 + k * 32 + (14 if j % 2 else -10)) for j in range(11)], fill=210, width=9)
            d.ellipse([cx + 90, cy + 90, cx + 166, cy + 166], fill=215); d.ellipse([cx + 108, cy + 108, cx + 148, cy + 148], fill=70)
hh = gaussian_filter(np.asarray(im, float) / 255, 2.0); g = np.swapaxes(grain(Z, Z, '#6a4128', '#27140c', 70), 0, 1); save(g * light(hh, 7) * (.55 + .8 * hh[..., None]), 'carved')
# the lit shelf behind the bar
W, Hh = 1024, 512; bg = np.zeros((Hh, W, 3)) + hexc('#2a1a10'); bg *= (1.0 + 1.6 * np.exp(-((np.mgrid[:Hh, :W][0] % 170 - 20) / 60.) ** 2))[..., None]; im = Image.fromarray((np.clip(bg, 0, 1) * 255).astype('uint8')); d = ImageDraw.Draw(im); C = ['#3f7a3a', '#c98a2a', '#8a2a1c', '#d8d2bc', '#2f5f8a', '#5a3216', '#b8c25a', '#e0b04a', '#7a1f3a', '#1d4a34']
for row in range(3):
    base = 160 + row * 170; x = 8
    while x < W - 26:
        w = int(R.integers(20, 34)); hb = int(R.integers(84, 128)); c = C[int(R.integers(len(C)))]; q = tuple(int(v * 255) for v in hexc(c)); dk = tuple(int(v * .55) for v in q); lt = tuple(min(255, int(v * 1.5 + 50)) for v in q); nk = w // 3
        d.rounded_rectangle([x, base - hb * .66, x + w, base], 5, fill=q); d.polygon([(x + 1, base - hb * .62), (x + nk, base - hb * .80), (x + w - nk, base - hb * .80), (x + w - 1, base - hb * .62)], fill=q); d.rectangle([x + nk, base - hb, x + w - nk, base - hb * .78], fill=dk); d.rectangle([x + nk, base - hb, x + w - nk, base - hb + 7], fill=(212, 175, 80)); d.rectangle([x + 3, base - hb * .60, x + 6, base - 6], fill=lt); d.rectangle([x + 2, base - hb * .42, x + w - 2, base - hb * .16], fill=(236, 226, 196) if R.random() < .7 else (190, 40, 30)); d.line([x + 6, base - hb * .30, x + w - 6, base - hb * .30], fill=(70, 40, 30), width=3); x += w + int(R.integers(3, 9))
    d.rectangle([0, base, W, base + 11], fill=(120, 78, 44)); d.rectangle([0, base + 11, W, base + 15], fill=(40, 22, 12))
save(np.asarray(im.filter(ImageFilter.GaussianBlur(.7)), float) / 255, 'shelf')
# baize
f = fbm(256, 256, 1, 1, 2); save(hexc('#1c8a63') * (.86 + .24 * f[..., None]) * (.93 + .14 * fbm(256, 256, 40, 40)[..., None]), 'felt')
# posters and pictures by the wall, 4 in one
im = Image.new('RGB', (512, 512), '#22160f'); d = ImageDraw.Draw(im)
def fr(x, y, c): d.rectangle([x + 10, y + 10, x + 245, y + 245], fill='#5a3a20'); d.rectangle([x + 24, y + 24, x + 231, y + 231], fill=c)
fr(0, 0, '#d8b070'); d.ellipse([90, 50, 170, 130], fill='#e8623a'); d.polygon([(24, 190), (90, 130), (150, 175), (231, 120), (231, 231), (24, 231)], fill='#3a2a1c'); d.line([60, 190, 60, 120], fill='#1a120c', width=6); d.ellipse([34, 96, 92, 130], fill='#1a120c')
fr(256, 0, '#e9e0c4'); d.ellipse([310, 60, 450, 200], fill='#1f7a55'); d.text((330, 100), 'VANDA', fill='#ffe9a0', font_size=32); d.text((336, 140), 'bar  Samobor', fill='#ffe9a0', font_size=15)
fr(0, 256, '#2f6a8a'); [d.ellipse([40 + (k * 47) % 170, 300 + (k * 61) % 150, 74 + (k * 47) % 170, 334 + (k * 61) % 150], fill=c) for k, c in enumerate(['#f0c020', '#d02a20', '#202020', '#f4f4ee', '#7a2a8a', '#e87a20'])]
fr(256, 256, '#7a2a20'); d.polygon([(370, 290), (420, 380), (370, 470), (320, 380)], fill='#e0b050'); d.line([370, 270, 370, 486], fill='#1a120c', width=7); [d.line([(330 + k * 8, 350 + k * 12), (410 - k * 8, 350 + k * 12)], fill='#7a2a20', width=4) for k in range(-1, 5)]
save(np.asarray(im.filter(ImageFilter.GaussianBlur(.6)), float) / 255, 'pictures')
