"""Frontier concept art: the two scenes. python scenes.py <blackstrap|blackstrap-fp|dusk> <classic|pixel|ink|gouache> out.exr [width] [samples]"""
import sys
import kit
from kit import *

def tufts(pts, m, h=.5, blades=9):
    v, f = [], []
    for x, y, z, s in pts:
        for i in range(blades):
            a = R.uniform(0, 6.28); l = R.uniform(.2, .6) * h * s; H = h * s * R.uniform(.6, 1.1); c, q = math.cos(a), math.sin(a); w = .018 * s + .004; n = len(v)
            v += [(x + c * .05 - q * w, y + q * .05 + c * w, z), (x + c * .05 + q * w, y + q * .05 - c * w, z), (x + c * l * .4 + q * w * .7, y + q * l * .4 - c * w * .7, z + H * .65), (x + c * l * .4 - q * w * .7, y + q * l * .4 + c * w * .7, z + H * .65), (x + c * l, y + q * l, z + H)]
            f += [[n, n + 1, n + 2, n + 3], [n + 3, n + 2, n + 4]]
    o = mesh(v, f, m); o.pass_index = 9999; return o   # grass is inked with the finest line

def terrain(h, m):
    y = np.concatenate([np.linspace(-20, 10, 230), np.linspace(10.2, 60, 170), np.linspace(61, 420, 130)]); x = np.linspace(-1, 1, 330); X, Y = np.meshgrid(x, y); X = X * (16 + (Y + 20) * 1.1); return sheet(np.stack([X, Y, h(X, Y)], -1), m)

def person(m, hat=True):
    """Seen from behind, facing +y, feet at the origin, 1.85 m tall."""
    coat, dark, trim, skin = m
    for s in (-1, 1): tube([(s * .13, .02, .02), (s * .13, .01, .5), (s * .1, 0, .95)], [.085, .09, .11], dark); loft([(s * .13, .06, 0, .075, .16), (s * .13, .06, .07, .075, .16), (s * .13, .0, .16, .08, .09), (s * .13, 0, .42, .1, .1)], dark)
    loft([(0, -.05, .22, .39, .27), (0, -.04, .5, .33, .23), (0, -.02, .82, .26, .18), (0, 0, 1.06, .215, .15), (0, 0, 1.25, .245, .16), (0, -.01, 1.42, .25, .155), (0, 0, 1.52, .17, .12), (0, .01, 1.58, .08, .08)], coat, fold=.13)
    loft([(0, 0, 1.0, .235, .172), (0, 0, 1.07, .235, .172)], trim); tube([(-.21, -.1, 1.02), (-.05, -.185, 1.2), (.12, -.15, 1.42), (.18, .02, 1.54)], .028, trim, squash=.5)
    if hat:
        loft([(0, .02, 1.46, .13, .12), (0, .02, 1.6, .115, .115)], trim); ball((0, .03, 1.7), .115, skin); q = np.linspace(0, 2 * pi, 60, endpoint=False); P = []
        for r, z in ((.125, .1), (.13, 0), (.2, -.012), (.27, -.005), (.29, .01), (.285, .018), (.2, .008), (.135, .02), (.13, .1), (.122, .17), (.09, .2), (.03, .175), (.001, .17)): P.append(np.stack([r * np.cos(q) * (1.0 if r > .14 else .92), .03 + r * np.sin(q) * 1.12, 1.76 + z + (np.abs(np.cos(q)) ** 2.5) * (.075 if r > .19 else 0)], -1))
        sheet(np.array(P), dark, True, True); loft([(0, .03, 1.768, .128, .152), (0, .03, 1.805, .126, .15)], trim)

def rifle(a, b, wood, steel):
    a, b = Vector(a), Vector(b); d = (b - a); tube([a, a + d * .16, a + d * .24], [.05, .035, .028], wood, squash=.8); tube([a + d * .22, a + d * .4], .036, steel); tube([a + d * .38, a + d * .7], .028, wood); tube([a + d * .4, b], .014, steel); tube([a + d * .4 + Vector((0, 0, -.03)), a + d * .85 + Vector((0, 0, -.03))], .011, steel)

def crawler(m, claws, reach=0):
    """The Pale: long, blind, four-limbed. Faces +y."""
    b = [tube([(0, -.85, .62), (0, -.5, .82), (0, -.05, .98), (0, .4, 1.0), (0, .7, .92), (0, .95, .86)], [.13, .2, .19, .29, .2, .1], m, seg=20), ball((0, 1.12, .84), .19, m, (.86, 1.35, .95)), ball((0, 1.3, .74), .12, m, (.9, 1.1, .6))]
    for i in range(9): b.append(ball((0, -.75 + i * .17, .8 + .3 * math.sin((i + 1) / 9 * 2.6)), .055, m, (.7, 1, 1.2), 2))
    for s in (-1, 1):
        b += [tube([(s * .2, .5, .95), (s * .52, .55, 1.2), (s * .72, .85 + reach, .62), (s * .66, 1.15 + reach, .06)], [.13, .085, .065, .04], m, seg=12), tube([(s * .14, -.65, .7), (s * .5, -.42, 1.0), (s * .62, -.85, .5), (s * .55, -.7, .05)], [.14, .1, .06, .045], m, seg=12)]
        for k in range(4): b.append(tube([(s * .66, 1.12 + reach, .06), (s * (.56 + k * .09), 1.32 + reach, .07), (s * (.54 + k * .1), 1.46 + reach, .01)], [.03, .02, .007], m, seg=8)); b.append(tube([(s * .55, -.72, .05), (s * (.47 + k * .06), -.55, .04), (s * (.46 + k * .065), -.46, .0)], [.03, .018, .006], m, seg=8))
        for k in range(4): b.append(tube([(s * .03, .02 + k * .13, 1.12), (s * .24, .08 + k * .13, 1.0), (s * .22, .14 + k * .13, .78)], [.03, .035, .02], m, seg=8))
    o = fuse(b, m, .026, 5); q = tube([(-.1, 1.36, .7), (-.04, 1.44, .7), (.04, 1.44, .7), (.1, 1.36, .7)], [.012, .03, .03, .012], claws, seg=8, squash=.5); maw = ball((0, 1.385, .73), .1, claws, (.85, .6, 1.25)); tooth = mat('#fff3dc', rough=.4)
    return [o, q, maw] + [tube([(math.cos(a) * .075, 1.415, .73 + math.sin(a) * .11), (math.cos(a) * .035, 1.455, .73 + math.sin(a) * .05)], [.014, .002], tooth, seg=6) for a in np.arange(10) * pi / 5]

def beetle(shell, limb, eye):
    n, k = 26, 36; t, u = np.meshgrid(np.arange(k) / k * 2 * pi, np.linspace(0, pi, n)); r = 1 + .07 * np.abs(np.sin(u * 5)) + .05 * fbm(np.cos(t) * 4 + 9, u * 5, 3); X = .62 * np.sin(u) * np.cos(t) * r; Z = .56 * np.sin(u) * np.sin(t) * r; Z = np.where(Z < 0, Z * .35, Z) + .72; o = [sheet(np.stack([X, -1.0 * np.cos(u) * r - .1, Z], -1), shell, True, True)]
    o += [ball((0, .98, .66), .3, shell, (1.1, .8, .8)), tube([(-.1, .1, 1.25), (-.12, -.05, 1.55), (-.1, -.3, 1.72)], [.09, .06, .008], shell), tube([(.1, .4, 1.15), (.1, .35, 1.4), (.08, .15, 1.55)], [.08, .05, .008], shell)]
    for s in (-1, 1):
        o.append(tube([(s * .16, 1.12, .55), (s * .34, 1.4, .48), (s * .22, 1.72, .42), (s * .04, 1.84, .4)], [.075, .07, .045, .008], limb))
        for q in range(3): o.append(ball((s * (.1 + q * .075), 1.2 - q * .05, .78 - q * .03), .045, eye, sub=2))
        for i in range(3): y = .55 - i * .5; e = .55 - i * .55; o.append(tube([(s * .45, y, .7), (s * .95, y + e * .3, 1.12), (s * 1.3, y + e * .7, .62), (s * 1.5, y + e, .0)], [.1, .075, .055, .012], limb, seg=10))
    return o

def lamplighter(cloth, skin, iron, glow_):
    """A shift boss who stayed down. 2.7 m, with a mine lamp where the head was. Faces +y."""
    o = [loft([(0, 0, .55, .34, .26), (0, 0, .95, .27, .2), (0, 0, 1.35, .22, .17), (0, .02, 1.75, .27, .19), (0, .06, 2.05, .33, .2), (0, .1, 2.2, .2, .15), (0, .16, 2.28, .08, .08)], cloth, fold=.2, folds=6)]
    o += [fuse([tube([(s * .16, 0, .9), (s * .2, .1, .5), (s * .19, 0, .05)], [.1, .07, .05], skin, seg=12) for s in (-1, 1)] + [ball((0, 0, .95), .14, skin)], skin, .03, 4)]
    for s in (-1, 1):
        o.append(tube([(s * .28, .06, 2.05), (s * .52, .1, 1.6), (s * .5, .42, 1.12)], [.11, .08, .05], cloth, seg=12)); o.append(tube([(s * .5, .42, 1.14), (s * .47, .56, .94)], [.045, .04], skin, seg=10))
        for k in range(4): o.append(tube([(s * (.42 + k * .035), .56, .95), (s * (.4 + k * .045), .68, .8), (s * (.41 + k * .04), .7, .6)], [.02, .016, .004], skin, seg=7))
    c = (0, .27, 2.42); o += [ball(c, .12, glow_, (1, 1, 1.25)), loft([(c[0], c[1], 2.2, .15, .15), (c[0], c[1], 2.26, .17, .17), (c[0], c[1], 2.28, .02, .02)], iron, 16), loft([(c[0], c[1], 2.58, .18, .18), (c[0], c[1], 2.62, .17, .17), (c[0], c[1], 2.74, .05, .05), (c[0], c[1], 2.76, .001, .001)], iron, 16)]
    o += [tube([(c[0] + .15 * math.cos(a), c[1] + .15 * math.sin(a), 2.26), (c[0] + .15 * math.cos(a), c[1] + .15 * math.sin(a), 2.6)], .012, iron, seg=6) for a in np.arange(6) * pi / 3 + .3]; o.append(tube([(.28, .1, 2.1), (0, .32, 1.7), (-.2, .24, 1.3)], .03, iron, seg=6)); return o

def viewmodel():
    """The lever rifle and hands, as the player holds them. +y is forward, the receiver is at the origin."""
    wood, steel, brass = mat('#7a3d1e', 'gun', .4, wear='#a8683c'), mat('#4b4a50', 'gun', .32, .85, wear='#8e8a86'), mat('#a87428', 'gun', .3, .9, wear='#e0b25c'); glove, coat, dark = mat('#b9a47c', 'gun', .85, wear='#d8c6a0'), mat('#6f3a26', 'gun', .9, wear='#a8684a'), mat('#221d1c', 'gun', .6)
    tube([(0, .12, .032), (0, .86, .032)], [.0205, .0165], steel, seg=8, smooth=False); tube([(0, .861, .032), (0, .87, .032)], .009, dark, seg=8); tube([(0, .12, -.004), (0, .8, -.004)], .0125, steel, seg=12)
    B = Boxes(brass, bevel=.005); B.box((0, 0, 0), (.05, .27, .092)); B.box((0, .5, .014), (.054, .022, .066)); B.box((0, .77, .014), (.044, .016, .058)); B.box((0, .845, .056), (.005, .014, .02)); B.done()
    S = Boxes(steel, bevel=.004); S.box((0, .0, .051), (.036, .2, .016)); S.box((0, -.13, .066), (.014, .02, .046), rx=.5); S.box((0, .16, .06), (.03, .03, .012)); [S.box((s * .012, .16, .07), (.007, .014, .012)) for s in (-1, 1)]; [S.box((s * .026, .0, .0), (.004, .07, .036)) for s in (-1, 1)]; S.done()
    W = Boxes(wood, bevel=.012); W.box((0, .31, .004), (.054, .34, .056)); W.beam((0, -.1, -.012), (0, -.52, -.11), .046, .1); W.done(); tube([(0, .1, -.05), (0, .09, -.1), (0, .02, -.125), (0, -.09, -.125), (0, -.13, -.085), (0, -.09, -.05)], .0075, brass, seg=8)
    for i in range(6): tube([(.029, -.11 - i * .03, .012 - i * .007), (.041, -.11 - i * .03, .012 - i * .007)], .0085, brass, seg=10)
    f = [tube([(-.03, .36, -.05), (.015, .3, -.055)], .032, glove)]
    for i in range(4): y = .375 - i * .029; f.append(tube([(.0, y, -.052), (.036, y, -.034), (.039, y - .003, -.0), (.024, y - .004, .024)], [.015, .0155, .014, .012], glove, seg=10))
    f += [tube([(-.024, .3, -.045), (-.043, .325, -.01), (-.036, .35, .03)], [.018, .016, .013], glove, seg=10), tube([(-.01, .32, -.06), (-.055, .23, -.105), (-.1, .13, -.155)], [.034, .031, .035], glove)]; fuse(f, glove, .004, 3)
    tube([(-.09, .15, -.145), (-.17, .0, -.23), (-.3, -.25, -.37)], [.046, .06, .075], coat, seg=20); tube([(-.087, .155, -.142), (-.105, .12, -.162)], .053, mat('#c4a26a', 'gun', .9), seg=20)
    f = [ball((.022, -.14, -.05), .042, glove, (.8, 1.1, 1.1)), tube([(.03, -.15, -.02), (.0, -.13, .036), (-.022, -.1, .02)], [.018, .015, .012], glove, seg=10)]
    for i in range(3): f.append(tube([(.034, -.12, -.062 - i * .024), (.024, -.075, -.066 - i * .024), (-.02, -.085, -.066 - i * .024)], [.016, .015, .012], glove, seg=10))
    f.append(tube([(.03, -.16, -.06), (.075, -.25, -.12)], [.035, .033], glove)); fuse(f, glove, .004, 3); tube([(.068, -.235, -.11), (.13, -.36, -.19), (.24, -.6, -.33)], [.045, .06, .075], coat, seg=20)

def blackstrap(st, fp=False):
    rk = mat('#a8482a', 'rock', .95, col2='#d98a50'); dirt = mat('#b0683a', 'skin', .95); w = mat('#6b4630', 'wood', .8, wear='#b08a62'); wd = mat('#46301f', 'wood', .85, wear='#8a6846'); iron = mat('#45403d', 'plain', .45, .8, wear='#a58a70'); rust = mat('#8a4524', 'plain', .7, .4, wear='#c9885a'); win = mat('#ffb14a', emit=3.2 if st != 'gouache' else 2.6)
    path = lambda Y: 1.2 + 2.6 * np.sin(Y * .05) + .02 * Y
    def h(X, Y): r = np.abs(X - path(Y)); return (fbm(X * .12 + 40, Y * .12 + 40, 5) - .47) * 3.2 * step(2.5, 13, r) + .1 * (fbm(X * 1.1 + 40, Y * 1.1 + 40, 4) - .5) - .09 * np.exp(-((r - .75) / .16) ** 2) * (Y < 13) + 7 * step(22, 60, np.abs(X - 3)) * fbm(X * .05 + 30, Y * .05 + 30, 4)
    H = lambda x, y: float(h(np.array([float(x)]), np.array([float(y)]))[0]); terrain(h, dirt)
    for i, a in enumerate([(-40, 54, 15, 31), (39, 50, 15, 34), (-44, 118, 20, 44), (50, 124, 22, 56), (-78, 84, 24, 50), (84, 92, 26, 56), (-13, 250, 15, 44), (24, 270, 22, 58), (-100, 230, 34, 80), (120, 240, 40, 84), (-27, 22, 6, 12)]): cliff(*a, rk, i)
    for i in range(46):
        x, y = R.uniform(-24, 24), R.uniform(-10, 40)
        if abs(x - path(y)) > 3.4: rock((x, y, H(x, y)), R.uniform(.15, .9), rk, i)
    rock((7.6, -8.6, -.2), 2.0, rk, 91); rock((-9.6, -5.5, 0), 1.7, rk, 77)
    # headframe
    x0, y0 = 4.2, 21; B = Boxes(w, (x0, y0, 0), .22, .025); D = Boxes(wd, (x0, y0, 0), .22, .025); top, base, HH = 1.5, 3.3, 14.5; at = lambda z: base + (top - base) * z / HH
    for sx in (-1, 1):
        for sy in (-1, 1): B.beam((sx * base, sy * base, -.4), (sx * top, sy * top, HH), .42)
    for i, z in enumerate((.5, 4, 7.6, 11, 14)):
        k = at(z)
        for s in (-1, 1): D.beam((-k - .35, s * k, z), (k + .35, s * k, z), .27); D.beam((s * k, -k - .35, z), (s * k, k + .35, z), .27)
        if i < 4:
            z2 = (4, 7.6, 11, 14)[i]; k2 = at(z2)
            for s in (-1, 1): D.beam((-k, s * k, z), (k2, s * k2, z2), .17); D.beam((k, s * (k + .1), z), (-k2, s * (k2 + .1), z2), .17); D.beam((s * k, -k, z), (s * k2, k2, z2), .17); D.beam((s * k, k, z), (s * k2, -k2, z2), .17)
    B.beam((top, 1.1, HH - .6), (11.5, 1.6, -.3), .4); B.beam((top, -1.1, HH - .6), (11.5, -1.6, -.3), .4)
    for t in (.25, .5, .75): p = [(top + (11.5 - top) * t, s * (1.1 + .5 * t), (HH - .6) * (1 - t)) for s in (-1, 1)]; D.beam(*p, .22)
    for i in range(11): B.box((-2.3 + i * .46, 0, HH + .1), (.42, 4.8, .1))
    for s in (-1, 1): B.beam((s * .55, -1.3, HH), (s * .55, 0, HH + 2), .24); B.beam((s * .55, 1.3, HH), (s * .55, 0, HH + 2), .24)
    for i in range(24): D.box((-base - .1 + i * .075, -base - .16 + i * .075, .5 + i * .57), (.62, .06, .08), rz=.0)
    for s in (-1, 1): D.beam((-base - .1 + s * .32, -base - .18, 0), (-top - .05 + s * .32, -top - .12, 14), .07)
    for a in range(4):
        for j in range(4): p = {0: ((-3, -3 + 0), 0), 1: ((-3, 3), 0), 2: ((-3, 0), pi / 2), 3: ((3, 0), pi / 2)}[a]; (B.box((0, p[0][1], .15 + j * .3), (6.6, .3, .27)) if a < 2 and not (a == 0 and j > 0) else B.box((p[0][0], 0, .15 + j * .3), (.3, 6, .27)) if a > 1 else 0)
    B.done(); D.done(); c, s = math.cos(.22), math.sin(.22); wx = [tube([(x0 + 1.25 * math.cos(q) * c, y0 + 1.25 * math.cos(q) * s, HH + 2.1 + 1.25 * math.sin(q)) for q in np.linspace(0, 2 * pi, 40)], .085, iron, seg=8, caps=False)]
    for i in range(4): q = i * pi / 4 + .2; v = Vector((math.cos(q) * c, math.cos(q) * s, math.sin(q))) * 1.25; tube([Vector((x0, y0, HH + 2.1)) - v, Vector((x0, y0, HH + 2.1)) + v], .04, iron, seg=6)
    for q in (-.15, .15): tube([(x0 + q, y0, 0), (x0 + q, y0, HH + 1.5)], .035, iron, seg=6)
    S = Boxes(mat('#d8c08c', 'wood', .8, wear='#8a6a48'), (x0, y0, 0), .22); S.boards(-2.1, 2.1, 5.1, 6.4, -at(5.6) - .32, .3); S.done()
    mesh([(x0 - 2.7, y0 - 2.7, .42), (x0 + 2.7, y0 - 2.7, .42), (x0 + 2.7, y0 + 2.7, .42), (x0 - 2.7, y0 + 2.7, .42)], [[0, 1, 2, 3]], mat('#52ff9e', emit=5 if st != 'gouache' else 7)); light((x0, y0, 1.6), '#4dffa0', {'classic': 1500, 'ink': 9000, 'gouache': 3200}[st], 1.6); light((x0, y0 - 4.2, 1.2), '#4dffa0', 260, .8)
    # rails and cart
    T, N2 = [], Boxes(wd, bevel=.015)
    for y in np.arange(-15, 18, .72): x = path(y); a = math.atan2(path(y + .1) - x, .1); N2.box((x, y, H(x, y) + .07), (1.85, .26, .14), rz=-a + R.uniform(-.04, .04))
    N2.done()
    for sd in (-.55, .55): tube([(path(y) + sd, y, H(path(y), y) + .2) for y in np.arange(-15, 18, .5)], .045, iron, seg=6)
    cy = 5.5; cx = path(cy) + (3.4 if fp else 0); a = -math.atan2(path(cy + .1) - cx, .1); C = Boxes(rust, (cx, cy, H(cx, cy) + .2), a, .03); C.box((0, 0, .95), (1.25, 1.9, .85)); C.box((0, 0, 1.4), (1.4, 2.05, .1)); C.box((0, 0, .45), (.9, 2.1, .14)); [C.box((sx * .64, y, .95), (.06, .1, .85)) for sx in (-1, 1) for y in (-.6, 0, .6)]; C.done()
    for sx in (-.55, .55):
        for y in (-.55, .55): tube([(cx + sx - .05, cy + y, H(cx, cy) + .43), (cx + sx + .05, cy + y, H(cx, cy) + .43)], .24, iron, seg=20)
    for i in range(26): rock((cx + R.uniform(-.45, .45), cy + R.uniform(-.75, .75), H(cx, cy) + 1.68 + R.uniform(0, .18)), R.uniform(.16, .3), mat('#5a3022') if i % 4 else mat('#ffc23c', rough=.3, metal=.9), i)
    # town
    def house(x, y, turn, W, HH2, col, trim, porch=True):
        a, z = (x, y, H(x, y) - .2), 0; A = Boxes(mat(col, 'wood', .85, wear='#c9b08a'), a, turn, .012); T = Boxes(mat(trim, 'wood', .8, wear='#7a5a40'), a, turn, .015); G = Boxes(win, a, turn, 0); K = Boxes(mat('#1c1410'), a, turn, 0); Q = Boxes(mat('#7d7067', 'wood', .6, .5, wear='#a8603a'), a, turn, .01)
        K.box((0, 3.1, HH2 / 2), (W - .1, 6, HH2)); A.boards(-W / 2, W / 2, 0, HH2 + 1.7, 0); [A.box((s * W / 2, 3, .15 + i * .3), (.06, 6, .28)) for s in (-1, 1) for i in range(int(HH2 / .3))]
        T.box((0, -.12, HH2 + 1.78), (W + .5, .5, .16)); T.box((0, -.08, HH2 + .15), (W + .2, .2, .16)); T.boards(-W * .36, W * .36, HH2 + .45, HH2 + 1.35, -.09, .3); [T.box((s * W / 2, -.05, HH2 / 2 + .8), (.2, .14, HH2 + 1.6)) for s in (-1, 1)]
        for lv in ((1.9, 5.1) if HH2 > 5 else (1.9,)):
            for q in (-.3, .3): G.box((q * W, -.04, lv), (1.1, .04, 1.4)); [T.box((q * W + e, -.09, lv), (.09, .08, 1.5)) for e in (-.58, 0, .58)]; [T.box((q * W, -.09, lv + e), (1.35, .1, .1)) for e in (-.75, 0, .75)]
        K.box((0, -.04, 1.35), (1.15, .05, 2.4)); G.box((0, -.055, 1.75), (.75, .03, 1.1)); [T.box((s * .64, -.09, 1.4), (.13, .1, 2.5)) for s in (-1, 1)]; T.box((0, -.09, 2.65), (1.5, .12, .14))
        if porch:
            for i in range(int(W / .3) + 1): Q.box((-W / 2 + i * .3, -1.15, 3.35 - .0), (.27, 2.5, .05), rx=.16)
            for i in range(4): xx = -W / 2 + .1 + i * (W - .2) / 3; T.box((xx, -2.2, 1.6), (.16, .16, 3.1)); T.beam((xx, -2.2, 2.6), (xx + (.5 if i < 3 else -.5), -2.2, 3.1), .08)
            for i in range(9): T.box((0, -.15 - i * .28, .22), (W + .2, .26, .1))
        for q in (A, T, G, K, Q): q.done()
        light((x - math.sin(-turn) * 0 + 2.4 * math.sin(turn), y - 2.4 * math.cos(turn), 2.5), '#ff9d3c', 90 if st != 'gouache' else 130, .2)
    house(14.6, 15.5, -.62, 6.6, 5.6, '#8f3b2c', '#e2cf9e'); house(18, 26, -.45, 6.4, 3.9, '#c8993f', '#6b2a1e'); house(-9.8, 24, .42, 6.8, 5.8, '#3f7a74', '#ead9a8'); house(-6.4, 35, .2, 6, 4, '#a8794c', '#f0e2ba'); house(15.5, 38, -.25, 6.4, 5.4, '#54706a', '#e6d3a0')
    # water tower
    tx, ty = -14.5, 16; B = Boxes(w, (tx, ty, 0), .3); [B.beam((sx * 2, sy * 2, -.6), (sx * 1.3, sy * 1.3, 6.4), .3) for sx in (-1, 1) for sy in (-1, 1)]
    for z, q in ((2, 1.8), (4.4, 1.55)): [(B.beam((-q, s * q, z), (q, s * q, z), .18), B.beam((s * q, -q, z), (s * q, q, z), .18), B.beam((-q, s * q, z), (q * .87, s * q * .87, z + 2.2), .12)) for s in (-1, 1)]
    for i in range(12): B.box((-2.4 + i * .44, 0, 6.5), (.4, 5, .12))
    for i in range(30): q = i / 30 * 2 * pi; B.box((2.05 * math.cos(q), 2.05 * math.sin(q), 8.1), (.1, .41, 3.1), rz=q)
    B.done(); [tube([(tx + 2.13 * math.cos(q), ty + 2.13 * math.sin(q), z) for q in np.linspace(0, 2 * pi, 40)], .04, iron, seg=6, caps=False) for z in (7, 8.1, 9.2)]; loft([(tx, ty, 9.6, 2.5, 2.5), (tx, ty, 11.1, .05, .05)], w, seg=16, smooth=False)
    # lantern line, crates, barrels
    pts = [(-4.6, 9), (-2.6, 14.5), (9.6, 9.5), (8.8, 15)]; P = Boxes(wd); [P.box((x, y, 1.7 + H(x, y)), (.15, .15, 3.7), rz=R.uniform(0, 1)) for x, y in pts]; P.done()
    for x, y in pts: z = H(x, y) + 3.3; ball((x + .22, y, z), .12, mat('#ffbe5c', emit=14)); light((x + .22, y - .2, z), '#ffa03c', 110 if st != 'gouache' else 260, .1)
    for a, b in ((0, 2), (1, 3)): p, q = pts[a], pts[b]; tube([(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 3.5 - 1.3 * math.sin(pi * t)) for t in np.linspace(0, 1, 14)], .015, wd, seg=5)
    K = Boxes(w, bevel=.02)
    for x, y, z, q, t in ((-6.6, 1.5, 0, .55, .3), (-5.6, 2.2, 0, .5, .8), (-6.3, 1.7, 1.1, .4, .1), (8.2, 4.4, 0, .6, .5), (9.6, 5, 0, .5, .2)):
        z += H(x, y); K.box((x, y, z + q), (q * 2, q * 2, q * 2), rz=t)
        for s in (-1, 1): D2 = q * 1.02; [K.raw(Matrix.Translation((x, y, z + q)) @ Matrix.Rotation(t, 4, 'Z') @ Matrix.Translation((0, -D2, s * q * .85)) @ Matrix.Diagonal((q * 2.08, .08, .2, 1)))]
    K.done(); [(loft([(x, y, H(x, y) + z, r, r) for z, r in ((0, .27), (.25, .33), (.5, .35), (.75, .33), (1, .27), (1, .01))], w, seg=22), [tube([(x + r * math.cos(q), y + r * math.sin(q), H(x, y) + z) for q in np.linspace(0, 2 * pi, 24)], .02, iron, seg=5, caps=False) for z, r in ((.2, .33), (.8, .33))]) for x, y in ((-4.4, 3.2), (-7.9, 3), (7.2, 5.6))]
    G = [(x, y, H(x, y), R.uniform(.7, 1.6)) for x, y in ((R.uniform(-22, 22), R.uniform(-11, 26)) for _ in range(300)) if abs(x - path(y)) > 1.8]; tufts(G, mat('#a5803c', rough=.9))
    # the Pale
    pal = mat('#e3d2c4', 'skin', .45, wear='#fff0e6'); red = mat('#5e1018', rough=.3)
    for x, y, t, s, r in () if fp else ((3.5, 1.6, 2.6, 1.3, .25), (5.4, 7.6, 2.9, 1.2, 0), (1.3, 12.4, 2.75, 1.15, .2), (5.6, 13.4, 3.5, 1.05, 0), (-1.9, 16.4, 2.4, 1, .3), (4.2, 17.2, 3.05, 1.05, .2), (8, 17.8, 3.9, .95, 0)): group(new(crawler, pal, red, r), (x, y, H(x, y) + (.9 if y == 17.2 else 0)), t, s)
    # the prospector
    def hero():
        co, dk, tr = mat('#6f4a2c', 'plain', .85, wear='#a88458'), mat('#2e211a', 'plain', .7, wear='#6a5240'), mat('#a8321f', 'plain', .8); person((co, dk, tr, mat('#b0785a')))
        tube([(-.22, 0, 1.42), (-.45, .02, 1.2), (-.6, .1, 1.02)], [.085, .07, .055], co); ball((-.62, .12, .98), .055, dk); tube([(.22, 0, 1.42), (.36, .02, 1.16), (.33, .22, .98)], [.085, .07, .055], co); ball((.33, .27, .97), .055, dk); rifle((.36, -.12, .98), (.5, .95, .72), w, iron)
        z = .56; [tube([(-.63 + .1 * math.cos(q), .13 + .1 * math.sin(q), z + e) for q in np.linspace(0, 2 * pi, 16)], .012, iron, seg=5, caps=False) for e in (0, .24)]; ball((-.63, .13, z + .12), .07, mat('#ffcf7a', emit=26), (1, 1, 1.3)); [tube([(-.63 + sx * .09, .13, z), (-.63 + sx * .09, .13, z + .24), (-.63, .13, z + .36)], .009, iron, seg=5) for sx in (-1, 1)]; loft([(-.63, .13, z + .24, .1, .1), (-.63, .13, z + .32, .03, .03)], iron, seg=16)
    if fp:   # first person: nearer the shaft, with a fight on
        lamp = mat('#5cff9c', emit=22); cl = mat('#3f3a3c', 'plain', .9, wear='#8c8078'); x, y = -1.15, 4.2; group(new(lamplighter, cl, pal, iron, lamp), (x, y, H(x, y)), 3.25, 1.05); light((x, y - .9, 2.75), '#5cff9c', 90, .1)
        for x, y, t, s, r in ((-3.1, .9, 3.75, 1.1, .4), (3.0, 3.6, 2.7, 1.2, .2), (-5.4, 6.6, 3.7, 1.1, .1)): group(new(crawler, pal, red, r), (x, y, H(x, y)), t, s)
        c, look = Vector((-.1, -4.6, 1.78)), Vector((.6, 10, 3.0)); F = (look - c).normalized(); rt = F.cross(Vector((0, 0, 1))).normalized(); up = rt.cross(F); M4 = Matrix.Translation(c + rt * .2 + F * .5 - up * .19) @ Matrix((rt, F, up)).transposed().to_4x4() @ Matrix.Rotation(.13, 4, 'Z') @ Matrix.Rotation(.06, 4, 'X')
        for o in new(viewmodel): o.matrix_world = M4 @ o.matrix_basis
        light(c + rt * -.5 - F * .1 + up * .35, '#ffc58a', 5, .15); light(c + rt * .6 + F * .2 + up * .5, '#ffe2b0', 4, .15)
        return dict(cam=(tuple(c), tuple(look), 23), sun=((-.62, .5, .42), '#ffc27a', 4.6), sky=('#b8a27a', .75))
    group(new(hero), (-2.75, -7.3, H(-2.75, -7.3)), -.28, 1.0); light((-3.3, -7.0, .95), '#ffa445', 60 if st != 'gouache' else 130, .08)
    return dict(cam=((-.3, -13.6, 1.75), (1.35, 10, 4.6), 27), sun={'classic': ((-.62, .5, .42), '#ffc27a', 4.6), 'ink': ((-.75, -.3, .8), '#fff4dd', 4.2), 'gouache': ((.6, .4, .5), '#7f8be0', .75)}[st], sky={'classic': ('#b8a27a', .75), 'ink': ('#ffffff', .45), 'gouache': ('#3f55a8', .55)}[st])

def dusk(st):
    rk = mat('#6d3556', 'rock', .95, col2='#a65474'); dirt = mat('#8c4a68', 'skin', .95); W = mat('#d9cfca', 'plain', .4, .1, wear='#8a5a4c'); O = mat('#d9622c', 'plain', .5, .1, wear='#e9d6c8'); D = mat('#3a3040', 'plain', .4, .7, wear='#8d7f92'); C = mat('#4df0da', emit=6); win = mat('#ffcf8a', emit=4.5)
    def h(X, Y): return 1.9 * step(2, -9, Y) * (1 + .3 * np.sin(X * .3)) - 1.9 + (fbm(X * .09 + 40, Y * .09 + 40, 5) - .47) * 2.4 * (1 - .75 * np.exp(-((X + 5) / 14) ** 2 - ((Y - 26) / 13) ** 2)) + .16 * (fbm(X * .9 + 40, Y * .9 + 40, 4) - .5) + 11 * step(60, 170, Y) * fbm(X * .02 + 30, Y * .02 + 30, 4)
    H = lambda x, y: float(h(np.array([float(x)]), np.array([float(y)]))[0]); terrain(h, dirt)
    for i, a in enumerate([(-66, 100, 15, 27), (76, 112, 17, 34), (-120, 200, 34, 58), (135, 210, 34, 66), (-52, 215, 16, 34)]): cliff(*a, rk, i + 20)
    # stone arches
    for i, (x, y, r, t, th) in enumerate(((47, 84, 17, -.35, 3.4), (-31, 122, 23, .3, 4), (63, 100, 9, .5, 2.2))):
        n, k = 90, 34; a, q = np.meshgrid(np.linspace(-.1, pi + .1, n), np.arange(k) / k * 2 * pi, indexing='ij'); th2 = th * (1 + .5 * np.abs(np.cos(a))) * (.62 + .8 * fbm(a * 3 + 5 + i, np.cos(q) * 1.3 + 5, 5)); rr = r + th2 * np.cos(q); X = rr * np.cos(a); Z = rr * np.sin(a) * .92 - 2; Y = th2 * 1.3 * np.sin(q); o = sheet(np.stack([X, Y, Z], -1), rk, False, True); o.location = (x, y, 0); o.rotation_euler[2] = t
    for i in range(60): x, y = R.uniform(-30, 30), R.uniform(-10, 60); (abs(x + 5) > 13 or y < 12) and abs(x) > 3 and rock((x, y, H(x, y)), R.uniform(.15, 1), rk, i)
    rock((-8.6, -8.2, 0), 1.9, rk, 60); rock((8.4, -9.2, -.1), 1.5, rk, 63)
    # parasol trees
    cap, stem, und = mat('#33204a', 'plain', .35, wear='#6d4a7c'), mat('#4c2a50', 'plain', .6), mat('#8a3f74', 'plain', .6)
    def tree(x, y, s, lean=.1, seed=0):
        z = H(x, y) - .2; f = lambda u: (x + s * (lean * u * u * 3 + .12 * math.sin(u * 5 + seed)), y + s * .1 * math.sin(u * 4 + seed), z + s * 5 * u); tube([f(u) for u in np.linspace(0, 1, 16)], [s * (.3 * (1 - u) ** 2 + .11) for u in np.linspace(0, 1, 16)], stem)
        for i in range(5): a = i * 1.26 + seed; tube([f(.14), (f(0)[0] + math.cos(a) * s * .35, f(0)[1] + math.sin(a) * s * .35, z + s * .15), (f(0)[0] + math.cos(a) * s * .8, f(0)[1] + math.sin(a) * s * .8, z - .1)], [s * .09, s * .08, s * .02], stem, seg=8)
        for u, r in ((1, 2), (.7, 1.05), (.5, .6)):
            px, py, pz = f(u); r *= s; q = np.linspace(0, 2 * pi, 48, endpoint=False); wv = lambda e: 1 + .045 * np.sin(q * 7 + seed) * e
            P = [np.stack([px + r * a * np.cos(q) * wv(a), py + r * a * np.sin(q) * wv(a), np.full(48, pz + r * b) + .04 * r * a * np.sin(q * 5 + seed)], -1) for a, b in ((.001, .4), (.25, .38), (.5, .3), (.75, .15), (.93, -.05), (1, -.2), (.96, -.2))]; sheet(np.array(P), cap, True, True)
            P = [np.stack([px + r * a * np.cos(q) * wv(a) * (1 - .05 * (np.arange(48) % 2)), py + r * a * np.sin(q) * wv(a), np.full(48, pz + r * b)], -1) for a, b in ((.96, -.18), (.7, -.02), (.4, .06), (.08, -.02))]; sheet(np.array(P), und, False, True)
            for i in range(int(14 * (r / s) + 3)): a = i / int(14 * (r / s) + 3) * 2 * pi; l = r * R.uniform(.1, .4); e = (px + r * .95 * math.cos(a), py + r * .95 * math.sin(a)); tube([(*e, pz - r * .2), (*e, pz - r * .2 - l)], .008 * s, stem, seg=4); ball((*e, pz - r * .2 - l), .045 * s, C, sub=2)
        return f(1)
    tree(-8.6, -3.2, 1.35, .13, 1); tree(-15, 7, 1.7, -.05, 2); tree(14.5, 13, 1.5, .08, 3); tree(20, 24, 2.3, -.1, 4); tree(-25, 26, 2.6, .1, 5); tree(28, 40, 3, .03, 6); tree(-31, 48, 3.4, .06, 7); tree(11, 5, .8, .1, 8)
    light((-8, -4, 5), '#4df0da', 130, 1); light((-1.2, -13, 4.5), '#ffd9c4', {'classic': 110, 'ink': 20, 'gouache': 190}[st], 1)
    # domes
    def dome(x, y, r):
        z = H(x, y); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=r); o = bpy.context.object; d = o.data; bpy.data.objects.remove(o); keep = [v.co.z > -.05 * r for v in d.vertices]; F = [list(p.vertices) for p in d.polygons if all(keep[i] for i in p.vertices)]; V = [v.co + Vector((x, y, z + .8)) for v in d.vertices]
        mesh(V, F, mat('#9fe8e0', glass=.16)); E = {tuple(sorted((f[i], f[(i + 1) % 3]))) for f in F for i in range(3)}; B = Boxes(W, bevel=0); [B.beam(V[a], V[b], .1) for a, b in E]; B.done(); loft([(x, y, z - .6, r * 1.07, r * 1.07), (x, y, z + .75, r * 1.03, r * 1.03), (x, y, z + .9, r * .98, r * .98)], W, 48); loft([(x, y, z + .3, r * 1.075, r * 1.075), (x, y, z + .5, r * 1.065, r * 1.065)], O, 48)
        g = [mat('#4f9a4a', rough=.8), mat('#86b84a', rough=.8)]; [ball((x + math.cos(a) * q, y + math.sin(a) * q, z + 1 + R.uniform(0, .25) * r), R.uniform(.1, .2) * r, g[i % 2], (1, 1, .8), 2, False) for i, (a, q) in enumerate((R.uniform(0, 6.28), R.uniform(0, .62) * r) for _ in range(26))]; light((x, y, z + r * .75), '#ffc67a', 95 * r, .5)
        A = Boxes(W, (x, y, z), R.uniform(-.3, .3), .06); A.box((0, -r * 1.05, .9), (2.1, 2.2, 2.7)); A.done(); q = Boxes(win, (x, y, z), 0, 0); q.box((0, -r * 1.05 - 1.13, 1), (1, .05, 1.8)); q.done()
    dome(-7.5, 29, 4.6); dome(-14.5, 35, 3.3); dome(2.4, 34, 3)
    # drill, stores, belts, mast
    def drill(x, y):
        z = H(x, y); B = Boxes(O, (x, y, z), .3, .03); [B.beam((sx * 2.1, sy * 2.1, -.3), (sx * .7, sy * .7, 7), .26) for sx in (-1, 1) for sy in (-1, 1)]
        for q in (1.6, 3.6, 5.4): k = 2.1 - 1.4 * q / 7; [(B.beam((-k, s * k, q), (k, s * k, q), .14), B.beam((s * k, -k, q), (s * k, k, q), .14), B.beam((-k, s * k, q), (k * .85, s * k * .85, q + 1.6), .09)) for s in (-1, 1)]
        B.done(); A = Boxes(W, (x, y, z), .3, .06); A.box((0, 0, 7.2), (1.9, 1.9, 1.1)); A.done(); tube([(x, y, z - .2), (x, y, z + 7)], .2, D); tube([(x + .5 * math.cos(q * 4), y + .5 * math.sin(q * 4), z + q * .62) for q in np.linspace(0, 6, 90)], .07, D, seg=6); loft([(x, y, z - .3, 1.7, 1.7), (x, y, z + .5, 1.2, 1.2)], D, 24)
    drill(6.8, 24); drill(-17.5, 24.5); a, b = (5.4, 22.4), (-3.8, 25.2); B = Boxes(D); za, zb = H(*a) + 1, H(*b) + 1.4; B.beam((*a, za), (*b, zb), 1, .16); [B.box((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za - .7), (.14, .9, 1.7)) for t in np.linspace(.05, .95, 7)]; B.done(); [rock((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, za + (zb - za) * t + .22), .27, C if i % 4 == 0 else mat('#5b2b54'), i) for i, t in enumerate(np.linspace(.04, .96, 15))]
    A = Boxes(W, bevel=.07); O2 = Boxes(O, bevel=.04); g = Boxes(win, bevel=0)
    for x, y, q, d, e in ((-3.6, 26.6, 2.6, 2.4, 2.6), (-12, 25.5, 4.4, 2.3, 2.2), (-11.4, 25.8, 2.6, 2.1, 4.1), (5.6, 30, 3.4, 2.5, 2.4)): z = H(x, y) - .1; A.box((x, y, z + e / 2), (q, d, e)); O2.box((x, y, z + e), (q + .12, d + .12, .22)); [g.box((x + (i - .5) * q * .45, y - d / 2 - .02, z + e - .85), (q * .3, .05, .5)) for i in range(2)]
    A.done(); O2.done(); g.done(); x, y = -1, 31; z = H(x, y); tube([(x, y, z), (x, y, z + 13)], [.16, .05], W, seg=8); [tube([(x, y, z + q), (x + s * 1.1, y, z + q + .1)], .035, D, seg=5) for q in (8, 9.6, 11) for s in (-1, 1)]; ball((x, y, z + 13.1), .16, mat('#ff4a4a', emit=20))
    # reactor
    x, y = -20.5, 38; z = H(x, y); loft([(x, y, z - 1, 3.8, 3.8), (x, y, z + 2, 3.1, 3.1), (x, y, z + 2.6, 1.6, 1.6)], W, 32); ball((x, y, z + 6), 1.55, C); [tube([(x + 3 * math.cos(q) * math.cos(t), y + 3 * math.cos(q) * math.sin(t), z + 6 + 3 * math.sin(q)) for q in np.linspace(0, 2 * pi, 50)], .2, D, seg=8, caps=False) for t in (.2, 1.4)]; light((x, y - 2.5, z + 6), '#4df0da', 1400, 1.5)
    # wall and turrets
    A, O2, g = Boxes(W, bevel=.07), Boxes(O, bevel=.04), Boxes(C, bevel=0)
    for i in range(15):
        t = -2.72 + i * .168; r = 17.5; x, y = -5 + r * math.cos(t) * 1.02, 33 + r * math.sin(t) * .92; z = H(x, y); q = t + pi / 2
        if i == 8: continue
        A.box((x, y, z + 1.1), (3.0, .6, 2.2), rz=q); O2.box((x, y, z + 2.2), (3.05, .95, .3), rz=q); g.box((x + .32 * math.cos(t), y + .32 * math.sin(t), z + 1.55), (2.5, .05, .1), rz=q); [A.box((x + s * 1.35 * math.cos(q) + .3 * math.cos(t), y + s * 1.35 * math.sin(q) + .3 * math.sin(t), z + .8), (.28, .5, 2.6), rz=q) for s in (-1, 1)]
        if i in (2, 6, 10, 13): loft([(x, y, z + 2.8, .8, .8), (x, y, z + 3.7, .5, .5)], D, 20); A.box((x, y, z + 4.2), (1.3, 1.7, 1), rz=q); [tube([(x + math.cos(q) * s * .3, y + math.sin(q) * s * .3, z + 4.2), (x + math.cos(q) * s * .3 + 2.6 * math.cos(t + .25), y + math.sin(q) * s * .3 + 2.6 * math.sin(t + .25), z + 4.35)], .1, D, seg=10) for s in (-1, 1)]
    A.done(); O2.done(); g.done()
    # swarm: shared shapes, many bodies
    sh, lm, ey = mat('#34143a', 'plain', .22, .3, wear='#a8486a'), mat('#4a1c40', 'plain', .4, wear='#c77a86'), mat('#ff5a3c', emit=16); proto = new(beetle, sh, lm, ey)
    place = [(2.7, 1.5, 2.6, 1.0), (6.2, 5, 2.4, .95), (-1.2, 6, 3.0, .8), (9.5, 9.5, 2.3, 1.25), (3.2, 9.5, 2.9, .9)] + [(R.uniform(4, 24) + (y - 10) * .32, y, R.uniform(1.6, 2.6), R.uniform(.65, 1.15)) for y in np.linspace(11, 50, 44)]
    for x, y, t, s in place: M4 = Matrix.Translation((x, y, H(x, y))) @ Matrix.Rotation(t, 4, 'Z') @ Matrix.Scale(s, 4); [setattr(copy(o, (0, 0, 0)), 'matrix_world', M4 @ o.matrix_basis) for o in proto]
    for o in proto: o.hide_render = True
    G = [(x, y, H(x, y) - .03, R.uniform(.6, 1.7)) for x, y in ((R.uniform(-24, 24), R.uniform(-12, 20)) for _ in range(520))]; tufts(G[:260], mat('#4a2250', rough=.7), .6, 10); tufts(G[260:400], mat('#c23f66', rough=.7), .55, 10); tufts(G[400:], mat('#2f7f88', rough=.6), .55, 9)
    # the settler
    def hero():
        su, dk, po = mat('#c9bfb6', 'plain', .7, wear='#8a7468'), mat('#33293a', 'plain', .6, wear='#75677e'), mat('#d9622c', 'plain', .85, wear='#f0a878'); person((su, dk, po, su), False)
        loft([(0, -.03, .78, .47, .36), (0, -.03, 1.0, .41, .31), (0, -.02, 1.25, .35, .25), (0, -.01, 1.42, .29, .2), (0, 0, 1.53, .19, .15), (0, .01, 1.58, .11, .11)], po, fold=.09, folds=7); loft([(0, .01, 1.52, .15, .15), (0, .01, 1.6, .16, .16)], dk); ball((0, .03, 1.73), .178, su, (1, 1.06, 1)); tube([(-.182, .05, 1.76), (-.13, .175, 1.77), (0, .222, 1.77), (.13, .175, 1.77), (.182, .05, 1.76)], .014, C, seg=6); [ball((s * .175, .03, 1.72), .055, dk, (.5, 1, 1)) for s in (-1, 1)]; tube([(.17, .0, 1.76), (.19, -.06, 2.08)], .008, dk, seg=5)
        b = Boxes(dk, bevel=.03); b.box((0, -.3, 1.2), (.34, .17, .5)); b.done(); g = Boxes(C, bevel=0); [g.box((q, -.39, 1.25), (.03, .02, .28)) for q in (-.08, .08)]; g.done(); [tube([(s * .3, .0, 1.2), (s * .42, .05, 1.02), (s * .3, .3, .98)], [.08, .07, .055], su) for s in (-1, 1)]
        g = Boxes(dk, bevel=.012); g.beam((.36, -.05, .98), (.62, 1.05, 1.05), .075, .13); g.beam((.3, -.3, .93), (.36, -.02, .97), .06, .15); g.done(); q = Boxes(W, bevel=.008); [q.beam((.36 + .26 * t, -.05 + 1.1 * t, .98 + .07 * t), (.36 + .26 * (t + .03), -.05 + 1.1 * (t + .03), .98 + .07 * (t + .03)), .1, .16) for t in np.linspace(.45, .92, 6)]; q.done(); tube([(.4, .1, 1.07), (.62, 1.03, 1.13)], .012, C, seg=6)
    group(new(hero), (2.15, -8.0, H(2.15, -8.0) - .02), .3, 1.0)
    return dict(cam=((.2, -14.4, 3.05), (-.7, 10, 3.1), 26), sun={'classic': ((.42, .85, .3), '#ff8f62', 5), 'ink': ((-.7, -.2, .75), '#fff2ea', 4.2), 'gouache': ((.45, .8, .34), '#ff7d6a', 2.4)}[st], sky={'classic': ('#a87088', .62), 'ink': ('#ffffff', .5), 'gouache': ('#4a4fb0', .7)}[st])

if __name__ == '__main__':
    game, st, out = sys.argv[1:4]; width = int(sys.argv[4]) if len(sys.argv) > 4 else 960; samples = int(sys.argv[5]) if len(sys.argv) > 5 else 16
    bpy.ops.wm.read_factory_settings(use_empty=True); kit.FLAT = st == 'ink'; s = bpy.context.scene; s.render.engine = 'CYCLES'; v = {'blackstrap': blackstrap, 'blackstrap-fp': lambda q: blackstrap(q, True), 'dusk': dusk}[game]('classic' if st == 'pixel' else st)
    c = bpy.data.cameras.new('c'); c.lens = v['cam'][2]; c.clip_start = .02; c.clip_end = 2000; o = bpy.data.objects.new('c', c); o.location = v['cam'][0]; o.rotation_euler = (Vector(v['cam'][1]) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o); s.camera = o
    d, col, e = v['sun']; l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = lin(col)[:3]; l.angle = .015; o = bpy.data.objects.new('s', l); o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); s.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = lin(v['sky'][0]); b.inputs[1].default_value = v['sky'][1]; wo = next((n for n in w.node_tree.nodes if n.type == 'OUTPUT_WORLD'), None) or w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(b.outputs[0], wo.inputs[0])
    q = s.cycles; q.samples = samples; q.use_denoising = True; q.denoiser = 'OPENIMAGEDENOISE'; q.max_bounces = 4; q.diffuse_bounces = 2; q.sample_clamp_indirect = 4; s.render.film_transparent = True; s.render.resolution_x = width; s.render.resolution_y = width * 9 // 16
    p = s.view_layers[0]; p.use_pass_z = p.use_pass_normal = p.use_pass_diffuse_color = p.use_pass_object_index = p.use_pass_emit = True
    i = s.render.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '32'; s.render.filepath = out; bpy.ops.render.render(write_still=True)
