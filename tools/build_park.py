#!/usr/bin/env python3
"""Paints the park's tiling textures, foliage cards, the museum wall and the clouds. Needs numpy scipy pillow."""
import os, sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../src/assets/park/')
def h(c): c = c.lstrip('#'); return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], float) / 255
def tnoise(n, f, seed): # tiling value noise
    r = np.random.default_rng(seed).random((f, f)); r = np.pad(r, 2, mode='wrap'); g = (np.arange(n) + .5) / n * f + 1.5; y, x = np.meshgrid(g, g, indexing='ij'); return map_coordinates(r, [y, x], order=3, mode='nearest')
def fbm(n, f, seed, o=5): s = sum(tnoise(n, f * 2 ** i, seed + i) * .5 ** i for i in range(o) if f * 2 ** i < n); s -= s.min(); return s / s.max()
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def save(a, name, q=84): Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).save(OUT + name, quality=q)
def normal(z, k): gx = (np.roll(z, -1, 1) - np.roll(z, 1, 1)) * k; gy = (np.roll(z, -1, 0) - np.roll(z, 1, 0)) * k; n = np.stack([-gx, gy, np.ones_like(z)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True) * .5 + .5
def cells(n, m, seed):
    p = np.random.default_rng(seed).random((m, 2)) * n; P = np.concatenate([p + [i * n, j * n] for i in (-1, 0, 1) for j in (-1, 0, 1)]); y, x = np.mgrid[:n, :n]; d, i = cKDTree(P).query(np.stack([x.ravel(), y.ravel()], 1), k=2); return d[:, 0].reshape(n, n), d[:, 1].reshape(n, n), (i[:, 0] % m).reshape(n, n)
def asphalt():
    n = 1024; d0, d1, i = cells(n, 26000, 1); r = np.random.default_rng(2); val = r.random(26000)[i]; hue = r.random(26000)[i]; e = d1 - d0; stone = sm(.3, 1.8, e); base = .25 + .20 * val + .06 * (hue - .5); a = base * (.45 + .55 * stone); big = fbm(n, 3, 5); a = a * (.80 + .40 * big) + .05
    col = a[..., None] * np.array([1., 1.0, 1.03]) + (hue > .93)[..., None] * stone[..., None] * np.array([.12, .09, .05]); hgt = stone * (.4 + .6 * val) + .6 * fbm(n, 24, 9)
    # cracks: edges of large wobbly cells
    y, x = np.mgrid[:n, :n]; w1, w2 = fbm(n, 6, 31) * 90, fbm(n, 6, 41) * 90; P = np.random.default_rng(7).random((9, 2)) * n; PP = np.concatenate([P + [i_ * n, j * n] for i_ in (-1, 0, 1) for j in (-1, 0, 1)]); d, _ = cKDTree(PP).query(np.stack([(x + w1).ravel(), (y + w2).ravel()], 1), k=2); c = (d[:, 1] - d[:, 0]).reshape(n, n); cr = sm(3.2, .6, c + fbm(n, 60, 51) * 2.4) * sm(.44, .58, fbm(n, 4, 61)); col *= (1 - .72 * cr)[..., None]; hgt -= cr * 1.6
    save(col * 1.55, 'asphalt.jpg', 80); save(normal(gaussian_filter(hgt, .8, mode='wrap'), .9), 'asphaltn.jpg', 78)
def strokes(n, items, bg=None):
    S = 2; im = Image.new('RGB' if bg else 'RGBA', (n * S, n * S), bg or (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for poly, c in items: d.polygon([(x * S, y * S) for x, y in poly], fill=c)
    return im.resize((n, n), 1)
def blade(x, y, a, l, w, bend): 
    L, R = [], []
    for t in (0, .35, .7, 1): aa = a + bend * t; px = x + math.sin(aa) * l * t; py = y - math.cos(aa) * l * t; ww = w * (1 - t) ** .7; nx, ny = math.cos(aa), math.sin(aa); L.append((px - nx * ww, py - ny * ww)); R.append((px + nx * ww, py + ny * ww))
    return L + R[::-1]
def grass():
    n = 1024; R = random.Random(3); items = []; pal = [(62, 94, 30), (80, 118, 36), (98, 138, 44), (118, 156, 54), (140, 172, 66), (150, 150, 74)]
    patch = fbm(n, 5, 77)
    for k in range(5):
        for _ in range(8000):
            x, y = R.random() * n, R.random() * n; b = pal[min(5, max(0, k + R.choice([-1, 0, 0, 1]) + (1 if patch[int(y), int(x)] > .62 else 0)))]; j = R.uniform(.82, 1.12); c = tuple(int(min(255, v * j * (.62 + .11 * k))) for v in b); p = blade(x, y, R.uniform(-1.3, 1.3), R.uniform(12, 30), R.uniform(1.0, 2.0), R.uniform(-.8, .8))
            for ox in (0, n) if x < 40 else (0, -n) if x > n - 40 else (0,):
                for oy in (0, n) if y < 40 else (0, -n) if y > n - 40 else (0,): items.append(([(a + ox, b_ + oy) for a, b_ in p], c))
    for _ in range(90): x, y = R.random() * (n - 40) + 20, R.random() * (n - 40) + 20; c = R.choice([(240, 240, 235), (240, 240, 235), (246, 214, 70)]); items += [([(x + math.cos(a + i * 1.05) * 5, y + math.sin(a + i * 1.05) * 5) for i in range(6)], c) for a in (0, .5)] + [([(x + math.cos(i * 1.05) * 1.8, y + math.sin(i * 1.05) * 1.8) for i in range(6)], (235, 180, 40))]
    im = np.asarray(strokes(n, items, (44, 62, 24)), float) / 255; save(im, 'grass.jpg', 80)
    items = []   # a tuft seen from the side
    for k in range(3):
        for _ in range(90): x = 256 + R.gauss(0, 78); b = pal[min(5, 1 + k + R.choice([0, 1]))]; c = tuple(int(v * R.uniform(.8, 1.15)) for v in b) + (255,); items.append((blade(x, 512, (x - 256) / 340 + R.uniform(-.35, .35), R.uniform(150, 430) * (1 - abs(x - 256) / 330), R.uniform(3, 6), R.uniform(-.7, .7)), c))
    strokes(512, items).resize((256, 256), 1).save(OUT + 'tuft.png')
def leafpoly(x, y, a, s, kind):
    pts = []
    if kind == 'maple': prof = [(0, 1.), (.22, .42), (.55, .86), (.80, .40), (1.15, .70), (1.7, .34), (2.4, .30), (math.pi, .22)]; ang = [(t, r) for t, r in prof] + [(-t, r) for t, r in prof[::-1][1:]]
    else: q = [(0, 1.), (.17, .62), (.42, .30), (.5, -.1), (.36, -.5), (0, -.85), (-.36, -.5), (-.5, -.1), (-.42, .30), (-.17, .62)]; ang = [(math.atan2(u, v), math.hypot(u, v)) for u, v in q]
    return [(x + math.sin(a + t) * r * s, y - math.cos(a + t) * r * s) for t, r in ang]
def leaves():
    R = random.Random(9)
    for name, kind, cnt, size in (('leaves', 'oval', 520, (13, 23)), ('maple', 'maple', 300, (20, 34))):
        S = 2; n = 512; im = Image.new('RGBA', (n * S, n * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); 
        for _ in range(26): a = R.random() * 6.3; r = R.uniform(120, 215) * S; d.line([(n, n), (n + math.cos(a) * r * .5 + R.uniform(-30, 30), n + math.sin(a) * r * .5), (n + math.cos(a) * r, n + math.sin(a) * r)], fill=(92, 74, 52, 255), width=5)
        for i in range(cnt):
            t = i / cnt; a = R.random() * 6.3; r = math.sqrt(R.random()) * n * .44; x, y = n / 2 + math.cos(a) * r, n / 2 + math.sin(a) * r; v = (.42 + .58 * t) * R.uniform(.84, 1.08) * (1.1 - .3 * y / n); s = R.uniform(*size); q = R.random() * 6.3; p = leafpoly(x * S, y * S, q, s * S, kind); base = np.array(R.choice([(255, 255, 235), (240, 248, 215), (255, 246, 205)])) * v; d.polygon([(px + 3, py + 5) for px, py in p], fill=tuple(int(c * .45) for c in base) + (255,)); d.polygon(p, fill=tuple(int(c) for c in base) + (255,)); half = p[:len(p) // 2 + 1] + [(x * S, y * S)]; d.polygon(half, fill=tuple(int(c * .86) for c in base) + (255,)); d.line([(x * S - math.sin(q) * s * .5, y * S + math.cos(q) * s * .5), p[0]], fill=tuple(int(min(255, c * 1.14)) for c in base) + (255,), width=2)
        im.resize((n, n), 1).save(OUT + name + '.png')
    # a spruce branch from above
    n = 512; S = 2; im = Image.new('RGBA', (n * S, n * S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); items = []
    def twig(x, y, a, l, dep):
        ex, ey = x + math.sin(a) * l, y + math.cos(a) * l; d.line([(x * S, y * S), (ex * S, ey * S)], fill=(96, 78, 58, 255), width=max(2, 7 - dep * 2)); k = int(l / 2.3)
        for i in range(k):
            t = i / k; px, py = x + (ex - x) * t, y + (ey - y) * t
            for s in (-1, 1): items.append((px, py, a + s * R.uniform(.55, 1.0), R.uniform(12, 20) * (1 - .25 * t), t))
        if dep < 2:
            m = 9 if dep == 0 else 4
            for i in range(m):
                t = .06 + .86 * i / m
                for s in (-1, 1): twig(x + (ex - x) * t, y + (ey - y) * t, a + s * R.uniform(.62, .85), l * (.46 if dep == 0 else .36) * (1 - t * .72), dep + 1)
    twig(n / 2, 4, 0, n * .93, 0); R.shuffle(items)
    for i, (x, y, a, l, t) in enumerate(items): v = (.45 + .55 * i / len(items)) * R.uniform(.85, 1.1); c = np.array(R.choice([(214, 236, 214), (190, 222, 200), (232, 244, 222)])) * v; d.line([(x * S, y * S), ((x + math.sin(a) * l) * S, (y + math.cos(a) * l) * S)], fill=tuple(int(q) for q in c) + (255,), width=4)
    im.resize((n, n), 1).save(OUT + 'fir.png')
def wood():
    n = 512; y, x = np.mgrid[:n, :n] / n; w = fbm(n, 2, 5) * .10; g = (y + w) ; grain = map_coordinates(np.random.default_rng(1).random((512, 9)), [np.mod(g * 511, 511), x * 8], order=1, mode='wrap'); fine = map_coordinates(np.random.default_rng(3).random((1024, 24)), [np.mod(g * 1023, 1023), x * 23], order=1, mode='wrap'); ring = .5 + .5 * np.sin((g * 26 + fbm(n, 3, 15) * 7) * 6.28); v = .45 + .22 * grain + .16 * fine + .16 * ring; crack = sm(.90, .97, grain) * .5
    col = h('#8d7a66') * (1 - fbm(n, 4, 22)[..., None] * .5) + h('#8b8a80') * fbm(n, 4, 22)[..., None] * .5; save(col * (v * 1.25 * (1 - crack))[..., None] * 1.15, 'wood.jpg', 78)
    # bark
    b = fbm(n, 4, 50); d0, d1, _ = cells(n, 260, 12); y, x = np.mgrid[:n, :n]; r = map_coordinates(d1 - d0, [np.mod(y * .35, n - 1), np.mod(x + b * 40, n - 1)], order=1, mode='wrap'); v = sm(0, 9, r) * (.6 + .4 * fbm(n, 16, 60)); save(h('#9a8773') * (.28 + .8 * v)[..., None] + h('#7d8a55') * (.18 * sm(.55, .8, fbm(n, 3, 70)))[..., None], 'bark.jpg', 76)
def wall():
    W, H = 2048, 768; im = Image.new('RGB', (W, H), (232, 194, 116)); d = ImageDraw.Draw(im); C = (246, 236, 214); C2 = (208, 192, 160)
    d.rectangle([0, H - 96, W, H], fill=(196, 184, 160))
    for r in range(3):
        for i in range(18): d.rectangle([i * 118 - (59 if r % 2 else 0), H - 96 + r * 32, i * 118 + 114 - (59 if r % 2 else 0), H - 96 + r * 32 + 28], fill=tuple(int(v * random.Random(i * 7 + r).uniform(.88, 1.06)) for v in (196, 184, 160)))
    for x in (0, W - 60):
        for k in range(12): q = 60 if k % 2 else 44; x0 = x if x == 0 else W - q; d.rectangle([x0, k * 56, x0 + q, k * 56 + 50], fill=C)
    for y, t in ((0, 30), (356, 20)): d.rectangle([0, y, W, y + t], fill=C); d.rectangle([0, y + t, W, y + t + 7], fill=(150, 122, 70))
    for i in range(64): d.rectangle([i * 32 + 6, 32, i * 32 + 20, 46], fill=C)
    def win(x, y, w, hh, shut, r):
        d.rectangle([x - 18, y - 16, x + w + 18, y + hh + 14], fill=C); d.rectangle([x - 28, y - 30, x + w + 28, y - 16], fill=C); d.rectangle([x - 26, y - 16, x + w + 26, y - 11], fill=C2); d.rectangle([x - 26, y + hh + 10, x + w + 26, y + hh + 22], fill=C2); d.rectangle([x, y, x + w, y + hh], fill=(38, 50, 62))
        for k in range(hh): t = k / hh; d.line([(x, y + k), (x + w, y + k)], fill=(int(60 + 70 * (1 - t)), int(86 + 70 * (1 - t)), int(110 + 70 * (1 - t))))
        d.polygon([(x, y + hh * .5), (x + w * .6, y), (x + w, y), (x, y + hh * .95)], fill=(158, 186, 206)); d.polygon([(x + 5, y), (x + w * .33, y), (x + w * .16, y + hh), (x + 5, y + hh)], fill=(214, 208, 190)); d.polygon([(x + w - 5, y), (x + w * .67, y), (x + w * .84, y + hh), (x + w - 5, y + hh)], fill=(200, 194, 176))
        for a in ([x, y, x + w, y + hh],): d.rectangle(a, outline=(250, 247, 238), width=8)
        d.rectangle([x + w / 2 - 5, y, x + w / 2 + 5, y + hh], fill=(250, 247, 238)); d.rectangle([x, y + hh * .36 - 4, x + w, y + hh * .36 + 4], fill=(250, 247, 238))
        if shut:
            for s in (x - 64, x + w + 22):
                d.rectangle([s + 3, y - 1, s + 45, y + hh + 7], fill=(150, 118, 62)); d.rectangle([s, y - 6, s + 42, y + hh + 4], fill=(66, 112, 84))
                for k in range(y + 2, y + hh - 4, 8): d.line([(s + 5, k), (s + 37, k)], fill=(44, 82, 60), width=3); d.line([(s + 5, k + 3), (s + 37, k + 3)], fill=(98, 146, 114), width=1)
            d.rectangle([x - 20, y + hh + 2, x + w + 20, y + hh + 18], fill=(120, 72, 44)); R = random.Random(x + y)
            for _ in range(70): fx, fy = x + R.uniform(-22, w + 22), y + hh + R.uniform(-16, 8); c = R.choice([(206, 40, 50), (232, 70, 90), (60, 110, 46), (74, 128, 54), (240, 120, 140)]); d.ellipse([fx - 5, fy - 5, fx + 5, fy + 5], fill=c)
    for i in range(8):
        x = 100 + i * 244; win(x, 88, 104, 196, True, 0)
        if i not in (3, 4): win(x, 432, 104, 176, False, 1)
    cx = W // 2; d.rectangle([cx - 150, 396, cx + 150, H - 10], fill=C); d.pieslice([cx - 112, 420, cx + 112, 644], 180, 360, fill=(74, 48, 30)); d.rectangle([cx - 112, 530, cx + 112, H - 10], fill=(92, 60, 36))
    for s in (-1, 1):
        for k in range(3): x0, x1 = sorted((cx + s * 12, cx + s * 98)); d.rectangle([x0, 548 + k * 66, x1, 600 + k * 66], outline=(56, 34, 20), width=6)
    d.line([(cx, 530), (cx, H)], fill=(40, 24, 14), width=5); [d.line([(cx, 530), (cx + math.cos(a) * 108, 532 - math.sin(a) * 108)], fill=C, width=7) for a in np.linspace(.3, math.pi - .3, 5)]
    a = np.asarray(im, float) / 255; n1 = np.concatenate([fbm(1024, 6, 5), fbm(1024, 6, 6)], 1)[:H]; n2 = np.concatenate([fbm(1024, 60, 15), fbm(1024, 60, 16)], 1)[:H]; yy = np.linspace(0, 1, H)[:, None]; streak = np.concatenate([map_coordinates(fbm(1024, 50, 25), [np.mgrid[:1024, :1024][0] * .04, np.mgrid[:1024, :1024][1]], order=1)] * 2, 1)[:H]; a = a * (.86 + .20 * n1 + .10 * (n2 - .5))[..., None]; a = a * (1 - .28 * sm(.62, .85, streak) * (.3 + .7 * yy))[..., None] * (1 - .25 * sm(.85, 1., yy))[..., None]
    # ivy climbs one corner
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')); d = ImageDraw.Draw(im); R = random.Random(4)
    for i in range(5200): t = R.random() ** 1.4; x = W - R.random() ** 1.7 * 420 * (1 - t * .55); y = H - t * 640 - R.random() * 40; v = .5 + .6 * i / 5200; s = R.uniform(5, 10); c = R.choice([(74, 116, 48), (92, 136, 56), (58, 98, 44), (120, 146, 60)]); d.polygon(leafpoly(x, y, R.random() * 6, s, 'maple'), fill=tuple(int(q * v) for q in c))
    im.resize((1536, 576), 1).save(OUT + 'wall.jpg', quality=82)
    # roof tiles
    n = 512; y, x = np.mgrid[:n, :n]; row = y // 32; u = np.mod(x + (row % 2) * 16, 32) / 32 - .5; v = np.mod(y, 32) / 32; r = np.random.default_rng(1).random((16, 18))[row % 16, (x + (row % 2) * 16) // 32 % 16]; shade = (.62 + .5 * np.sqrt(np.clip(1 - (u * 2) ** 2, 0, 1))) * (.62 + .45 * v) * (1 - .5 * sm(.86, 1., v)); save((h('#b3583a') * (1 - r[..., None] * .5) + h('#8c4a33') * r[..., None] * .5) * shade[..., None] * (.85 + .3 * fbm(n, 5, 9))[..., None], 'roof.jpg', 78)
def clouds():
    # red: thin photographic clouds. green: big drawn cumulus. blue: their shading
    W, H = 1024, 512; f = np.concatenate([fbm(512, 4, 3, 7), fbm(512, 4, 3, 7)], 1); f2 = np.concatenate([fbm(512, 3, 13, 7)] * 2, 1); yy = np.linspace(1, 0, H)[:, None]; real = sm(.50, .86, f * .72 + f2 * .34) * (.4 + .6 * sm(.02, .3, yy)); R = np.random.default_rng(5); y, x = np.mgrid[:H, :W]; m = np.zeros((H, W)); sh = np.zeros((H, W))
    for k in range(9):
        cx, base, sz = (k + R.random() * .6) * W / 9, H * (.90 - .34 * R.random() * (k % 3) / 2), R.uniform(26, 62)
        for i in range(34):
            t = R.random(); px = cx + (R.random() - .5) * sz * 5.2 * (1 - t * .75); py = base - t * sz * 2.1; r = sz * R.uniform(.35, .75) * (1 - .35 * t)
            for ox in (-W, 0, W):
                if px + ox + r < 0 or px + ox - r > W: continue
                d = np.hypot(x - px - ox, y - py); q = (d < r) & (y < base); lit = sm(-.25, .25, ((x - px - ox) * .5 - (y - py)) / r); m[q] = 1; sh[q] = np.maximum(sh[q] * .55, lit[q]); 
    a = np.stack([real, gaussian_filter(m, .8), gaussian_filter(sh, 1.2)], -1); save(a, 'clouds.jpg', 82)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); from concurrent.futures import ProcessPoolExecutor
    jobs = [globals()[k] for k in (sys.argv[1:] or ['asphalt', 'grass', 'leaves', 'wood', 'wall', 'clouds'])]
    with ProcessPoolExecutor(3) as ex: [f.result() for f in [ex.submit(j) for j in jobs]]
    print({f: os.path.getsize(OUT + f) // 1024 for f in sorted(os.listdir(OUT))})
