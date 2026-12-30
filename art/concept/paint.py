"""Frontier concept art: sky, air and finish for each style. python paint.py <blackstrap|blackstrap-fp|dusk> <classic|pixel|ink|gouache> in.exr out.png"""
import sys
import numpy as np, OpenEXR
from PIL import Image
from scipy import ndimage as nd
from kit import fbm, step, lin

L = lambda h: np.array(lin(h)[:3])
mix = lambda a, b, t: a + (b - a) * t
G = lambda a, s: nd.gaussian_filter(a, (s, s, 0) if a.ndim == 3 else s)
lum = lambda a: a @ np.array([.2126, .7152, .0722])
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def film(a): return np.clip(a * (2.51 * a + .03) / (a * (2.43 * a + .59) + .14), 0, 1)
def ramp(t, stops):
    p = [s[0] for s in stops]; c = np.array([L(s[1]) for s in stops]); return np.stack([np.interp(t, p, c[:, i]) for i in range(3)], -1)

def load(path):
    k = {n.split('.', 1)[-1]: c.pixels.astype(np.float32) for q in OpenEXR.File(path, separate_channels=True).parts for n, c in q.channels.items()}
    st = lambda n, q: np.stack([k[f'{n}.{x}'] for x in q], -1); d = lambda *n: next(q for q in n if any(x.startswith(q + '.') for x in k))
    z = k[next(x for x in k if x.startswith(('Depth.', 'Z.')))]; e = d('Emit', 'Emission'); c = d('DiffCol', 'Diffuse Color'); i = k[next(x for x in k if x.startswith(('IndexOB', 'Object Index')))]; A = np.clip(k['Combined.A'], 0, 1)[..., None]
    return dict(rgb=st('Combined', 'RGB') / np.maximum(A, .02), a=A, z=np.minimum(z, 1500), n=st('Normal', 'XYZ'), col=st(c, 'RGB'), emit=st(e, 'RGB'), id=i)

def disc(X, Y, x, y, r, soft): return 1 - step(r - soft, r + soft, np.hypot(X - x, Y - y))

# Where the sun and planet sit: x and y as fractions of the picture's height, y down.
PLACE = {'blackstrap': dict(sun=(.62, .30, .045), hz=.62), 'dusk': dict(sun=(1.02, .43, .2), planet=(.55, .19, .1), hz=.6)}
AIR = {
    ('blackstrap', 'classic'): dict(sky=[(0, '#6f8a86'), (.35, '#c9a765'), (.75, '#ffd98f'), (1, '#ffe9b5')], fog='#dba765', dist=230, sun='#fff3cf'),
    ('blackstrap', 'ink'): dict(sky=[(0, '#f2a72e'), (.3, '#f7bd45'), (.6, '#fbd36b'), (1, '#fde9a9')], fog='#f6c878', dist=260, sun='#fff8dc'),
    ('blackstrap', 'gouache'): dict(sky=[(0, '#141d52'), (.4, '#34408c'), (.72, '#a5628e'), (1, '#f09a6e')], fog='#6a5a9c', dist=260, sun='#fbeecb'),
    ('dusk', 'classic'): dict(sky=[(0, '#3b2742'), (.4, '#8a4456'), (.75, '#e08a62'), (1, '#ffc48a')], fog='#cc7a68', dist=170, sun='#ffd9a4', planet='#7d5668'),
    ('dusk', 'ink'): dict(sky=[(0, '#2fb7bd'), (.35, '#7fd6cf'), (.7, '#ffd9c2'), (1, '#ffb9a6')], fog='#ffc4b4', dist=230, sun='#ff6b5e', planet='#fff1df'),
    ('dusk', 'gouache'): dict(sky=[(0, '#231456'), (.4, '#6a2a86'), (.72, '#e0527c'), (1, '#ffa06c')], fog='#a0488c', dist=150, sun='#ffcf73', planet='#4c3a9c'),
}

def sky(game, st, X, Y):
    q, p = AIR[game, st], PLACE[game]; t = np.clip(Y / p['hz'], 0, 1); x, y, r = p['sun']; flat = st == 'ink'
    if st == 'gouache' and game == 'blackstrap': x, y, r = 1.2, .13, .04
    c = ramp((np.floor(t * 7 + .5 * fbm(X * 2 + 3, Y * 2 + 3, 3)) / 7 if flat else t), q['sky']); s = L(q['sun']); d = np.hypot(X - x, Y - y)[..., None]
    if st == 'gouache': stars = (fbm(X * 90 + 9, Y * 90 + 9, 1) > .488) * (t < .6); c = c + stars[..., None] * .5 * (1 - t[..., None])
    if not flat: c = c + s * (.5 * np.exp(-d * 3.2) + .5 * np.exp(-d * 9)) * (.45 if st == 'gouache' and game == 'blackstrap' else 1)
    if 'planet' in p:
        a, b, k = p['planet']; m = disc(X, Y, a, b, k, .0012)[..., None]; e = np.hypot(X - a - k * .55, Y - b - k * .35) / k; body = L(q['planet']) * ((.55 + .45 * (e < 1.05)) if flat else np.clip(1.5 - e * .75, .28, 2))[..., None] * (1 + .25 * np.sin((Y - b + (X - a) * .25) * 170 + 3 * fbm(X * 6, Y * 20, 3)))[..., None]; c = mix(c, body, m)
        u, v = (X - a) * .94 - (Y - b) * .34, (X - a) * .34 + (Y - b) * .94; o = np.hypot(u, v / .2) / k; ring = ((o > 1.35) & (o < 2.1) & ~((o > 1.72) & (o < 1.78)) & ~((np.hypot(X - a, Y - b) < k) & (v < 0)))[..., None]; c = mix(c, L(q['planet']) * 1.5 + .06, ring * .75)
    m = disc(X, Y, x, y, r, .0015 if st != 'classic' else .006)[..., None]; body = s * (1 if st != 'classic' else 1.6)
    if game == 'dusk': body = body * (1 - .3 * np.clip((Y - y) / r, -1, 1) ** 1)[..., None] if not flat else np.where((((Y - y) / r * 7 + .35 * np.sin(X * 30)) % 1 < .22)[..., None] & ((Y - y) > 0)[..., None], L('#ffb39c'), body)
    c = mix(c, body, m); w = fbm(X * 2.1 + 7, (Y - .1) * 9 + 5, 6); w2 = fbm(X * 1.3 + 27, Y * 5 + 15, 5)
    if flat: cl = ((w > .6) & (Y < .52)); li = cl & ~nd.binary_erosion(cl, iterations=max(1, X.shape[0] // 700)); c = np.where(cl[..., None], L('#fff4dc'), c); c = np.where(li[..., None], L('#2a1622'), c)
    else: k = (step(.5, .72, w) * .6 + step(.52, .75, w2) * .35)[..., None] * step(0, .12, Y)[..., None]; c = mix(c, (mix(L(q['sky'][3][1]), s, .4) * (1.05 if st == 'classic' else .9)), k * (.7 if st == 'classic' else .55))
    return c, (x, y)

def shafts(b, x, y, n=36, r=.55):
    h, w = b.shape; X, Y = np.meshgrid(np.arange(w), np.arange(h)); o = np.zeros_like(b)
    for i in range(n): k = 1 - r * i / n; o += nd.map_coordinates(b, [(Y - y) * k + y, (X - x) * k + x], order=1, mode='nearest') * (1 - i / n)
    return o / (n * .5)

def classic(p, game, X, Y):
    """A 2004 console game, remastered: warm haze, too much bloom, worn edges, sharpened."""
    q = AIR[game, 'classic']; h = X.shape[0]; s, (sx, sy) = sky(game, 'classic', X, Y); z = p['z'][..., None]; low = np.exp(-((Y - .62) / .3) ** 2)[..., None]
    f = (1 - np.exp(-np.maximum(z - 9, 0) / q['dist'])) * (.75 + .25 * low); c = mix(p['rgb'] * 1.05, L(q['fog']) * (1 + .55 * np.exp(-np.hypot(X - sx, Y - sy) * 2.2))[..., None], np.clip(f, 0, .93)); c = c * p['a'] + s * (1 - p['a'])
    br = np.clip(lum(c) - .72, 0, 1.6) * np.where(p['a'][..., 0] > .5, 1, .55); g = np.clip(c - .62, 0, 3) * np.where(p['a'] > .5, 1, .3); c = c + G(g, h / 220) * .5 + G(g, h / 70) * .5 + G(g, h / 22) * .4; c = c + shafts(G(br * (p['a'][..., 0] < .5), 1.5), sx * h, sy * h)[..., None] * L(q['sun']) * .38
    c = film(c * .82); c = srgb(c); g = lum(c)[..., None]; c = mix(g, c, .84); c = c * np.array([1.03, 1.0, .9]) + np.array([.012, .022, .012]) * (1 - g); c = mix(c, c * c * (3 - 2 * c), .38); c = c + (c - G(c, h / 700)) * .7
    v = np.hypot((X / X.max() - .5) * 1.1, Y - .5); c = c * (1 - .55 * step(.35, .85, v))[..., None]; return c + np.random.default_rng(1).normal(0, .013, X.shape)[..., None]

def ink(p, game, X, Y):
    """Inked adventure comic: flat colour, one shadow, hatching and a line that thickens up close."""
    q = AIR[game, 'ink']; h = X.shape[0]; u = h / 1080; s, _ = sky(game, 'ink', X, Y); a = p['a'][..., 0] > .5; col = p['col']; t = lum(np.maximum(p['rgb'] - p['emit'], 0)) / np.maximum(lum(col), .01); t = G(t, .8 * u); z = p['z']; far = 1 - np.exp(-np.maximum(z - 20, 0) / q['dist'])
    lit, mid = step(.62, .68, t), step(.34, .38, t); sh = L('#3c2350' if game == 'blackstrap' else '#3a2a78'); g = lum(col)[..., None]; C = np.clip(mix(g, col, 1.25), 0, 1) * 1.3 + .015
    r = np.maximum(p['rgb'] - p['emit'], 0) / np.maximum(col, .02); r = G(r / np.maximum(lum(r)[..., None], .02), 2 * u); C = C * np.clip(mix(1, r, .75), .25, 1.9)
    dk = mix(C * .5, sh * (g * 1.6 + .16), .55); c = mix(dk, C, lit[..., None]); w = np.sin((X * .72 + Y * .7) * h / u * .62 + 1.2 * fbm(X * 14, Y * 14, 2)); hat = (w > .35) * (1 - lit) * (1 - mid) * (z < 60); c = mix(c, c * .28, hat[..., None]); w = np.sin((X * .72 - Y * .7) * h / u * .5 + 1.2 * fbm(X * 12, Y * 12, 2)); half = (w > .72) * step(.9, .72, t) * lit * (z < 45); c = mix(c, c * .45, half[..., None])
    em = lum(p['emit']) > .4; e = p['emit'] / np.maximum(p['emit'].max(-1, keepdims=True), .01); c = np.where(em[..., None], mix(e, 1, .25), c); c = mix(c, L(q['fog']), (far * .85)[..., None]); c = np.where(a[..., None], c, s)
    def edge(f, th): e = sum(np.abs(f - np.roll(f, k, ax)) > th for k, ax in ((1, 0), (1, 1), (-1, 0), (-1, 1))); e[[0, -1]] = 0; e[:, [0, -1]] = 0; return e
    zz = np.where(a, z, 3000); o = (edge(p['id'], .5) > 0) | (edge(np.log(zz), .07) > 0); n = p['n']; cr = sum((n * np.roll(n, 1, k)).sum(-1) < .62 for k in (0, 1)) > 0; gr = nd.binary_dilation(p['id'] == 9999, iterations=2); cr[[0, -1]] = False; cr[:, [0, -1]] = False; cr &= a & (z < 34) & ~gr; near = zz < 14; wide = nd.binary_dilation(o & (edge(np.log(zz), .16) > 0), iterations=max(1, round(1.6 * u))) & (nd.minimum_filter(zz, 7) < 26) & ~gr; big = nd.binary_dilation(o & (edge(np.log(zz), .3) > 0), iterations=max(2, round(3 * u))) & (nd.minimum_filter(zz, 9) < 11) & ~gr
    li = np.maximum(G((o & a).astype(float), .55 * u) * np.where(gr, .55, 1.5), G((wide | big).astype(float), .5 * u)); li = np.maximum(li, G(cr.astype(float), .5 * u) * .9); li = np.clip(li, 0, 1) * (1 - .8 * np.clip(far * 1.15, 0, 1)) * (1 - em * .5); c = mix(c, L('#1f0f1c'), li[..., None])
    c = srgb(c); pa = fbm(X * 260, Y * 260, 2) - .4; return c * (1 + .06 * pa[..., None]) * np.array([1, .99, .965])

def kuwahara(c, r):
    m = []; v = []; k = 2 * r + 1
    for i in range(8):
        a = i * np.pi / 4; o = (round(np.sin(a) * r * .9), round(np.cos(a) * r * .9)); f = lambda x: nd.shift(x, o + ((0,) if x.ndim == 3 else ()), order=0, mode='nearest'); b = nd.gaussian_filter(c, (r * .5, r * .5, 0)); b2 = nd.gaussian_filter(c * c, (r * .5, r * .5, 0)); m.append(f(b)); v.append(f(np.maximum(b2 - b * b, 0).sum(-1)))
    w = 1 / (1e-5 + np.array(v)) ** 4; w /= w.sum(0); return (np.array(m) * w[..., None]).sum(0)

def gouache(p, game, X, Y):
    """Painted by hand: soft planes, broken edges, brush marks and an unpainted border."""
    q = AIR[game, 'gouache']; h = X.shape[0]; u = h / 1080; s, (sx, sy) = sky(game, 'gouache', X, Y); z = p['z'][..., None]; f = 1 - np.exp(-np.maximum(z - 8, 0) / q['dist']); hz = PLACE[game]['hz']; p['rgb'] = np.minimum(p['rgb'], 2.2)
    fog = mix(L(q['fog']), L(q['sky'][3][1]), (np.exp(-((Y - hz) / .16) ** 2) * .45)[..., None]); c = mix(p['rgb'] * 1.25, fog, np.clip(f, 0, .9)); c = c * p['a'] + s * (1 - p['a']); g = np.clip(c - .7, 0, 2.5) * np.where(p['a'] > .5, 1, .12); c = c + G(g, 26 * u) * .8 + G(g, 70 * u) * .7
    c = srgb(film(c * .95)); e = lum(c)[..., None]; c = mix(e, c, 1.18); j = 5 * u; c = np.stack([nd.map_coordinates(c[..., i], [Y * h + j * (fbm(X * 34, Y * 34, 2) - .37), X * h + j * (fbm(X * 34 + 50, Y * 34, 2) - .37)], order=1, mode='nearest') for i in range(3)], -1)
    fine, mid, big = (kuwahara(c, max(2, round(r * u))) for r in (3, 6, 13)); focus = np.exp(-((X - (.9 if game == 'blackstrap' else .85)) / .55) ** 2 - ((Y - .62) / .3) ** 2); d = p['z'] * (p['a'][..., 0] > .5) + 400 * (p['a'][..., 0] <= .5); k = np.clip(step(14, 160, d) * .9 + (1 - focus) * .35, 0, 1)[..., None]; c = mix(mix(fine, mid, np.clip(k * 2, 0, 1)), big, np.clip(k * 2 - 1, 0, 1))
    # brush marks: noise dragged along the direction each plane runs
    e = G(lum(c), 4 * u); gx, gy = nd.sobel(e, 1), nd.sobel(e, 0); J = [G(v, 34 * u) for v in (gx * gx, gy * gy, gx * gy)]; an = .5 * np.arctan2(2 * J[2], J[0] - J[1]) + np.pi / 2; an = an + .15 * (fbm(X * 5, Y * 5, 2) - .37); rn = G(np.random.default_rng(3).normal(0, 1, X.shape), 1.3 * u); A, B = np.meshgrid(np.arange(X.shape[1]), np.arange(h)); br = sum(nd.map_coordinates(rn, [B + np.sin(an) * i * 2.2 * u, A + np.cos(an) * i * 2.2 * u], order=1, mode='nearest') for i in range(-9, 10)); br /= br.std(); c = c * (1 + .017 * br[..., None]) + .004 * br[..., None]; gy = np.roll(br, 1, 0) - np.roll(br, -1, 0); c = c + .006 * (gy / gy.std())[..., None]
    ed = np.minimum(np.minimum(X, X.max() - X), np.minimum(Y, 1 - Y)); m = step(.0, .006, ed - .03 - .02 * (fbm(X * 10, Y * 10, 3) - .4) - .006 * (fbm(X * 90, Y * 14, 2) - .4)); pa = np.array([.955, .925, .865]) * (1 + .05 * (fbm(X * 200, Y * 200, 3) - .43))[..., None]; return mix(pa, c, m[..., None])

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
CAM = {'blackstrap': ((-.3, -13.6, 1.75), (1.35, 10, 4.6), 27), 'blackstrap-fp': ((-.1, -4.6, 1.78), (.6, 10, 3.0), 23)}   # as in scenes.py
def texels(p, shot, X, Y):
    """Blocky surface grain fixed to the world, so close surfaces show their pixels."""
    c, t, lens = CAM[shot]; c, t = np.array(c), np.array(t); f = t - c; f = f / np.linalg.norm(f); r = np.cross(f, [0, 0, 1]); r /= np.linalg.norm(r); u = np.cross(r, f); k = 36 / lens * 9 / 16; z = p['z'][..., None]; asp = X.shape[1] / X.shape[0]
    W = c + z * (f + (X - asp / 2)[..., None] * k * r + (.5 - Y)[..., None] * k * u); n = np.abs(p['n']); o = np.zeros_like(p['z']); hand = p['z'] < 1.4; h1 = lambda a, b: np.modf(np.abs(np.sin(a * 12.9898 + b * 78.233) * 43758.5453))[0]
    ax = n.argmax(-1); a = np.where(ax == 0, W[..., 1], W[..., 0]); b = np.where(ax == 2, W[..., 1], W[..., 2])
    for s, amp in ((14, .5), (7, .6), (2.2, .4)): q = np.where(hand, s * 9, s); px = p['z'] * k / X.shape[0]; o += amp * (h1(np.floor(a * q), np.floor(b * q)) - .5) * step(1.6, .5, px * q)
    return o * (p['a'][..., 0] > .5) * (lum(p['emit']) < .3)

def pixel(p, game, X, Y, up=3, colours=72):
    """Big pixels, modern light: the world is drawn small in few colours, then glow is laid over it at full size.
    Render it small (640 wide); it comes out `up` times larger."""
    q = AIR[game, 'classic']; h, w = X.shape; s, (sx, sy) = sky(game, 'classic', X, Y); z = p['z']; a = p['a'] > .5; f = 1 - np.exp(-np.maximum(z - 10, 0) / (q['dist'] * 1.15)); c = np.where(a, mix(p['rgb'] * 1.05, L(q['fog']) * (1 + .5 * np.exp(-np.hypot(X - sx, Y - sy) * 2.2))[..., None], np.clip(f, 0, .9)[..., None]), s)
    c = srgb(film(c * .86)); g = lum(c)[..., None]; c = np.clip(mix(g, c, .94), 0, 1); c = mix(c, c * c * (3 - 2 * c), .5); c = np.clip(c + (c - G(c, 1)) * .8 * a, 0, 1)
    c = np.clip(c * (1 + .52 * texels(p, p['shot'], X, Y))[..., None], 0, 1)
    zz = np.log(np.where(a[..., 0], z, 3000)); ed = np.zeros_like(z); hi = np.zeros_like(z)
    for ax in (0, 1):
        for k in (1, -1): ed = np.maximum(ed, (np.roll(zz, k, ax) - zz > .09) * (z < 45)); 
    hi = (np.roll(zz, 1, 0) - zz > .09) & (z < 45); c = c * (1 - .5 * ed * ~hi)[..., None]; c = np.clip(c * (1 + .35 * hi)[..., None], 0, 1)
    c = np.clip(c + np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w, None] * .034, 0, 1); im = Image.fromarray((c * 255).astype(np.uint8)).quantize(colours, Image.Quantize.MAXCOVERAGE if False else Image.Quantize.MEDIANCUT, kmeans=4, dither=Image.Dither.NONE).convert('RGB').resize((w * up, h * up), Image.NEAREST)
    c = np.asarray(im) / 255.; U = lambda v: np.stack([nd.zoom(v[..., i], up, order=1) for i in range(3)], -1); H = h * up; e = np.minimum(p['emit'], 3) * (1 - np.clip(f, 0, .8))[..., None]; r = np.where(a, 0, np.clip(s - .75, 0, 1.2)); gl = U(G(e, h / 160)) * .22 + U(G(e, h / 40)) * .34 + U(G(e, h / 13)) * .3 + U(G(r, h / 12)) * .28; c = 1 - (1 - c) * (1 - np.clip(srgb(film(gl)) * .62, 0, 1))
    A, B = np.meshgrid(np.linspace(-.55, .55, w * up), np.linspace(-.5, .5, H)); return c * (1 - .5 * step(.38, .85, np.hypot(A, B)))[..., None] * np.array([1, .99, .95])

if __name__ == '__main__':
    game, st, src, out = sys.argv[1:5]; shot = game; game = game.split('-')[0]; p = load(src); p['shot'] = shot; h, w = p['z'].shape; X, Y = np.meshgrid(np.arange(w) / h, np.arange(h) / h)
    Image.fromarray((np.clip({'classic': classic, 'ink': ink, 'gouache': gouache, 'pixel': pixel}[st](p, game, X, Y), 0, 1) * 255 + .5).astype(np.uint8)).save(out)
