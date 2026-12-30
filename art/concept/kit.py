"""Modelling helpers for the Frontier concept art. Needs Python 3.13 and `pip install bpy numpy`."""
import bpy, math, random
import numpy as np
from mathutils import Vector, Matrix
pi = math.pi
R = random.Random(5)
FLAT = False            # flat colour for the inked style, worn surfaces for the others
_mats, _index = {}, [0]

def lin(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c], 1)

def noise(x, y, s=0):
    i, j = np.floor(x), np.floor(y); u, v = x - i, y - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    h = lambda a, b: np.modf(np.abs(np.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453))[0]
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v

def fbm(x, y, o=5, s=0):
    t, a = 0, .5
    for k in range(o): t = t + a * noise(x, y, s + k); x, y, a = x * 2.03, y * 2.03, a / 2
    return t

def step(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

def mat(col, kind='plain', rough=.7, metal=0, emit=0, wear=None, glass=0, col2=None):
    """kind: plain, wood (grain along the longest local axis), rock (banded by height), skin."""
    key = (col, kind, rough, metal, emit, wear, glass, col2)
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(col + kind); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); L = nt.links.new
    def N(t, **k):
        n = nt.nodes.new('ShaderNode' + t)
        for a, b in k.items():
            if a[0] == '_': n.inputs[a[1:].replace('_', ' ')].default_value = b
            else: setattr(n, a, b)
        return n
    out = N('OutputMaterial'); _mats[key] = m; c = lin(col)
    if emit:
        e = N('Emission', _Color=c, _Strength=emit); L(e.outputs[0], out.inputs[0]); return m
    b = N('BsdfPrincipled', _Roughness=rough, _Metallic=0 if FLAT else metal); L(b.outputs[0], out.inputs[0]); b.inputs['Base Color'].default_value = c
    if glass: b.inputs['Alpha'].default_value = glass; b.inputs['Roughness'].default_value = .08; return m
    if FLAT and kind != 'rock': return m
    g = N('NewGeometry'); co = N('TexCoord')
    ramp = N('ValToRGB'); r = ramp.color_ramp
    if kind == 'rock':
        s = N('SeparateXYZ'); L(g.outputs['Position'], s.inputs[0]); n = N('TexNoise', _Scale=.09, _Detail=3); L(g.outputs['Position'], n.inputs['Vector'])
        a = N('Math', operation='MULTIPLY_ADD'); a.inputs[1].default_value = 5; L(n.outputs[0], a.inputs[0]); L(s.outputs[2], a.inputs[2])
        w = N('Math', operation='MULTIPLY'); w.inputs[1].default_value = .105; L(a.outputs[0], w.inputs[0]); f = N('Math', operation='FRACT'); L(w.outputs[0], f.inputs[0]); L(f.outputs[0], ramp.inputs[0])
        cs = [c, lin(col2 or col)]; r.interpolation = 'CONSTANT' if FLAT else 'EASE'; r.elements[0].color = cs[0]; r.elements[1].position = .82; r.elements[1].color = cs[0]
        for p, k in ((.22, 1), (.36, 0), (.5, 1), (.72, 1)): r.elements.new(p).color = cs[k] if k == 0 or p != .5 else [q * .62 for q in cs[1][:3]] + [1]
    else:
        n = N('TexNoise', _Detail=6, _Roughness=.65); n.inputs['Scale'].default_value = 2.2; mp = N('Mapping'); L(co.outputs['Object'], mp.inputs[0]); L(mp.outputs[0], n.inputs['Vector']); mp.inputs['Scale'].default_value = {'wood': (6, 6, .5), 'gun': (9, 9, 9)}.get(kind, (1, 1, 1)); L(n.outputs[0], ramp.inputs[0])
        k = (.45, 1.35) if kind == 'wood' else (.55, 1.3); r.elements[0].position = .3; r.elements[1].position = .72; r.elements[0].color = [q * k[0] for q in c[:3]] + [1]; r.elements[1].color = [min(1, q * k[1]) for q in c[:3]] + [1]
    last = ramp.outputs[0]
    if FLAT: L(last, b.inputs['Base Color']); return m
    if wear:
        q = N('ValToRGB'); q.color_ramp.elements[0].position = .5; q.color_ramp.elements[1].position = .57; L(g.outputs['Pointiness'], q.inputs[0]); x = N('Mix', data_type='RGBA'); L(q.outputs[0], x.inputs[0]); L(last, x.inputs[6]); x.inputs[7].default_value = lin(wear); last = x.outputs[2]
    L(last, b.inputs['Base Color'])
    n2 = N('TexNoise', _Detail=8, _Roughness=.7); n2.inputs['Scale'].default_value = {'rock': .9, 'skin': 5, 'gun': 60}.get(kind, 7); L((g.outputs['Position'] if kind == 'rock' else co.outputs['Object']), n2.inputs['Vector'])
    bp = N('Bump', _Strength={'skin': .3, 'gun': .12}.get(kind, .55)); bp.inputs['Distance'].default_value = {'rock': .5, 'gun': .003}.get(kind, .05); L(n2.outputs[0], bp.inputs['Height']); L(bp.outputs[0], b.inputs['Normal'])
    return m

def add(o, m, index=True):
    bpy.context.scene.collection.objects.link(o); o.data.materials.append(m)
    if index: _index[0] += 1
    o.pass_index = _index[0]; return o

def mesh(v, f, m, smooth=False, index=True):
    d = bpy.data.meshes.new('m'); d.from_pydata([tuple(map(float, q)) for q in v], [], f)
    if smooth: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    d.update(); return add(bpy.data.objects.new('o', d), m, index)

def sheet(P, m, smooth=True, wrap=False):
    """A surface from a grid of points, shape (rows, cols, 3)."""
    r, c = P.shape[:2]; i = np.arange(r * c).reshape(r, c); k = c if wrap else c - 1
    f = np.stack([i[:-1, :][:, np.arange(k)], i[:-1, :][:, (np.arange(k) + 1) % c], i[1:, :][:, (np.arange(k) + 1) % c], i[1:, :][:, np.arange(k)]], -1).reshape(-1, 4)
    return mesh(P.reshape(-1, 3), f.tolist(), m, smooth)

class Boxes:
    """Many boxes, one object. Each may lean: `beam` runs between two points."""
    def __init__(s, m, at=(0, 0, 0), turn=0, bevel=.02): s.v, s.f, s.m, s.at, s.turn, s.b = [], [], m, at, turn, bevel
    def raw(s, M4):
        n = len(s.v)
        for x in (-.5, .5):
            for y in (-.5, .5):
                for z in (-.5, .5): s.v.append(M4 @ Vector((x, y, z)))
        s.f += [[n + i for i in q] for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]; return s
    def box(s, p, d, rx=0, ry=0, rz=0): return s.raw(Matrix.Translation(p) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Diagonal((*d, 1)))
    def beam(s, a, b, w, h=None):
        a, b = Vector(a), Vector(b); d = b - a; return s.raw(Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Diagonal((w, h or w, d.length, 1)))
    def boards(s, x0, x1, z0, z1, y, w=.22, t=.05):
        n = max(1, round((x1 - x0) / w)); w = (x1 - x0) / n
        for i in range(n): e = R.uniform(-.06, .06); s.box((x0 + w * (i + .5), y + R.uniform(-.012, .012), (z0 + z1 + e) / 2), (w * .93, t, z1 - z0 + e), ry=R.uniform(-.006, .006))
        return s
    def done(s):
        o = mesh(s.v, s.f, s.m); o.location = s.at; o.rotation_euler[2] = s.turn
        if s.b: q = o.modifiers.new('b', 'BEVEL'); q.width = s.b; q.segments = 1; q.limit_method = 'NONE'
        return o

def tube(path, rad, m, seg=14, smooth=True, squash=1, index=True, caps=True):
    """A round form along a path. rad is one radius or one per point."""
    p = [Vector(q) for q in path]; rad = rad if hasattr(rad, '__len__') else [rad] * len(p); v, f = [], []; up = Vector((0, 0, 1))
    for i, c in enumerate(p):
        d = (p[min(i + 1, len(p) - 1)] - p[max(i - 1, 0)]).normalized(); a = d.cross(up if abs(d.z) < .95 else Vector((0, 1, 0))).normalized(); b = a.cross(d)
        for k in range(seg): t = k / seg * 2 * pi; v.append(c + (a * math.cos(t) + b * math.sin(t) * squash) * rad[i])
    for i in range(len(p) - 1): f += [[i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k] for k in range(seg)]
    if caps: f += [list(range(seg))[::-1], [(len(p) - 1) * seg + k for k in range(seg)]]
    return mesh(v, f, m, smooth, index)

def loft(rings, m, seg=40, fold=0, folds=9, at=(0, 0, 0), smooth=True):
    """Stacked ellipses (x, y, z, rx, ry); fold ripples the lower ones like cloth."""
    P = []
    for i, (x, y, z, a, b) in enumerate(rings):
        t = np.arange(seg) / seg * 2 * pi; k = 1 + fold * (1 - i / (len(rings) - 1)) ** 1.4 * (np.sin(t * folds + i * .35) + .5 * np.sin(t * folds * 1.7 + 1)); P.append(np.stack([x + a * k * np.cos(t), y + b * k * np.sin(t), np.full(seg, z)], -1))
    o = sheet(np.array(P), m, smooth, True); o.location = at; return o

def ball(p, r, m, sc=(1, 1, 1), sub=3, smooth=True, index=True):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r); o = bpy.context.object; d = o.data; bpy.data.objects.remove(o)
    if smooth: d.polygons.foreach_set('use_smooth', [True] * len(d.polygons))
    o = add(bpy.data.objects.new('b', d), m, index); o.location = p; o.scale = sc; return o

def fuse(objs, m, size=.03, smooth=8):
    """Melt several forms into one skin."""
    dg = bpy.context.evaluated_depsgraph_get(); v, f = [], []
    for o in objs:
        dg.update(); M4 = o.matrix_basis; n = len(v); v += [M4 @ q.co for q in o.data.vertices]; f += [[n + i for i in p.vertices] for p in o.data.polygons]; bpy.data.objects.remove(o)
    o = mesh(v, f, m, True); q = o.modifiers.new('r', 'REMESH'); q.mode = 'VOXEL'; q.voxel_size = size; q.use_smooth_shade = True; q = o.modifiers.new('s', 'SMOOTH'); q.iterations = smooth; q.factor = .5; return o

def copy(o, p, turn=0, s=1, tilt=0):
    n = o.copy(); bpy.context.scene.collection.objects.link(n); n.location = p; n.rotation_euler = (tilt, 0, turn); n.scale = (s, s, s); _index[0] += 1; n.pass_index = _index[0]; return n

def group(objs, p, turn=0, s=1):
    """Move a set of finished objects together."""
    M4 = Matrix.Translation(p) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(s, 4)
    for o in objs: o.matrix_world = M4 @ o.matrix_basis
def new(f, *a, **k):
    """Run f and return every object it made."""
    b = set(bpy.data.objects); f(*a, **k); return [o for o in bpy.data.objects if o not in b]

def light(p, col, w, r=.15):
    d = bpy.data.lights.new('l', 'POINT'); d.color = lin(col)[:3]; d.energy = w; d.shadow_soft_size = r; o = bpy.data.objects.new('l', d); o.location = p; bpy.context.scene.collection.objects.link(o)

def rock(p, r, m, seed=0, flat=.7):
    n, k = 26, 40; t, u = np.meshgrid(np.arange(k) / k * 2 * pi, np.linspace(0, pi, n)); d = r * (.62 + .75 * fbm(np.cos(t) * np.sin(u) * 1.6 + seed + 9, np.sin(t) * np.sin(u) * 1.6 + np.cos(u) * 1.3 + 9, 4)); d = np.round(d / (r * .09)) * r * .09 * .6 + d * .4
    o = sheet(np.stack([d * np.sin(u) * np.cos(t), d * np.sin(u) * np.sin(t), d * np.cos(u) * flat], -1), m, False, True); o.location = p; return o

def cliff(x, y, r, h, m, seed=0, taper=.25, n=170, k=84):
    t, z = np.meshgrid(np.arange(n) / n * 2 * pi, np.linspace(0, 1, k)); c, s = np.cos(t), np.sin(t)
    out = r * (.72 + .62 * fbm(c * 1.7 + 5 + seed * 3, s * 1.7 + 5, 5)); crack = np.abs(2 * fbm(c * 7 + 9 + seed, s * 7 + 9 + z * .5, 4) - 1); ledge = fbm(z * 15 + seed * 5, z * 0 + 2, 3); prof = 1 + taper * np.maximum(0, .3 - z) * 2.6 - taper * .5 * z + .2 * (ledge - .45)
    d = out * prof * (.86 + .2 * np.minimum(crack * 2.4, 1)) + .05 * r * fbm(t * 14, z * 22, 3); top = 1 - np.clip((z - .965) / .035, 0, 1) ** 2
    o = sheet(np.stack([d * top * c, d * top * s, -2 + (h + 2) * np.minimum(z / .97, 1) + .05 * h * (fbm(c * 3 + 4, s * 3 + 4 + seed, 3) - .45) * z], -1), m, False, True); o.location = (x, y, 0); return o
