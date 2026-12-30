"""Enemy sprite sheets for Blackstrap. python sprites.py <pale|lamplighter|hound|jumper|hand|foreman> out.png
Each sheet has five columns (front, front three-quarter, side, back three-quarter, back) and six rows (four walking, attack, dead)."""
import sys, tempfile, os
from kit import *
import kit
from scenes import person, lamplighter
from PIL import Image
CELL = 96
sin = math.sin

def limb(m, hip, knee, foot, r, toes=0, claw=None):
    o = [tube([hip, knee, foot], [r, r * .72, r * .45], m, seg=12)]
    for k in range(toes): a = (k - (toes - 1) / 2) * .5; o.append(tube([foot, (foot[0] + sin(a) * .2, foot[1] + .2 * math.cos(a), foot[2] + .03), (foot[0] + sin(a) * .34, foot[1] + .34 * math.cos(a), max(.01, foot[2] - .02))], [r * .36, r * .24, .008], m, seg=8))
    return o

def pale(f):
    m, d, t = mat('#ead9cb', 'skin', .5, wear='#fff3e4'), mat('#5e1018', rough=.35), mat('#fff3dc', rough=.4); p = f / 4 * 2 * pi; at = f == 4; up = .28 if at else 0; b = .04 * sin(p * 2)
    o = [tube([(0, -.85, .6 + b), (0, -.5, .8 + b), (0, -.05, .96 + b), (0, .4, 1 + b + up), (0, .7, .92 + b + up * 1.4), (0, .95, .88 + up * 1.6)], [.13, .2, .18, .29, .2, .11], m, seg=20), ball((0, 1.12, .86 + up * 1.6), .2, m, (.86, 1.3, 1))]
    for i in range(9): o.append(ball((0, -.75 + i * .17, .82 + b + .3 * sin((i + 1) / 9 * 2.6) + (up * (i / 8) ** 2)), .06, m, (.7, 1, 1.2), 2))
    for s in (-1, 1):
        a = sin(p + (0 if s > 0 else pi)); c = -a; lift = max(0, math.cos(p + (0 if s > 0 else pi))) * .22
        if at: o += limb(m, (s * .2, .5, 1.2), (s * .62, .8, 1.65), (s * .42, 1.5, 1.35), .13, 4)
        else: o += limb(m, (s * .2, .5, .95), (s * .72, .6 + a * .15, 1.22), (s * .72, 1.1 + a * .42, .06 + lift), .13, 4)
        o += limb(m, (s * .14, -.65, .7), (s * .56, -.5 + c * .15, 1.02), (s * .6, -.75 + c * .4, .05 + max(0, -math.cos(p + (0 if s > 0 else pi))) * .2), .14, 3)
    fuse(o, m, .03, 4); y, z = 1.36, .8 + up * 1.6; ball((0, y, z), .13, d, (.9, .55, 1.3 if not at else 1.7))
    for a in np.arange(10) * pi / 5: tube([(math.cos(a) * .1, y + .05, z + sin(a) * .16), (math.cos(a) * .045, y + .1, z + sin(a) * .07)], [.02, .003], t, seg=6)

def hound(f):
    m, d, t, g = mat('#b4c0c2', 'skin', .7, wear='#f2f8f6'), mat('#5e1018', rough=.35), mat('#fff3dc', rough=.4), mat('#8dffc0', emit=10); p = f / 4 * 2 * pi; at = f == 4; b = .06 * sin(p * 2); up = .22 if at else 0
    o = [tube([(0, -.72, .92 + b), (0, -.35, .98 + b), (0, .1, .98 + b + up * .4), (0, .45, 1.02 + b + up)], [.15, .15, .27, .22], m, seg=18), tube([(0, .42, 1.05 + b + up), (0, .72, 1.22 + b + up), (0, .9, 1.24 + b + up)], [.19, .13, .14], m), tube([(0, .86, 1.27 + b + up), (0, 1.15, 1.2 + b + up), (0, 1.42, 1.13 + b + up)], [.15, .1, .06], m), tube([(0, .9, 1.14 + b + up), (0, 1.12, 1.04 + b + up - up * .5), (0, 1.32, .99 + b + up - up * .8)], [.09, .06, .035], m, seg=10), tube([(0, -.75, .98 + b), (0, -1.05, .85 + b), (0, -1.35, 1.0 + b)], [.07, .045, .012], m, seg=8)]
    for i in range(8): o.append(ball((0, -.6 + i * .15, 1.13 + b + .1 * sin(i / 7 * pi) + up * (i / 7) ** 2), .045, m, (.6, .9, 1.7), 2))
    for i in range(4):
        for s in (-1, 1): o.append(tube([(s * .05, .3 - i * .13, 1.2 + b + up * .4), (s * .27, .3 - i * .13, 1.0 + b + up * .3), (s * .12, .28 - i * .13, .76 + b + up * .3)], [.025, .035, .02], m, seg=6))
    for s in (-1, 1):
        o.append(tube([(s * .1, .84, 1.36 + b + up), (s * .19, .74, 1.5 + b + up), (s * .22, .6, 1.62 + b + up)], [.05, .05, .008], m, seg=8))
        q = p + (0 if s > 0 else .8); a, c = sin(q), sin(q + pi)
        if at: o += limb(m, (s * .18, .4, 1.1), (s * .24, .72, 1.02), (s * .22, 1.12, .82), .1, 3); o += limb(m, (s * .15, -.62, .9), (s * .2, -.78, .5), (s * .2, -1.0, .06), .13, 3)
        else: o += limb(m, (s * .18, .36, .98), (s * .22, .3 + a * .14, .52), (s * .2, .34 + a * .42, .05 + max(0, math.cos(q)) * .2), .1, 3); o += limb(m, (s * .15, -.6, .9), (s * .2, -.5 + c * .16, .52), (s * .2, -.72 + c * .42, .05 + max(0, math.cos(q + pi)) * .2), .13, 3)
    fuse(o, m, .022, 3); [ball((s * .1, 1.03, 1.27 + b + up), .035, g, sub=2) for s in (-1, 1)]; ball((0, 1.12, 1.115 + b + up * .75), .1, d, (.6, 1.7, .35 if not at else 1.0))
    for s in (-1, 1):
        for i in range(5): y = 1.02 + i * .085; tube([(s * (.075 - i * .009), y, 1.16 + b + up - i * .012), (s * (.07 - i * .009), y + .01, 1.06 + b + up - i * .012)], [.016, .003], t, seg=5)
        for i in range(3): tube([(s * .15, .66 - i * .11, 1.24 + b + up - i * .05), (s * (.17 + i * .035), .62 - i * .11, 1.1 + b + up - i * .05)], [.03, .02], g, seg=6)

def folk(f, coat, trim, hat, gun=True):
    p = f / 4 * 2 * pi; at = f == 4; a = sin(p); b = .03 * abs(a); C, D, T, K = mat(coat, 'plain', .85, wear='#c0a27c'), mat(hat, 'plain', .75, wear='#8a7058'), mat(trim, 'plain', .8), mat('#d09a72', 'skin', .7)
    for s in (-1, 1): q = a * s; tube([(s * .12, 0, .95), (s * .14, q * .16 + .05, .5), (s * .14, q * .32 - .03, .1 + max(0, math.cos(p) * s) * .1)], [.12, .1, .085], D); tube([(s * .14, q * .32 - .08, .06 + max(0, math.cos(p) * s) * .1), (s * .14, q * .32 + .15, .05 + max(0, math.cos(p) * s) * .1)], [.08, .07], D)
    loft([(0, -.03, .55, .3, .22), (0, 0, .85, .25, .18), (0, 0, 1.1, .22, .16), (0, 0, 1.35, .27, .18), (0, 0, 1.52, .2, .14), (0, 0, 1.6, .09, .09)], C, fold=.1); loft([(0, 0, 1.03, .235, .175), (0, 0, 1.1, .235, .175)], T); loft([(0, .01, 1.5, .15, .14), (0, .02, 1.64, .13, .13)], T); ball((0, .02, 1.74), .13, K); tube([(0, .13, 1.72), (0, .17, 1.7)], .03, K, seg=8); [ball((s * .05, .135, 1.77), .018, mat('#2a1a14'), sub=1) for s in (-1, 1)]; ball((0, .09, 1.67), .085, mat('#5a3a24', 'plain'), (1, .7, .7))
    P = []; q = np.linspace(0, 2 * pi, 40, endpoint=False)
    for r, z in ((.14, .08), (.145, 0), (.24, -.01), (.32, .01), (.31, .025), (.2, .012), (.145, .02), (.14, .11), (.12, .2), (.05, .19), (.001, .18)): P.append(np.stack([r * np.cos(q), .02 + r * np.sin(q) * 1.1, 1.82 + z + (np.abs(np.cos(q)) ** 2.5) * (.06 if r > .2 else 0)], -1))
    sheet(np.array(P), D, True, True); z = 1.42 if at else 1.12
    if gun:
        tube([(.24, 0, 1.45), (.36, .1, 1.24), (.16, .34, z)], [.09, .075, .06], C); tube([(-.24, 0, 1.45), (-.34, .24, 1.22), (-.04, .55, z + .02)], [.09, .075, .06], C); ball((.15, .37, z), .06, K); ball((-.02, .58, z), .06, K); tube([(.2, .1, z - .06), (.13, .4, z), (.02, .85, z + .04)], [.05, .04, .03], mat('#6b3a1e')); tube([(.12, .45, z + .04), (-.03, 1.15, z + .08)], .025, mat('#3a383c', metal=.8, rough=.4))
        if at: ball((-.05, 1.25, z + .09), .13, mat('#fff2b0', emit=20), sub=2)
    else:
        w = a * .2; tube([(.24, 0, 1.45), (.36, .02 - w * .5, 1.15), (.32, .12 - w, .9)], [.09, .075, .055], C); tube([(-.24, 0, 1.45), (-.36, .02 + w * .5, 1.15), (-.32, .12 + w, .9)], [.09, .075, .055], C); tube([(.3, .15 - w, .55), (.3, .15 - w, 1.55)], .025, mat('#7a4a26')); tube([(.3, -.15 - w, 1.42), (.3, .15 - w, 1.54), (.3, .45 - w, 1.42)], [.01, .035, .01], mat('#55555c', metal=.8, rough=.4), seg=8)

def lamp(f):
    p = f / 4 * 2 * pi; objs = new(lamplighter, mat('#40484a', 'plain', .9, wear='#8fa39a'), mat('#e0d0c0', 'skin', .6), mat('#4a4744', metal=.7, rough=.5), mat('#8dffc0', emit=12)); group(objs, (0, 0, .05 * abs(sin(p))), .07 * sin(p), 1)
    if f == 4: ball((0, .95, 1.75), .24, mat('#8dffc0', emit=16), sub=2)

def foreman(f):
    p = f / 4 * 2 * pi; at = f == 4; b = .05 * abs(sin(p)); I, O, K, B = mat('#5a5048', 'plain', .5, .6, wear='#c08a5a'), mat('#a8471f', 'plain', .6, .3, wear='#e0a060'), mat('#d8c4b4', 'skin', .6, wear='#ffeedd'), mat('#c08a34', 'plain', .35, .8, wear='#ffe2a0')
    for s in (-1, 1): a = sin(p) * s; tube([(s * .5, 0, 1.6 + b), (s * .62, .25 + a * .2, .95), (s * .6, a * .45, .2)], [.3, .24, .26], I); A = Boxes(O, bevel=.05); A.box((s * .6, a * .45 + .12, .16), (.5, .85, .3)); A.done()
    ball((0, 0, 2.3 + b), .85, K, (1.05, .85, 1.05)); A = Boxes(O, bevel=.06); A.box((0, -.55, 2.5 + b), (1.5, .7, 1.5)); A.box((0, .2, 1.7 + b), (1.3, 1, .35)); A.done(); [tube([(s * .45, -.75, 3.1 + b), (s * .45, -.8, 3.95 + b)], [.13, .17], I) for s in (-1, 1)]
    for z in (2.0, 2.4, 2.8): tube([(.9 * math.cos(q), .76 * sin(q), z + b) for q in np.linspace(0, 2 * pi, 30)], .05, B, seg=6, caps=False)
    ball((0, .45, 3.1 + b), .33, K); ball((0, .72, 2.98 + b), .16, mat('#5e1018'), (1.2, .6, .9)); loft([(0, .42, 3.2 + b, .4, .4), (0, .42, 3.28 + b, .37, .37), (0, .42, 3.5 + b, .25, .25), (0, .42, 3.56 + b, .01, .01)], B, 24); ball((0, .8, 3.35 + b), .13, mat('#8dffc0', emit=22), sub=2)
    z = 2.3 if at else 1.75; y = 1.5 if at else 1.1; tube([(.85, .1, 2.75 + b), (1.25, .5, 2.2 + b), (1.0, y, z)], [.27, .24, .26], I); tube([(1.0, y - .1, z), (1.0, y + .35, z)], [.36, .34], O, seg=16); tube([(1.0, y + .35, z), (1.0, y + 1.35, z)], [.32, .02], I, seg=12); tube([(1 + .28 * (1 - t) * math.cos(t * 16 + p), y + .35 + t, z + .28 * (1 - t) * sin(t * 16 + p)) for t in np.linspace(0, .97, 40)], .05, B, seg=6)
    tube([(-.85, .1, 2.75 + b), (-1.3, .3, 2.1 + b), (-1.15, .8 + (.5 if at else 0), 1.4 + (.9 if at else 0))], [.24, .17, .13], K); q = (-1.15, .85 + (.5 if at else 0), 1.35 + (.9 if at else 0)); [tube([q, (q[0] + (k - 1.5) * .12, q[1] + .28, q[2] - .05), (q[0] + (k - 1.5) * .14, q[1] + .4, q[2] - .28)], [.07, .05, .01], K, seg=8) for k in range(4)]

#        model, pixels per metre, how far the camera looks above the ground, how a body lies when it is dead
KINDS = dict(pale=(pale, 31, .78, (2.6, .55)), hound=(hound, 34, .95, (1.5, .3)), lamplighter=(lamp, 32, 1.42, (1.45, .3)), foreman=(foreman, 22, 2.05, (1.35, .8)),
             jumper=(lambda f: folk(f, '#6b3230', '#3b5a5a', '#2c2420'), 42, 1.06, (1.5, .25)), hand=(lambda f: folk(f, '#3f6470', '#d9b45a', '#a8794a', False), 42, 1.06, (1.5, .25)))
if __name__ == '__main__':
    kind, out = sys.argv[1:3]; make, ppm, mid, (tilt, rise) = KINDS[kind]; sheet_ = Image.new('RGBA', (CELL * 5, CELL * 6)); tmp = os.path.join(tempfile.mkdtemp(), 'f.png')
    for f in range(6):
        bpy.ops.wm.read_factory_settings(use_empty=True); kit._mats.clear(); kit.R.seed(3); s = bpy.context.scene; objs = new(make, 0 if f == 5 else f)
        if f == 5:
            M4 = Matrix.Translation((0, 0, rise)) @ Matrix.Rotation(tilt, 4, 'Y' if kind in ('pale', 'hound') else 'X') @ Matrix.Translation((0, 0, -mid * .9 if kind in ('pale', 'hound') else -mid))
            for o in objs: o.matrix_world = M4 @ o.matrix_basis
        s.render.engine = 'CYCLES'; s.cycles.samples = 20; s.cycles.use_denoising = True; s.cycles.max_bounces = 2; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = CELL * 3; s.view_settings.view_transform = 'Standard'; s.render.filepath = tmp; s.render.threads_mode = 'FIXED'; s.render.threads = 2
        c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = CELL / ppm; cam = bpy.data.objects.new('c', c); s.collection.objects.link(cam); s.camera = cam; suns = []
        for col, e in (('#fff0dc', 3.0), ('#9ab4ff', .9)): l = bpy.data.lights.new('s', 'SUN'); l.color = lin(col)[:3]; l.energy = e; o = bpy.data.objects.new('s', l); s.collection.objects.link(o); suns.append(o)
        w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; b = w.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value = (.55, .5, .5, 1); b.inputs[1].default_value = .55; wo = w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(b.outputs[0], wo.inputs[0])
        for d in range(5):
            a = d * pi / 4; v = Vector((sin(a), math.cos(a), .16)).normalized(); r = Vector((math.cos(a), -sin(a), 0)); cam.location = v * 12 + Vector((0, 0, mid)); cam.rotation_euler = v.to_track_quat('Z', 'Y').to_euler(); suns[0].rotation_euler = (v * .7 - r * .7 + Vector((0, 0, 1.1))).to_track_quat('Z', 'Y').to_euler(); suns[1].rotation_euler = (r - v * .5 + Vector((0, 0, .3))).to_track_quat('Z', 'Y').to_euler()
            bpy.ops.render.render(write_still=True); im = np.asarray(Image.open(tmp).convert('RGBA')).astype(float) / 255; im = im.reshape(CELL, 3, CELL, 3, 4); al = im[..., 3].mean((1, 3)); rgb = (im[..., :3] * im[..., 3:]).sum((1, 3)) / np.maximum(im[..., 3:].sum((1, 3)), .01); on = al > .45
            g = rgb.mean(-1, keepdims=True); rgb = np.clip(rgb + (rgb - (np.roll(rgb, 1, 0) + np.roll(rgb, -1, 0) + np.roll(rgb, 1, 1) + np.roll(rgb, -1, 1)) / 4) * .35 * on[..., None], 0, 1)
            edge = on & ~(np.roll(on, 1, 0) & np.roll(on, -1, 0) & np.roll(on, 1, 1) & np.roll(on, -1, 1)); rgb[edge] *= np.array([.42, .34, .38]); sheet_.paste(Image.fromarray((np.dstack([rgb, on]) * 255).astype(np.uint8), 'RGBA'), (d * CELL, f * CELL))
    a = sheet_.getchannel('A'); q = sheet_.convert('RGB').quantize(40, kmeans=3, dither=Image.Dither.NONE).convert('RGBA'); q.putalpha(a); q.save(out, optimize=True)
