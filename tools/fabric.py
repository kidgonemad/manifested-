"""Draws the tiling fabric maps used by index.html.

    python3 tools/fabric.py [name ...]      (needs numpy, scipy, opencv-python-headless)

One tile is about 58 mm of real cloth. For each fabric this writes grey images:
  h_<name>.webp  2048 px  relief: knit loops, plied yarn and loose fibres (0.03 mm per pixel)
                          h_<name>_1k.webp is the same thing at 1024 px, for phones
  a_<name>.webp  1024 px  colour variation, multiplied over the baked light (mid grey = no change)
"""
import sys, os
import numpy as np, cv2
from scipy.ndimage import gaussian_filter, map_coordinates
from concurrent.futures import ProcessPoolExecutor

N = 2048
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
Y, X = np.mgrid[0:N, 0:N].astype(np.float32) / N
TAU = 2 * np.pi


def noise(rng, sx, sy=None, n=N):
    """Tiling gaussian noise, unit variance. sx, sy are blur sizes in pixels at 2048."""
    f = gaussian_filter(rng.standard_normal((n, n)).astype(np.float32), (sy or sx, sx), mode='wrap')
    return (f - f.mean()) / f.std()


def warp(rng, amt, size):
    """Slow wander so rows and columns are never ruler straight. amt in tiles."""
    return X + amt * noise(rng, size), Y + amt * noise(rng, size)


def strands(a, b, ply=3, turns=1.0):
    """Relief of twisted plies on a yarn. a runs along the yarn, b across it (-1..1)."""
    return .5 + .5 * np.cos(TAU * (a * turns + np.arcsin(np.clip(b, -1, 1)) / np.pi * ply * .5))


def knit(u, v, lean=.42, fat=.30, ply=.16):
    """Jersey face: columns of V shaped loops. u counts wales, v counts courses."""
    h = np.zeros_like(u); along = np.zeros_like(u)
    fu = u - np.floor(u)
    for s in (-1, 1):
        for k in (-1, 0, 1):
            fv = v - np.floor(v) + k - .5
            x = (fu - .5) * s - .25            # distance from this leg's middle
            c, d = np.cos(lean), np.sin(lean)
            a = (fv * c + x * d) / .86         # along the leg, longer than a course so loops overlap
            b = (x * c - fv * d) / fat
            q = a * a * .92 + b * b
            z = np.sqrt(np.clip(1 - q, 0, 1)) * (.80 + .20 * a)
            z *= 1 - ply + ply * strands(a * 1.7, b)
            m = z > h
            h = np.where(m, z, h); along = np.where(m, a, along)
    return h


def fibres(rng, count, length, curl=.5, angle=None, spread=np.pi, thick=1, n=N):
    """Loose fibres as thin wandering lines, wrapped at the tile edge."""
    img = np.zeros((n, n), np.float32); layer = np.zeros((n, n), np.uint8)
    for batch in range(12):
        layer[:] = 0; lines = []
        for _ in range(count // 12):
            L = rng.gamma(4, length / 4); k = max(5, int(L / 9)); st = L / k
            t = (rng.uniform(0, TAU) if angle is None else angle + rng.normal(0, spread))
            turn = np.cumsum(rng.normal(0, curl * .22, k)) + rng.normal(0, curl * .10) * np.arange(k)
            p = rng.uniform(0, n, 2) + np.cumsum(np.c_[np.cos(t + turn), np.sin(t + turn)] * st, 0)
            for ox in ([0] + ([n] if p[:, 0].min() < 0 else []) + ([-n] if p[:, 0].max() >= n else [])):
                for oy in ([0] + ([n] if p[:, 1].min() < 0 else []) + ([-n] if p[:, 1].max() >= n else [])):
                    lines.append(np.round((p + [ox, oy]) * 16).astype(np.int32).reshape(-1, 1, 2))
        cv2.polylines(layer, lines, False, 255, thick, cv2.LINE_AA, 4)
        img = np.maximum(img * .93, layer / 255. * rng.uniform(.6, 1))
    return img


def norm(h, lo=.2, hi=99.8):
    a, b = np.percentile(h, [lo, hi]); return np.clip((h - a) / (b - a), 0, 1)


def fleece(rng, colour=None):
    """Washed fleece face: fine jersey, felted over with short fibres and a few pills."""
    wx, wy = warp(rng, .0011, 46)
    k = knit(wx * 72, wy * 84)
    worn = norm(noise(rng, 60) + .6 * noise(rng, 18))                       # where the nap has rubbed flat
    haze = fibres(rng, 26000, 62, .8) ; long = fibres(rng, 3800, 150, .55)
    h = k * (.62 + .30 * worn) + (.34 - .14 * worn) * haze + .20 * long + .05 * noise(rng, 1.1) + .05 * noise(rng, 7)
    pills = np.zeros_like(h)
    for _ in range(26):
        x, y, r = rng.uniform(0, N), rng.uniform(0, N), rng.uniform(7, 17)
        dx = (X * N - x + N / 2) % N - N / 2; dy = (Y * N - y + N / 2) % N - N / 2
        pills = np.maximum(pills, np.clip(1 - np.hypot(dx, dy * rng.uniform(.8, 1.3)) / r, 0, 1) ** .6)
    h += .30 * pills * (.5 + .5 * haze)
    return h, k, haze, long, worn


def make(name):
    rng = np.random.default_rng(abs(hash_(name)))
    if name in ('fleece_black', 'fleece_grey'):
        rng = np.random.default_rng(11); h, k, haze, long, worn = fleece(rng); h = norm(h)
        if name == 'fleece_black':      # pigment wash: colour lost on the high loops, kept in the valleys
            a = .5 + .17 * (h - .5) + .035 * noise(rng, 10, 5) + .028 * noise(rng, 34) + .05 * (haze - .3) + .035 * (worn - .5) + .09 * long
        else:                           # heather: dark and pale fibres spun into one yarn, streaked along the rows
            dark = fibres(rng, 15000, 120, .28, 0, .22) ; pale = fibres(rng, 11000, 110, .28, 0, .22); ink = fibres(rng, 3600, 95, .35, 0, .3)
            a = .53 + .12 * (h - .5) - .20 * dark + .16 * pale - .26 * ink + .055 * noise(rng, 22, 4) + .035 * noise(rng, 7, 2.2) + .05 * (haze - .3)
    elif name == 'rib':                 # 2x2 rib: two knit columns up, a deep furrow, repeat
        wx, wy = warp(rng, .0016, 70); R = 28; f = (wx * R) % 1
        up = np.clip(1.04 * np.cos((f - .5) * np.pi * 1.06), 0, 1) ** .80
        k = knit((f - .13) / .37, wy * 78)*(f > .13)*(f < .87)
        h = norm(.66 * up + .34 * k * up + .10 * fibres(rng, 9000, 60, .7) + .07 * fibres(rng, 1800, 130, .5) + .02 * noise(rng, 1.2))
        a = .44 + .13 * h + .03 * noise(rng, 14, 30) + .02 * noise(rng, 3)
    elif name == 'welt':                # pocket welts: chunky ribs lying across, four columns each
        wx, wy = warp(rng, .0018, 80); R = 14; f = (wy * R) % 1
        up = np.clip(1.04 * np.cos((f - .5) * np.pi * 1.05), 0, 1) ** .72
        k = knit((f - .10) / .20, wx * 74)*(f > .10)*(f < .90)
        h = norm(.70 * up + .30 * k * up + .09 * fibres(rng, 9000, 60, .7) + .06 * fibres(rng, 1800, 130, .5) + .02 * noise(rng, 1.2))
        a = .43 + .14 * h + .03 * noise(rng, 30, 14) + .02 * noise(rng, 3)
    elif name == 'waffle':              # thermal: puffed knit squares held down by a grid of tight yarns
        wx, wy = warp(rng, .0024, 90); R = 11; f, g = (wx * R) % 1 - .5, (wy * R) % 1 - .5
        puff = np.clip(1 - (np.abs(f) / .43) ** 2.5, 0, 1) ** .7 * np.clip(1 - (np.abs(g) / .43) ** 2.5, 0, 1) ** .7
        k = knit(wx * R * 7, wy * R * 8)
        gx = np.sqrt(np.clip(1 - (f - np.sign(f) * .5) ** 2 / .0052, 0, 1)); gy = np.sqrt(np.clip(1 - (g - np.sign(g) * .5) ** 2 / .0052, 0, 1))
        cord = np.maximum(gx * (.72 + .28 * strands(wy * R * 5, (f - np.sign(f) * .5) / .065)), gy * (.72 + .28 * strands(wx * R * 5, (g - np.sign(g) * .5) / .065)))
        h = norm(.70 * puff + .24 * k * (.35 + .65 * puff) + .34 * cord * (1 - puff) + .08 * fibres(rng, 10000, 58, .8) + .06 * fibres(rng, 1500, 140, .5) + .02 * noise(rng, 1.2))
        a = .36 + .24 * gaussian_filter(h, 2, mode='wrap') + .05 * h + .025 * noise(rng, 9)
    elif name == 'tape':                # drawcord: flat herringbone braid, three yarns to a leg
        wx, wy = warp(rng, .0007, 60); R = 14; f = (wx * R) % 1; c = np.floor(wx * R).astype(int) % 2
        s = np.where(c == 0, f, 1 - f); q = (wy * 28 * 3 + s * 3.0); j = q - np.floor(q) - .5
        body = np.sqrt(np.clip(1 - (j / .5) ** 2, 0, 1)); edge = np.clip(1 - (np.abs(f - .5) / .5) ** 7, 0, 1)
        h = norm(body * (.72 + .28 * strands(s * 5 , j / .5)) * (.45 + .55 * edge) * (.88 + .12 * np.cos(TAU * q / 3)) + .10 * fibres(rng, 7000, 50, .6) + .03 * noise(rng, 1.1))
        a = .42 + .16 * h + .02 * noise(rng, 8)
    elif name == 'twill':               # binding round the rips: steep diagonal yarns over and under
        wx, wy = warp(rng, .0010, 60); R = 22; q = wx * R + wy * R; j = q - np.floor(q) - .5
        t = (wy - wx) * R * 1.0 + np.floor(q) * .5; seg = t - np.floor(t) - .5
        body = np.sqrt(np.clip(1 - (j / .47) ** 2, 0, 1)) * np.clip(1 - (np.abs(seg) / .5) ** 5, 0, 1) ** .4
        h = norm(body * (.74 + .26 * strands(seg * 2.4, j / .47)) + .13 * fibres(rng, 9000, 70, .7) + .04 * noise(rng, 1.2))
        a = .43 + .14 * h + .03 * noise(rng, 12)
    if name != 'fleece_grey':           # both washes share one fleece relief
        k = name.split('_')[0]; g = np.uint8(h * 255 + .5)
        cv2.imwrite(f'{OUT}/h_{k}.webp', g, [cv2.IMWRITE_WEBP_QUALITY, 74])
        cv2.imwrite(f'{OUT}/h_{k}_1k.webp', cv2.resize(g, (1024, 1024), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 76])
    a = cv2.resize(np.clip(a, 0, 1).astype(np.float32), (1024, 1024), interpolation=cv2.INTER_AREA)
    a *= .5 / a.mean(); cv2.imwrite(f'{OUT}/a_{name}.webp', np.uint8(np.clip(a, 0, 1) * 255 + .5), [cv2.IMWRITE_WEBP_QUALITY, 80])
    return name


def hash_(s):
    return sum(ord(c) * 31 ** i for i, c in enumerate(s)) % (2 ** 31)


if __name__ == '__main__':
    names = sys.argv[1:] or ['fleece_black', 'fleece_grey', 'rib', 'welt', 'waffle', 'tape', 'twill']
    with ProcessPoolExecutor(4) as ex:
        for n in ex.map(make, names): print('drew', n)
