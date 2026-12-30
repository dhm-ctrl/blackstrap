// Blackstrap: the running game. Player, guns, monsters, day and night.
import { T, mat, gunModel, SCOPEY, pickModel, setRenderer, free, Batch } from './art.js'
import * as D from './data.js'
import * as st from './state.js'
import * as Wd from './world.js'
import * as ui from './ui.js'
import { U as FU, FOGGL, setFog, fogAt, drawFog } from './fog.js'
import { sfx, hush } from './sound.js'
const { TILE, W, H, PAD, DAY, NIGHT, FOES } = D, { GW, GH, wx, wz } = Wd, R = Math.random, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[R() * a.length | 0]
let S = st.load(); const isNew = !S; S ||= st.fresh()
const cv = document.getElementById('view'), touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches

// ---- drawing: everything goes to a small picture, then through a palette and dither pass
export const ren = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); ren.shadowMap.enabled = true; ren.shadowMap.type = T.BasicShadowMap; ren.autoClear = false; setRenderer(ren)
const scene = new T.Scene(), cam = new T.PerspectiveCamera(74, 1, .08, 620), hs = new T.Scene(), hc = new T.PerspectiveCamera(56, 1, .02, 8); cam.rotation.order = 'YXZ'; scene.fog = new T.Fog('#ffd0a0', 40, 260)
const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#a86', 1.5), hsun = new T.DirectionalLight('#fff', 2.4), hhemi = new T.HemisphereLight('#fff', '#a87', 1.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 190 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .06; hsun.position.set(-1, 2, 1.4); scene.add(sun, sun.target, hemi, Wd.sky); hs.add(hsun, hhemi)
const lamps = Array.from({ length: 5 }, () => { const l = new T.PointLight('#fff', 0, 12, 1.4); scene.add(l); return l }), my = new T.PointLight('#ffd9a0', 0, 20, 1.3), flash = new T.PointLight('#ffc060', 0, 16, 1.4), hflash = new T.PointLight('#ffb050', 0, 3, 1); scene.add(my, flash); hs.add(hflash); hflash.position.set(.1, 0, -1)
const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter })
rt.depthTexture = new T.DepthTexture(4, 4); FU.dep.value = rt.depthTexture
const post = new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, uniforms: { m: { value: rt.texture }, hurt: { value: 0 }, dark: { value: 0 }, fade: { value: 1 }, ...FU }, vertexShader: 'out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D m;uniform float hurt,dark,fade;in vec2 u;out vec4 o;
${FOGGL}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}float b8(vec2 a){return b2(a*.25)*.0625+b2(a*.5)*.25+b2(a);}
void main(){vec4 F=fog(u,b8(gl_FragCoord.xy));vec3 c=mix(textureLod(m,u,0.).rgb,F.rgb,F.a),g=vec3(0.);for(int i=2;i<6;i++)g+=max(textureLod(m,u,float(i)).rgb-.62,0.);c+=min(g,vec3(3.))*.17*(1.-F.a*.9);float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.14);c=max(c,0.);c=c*(1.+c*.12)/(1.+c*.5);c=pow(c,vec3(1./2.2));vec2 q=u-.5;float v=dot(q,q);c*=1.-v*(.5+dark*.9);c=mix(c,vec3(.55,.03,.02),clamp(hurt*(v*2.6+.1),0.,.8));c+=(b8(gl_FragCoord.xy)-.5)/17.;c=floor(c*17.+.5)/17.;o=vec4(c*fade,1.);}` })
const ps = new T.Scene(), pc = new T.Camera(); { const q = new T.Mesh(new T.PlaneGeometry(2, 2), post); q.frustumCulled = false; ps.add(q) }
const resize = () => { const w = innerWidth, h = innerHeight, k = Math.max(2, Math.round(Math.min(h, w * 1.1) / 320)), a = Math.ceil(w / k), b = Math.ceil(h / k); ren.setPixelRatio(1); ren.setSize(a, b, false); rt.setSize(a, b); cam.aspect = hc.aspect = a / b; hc.updateProjectionMatrix(); cam.updateProjectionMatrix() }
addEventListener('resize', resize); resize()

// ---- sprites
const loader = new T.TextureLoader(), sheet = {}; for (const k of [...Object.keys(FOES), 'hand']) { const t = sheet[k] = loader.load(new URL(`../img/${k}.png`, import.meta.url).href); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace }
const GLOW = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'if(min(diffuseColor.r,diffuseColor.b)>.8)totalEmissiveRadiance+=diffuseColor.rgb*vec3(.8,2.2,1.4);') }
const spMat = k => { const m = new T.MeshLambertMaterial({ map: sheet[k], alphaTest: .5, side: T.DoubleSide }); m.onBeforeCompile = GLOW; return m }
const sprite = (k, F, s = 1) => { const z = 96 / F.ppm * s, g = new T.PlaneGeometry(z, z); g.translate(0, F.mid * s, 0); for (let i = 0; i < 4; i++) g.attributes.normal.setXYZ(i, 0, .75, .66); const m = new T.Mesh(g, spMat(k)); m.castShadow = true; m.userData.f = ''; return m }
const frame = (m, x, z, ang, row) => { const dx = cam.position.x - x, dz = cam.position.z - z, fx = Math.sin(ang), fz = Math.cos(ang), a = Math.atan2(dx * -fz + dz * fx, dx * fx + dz * fz), c = Math.round(Math.abs(a) / (Math.PI / 4)), f = (a < 0) + '|' + c + '|' + row; m.rotation.y = Math.atan2(dx, dz); if (m.userData.f === f) return; m.userData.f = f; const u = m.geometry.attributes.uv, e = .0006; let l = c / 5 + e, r = (c + 1) / 5 - e; if (a < 0) [l, r] = [r, l]; const t = 1 - row / 6 - e, b = 1 - (row + 1) / 6 + e; u.setXY(0, l, t); u.setXY(1, r, t); u.setXY(2, l, b); u.setXY(3, r, b); u.needsUpdate = true }

// ---- places
const zone = { town: { g: new T.Group(), nodes: [], loot: [], lights: [] }, mine: null }; scene.add(zone.town.g); zone.town.g.add(Wd.makeTown())
export const P = { zone: 'town', x: 0, y: 0, z: 9, vx: 0, vz: 0, vy: 0, yaw: 0, pitch: 0, slot: 0, cd: 0, load: 0, kick: 0, bob: 0, aim: 0, shots: 0, util: 0, inv: 0, dead: 0, lamp: true, swing: 0, hurt: 0, sprint: false, on: null, in: null, high: false, climb: null, off: 0, land: true }
const foes = [], folk = [], shots = [], thrown = [], decoys = [], flares = [], meshes = new Map(); let grid = new Array(GW * GH).fill(null), dirty = true, spawns = [], paused = true, started = false, target = null, near = null, sideN = 0
const cellT = (x, z) => [Math.floor(x / TILE + W / 2) + PAD, Math.floor(z / TILE + H / 2) + PAD], SOFT = { farm: 1 }
const TOPS = { wall: 3.1, stone: 3.8, gatling: 1.9, cannon: 1.6 }
// Boxes you can bump into near a spot in town, each as [x0, y0, z0, x1, y1, z1].
const boxesAt = (cx, cy, r, l = []) => { const seen = new Set(); for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { const b = x >= 0 && y >= 0 && x < GW && y < GH ? grid[y * GW + x] : null; if (!b || seen.has(b)) continue; seen.add(b); const s = meshes.get(b.id)?.userData.sol; if (s) l.push(...s); else if (TOPS[b.t]) { const X = wx(b.x), Q = wz(b.y); l.push([X, 0, Q, X + TILE, TOPS[b.t], Q + TILE]) } } return l }
const inBox = (b, x, z, r, y0, y1) => x + r > b[0] && x - r < b[3] && z + r > b[2] && z - r < b[5] && y1 > b[1] && y0 < b[4]
// The building a point is inside the walls of, if any. Shots and thrown things use this.
const wallAt = (x, y, z) => { const c = cellT(x, z), b = c[0] >= 0 && c[1] >= 0 && c[0] < GW && c[1] < GH ? grid[c[1] * GW + c[0]] : null, s = b && b.t !== 'lamp' && b.t !== 'shaft' && meshes.get(b.id)?.userData.sol; if (!s) return null; for (const q of s) if (inBox(q, x, z, 0, y, y)) return b; return null }
const floorAt = (x, z, y) => { let f = 0; for (const b of boxesAt(...cellT(x, z), 0)) if (b[4] > f && b[4] <= y + .3 && inBox(b, x, z, .1, -1, 99)) f = b[4]; return f }
const roomOf = b => b && meshes.get(b.id)?.userData.room
const cellOf = (Z, x, z) => Z === 'town' ? cellT(x, z) : [Math.floor(x / TILE + zone.mine.N / 2), Math.floor(z / TILE + zone.mine.N / 2)]
const midOf = (Z, c) => Z === 'town' ? [(c[0] - PAD - W / 2 + .5) * TILE, (c[1] - PAD - H / 2 + .5) * TILE] : [(c[0] - zone.mine.N / 2 + .5) * TILE, (c[1] - zone.mine.N / 2 + .5) * TILE]
const thing = (Z, cx, cy) => { if (Z === 'mine') { const m = zone.mine; return cx >= 0 && cy >= 0 && cx < m.N && cy < m.N && m.open[cy * m.N + cx] ? null : true } if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return true; const b = grid[cy * GW + cx]; return b && !SOFT[b.t] ? b : null }
const solid = (Z, x, z, who) => { const t = thing(Z, ...cellOf(Z, x, z)); return t && !(who === 'you' && t.t === 'gate') && !(t.t === 'lamppost' && who === 'you') && !(who === 'shot' && ['wall', 'gate', 'stone', 'lamppost', 'gatling', 'cannon', 'lamp'].includes(t.t)) ? t : null }
const los = (Z, x, z, a, b, who = 'shot', skip) => { const d = Math.hypot(a - x, b - z), n = Math.ceil(d / .8); for (let i = 1; i < n; i++) { const t = solid(Z, x + (a - x) * i / n, z + (b - z) * i / n, who); if (t && t !== skip) return false } return true }
const slide = (o, Z, dx, dz, r, who) => { const X = o.x + dx; if (!solid(Z, X + Math.sign(dx) * r, o.z - r * .7, who) && !solid(Z, X + Math.sign(dx) * r, o.z + r * .7, who)) o.x = X; const q = o.z + dz; if (!solid(Z, o.x - r * .7, q + Math.sign(dz) * r, who) && !solid(Z, o.x + r * .7, q + Math.sign(dz) * r, who)) o.z = q }

export function syncTown() { // rebuild only what changed
  grid.fill(null); const seen = new Set(); zone.town.lights = []
  for (const b of S.built) { const i = st.infoOf(b); for (let y = 0; y < i.h; y++) for (let x = 0; x < i.w; x++) grid[(b.y + y + PAD) * GW + b.x + x + PAD] = b }
  for (const b of S.built) {
    const w = ['wall', 'gate', 'stone'].includes(b.t) ? [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([x, y]) => +['wall', 'gate', 'stone'].includes(st.at(b.x + x, b.y + y)?.t)).join('') : '', k = [b.t, b.x, b.y, b.lvl, b.ruin, w].join(); seen.add(b.id); const o = meshes.get(b.id)
    if (o?.userData.k !== k) { if (o) { zone.town.g.remove(o); free(o) } const m = Wd.buildingMesh(b); m.userData.k = k; meshes.set(b.id, m); zone.town.g.add(m) }
    const i = st.infoOf(b), x = wx(b.x + i.w / 2), z = wz(b.y + i.h / 2); if (b.t === 'lamp') zone.town.lights.push([new T.Vector3(x, 5, z), '#66ffb0', 60, 30, null, 1]); if (b.t === 'shaft') zone.town.lights.push([new T.Vector3(x, 1.6, z), '#3cffa0', 22, 13]); if (b.t === 'lamppost') zone.town.lights.push([new T.Vector3(x + 1, 3.2, z), '#8dffc0', 26, 16, null, 1, 0, b]); if (i.w > 1 && !b.ruin && !b.fixed && b.t !== 'farm') zone.town.lights.push([new T.Vector3(x, 2.4, z + (b.y >= H / 2 ? -4.2 : 4.2)), '#ffb050', 13, 10, null, 1]); if (i.w > 1 && !b.ruin && Wd.INDOOR[b.t]) zone.town.lights.push([new T.Vector3(x, 2.9, z), '#ffd8a0', 20, 13, null, 0, b])
  }
  for (const [k, o] of meshes) if (!seen.has(k)) { zone.town.g.remove(o); free(o); meshes.delete(k) } dirty = true
}
const addNode = (Z, k, x, z) => { const m = Wd.nodeMesh(k, R() * 1e5 | 1); m.position.set(x, 0, z); zone[Z].g.add(m); const n = { k, x, z, hp: Wd.NODEHP[k], m }; zone[Z].nodes.push(n); return n }
// The wild ground is the ring outside town that the fog gives back by day.
const wild = () => { const X = W * 2 + D.FOG.day - 3, Q = H * 2 + D.FOG.day - 3; for (let t = 0; t < 80; t++) { const x = (R() * 2 - 1) * X, z = (R() * 2 - 1) * Q; if ((Math.abs(x) > W * 2 + 2 || Math.abs(z) > H * 2 + 2) && Math.hypot(Math.max(0, Math.abs(x) - X + 9), Math.max(0, Math.abs(z) - Q + 9)) < 9 && !zone.town.nodes.some(n => Math.hypot(n.x - x, n.z - z) < 3.2)) return [x, z] } return null }
const WANT = { timber: 26, stone: 11, food: 7, oil: 3, brass: 3 }, short = k => WANT[k] - zone.town.nodes.filter(q => q.k === k).length
const regrow = () => { for (const k in WANT) for (let n = short(k); n > 0; n--) { const p = wild(); if (p) addNode('town', k, ...p) } }
// Things grow back only where the fog is thick and you can't see it happen. Trees come first.
let grow = 0
const fogGrow = dt => { if ((grow -= dt) > 0) return; grow = 2.2; const k = Object.keys(WANT).find(k => short(k) > 0), p = k && wild(); if (p && fogAt(...p) > .9 && (P.zone !== 'town' || Math.hypot(p[0] - P.x, p[1] - P.z) > 14)) addNode('town', k, ...p) }

// ---- bits, numbers, dropped things
const MAXB = 320, bitM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), MAXB), bitsL = [], dm = new T.Object3D(), dc = new T.Color(); bitM.frustumCulled = false; scene.add(bitM)
const burst = (x, y, z, c, n = 8, v = 4, s = .09, life = .6) => { for (let i = 0; i < n; i++) { if (bitsL.length >= MAXB) bitsL.shift(); bitsL.push({ x, y, z, vx: (R() - .5) * v, vy: R() * v * .8, vz: (R() - .5) * v, c, s: s * (.6 + R() * .8), l: life * (.5 + R()), g: 9 }) } }
const tracer = (a, b, c) => { const d = a.distanceTo(b), n = Math.min(14, d / 1.6 | 0); for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, (i + R()) / n); if (bitsL.length < MAXB) bitsL.push({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0, vz: 0, c, s: .035, l: .07, g: 0 }) } }
const LMAT = new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .4, blending: T.AdditiveBlending, depthWrite: false }), LG = new T.BoxGeometry(.09, 3.4, .09).translate(0, 1.7, 0)
const dropLoot = (Z, it, x, z, y = .3) => { const m = Wd.lootMesh(it), a = R() * 6.3; if (it.type !== 'res') { const l = new T.Mesh(LG, LMAT.clone()); l.material.color.set(D.RARITY[it.rar].c); l.material.opacity = .3 + it.rar * .12; l.scale.set(1 + it.rar * .5, 1 + it.rar * .3, 1 + it.rar * .5); m.add(l) } zone[Z].g.add(m); const o = { it, m, x: x + Math.cos(a) * .7, z: z + Math.sin(a) * .7, y: y + 1, vy: 3, t: 0, f: 0 }; if (Z === 'mine' ? solid(Z, o.x, o.z) : wallAt(o.x, y + .8, o.z) || thing(Z, ...cellT(x, z)) !== thing(Z, ...cellT(o.x, o.z))) { o.x = x; o.z = z } if (Z === 'town') o.f = floorAt(o.x, o.z, y + .3); zone[Z].loot.push(o); if (it.rar > 2) { sfx('rare'); ui.toast(`${D.RARITY[it.rar].n} ${st.nameOf(it).toLowerCase()} dropped`, D.RARITY[it.rar].c) } }
const unloot = (Z, o) => { zone[Z].g.remove(o.m); const l = zone[Z].loot; l.splice(l.indexOf(o), 1); free(o.m) }
export const toss = it => { const x = P.x - Math.sin(P.yaw) * 1.4, z = P.z - Math.cos(P.yaw) * 1.4, ok = P.zone === 'town' ? !wallAt(x, P.y + 1, z) : !solid('mine', x, z); dropLoot(P.zone, it, ok ? x : P.x, ok ? z : P.z, P.y) }
const gotXp = n => { if (st.learn(n)) { S.hp = Y.hp; ui.toast(`Level ${S.lvl}. One skill point to spend (K)`, '#8dffc0'); sfx('level') } }
let Y = st.you(); export const refresh = () => { Y = st.you(); S.hp = Math.min(S.hp, Y.hp); showGun() }

// ---- monsters
const power = Z => Z === 'town' ? S.day : zone.mine.lv + (S.day - 1) / 3
const spawn = (k, Z, x, z, o = {}) => { const F = FOES[k], n = power(Z), el = !F.boss && R() < .05 + n * .006 ? 1 + (R() < .3) : 0, s = 1 + el * .16, m = sprite(k, F, s), hp = F.hp * (1 + (n - 1) * .16) * [1, 2.6, 4.5][el]; if (el) m.material.color.set(['', '#ffd0ff', '#ffd090'][el]); zone[Z].g.add(m); const f = { k, F, Z, x, z, m, s, el, hp, max: hp, dmg: F.dmg * (1 + (n - 1) * .07) * (1 + el * .3), ang: R() * 6.3, step: R() * 4, cd: R(), awake: Z === 'town', slow: 0, burn: 0, flash: 0, dead: 0, atk: 0, cry: R() * 6, off: R() * 6.3, ...o }; foes.push(f); return f }
const noise = r => { for (const f of foes) if (!f.awake && f.Z === P.zone && Math.hypot(f.x - P.x, f.z - P.z) < r) { f.awake = true; if (R() < .4) sfx('growl') } }
const litBy = (Z, x, z) => Z === 'town' && st.isNight() && S.built.some(b => b.t === 'lamppost' && b.lit && Math.hypot(wx(b.x + .5) - x, wz(b.y + .5) - z) < 11 * (st.knows('aether') ? 1.5 : 1))
export function hurtFoe(f, n, o = {}) {
  if (f.dead) return; if (litBy(f.Z, f.x, f.z) || flares.some(q => q.Z === f.Z && Math.hypot(q.x - f.x, q.z - f.z) < 9)) n *= 1.25
  f.hp -= n; f.awake = true; f.flash = .09; if (o.mine) { target = { f, t: 2.5 }; if (!o.quiet) ui.pop(new T.Vector3(f.x, f.F.h * f.s * .8, f.z).project(cam), Math.round(n), o.crit) }
  if (f.F.boss && !f.half && f.hp < f.max / 2) { f.half = 1; ui.toast('The Foreman calls the shift up', '#ff7a5a'); sfx('roar'); for (let i = 0; i < 6; i++) spawn('pale', f.Z, f.x + (R() - .5) * 6, f.z + (R() - .5) * 6) }
  if (f.hp > 0) return; f.dead = .001; S.kills++; f.m.castShadow = false; burst(f.x, f.F.h * .5, f.z, f.k === 'jumper' ? '#a8201a' : '#7a1420', 16, 6, .13); sfx('die', f); gotXp(f.F.xp * (1 + f.el) * (1 + power(f.Z) * .05)); if (st.relic().finger) S.hp = Math.min(Y.hp, S.hp + 6)
  if (f.i !== undefined && f.Z === 'mine') zone.mine.rec.dead.push(f.i)
  const luck = Y.luck + (st.gunStats(gun() || S.guns[0] || S.guns[1] || { base: 'revolver', rar: 0, lv: 1, up: 0, parts: {}, perks: {} }).luck || 0) + f.el * 25, far = st.far(f.Z === 'mine' ? zone.mine.lv : 0), lv = st.lootLv(f.Z === 'mine' ? zone.mine.lv + (zone.mine.lv > 5 ? 2 : 0) : 0)
  if (f.F.boss) { S.flag.boss = 1; for (let i = 0; i < 3; i++) dropLoot(f.Z, st.loot(luck + 30, lv + 2, [3, 2, 1][i], far), f.x, f.z); dropLoot(f.Z, { type: 'res', base: 'aether', n: 5 }, f.x, f.z); ui.toast('The Foreman is down', '#ffb65a') } else if (R() < (f.el ? .6 : f.F.drop * .4)) dropLoot(f.Z, st.loot(luck, lv, f.el, far), f.x, f.z); else if (R() < .3) dropLoot(f.Z, { type: 'res', base: 'rounds', n: 8 + R() * 14 | 0 }, f.x, f.z)
}
function boom(Z, x, z, r, n, bad, mine) { // bad also hurts you and the town
  if (Z === P.zone) { burst(x, .8, z, '#ffd060', 24, 11, .22, .5); burst(x, .8, z, '#ff6a2a', 26, 8, .28, .7); burst(x, 1, z, '#4a3a34', 14, 5, .34, 1.1); flash.position.set(x, 1.6, z); flash.intensity = 90; sfx('boom', { x, z, Z }); const d = Math.hypot(P.x - x, P.z - z); if (!calm) P.kick += Math.max(0, .12 - d * .008); if (d < r && bad) hurtYou(n * (1 - d / r * .6)) }
  for (const f of [...foes]) if (f.Z === Z && !f.dead) { const d = Math.hypot(f.x - x, f.z - z); if (d < r + f.F.r) hurtFoe(f, n * (1.3 - d / r * .5), { mine: mine && d < 30, quiet: 0 }) }
  if (bad && Z === 'town') for (const b of [...S.built]) { const i = st.infoOf(b); if (Math.hypot(wx(b.x + i.w / 2) - x, wz(b.y + i.h / 2) - z) < r + i.w * 1.6) hurtTown(b, n * 1.6) }
}
function hurtTown(b, n) {
  if ((b.fixed && b.t !== 'lamp') || b.ruin || b.hp <= 0) return; b.hp -= n; if (b.hp > 0) return; const i = st.infoOf(b), x = wx(b.x + i.w / 2), z = wz(b.y + i.h / 2); if (P.zone === 'town') burst(x, 1.5, z, '#8a5a34', 26, 8, .24, 1); sfx('crash', { x, z, Z: 'town' })
  if (b.t === 'lamp') { b.hp = 0; let k = 0; for (const r in S.res) { const q = Math.floor(S.res[r] * .3); S.res[r] -= q; k += q } ui.toast(`The town lamp went out. The fog is coming in, and ${k} goods are gone from the stores`, '#ff7a5a'); sfx('bell') }
  else if (['wall', 'gate', 'stone', 'lamppost', 'gatling', 'cannon'].includes(b.t)) S.built.splice(S.built.indexOf(b), 1); else { b.ruin = 1; b.lvl = 1; b.hp = D.BUILD[b.t].hp * .5; st.fixJobs(); ui.toast(`The ${D.BUILD[b.t].n.toLowerCase()} is wrecked. You can restore it`, '#ff7a5a') } syncTown()
}
function hurtYou(n) { if (P.dead || P.inv > 0) return; n *= (1 - Y.armour / 100) * (st.relic().curse ? 1.25 : 1); S.hp -= n; P.hurt = Math.min(1, P.hurt + n / 22); sfx('hurt'); P.calm = 0; if (S.hp <= 0) fall() }
function fall() {
  S.hp = 0; P.dead = 3.6; const saint = P.zone === 'mine' && st.relic().saint, k = saint ? 0 : st.up('chapel').length ? .25 : .5; let n = 0
  if (k) for (const o of [...S.pack]) if (o.type === 'res') { const q = Math.ceil(o.n * k); o.n -= q; n += q; if (!o.n) st.drop(S.pack, o) } ui.fell(saint ? 'The saint carried you up. You kept everything.' : n ? `You dropped ${n} goods on the way out. Your guns and clothes made it.` : 'Somebody dragged you back to the lamp.'); sfx('fall')
}

// Paths: how far every cell is from a goal. Walls count as distance, so monsters chew the weakest way in.
const fields = { lamp: null, you: null, key: '' }
function field(Z, goals) { const w = Z === 'town' ? GW : zone.mine.N, h = Z === 'town' ? GH : zone.mine.N, d = new Float32Array(w * h).fill(1e6), q = []; for (const [x, y] of goals) if (x >= 0 && y >= 0 && x < w && y < h) { d[y * w + x] = 0; q.push(y * w + x) } for (let i = 0; i < q.length && i < 40000; i++) { const c = q[i], x = c % w, y = c / w | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Q = y + b; if (X < 0 || Q < 0 || X >= w || Q >= h) continue; const t = thing(Z, X, Q); if (t && (t === true || (t.fixed && t.t !== 'lamp'))) continue; const n = d[c] + 1 + (t ? 1.5 + (t.ruin ? 9 : t.hp / 38) : 0); if (n < d[Q * w + X] - .01) { d[Q * w + X] = n; q.push(Q * w + X) } } } return { d, w, h } }
const lampB = () => S.built.find(b => b.t === 'lamp')
function plan() { if (dirty) { dirty = false; const l = lampB(), g = []; if (l.hp > 0) g.push([l.x + PAD, l.y + PAD]); else for (const b of S.built) if (!b.fixed && !b.ruin && st.infoOf(b).w > 1) g.push([b.x + PAD, b.y + PAD]); if (!g.length) g.push([PAD + 9, PAD + 6]); fields.lamp = field('town', g); fields.key = '' } const c = cellOf(P.zone, P.x, P.z), k = P.zone + c + P.in?.id; if (k !== fields.key) { fields.key = k; const d = P.in && doorOf(roomOf(P.in)); fields.you = field(P.zone, d ? [cellT(d.x - .5, d.z), cellT(d.x + .5, d.z)] : [c]) } }
// Where to stand outside a door, and the way through it. Monsters walk in and out by it.
const doorOf = r => ({ x: r.bx + r.s * r.dx, z: r.bz + r.s * r.out })
const through = (f, r, want) => { const lx = (f.x - r.bx) * r.s, lz = (f.z - r.bz) * r.s, to = (x, z) => [r.bx + r.s * x, r.bz + r.s * z], off = Math.abs(lx - r.dx) > .5; if (want) return lz < r.dz - .7 ? [P.x, P.z] : off && lz > r.dz + .7 ? to(r.dx, r.out) : to(r.dx, r.dz - 1.1); if (lz > r.out - .3) { f.in = null; return to(r.dx, r.out + 1) } return off && lz < r.dz ? to(r.dx, r.dz - .9) : to(r.dx, r.out + .5) }
function stepTo(f, F) { const c = cellOf(f.Z, f.x, f.z); let best = null, bd = c[0] >= 0 && c[1] >= 0 && c[0] < F.w && c[1] < F.h ? F.d[c[1] * F.w + c[0]] : 1e6; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = c[0] + a, Q = c[1] + b; if (X < 0 || Q < 0 || X >= F.w || Q >= F.h) continue; if (a && b && (thing(f.Z, X, c[1]) || thing(f.Z, c[0], Q) || thing(f.Z, X, Q))) continue; const v = F.d[Q * F.w + X] + (a && b ? .3 : 0); if (v < bd) { bd = v; best = [X, Q] } } return best }

function foeStep(f, dt) {
  const F = f.F; if (f.dead) { f.dead += dt; frame(f.m, f.x, f.z, f.ang, 5); if (f.dead > 5) f.m.position.y -= dt * .3; if (f.dead > 7) f.gone = 1; return }
  if (f.burn > 0) { f.burn -= dt; f.hp -= f.bdmg * dt; if (R() < dt * 14) burst(f.x, F.h * R(), f.z, '#ff8a3a', 1, 1, .12); if (f.hp <= 0) return hurtFoe(f, 1, { mine: 1, quiet: 1 }) } f.slow = Math.max(0, f.slow - dt); f.flash -= dt; f.m.material.emissive.setScalar(f.flash > 0 ? .9 : 0)
  if (st.knows('aether') && litBy(f.Z, f.x, f.z)) f.hp -= dt * 6
  const here = f.Z === P.zone && !P.dead, dx = P.x - f.x, dz = P.z - f.z, d = here ? Math.hypot(dx, dz) : 1e3; let gx, gz, goal = null, atk = null, mv = 1; const flat = P.y < 1.7
  if (!f.awake) { if (d < 4 || (d < 11 && P.lamp && S.oil > 0 && los(f.Z, f.x, f.z, P.x, P.z))) f.awake = true; else { f.step += dt * .3; f.ang += Math.sin(f.off + f.step) * dt * .4; f.m.position.set(f.x, 0, f.z); frame(f.m, f.x, f.z, f.ang, 0); return } }
  const bell = decoys.find(q => q.Z === f.Z && Math.hypot(q.x - f.x, q.z - f.z) < 26), see = here && d < 46 && (P.in || f.in ? f.in === P.in : los(f.Z, f.x, f.z, P.x, P.z, 'foe', P.on)), hunt = here && (f.Z === 'mine' || d < (f.k === 'jumper' ? 24 : 13) || f.hunt), ranged = F.reach > 5, high = here && P.high && !ranged && !F.boss, door = P.in && F.h < 3 && doorOf(roomOf(P.in))
  if (f.in && !roomOf(f.in)) f.in = null; if (!f.in && hunt && door && Math.hypot(f.x - door.x, f.z - door.z) < 1.6) f.in = P.in
  if (f.in) { const stay = hunt && f.in === P.in; goal = through(f, roomOf(f.in), stay); if (stay && flat && d < F.reach) { atk = 'you'; mv = ranged && d < 4 ? -.3 : 0 } }
  else if (bell && !F.boss) { goal = [bell.x, bell.z]; if (Math.hypot(bell.x - f.x, bell.z - f.z) < 1.4) mv = 0 }
  else if (hunt && P.in && Math.hypot(f.x - doorOf(roomOf(P.in)).x, f.z - doorOf(roomOf(P.in)).z) < 5) { const q = doorOf(roomOf(P.in)); goal = [q.x, q.z]; if (!door && !P.in.fixed && Math.hypot(f.x - q.x, f.z - q.z) < 2.5) atk = P.in }
  else if (hunt) { if (see && !high) { goal = [P.x, P.z]; if (d < F.reach) { atk = 'you'; mv = ranged && d < F.reach * .8 ? (d < 6 ? -.6 : .15) : 0 } } else { const n = stepTo(f, fields.you) || (f.Z === 'town' && stepTo(f, fields.lamp)); if (n) { goal = midOf(f.Z, n); const t = thing(f.Z, ...n); if (t && t !== true) atk = t } } }
  else if (f.Z === 'town') { const n = stepTo(f, fields.lamp); if (n) { goal = midOf('town', n); const t = thing('town', ...n); if (t && t !== true) atk = t } else mv = 0 }
  if (goal) { gx = goal[0] - f.x; gz = goal[1] - f.z; const l = Math.hypot(gx, gz) || 1; gx /= l; gz /= l; if (atk && atk !== 'you' && l < 2.4 + F.r + .5) mv = 0; else if (atk && atk !== 'you') atk = null } else { gx = gz = 0; mv = 0 }
  if (goal) { const a = Math.atan2(gx, gz); f.ang += Math.atan2(Math.sin(a - f.ang), Math.cos(a - f.ang)) * Math.min(1, dt * 7) }
  let sx = 0, sz = 0; for (const o of foes) if (o !== f && !o.dead && o.Z === f.Z) { const X = f.x - o.x, Q = f.z - o.z, q = X * X + Q * Q, r = f.F.r + o.F.r + .25; if (q < r * r && q > .0001) { const l = Math.sqrt(q); sx += X / l * (r - l) * 3; sz += Q / l * (r - l) * 3 } }
  const lit = litBy(f.Z, f.x, f.z), sp = F.sp * (f.slow > 0 ? .55 : 1) * (lit ? .8 : 1) * (f.atk > 0 && !ranged && !(f.lunge > 0) ? .15 : 1) * (F.boss && f.half ? 1.35 : 1), wob = f.k === 'pale' ? Math.sin(f.step * 1.7 + f.off) * .35 : 0
  if (F.leap) { f.lc = (f.lc ?? R() * 2) - dt; if (f.lunge > 0) { f.lunge -= dt; mv = 2.7; f.atk = Math.max(f.atk, .1) } else if (see && flat && !high && d > 3 && d < F.leap && f.lc < 0 && f.slow <= 0) { f.lunge = .42; f.lc = 2.6 + R() * 1.6; f.cd = Math.min(f.cd, .2); sfx('snap', f) } }
  if (f.in) { f.x += (gx * sp * mv + sx) * dt; f.z += (gz * sp * mv + sz) * dt; const q = roomOf(f.in); if (q && (f.z - q.bz) * q.s < q.dz - .3) f.x = q.bx + q.s * clamp((f.x - q.bx) * q.s, q.x0, q.x1) } else slide(f, f.Z, ((gx - gz * wob) * sp * mv + sx) * dt, ((gz + gx * wob) * sp * mv + sz) * dt, Math.min(F.r, .8), 'foe')
  if (Math.abs(mv) > .1) f.step += dt * sp * 1.5; f.cd -= dt; if (f.atk > 0) f.atk -= dt
  if (atk && f.cd <= 0) { f.cd = F.rate * (.85 + R() * .3); f.atk = .38; f.at = atk; f.hitIn = F.boss ? .3 : .2 }
  if (f.hitIn > 0 && (f.hitIn -= dt) <= 0) {
    if (f.at === 'you') { if (ranged) { const y = 1.5 * f.s, v = f.k === 'jumper' ? 26 : 13, a = new T.Vector3(f.x, y, f.z), t = new T.Vector3(P.x + (R() - .5) * 1.5, P.y + 1.2, P.z + (R() - .5) * 1.5).sub(a).normalize().multiplyScalar(v); shots.push({ Z: f.Z, x: a.x, y, z: a.z, vx: t.x, vy: t.y, vz: t.z, n: f.dmg, l: 2, c: F.bolt, m: null }); sfx(f.k === 'jumper' ? 'far' : 'bolt', f) } else if (d < F.reach + .7 && (flat || F.boss) && f.in === P.in) { hurtYou(f.dmg); if (F.boss) { P.vx += gx * 12; P.vz += gz * 12; P.kick += calm ? 0 : .1 } } }
    else if (f.at?.id) { hurtTown(f.at, f.dmg * (ranged ? .8 : 1.1) * (F.boss ? 3 : 1)); sfx('chop', f) }
  }
  f.cry -= dt; if (f.cry < 0) { f.cry = 5 + R() * 9; if (d < 26) sfx(f.k === 'hound' ? 'howl' : f.k === 'jumper' ? 'mutter' : 'growl', f) }
  f.m.position.set(f.x, (f.in ? .28 : 0) + (f.lunge > 0 ? Math.sin(f.lunge / .42 * Math.PI) * .7 : 0), f.z); if (f.Z === P.zone) frame(f.m, f.x, f.z, f.ang, f.atk > 0 ? 4 : (f.step | 0) % 4)
}

// ---- night and raids
const edge = side => { const a = (R() - .5) * .7, X = GW * TILE / 2 - 3, Z = GH * TILE / 2 - 3; return [[a * 2 * X, -Z], [X, a * 2 * Z], [a * 2 * X, Z], [-X, a * 2 * Z]][side] }
const SIDES = ['north', 'east', 'south', 'west'], mouth = () => { const b = S.built.find(o => o.t === 'shaft'); return [wx(b.x + 1) + (R() - .5) * 3, wz(b.y + 2) + 1.4 + R()] }
function nightfall() {
  let left = 6 + S.day * 4.2; spawns = []; const list = ['pale']; if (S.day > 1) list.push('jumper'); if (S.day > 2) list.push('hound'); if (S.day > 3) list.push('lamplighter'); sideN = R() * 4 | 0; const s2 = S.day > 3 ? (sideN + 1 + (R() * 3 | 0)) % 4 : sideN
  if (S.day % 5 === 0) { spawns.push({ k: 'foreman', at: 30, side: -1 }); left *= .7 } while (left > 0) { const k = R() < .5 ? 'pale' : pick(list), w = R() * 4 | 0; spawns.push({ k, at: 4 + w * 22 + R() * 9, side: R() < .34 ? -1 : R() < .7 ? sideN : s2 }); left -= FOES[k].cost } spawns.sort((a, b) => a.at - b.at)
  for (const b of S.built) if (b.t === 'lamppost') { b.lit = S.res.oil >= 1; if (b.lit) S.res.oil-- } const cold = S.built.filter(b => b.t === 'lamppost' && !b.lit).length; if (cold) ui.toast(`No oil for ${cold} mini lamp${cold > 1 ? 's' : ''}`, '#ff7a5a', 6); ui.toast(`Night ${S.day}. They’re coming from the ${SIDES[sideN]}${s2 !== sideN ? ` and ${SIDES[s2]}` : ''}, and up the shaft`, '#ff9a5a', 6); if (S.day % 5 === 0) ui.toast('The ground is shaking. The Foreman is on his way up', '#ff5a4a', 7); sfx('bell'); syncTown()
}
function dawn() {
  S.day++; S.t = 0; spawns = []; for (const f of foes) if (f.Z === 'town' && !f.dead) { f.dead = .001; if (P.zone === 'town') burst(f.x, 1, f.z, '#ffe0a0', 12, 4) } for (const b of S.built) delete b.lit; const l = lampB(); l.hp = st.maxHp(l); S.raid = 60 + R() * 90; S.raided = false; const cut = short('timber'); regrow(); st.stock(); gotXp(20 + S.day * 6); syncTown(); st.save(); ui.toast(`Day ${S.day}. You lasted the night`, '#ffe08a', 5); ui.toast(cut > 0 ? 'The fog is drawing back, and it left new trees. The store has new stock' : 'The fog is drawing back. The store has new stock', '#8dffc0', 5); sfx('level')
}
function raid() { S.raided = true; const under = R() < .45 || S.day === 1, n = 2 + Math.min(4, S.day / 3 | 0), s = R() * 4 | 0; for (let i = 0; i < n; i++) spawn(under ? 'pale' : 'jumper', 'town', ...(under ? mouth() : edge(s))); ui.toast(under ? 'Something small climbed out of the shaft' : `Claim jumpers coming in from the ${SIDES[s]}`, '#ffb65a'); sfx('bell') }
let saveT = 20
const fogLamps = () => S.built.filter(b => b.hp > 0 && (b.t === 'lamp' || (b.t === 'lamppost' && b.lit))).map(b => [b.id, wx(b.x + .5), wz(b.y + .5), b.t === 'lamp' ? D.FOG.lamp * (.6 + .4 * b.hp / st.maxHp(b)) : D.FOG.mini * (st.knows('aether') ? 1.5 : 1)])
function clock(dt) {
  const was = S.t; S.t += dt; if (S.raid === undefined) S.raid = 95; if (P.zone === 'mine' && S.t < DAY) S.raid = Math.max(S.raid, S.t + 20); // nothing comes by day while you are below
  if (!S.raided && S.t > S.raid && S.t < DAY - 40) raid(); if (was < DAY - 8 && S.t >= DAY - 8) ui.toast('The fog is coming in. Stay near a lamp', '#8dffc0', 5); if (S.t > DAY || S.t < 12) fogGrow(dt)
  if (S.t > DAY) for (const b of S.built) if (b.t === 'lamppost' && b.lit === undefined && S.res.oil >= 1) { b.lit = true; S.res.oil-- }
  setFog(S.t, fogLamps(), dt); if ((saveT -= dt) < 0) { saveT = 20; keepMine(); st.save() }
  if (was < DAY - 30 && S.t >= DAY - 30) { ui.toast('Thirty seconds to sundown', '#ffb65a', 5); sfx('bell') } if (was < DAY && S.t >= DAY) nightfall()
  if (S.t >= DAY) { const n = S.t - DAY; while (spawns.length && spawns[0].at < n) { const s = spawns.shift(); if (foes.filter(f => !f.dead && f.Z === 'town').length > 34) { s.at = n + 5; spawns.push(s); break } spawn(s.k, 'town', ...(s.side < 0 ? mouth() : edge(s.side))) } if (!spawns.length && n > 20 && !foes.some(f => f.Z === 'town' && !f.dead) && S.t < DAY + NIGHT - 12) { S.t = DAY + NIGHT - 12; ui.toast('That’s all of them', '#8dffc0') } if (S.t >= DAY + NIGHT) dawn() }
}

// ---- the mine
export function descend(lv) {
  if (zone.mine) leaveMine(); const rec = st.level(lv, Wd.newSeed()), m = Wd.makeMine(lv, rec.seed); zone.mine = { ...m, g: m.group, nodes: [], loot: [], lights: m.lights, rec, seen: Uint8Array.from({ length: m.N * m.N }, (_, i) => +(rec.seen[i] || 0)) }; scene.add(m.group)
  m.nodes.forEach((n, i) => { const l = m.lights.find(o => o[4] === n); if ((n.k === 'box' ? rec.boxes : rec.gone).includes(i)) { if (l) l[4] = { hp: 0 }; return } const q = addNode('mine', n.k, n.x, n.z); q.i = i; if (l) l[4] = q })
  m.foes.forEach((f, i) => { if (!rec.dead.includes(i)) spawn(f.k, 'mine', f.x, f.z, { awake: false, i }) }); for (const o of rec.loot) dropLoot('mine', o.it, o.x, o.z)
  if (S.t < DAY) for (const f of foes) if (f.Z === 'town') f.gone = 1; cull(); S.at = lv
  zone.town.g.visible = false; P.zone = 'mine'; { const o = [[0, 2.6], [2.6, 0], [0, -2.6], [-2.6, 0]].find(([a, b]) => !solid('mine', m.start[0] + a * 1.9, m.start[1] + b * 1.9)) || [0, 2.2]; P.x = m.start[0] + o[0]; P.z = m.start[1] + o[1]; P.yaw = Math.atan2(-o[0], -o[1]); P.pitch = 0 } P.vx = P.vz = 0; P.y = P.vy = P.off = 0; P.on = P.in = P.climb = null; P.high = false; S.deep = Math.max(S.deep, lv); fields.key = ''; P.inv = 1.5; ui.toast(`Level ${lv}`, '#8dffc0'); sfx('winch'); post.uniforms.fade.value = 0; scout(); st.save()
}
// Writes the level you are on into the save.
const keepMine = () => { const m = zone.mine; if (m) { m.rec.seen = m.seen.join(''); m.rec.loot = m.loot.slice(-30).map(l => ({ it: l.it, x: l.x, z: l.z })) } }
// Marks what you can see from here on the map.
const scout = () => { const m = zone.mine, [cx, cy] = cellOf('mine', P.x, P.z); for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 4; x <= cx + 4; x++) { if (x < 0 || y < 0 || x >= m.N || y >= m.N || m.seen[y * m.N + x] || !m.open[y * m.N + x] || Math.hypot(x - cx, y - cy) > 4.3) continue; if (los('mine', P.x, P.z, ...midOf('mine', [x, y]))) m.seen[y * m.N + x] = 1 } }
function leaveMine() { keepMine(); for (const L of [shots, thrown, decoys, flares]) for (let i = L.length; i--;) if (L[i].Z === 'mine') { const o = L[i].o; if (o) { o.parent?.remove(o); free(o) } L.splice(i, 1) } for (const f of foes) if (f.Z === 'mine') f.gone = 1; cull(); scene.remove(zone.mine.g); free(zone.mine.g); zone.mine = null }
function ascend(x, z) { leaveMine(); P.y = P.vy = P.off = 0; P.zone = 'town'; zone.town.g.visible = true; const b = S.built.find(o => o.t === 'shaft'); P.x = x ?? wx(b.x + 1); P.z = z ?? wz(b.y + 2) + 2; P.yaw = Math.PI; P.vx = P.vz = 0; fields.key = ''; P.inv = 1.5; sfx('winch'); post.uniforms.fade.value = 0; st.save() }
const cull = () => { for (let i = foes.length; i--;) if (foes[i].gone) { const f = foes[i]; f.m.parent?.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); foes.splice(i, 1) } }

// ---- hands about town
let keeper = null
function hands(dt) {
  const kp = S.built.map(b => meshes.get(b.id)?.userData.keeper).find(Boolean); if (kp) { if (!keeper) { keeper = sprite('hand', { ppm: 42, mid: 1.06 }); zone.town.g.add(keeper) } keeper.position.set(kp[0], .28, kp[1]); frame(keeper, ...kp, Math.atan2(P.x - kp[0], P.z - kp[1]), 0) }
  const n = Math.min(10, st.hands()), night = st.isNight(), gu = S.jobs.guard || 0; while (folk.length < n) { const m = sprite('hand', { ppm: 42, mid: 1.06 }); zone.town.g.add(m); folk.push({ m, x: (R() - .5) * 20, z: 2 + R() * 6, ang: 0, step: 0, cd: 0, gx: 0, gz: 4 }) } while (folk.length > n) { const f = folk.pop(); zone.town.g.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose() }
  folk.forEach((f, i) => {
    const guard = i < gu; f.m.visible = !night || guard; if (!f.m.visible) return; const X = f.gx - f.x, Q = f.gz - f.z, l = Math.hypot(X, Q); if (l < 1 || (f.t = (f.t || 0) + dt) > 9) { f.t = 0; f.wait = R() * 4; const a = R() * 6.3; f.gx = guard && night ? wx(10.5) + Math.cos(a) * 7 : (R() - .5) * 62; f.gz = guard && night ? wz(7.5) + Math.sin(a) * 5 : (R() - .5) * 13 } if ((f.wait -= dt) > 0) { frame(f.m, f.x, f.z, f.ang, 0) } else { const a = Math.atan2(X, Q); f.ang = a; slide(f, 'town', X / l * 2 * dt, Q / l * 2 * dt, .5, 'you'); f.step += dt * 4; frame(f.m, f.x, f.z, f.ang, (f.step | 0) % 4) } f.m.position.set(f.x, 0, f.z)
    if (guard && (f.cd -= dt) < 0) { const q = closest('town', f.x, f.z, 20); if (q) { f.cd = 1; f.ang = Math.atan2(q.x - f.x, q.z - f.z); hurtFoe(q, 14 * (1 + S.day * .05) * (1 + Y.militia)); if (P.zone === 'town') { tracer(new T.Vector3(f.x, 1.5, f.z), new T.Vector3(q.x, 1, q.z), '#ffe0a0'); sfx('far', { ...f, Z: 'town' }) } } }
  })
}
const closest = (Z, x, z, r) => { let b = null, d = r; for (const f of foes) if (f.Z === Z && !f.dead && f.awake) { const q = Math.hypot(f.x - x, f.z - z); if (q < d && los(Z, x, z, f.x, f.z)) { d = q; b = f } } return b }
function turrets(dt) { for (const b of S.built) { const g = D.BUILD[b.t]?.gun; if (!g || b.hp <= 0) continue; b.cd = (b.cd || 0) - dt; const x = wx(b.x + .5), z = wz(b.y + .5), q = closest('town', x, z, g.reach); if (!q) continue; const h = meshes.get(b.id)?.userData.head; if (h) h.rotation.y = Math.atan2(x - q.x, z - q.z) - h.parent.rotation.y; if (b.cd > 0 || S.res.rounds < 1) continue; b.cd = 1 / g.rate; S.res.rounds -= b.t === 'cannon' ? 2 : .25; const n = g.dmg * (1 + (b.lvl - 1) * .5) * (1 + Y.militia); if (g.boom) boom('town', q.x, q.z, g.boom, n); else hurtFoe(q, n); if (P.zone === 'town') { tracer(new T.Vector3(x, 2, z), new T.Vector3(q.x, 1, q.z), '#ffe0a0'); sfx('far', { x, z, Z: 'town' }) } } }

// ---- you
const hold = new T.Group(); hs.add(hold); let held = null
export const gun = () => P.slot < 2 ? S.guns[P.slot] : null
function showGun() { if (held) { hold.remove(held); free(held) } const g = gun(), cl = S.eq.clothes ? D.GEAR[S.eq.clothes.base].c : '#a8352a'; held = g ? gunModel(g, cl) : pickModel(P.slot === 2 ? 1 : 0, cl); hold.add(held) }
export const swap = n => { if (P.slot === n) return; if (n < 2 && !S.guns[n]) return ui.toast('Nothing in that holster'); P.slot = n; P.load = 0; P.cd = .25; P.draw = 1; showGun(); sfx('click') }
export function reload() { const g = gun(); if (!g || P.load > 0) return; const s = st.gunStats(g); if (g.mag >= s.mag) return; if (!st.count('rounds')) return ui.toast('No rounds. The depot has more', '#ffb65a'); P.load = s.load; P.loadT = s.load; sfx('load') }
const dir = new T.Vector3(), rgt = new T.Vector3(), upv = new T.Vector3()
function fire() {
  const g = gun(), s = st.gunStats(g); if (P.load > 0) return; if (g.mag < 1) { sfx('dry'); P.cd = .25; return reload() } P.shots++; const last = g.mag === 1 && Y.last; if (!(st.relic().watch && P.shots % 5 === 0)) g.mag--; P.cd = 1 / s.rate; if (!calm) P.kick += Math.min(.07, .014 + s.dmg * s.pel * .0003); P.recoil = 1; P.click = false; S.flag.shot = 1; noise(28); sfx('shot', { b: g.base })
  cam.getWorldDirection(dir); rgt.set(1, 0, 0).applyQuaternion(cam.quaternion); upv.set(0, 1, 0).applyQuaternion(cam.quaternion); const o = cam.position, tip = o.clone().addScaledVector(dir, 1).addScaledVector(rgt, .2 * (1 - P.aim)).addScaledVector(upv, -.16); flash.position.copy(tip); flash.intensity = 34; hflash.intensity = 3.5
  for (let i = 0; i < s.pel; i++) {
    const k = s.spread * (1 - P.aim * .62) * (P.sprint ? 1.6 : 1) * Math.PI / 180, a = R() * 6.3, q = Math.sqrt(R()) * k, d = dir.clone().addScaledVector(rgt, Math.cos(a) * q).addScaledVector(upv, Math.sin(a) * q).normalize(); let end = s.reach; const town = P.zone === 'town', dt = town ? .2 : .5; for (let t = dt; t < s.reach; t += dt) { const y = o.y + d.y * t; if (y < 0) { end = t; break } if (town ? y < 14 && wallAt(o.x + d.x * t, y, o.z + d.z * t) : y < 5 && solid(P.zone, o.x + d.x * t, o.z + d.z * t, 'shot')) { end = t; break } }
    const hits = []; for (const f of foes) { if (f.dead || f.Z !== P.zone) continue; const X = f.x - o.x, Q = f.z - o.z, h = d.x * d.x + d.z * d.z || 1e-6, t = (X * d.x + Q * d.z) / h; if (t < 0 || t > end) continue; const y = o.y + d.y * t; if (Math.hypot(o.x + d.x * t - f.x, o.z + d.z * t - f.z) < f.F.r * f.s + .12 && y > -.1 && y < f.F.h * f.s + .1) hits.push([t, f, y]) } hits.sort((a, b) => a[0] - b[0])
    for (const [t, f, y] of hits.slice(0, 1 + s.pierce)) { end = t; const head = y > f.F.h * f.s * .72, crit = R() * 100 < s.crit; let n = s.dmg * (head ? 1.5 : 1) * (crit ? 2 : 1) * (last ? 3 : 1); if (s.night && (st.isNight() || P.zone === 'mine')) n *= 1 + s.night / 100; const p = o.clone().addScaledVector(d, t); burst(p.x, p.y, p.z, f.k === 'jumper' ? '#c02a20' : f.k === 'lamplighter' ? '#6dffb0' : '#8a1a28', 5, 4, .08); if (s.burn) { f.burn = 3; f.bdmg = s.dmg * s.pel * s.burn / 100 } if (s.slow) f.slow = Math.max(f.slow, s.slow / 14); if (s.leech) S.hp = Math.min(Y.hp, S.hp + n * s.leech / 100); hurtFoe(f, n, { mine: 1, crit: crit || head }); sfx(crit || head ? 'crit' : 'hit'); if (R() * 100 < s.chain) { const c = foes.find(c => c !== f && !c.dead && c.Z === f.Z && Math.hypot(c.x - f.x, c.z - f.z) < 8); if (c) { tracer(p, new T.Vector3(c.x, 1, c.z), '#8fe4ff'); hurtFoe(c, n * .6, { mine: 1 }) } } if (R() * 100 < s.boom) boom(P.zone, f.x, f.z, 3, n * .8, 0, 1) }
    const e = o.clone().addScaledVector(d, end); tracer(tip, e, '#ffe9b0'); if (!hits.length && end < s.reach) burst(e.x, e.y, e.z, P.zone === 'mine' ? '#a89080' : '#d0a070', 4, 3, .07, .4)
  }
}
const nodeAt = r => { if (P.y > 2.2) return null; cam.getWorldDirection(dir); let b = null, d = r; for (const n of zone[P.zone].nodes) { const X = n.x - P.x, Q = n.z - P.z, l = Math.hypot(X, Q), L = Math.hypot(dir.x, dir.z) || 1; if (l < d && (l < 1.1 || (X * dir.x + Q * dir.z) / l / L > .72)) { d = l; b = n } } return b }
function swing() {
  P.cd = .52 / (1 + Y.mine / 100); P.swing = 1; P.click = false; noise(12); cam.getWorldDirection(dir); let hit = false
  for (const f of foes) if (!f.dead && f.Z === P.zone) { const X = f.x - P.x, Q = f.z - P.z, l = Math.hypot(X, Q); if (l < 2.7 + f.F.r && P.y < 2.2 && (X * dir.x + Q * dir.z) / (l || 1) > .55) { hurtFoe(f, 24 * (1 + S.lvl * .06) * (1 + Y.dmg / 100), { mine: 1 }); hit = true; sfx('hit'); break } }
  if (hit) return; const n = nodeAt(3.4); if (!n) return sfx('whoosh'); n.hp--; n.shake = .16; const c = n.k === 'box' ? '#e6b84c' : D.RES[n.k].c; burst(n.x, 1, n.z, c, 7, 4, .1); sfx(n.k === 'timber' || n.k === 'box' ? 'chop' : 'mine'); if (n.hp > 0) return
  const Z = zone[P.zone]; Z.nodes.splice(Z.nodes.indexOf(n), 1); if (n.i !== undefined) (n.k === 'box' ? Z.rec.boxes : Z.rec.gone).push(n.i); Z.g.remove(n.m); free(n.m); burst(n.x, .8, n.z, c, 16, 6, .14); sfx('break'); if (n.k === 'timber') S.flag.cut = 1
  if (n.k === 'box') { const dp = P.zone === 'mine' ? Z.lv : 0, lv = st.lootLv(dp); for (let i = 0; i < 1 + (R() < .25); i++) dropLoot(P.zone, st.loot(Y.luck + 10, lv, 0, st.far(dp)), n.x, n.z); if (R() < .6) dropLoot(P.zone, { type: 'res', base: 'rounds', n: 24 }, n.x, n.z); return }
  give(n.k, Math.round(Wd.NODEGIVE[n.k] * (1 + Y.haul / 100) * (P.zone === 'mine' ? 1 + Z.lv * .07 : 1)), n.x, n.z); gotXp(2)
}
function give(base, n, x, z) { const left = st.add(S.pack, { type: 'res', base, n }); if (n - left) ui.toast(`+${n - left} ${D.RES[base].n.toLowerCase()}`, D.RES[base].c, 1.6); if (left) { dropLoot(P.zone, { type: 'res', base, n: left }, x, z); ui.toast('Your pack is full. The depot takes goods', '#ffb65a') } }
export function tonic() { if (P.dead) return; if (S.hp >= Y.hp - 1) return ui.toast('You’re in good health already'); const n = st.drink(); if (!n) return ui.toast('No tonic. You can craft it or buy it', '#ffb65a'); S.hp = Math.min(Y.hp, S.hp + n); sfx('drink'); ui.toast('That helped', '#8dffc0') }
export function useUtil() {
  const u = S.eq.utility; if (!u || P.dead) return ui.toast('Nothing in your utility slot'); if (P.util > 0) return; const g = D.GEAR[u.base], m = D.RARITY[u.rar].m; P.util = P.utilT = g.cool / (.8 + m * .2); if (u.base === 'flask') { S.hp = Math.min(Y.hp, S.hp + 45 * m); sfx('drink'); return ui.toast('That helped', '#8dffc0') }
  cam.getWorldDirection(dir); const b = new Batch(16); b.box(u.base === 'flare' ? 'glow' : 'metal', u.base === 'dynamite' ? '#e0402c' : u.base === 'flare' ? '#ff8a6a' : '#e6b84c', 0, 0, 0, .16, .34, .16); const o = b.done(false); zone[P.zone].g.add(o); thrown.push({ Z: P.zone, b: u.base, m, o, x: P.x, y: P.y + 1.6, z: P.z, vx: dir.x * 15, vy: dir.y * 15 + 3.5, vz: dir.z * 15, l: 1.5 }); sfx('whoosh')
}

// ---- what E does
function look() {
  const Z = zone[P.zone], d = (x, z) => Math.hypot(P.x - x, P.z - z), o = []; for (const l of Z.loot) { const q = d(l.x, l.z); if (Math.abs(l.y - P.y - .6) < 2 && (l.it.type !== 'res' ? q < 3.2 : q < 2.2)) o.push([q - 1, `Take ${st.nameOf(l.it)}`, () => grab(l), l]) }
  if (P.zone === 'mine') { if (d(...Z.start) < 3) o.push([1.5, 'Ride the winch up', () => ascend()]); if (d(...Z.end) < 3) { const m = st.knows('deep') ? 99 : 5; o.push([1.5, Z.lv < m ? `Climb down to level ${Z.lv + 1}` : 'Level 6 needs the deep shaft know-how', () => Z.lv < m ? descend(Z.lv + 1) : sfx('dry')]) } }
  else for (const b of S.built) {
    const i = st.infoOf(b); if (i.w < 2 && b.t !== 'lamp') continue; const X = Math.max(wx(b.x), Math.min(P.x, wx(b.x + i.w))), Q = Math.max(wz(b.y), Math.min(P.z, wz(b.y + i.h))), q = d(X, Q), u = meshes.get(b.id)?.userData; if (q > 2.6) continue
    if (u && !b.ruin) { for (const l of u.lad) { const a = d(...l.bot), c = d(...l.top); if (a < 1.3 && Math.abs(P.y - l.lo) < .9) o.push([a - .6, 'Climb up to the roof', () => climb(l, 1)]); else if (c < 1.4 && Math.abs(P.y - l.hi) < .9) o.push([c - .4, 'Climb down', () => climb(l, 0)]) } if (P.y < 1.2) for (const s of u.use) { const a = d(s.x, s.z); if (a < 1.9) o.push([a - .5, s.n, () => USE[s.k](b)]) } }
    if (P.y > 2.4) continue; const plan = () => ui.open('town', b); if (b.t === 'shaft') o.push([q, 'Go down the shaft', () => ui.open('shaft')]); else if (b.t === 'depot') o.push([q, 'Drop off and open the depot', depot]); else if (b.ruin) o.push([q + .5, `Restore the ${i.n.toLowerCase()}`, plan]); else if (!u?.use.length) o.push([q + 1, `${i.n}${b.lvl > 1 ? `, level ${b.lvl}` : ''}`, plan])
  }
  o.sort((a, b) => a[0] - b[0]); near = o[0] || null
}
const climb = (l, up) => { P.climb = { x: l.x, z: l.z, y0: P.y, y1: up ? l.hi : l.lo, from: [P.x, P.z], to: up ? l.top : l.bot, t: 0 }; P.vx = P.vz = P.vy = 0; sfx('chop') }
// What you can do inside each building.
const USE = {
  bench: () => ui.open('bench'), make: () => ui.open('make'), shop: () => ui.open('shop'), store: () => depot(),
  rest: () => { const to = DAY - 32; if (S.t >= to) return ui.toast(st.isNight() ? 'Nobody sleeps through this' : 'It’s nearly sundown'); if (foes.some(f => f.Z === 'town' && !f.dead)) return ui.toast('Not with company outside', '#ffb65a'); for (; S.t < to; S.t++) st.tick(1); S.raided = true; S.hp = Y.hp; post.uniforms.fade.value = 0; ui.toast('You slept until late in the day', '#ffe08a'); st.save() },
  drink: () => { if (S.hp >= Y.hp - 1) return ui.toast('You’re in good health already'); if (S.res.food < 3) return ui.toast('The stores are short of food', '#ffb65a'); S.res.food -= 3; S.hp = Y.hp; sfx('drink'); ui.toast('Best thing you’ve eaten all week', '#8dffc0') },
  pray: () => { if (S.prayed === S.day) return ui.toast('You’ve said your piece today'); S.prayed = S.day; S.hp = Y.hp; gotXp(15 + S.day * 3); sfx('bell'); ui.toast('It’s quiet in here. You feel better', '#8dffc0') },
}
function depot() { const got = st.bank(), k = Object.entries(got); if (k.length) { S.flag.drop = 1; sfx('coins') } ui.open('pack', { depot: true, got: k.map(([b, n]) => `${Math.round(n)} ${D.RES[b].n.toLowerCase()}`).join(', ') }); st.save() }
function grab(l) { const it = l.it; if (it.type === 'gun' && !S.guns[1]) { S.guns[1] = it; it.id = st.id(); ui.toast(`${st.nameOf(it)} in your second holster (2)`, D.RARITY[it.rar].c); refresh() } else if (it.type === 'gear' && !S.eq[D.GEAR[it.base].k]) { it.id = st.id(); S.eq[D.GEAR[it.base].k] = it; ui.toast(`Put on: ${st.nameOf(it)}`, D.RARITY[it.rar].c); refresh() } else { const left = st.add(S.pack, it); if (left) { if (it.type === 'res') it.n = left; return ui.toast('No room for that. Tab opens your pack', '#ffb65a') } ui.toast(st.nameOf(it) + (it.type === 'res' ? ` x${it.n}` : ''), it.type === 'res' ? D.RES[it.base].c : D.RARITY[it.rar].c) } unloot(P.zone, l); sfx('grab') }

// ---- controls
const key = {}, stick = { x: 0, y: 0 }; let mouse = 0, aimB = 0
const MENU = { Tab: 'pack', KeyI: 'pack', KeyB: 'town', KeyK: 'know', KeyG: 'bench', KeyC: 'make', Escape: 'menu' }
addEventListener('keydown', e => {
  if (!started) return; if (ui.isOpen()) return ui.key(e, MENU[e.code]); if (e.metaKey || e.ctrlKey) return; if (MENU[e.code]) { e.preventDefault(); return ui.open(MENU[e.code]) } key[e.code] = true; if (e.code === 'Space') e.preventDefault(); if (e.repeat) return
  if (e.code === 'KeyR') reload(); if (e.code === 'KeyE') act(); if (e.code === 'KeyQ') useUtil(); if (e.code === 'KeyH') tonic(); if (e.code === 'KeyM') ui.bigMap(); if (e.code === 'KeyF') { P.lamp = !P.lamp; sfx('click') } if (/^Digit[123]$/.test(e.code)) swap(+e.code[5] - 1)
}); addEventListener('keyup', e => { key[e.code] = false }); addEventListener('blur', () => { for (const k in key) key[k] = false; mouse = aimB = 0 })
export const act = () => { if (!P.dead && near) near[2]() }
const turn = (dx, dy, k = .0023) => { k *= 1 - P.aim * .5; P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.45, 1.45) }
// Some embedded pages refuse to hold the mouse. Then the view follows it, and keeps turning near the edges.
let loose = false, held1 = false, edgeX = 0; const refuse = () => { if (!held1) loose = true }
const lock = () => { if (!touch) try { cv.requestPointerLock()?.catch?.(refuse) } catch { refuse() } }
document.addEventListener('pointerlockerror', refuse)
addEventListener('mousemove', e => { if (document.pointerLockElement === cv) turn(e.movementX, e.movementY); else if (loose && !ui.isOpen()) { turn(e.movementX, e.movementY); const q = e.clientX / innerWidth; edgeX = q < .1 ? q - .1 : q > .9 ? q - .9 : 0 } else if (e.buttons && e.target === cv && !ui.isOpen()) turn(e.movementX, e.movementY, .004) })
cv.addEventListener('mousedown', e => { if (!started || ui.isOpen()) return; if (!touch && document.pointerLockElement !== cv) lock(); if (e.button === 0) { mouse = 1; P.click = true } if (e.button === 2) aimB = 1 }); addEventListener('mouseup', e => { if (e.button === 0) mouse = 0; if (e.button === 2) aimB = 0 }); cv.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('wheel', e => { if (started && !ui.isOpen()) swap((P.slot + (e.deltaY > 0 ? 1 : 2)) % 3 === 1 && !S.guns[1] ? (P.slot === 0 ? 2 : 0) : (P.slot + (e.deltaY > 0 ? 1 : 2)) % 3) }, { passive: true })
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && started && !ui.isOpen() && !P.dead && !touch && P.locked) ui.open('menu'); P.locked = document.pointerLockElement === cv; if (P.locked) { held1 = true; loose = false } })
{ // touch: left half walks, right half looks
  const T0 = {}; cv.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) T0[t.identifier] = { x: t.clientX, y: t.clientY, l: t.clientX < innerWidth * .42, sx: t.clientX, sy: t.clientY } }, { passive: false }); cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { const q = T0[t.identifier]; if (!q) continue; if (q.l) { stick.x = clamp((t.clientX - q.sx) / 52, -1, 1); stick.y = clamp((t.clientY - q.sy) / 52, -1, 1) } else turn(t.clientX - q.x, t.clientY - q.y, .0062); q.x = t.clientX; q.y = t.clientY } }, { passive: false }); const up = e => { for (const t of e.changedTouches) { if (T0[t.identifier]?.l) stick.x = stick.y = 0; delete T0[t.identifier] } }; cv.addEventListener('touchend', up); cv.addEventListener('touchcancel', up)
}
export const press = (k, on) => { if (k === 'fire') { mouse = on ? 1 : 0; if (on) P.click = true } else if (k === 'aim' && on) aimB = aimB ? 0 : 1; else if (k === 'jump') key.Space = on }

const climbing = dt => { const c = P.climb; c.t += dt / (Math.abs(c.y1 - c.y0) * .16 + .35); const t = Math.min(1, c.t), up = c.y1 > c.y0, a = up ? clamp((t - .75) / .25, 0, 1) : clamp(t / .25, 0, 1), v = up ? clamp(t / .75, 0, 1) : clamp((t - .25) / .75, 0, 1), o = up ? c.to : c.from; P.x = (up ? c.from[0] : c.to[0]) * (1 - (up ? a : 1 - a)) + o[0] * (up ? a : 1 - a); P.z = (up ? c.from[1] : c.to[1]) * (1 - (up ? a : 1 - a)) + o[1] * (up ? a : 1 - a); P.y = c.y0 + (c.y1 - c.y0) * v; if (((c.n || 0) + 1) * .55 < Math.abs(P.y - c.y0)) { c.n = (c.n || 0) + 1; sfx('step') } if (t >= 1) { P.climb = null; P.x = c.to[0]; P.z = c.to[1]; P.y = P.floor = c.y1; P.land = true } where() }
// Which building you are standing in or on.
const where = () => { const [cx, cy] = cellT(P.x, P.z), b = P.zone === 'town' ? grid[cy * GW + cx] : null, r = roomOf(b); P.on = b && !SOFT[b.t] && st.infoOf(b).w > 1 ? b : null; P.high = P.y > 2.4; P.in = r && !P.high && Math.abs(P.x - r.cx) < r.hx + .1 && Math.abs(P.z - r.cz) < r.hz + .15 ? b : null }
// Walking about town: slide along boxes, step up onto low ones, and find the floor. Anything you are already stuck in is ignored, so you can always walk out.
function townMove(dt) {
  const B = boxesAt(...cellT(P.x, P.z), 1), y0 = P.y + (P.land ? .62 : .25), y1 = P.y + 1.75, r = .32, L = B.filter(b => b[4] > y0 && b[1] < y1 && !inBox(b, P.x, P.z, r, y0, y1)), hit = (x, z) => L.some(b => inBox(b, x, z, r, y0, y1)); const X = P.x + P.vx * dt, Q = P.z + P.vz * dt; if (!hit(X, P.z)) P.x = X; if (!hit(P.x, Q)) P.z = Q
  let f = 0; for (const b of B) { if (b[4] > f && b[4] <= P.y + (P.land ? .63 : .26) && inBox(b, P.x, P.z, .2, -9, 99)) f = b[4]; if (P.vy > 0 && b[1] >= P.y + 1.7 && b[1] < P.y + 1.8 + P.vy * dt && inBox(b, P.x, P.z, .25, -9, 99)) P.vy = 0 } P.floor = f; where()
}
function walk(dt) {
  let fx = (key.KeyD || key.ArrowRight ? 1 : 0) - (key.KeyA || key.ArrowLeft ? 1 : 0) + stick.x, fz = (key.KeyS || key.ArrowDown ? 1 : 0) - (key.KeyW || key.ArrowUp ? 1 : 0) + stick.y; const l = Math.hypot(fx, fz); if (l > 1) { fx /= l; fz /= l } if (P.dead) fx = fz = 0
  const run = (key.ShiftLeft || key.ShiftRight || Math.hypot(stick.x, stick.y) > .97) && fz < -.3 && P.load <= 0 && !aimB; P.sprint = run; const g = gun(), v = 5.2 * (1 + (Y.speed + (g ? st.gunStats(g).speed : 0)) / 100) * (run ? 1.5 : 1) * (aimB ? .6 : 1), s = Math.sin(P.yaw), c = Math.cos(P.yaw), k = Math.min(1, dt * 11); P.vx += ((fx * c + fz * s) * v - P.vx) * k; P.vz += ((-fx * s + fz * c) * v - P.vz) * k
  P.off *= Math.exp(-dt * 13); if (P.climb) return climbing(dt); if (P.zone === 'town') townMove(dt); else slide(P, P.zone, P.vx * dt, P.vz * dt, .42, 'you'); if (P.zone === 'town') { P.x = clamp(P.x, -GW * 2 + 1.5, GW * 2 - 1.5); P.z = clamp(P.z, -GH * 2 + 1.5, GH * 2 - 1.5) } if (P.y < 1.5) for (const n of zone[P.zone].nodes) { const X = P.x - n.x, Q = P.z - n.z, q = Math.hypot(X, Q), r = n.k === 'timber' ? .7 : 1.25; if (q < r && q > .01) { P.x = n.x + X / q * r; P.z = n.z + Q / q * r } }
  const G = P.zone === 'town' ? P.floor : 0; if (key.Space && P.land && !P.dead) { P.vy = 6.4; P.land = false }
  if (P.land && P.y - G < .5) { P.off += P.y - G; P.y = G; P.vy = 0 } else { P.land = false; P.vy -= 18 * dt; P.y += P.vy * dt; if (P.y <= G && P.vy <= 0) { if (P.vy < -9) sfx('step'); P.y = G; P.vy = 0; P.land = true } } const sp = Math.hypot(P.vx, P.vz), was = P.bob; if (P.land) P.bob += sp * dt * 1.55; if ((was / Math.PI | 0) !== (P.bob / Math.PI | 0) && sp > 1) { sfx('step'); if (run) noise(9) }
}
let seeT = 0
function step(dt) {
  clock(dt); st.tick(dt); plan(); if (P.dead) { if ((P.dead -= dt) <= 0) { P.dead = 0; const l = lampB(); P.climb = null; P.y = P.vy = 0; P.land = true; if (P.zone === 'mine') ascend(wx(l.x + .5), wz(l.y + 1) + 2); else { P.x = wx(l.x + .5); P.z = wz(l.y + 1) + 2 } S.hp = Y.hp * .7; P.inv = 2.5; ui.fell(null); st.save() } }
  if (loose) P.yaw -= edgeX * 22 * dt; walk(dt); P.cd -= dt; P.inv -= dt; P.util = Math.max(0, P.util - dt); P.calm = (P.calm || 0) + dt; if (!P.dead) S.hp = Math.min(Y.hp, S.hp + (Y.regen + (P.zone === 'town' && P.calm > 4 ? 1.5 + st.lvls('chapel') * 3 : 0)) * dt)
  const busy = P.dead || ui.isOpen(), g = gun(); if (P.load > 0 && (P.load -= dt) <= 0 && g) { const s = st.gunStats(g); g.mag += st.take('rounds', s.mag - g.mag); sfx('loaded') } if (!busy && mouse && P.cd <= 0) { if (P.slot === 2 || !g) swing(); else if (P.click || st.gunStats(g).auto) fire() }
  if (P.lamp && P.zone === 'mine' && S.oil > 0) { S.oil = Math.max(0, S.oil - dt * .55 / (1 + Y.oil / 100)); if (S.oil === 0) ui.toast('Your lamp is out', '#ff7a5a') } if (P.zone === 'mine' && S.oil < 20 && st.count('oil')) { st.take('oil', 1); S.oil += 20 }
  for (const f of foes) foeStep(f, dt); cull(); hands(dt); turrets(dt)
  for (let i = shots.length; i--;) { const b = shots[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.l -= dt; const vis = b.Z === P.zone; if (vis) bitsL.push({ x: b.x, y: b.y, z: b.z, vx: 0, vy: 0, vz: 0, c: b.c, s: .2, l: .05, g: 0 }); if (vis && Math.hypot(b.x - P.x, b.z - P.z) < .6 && Math.abs(b.y - P.y - 1) < 1.1) { hurtYou(b.n); b.l = 0 } const c = b.l > 0 && solid(b.Z, b.x, b.z, 'foe'), w = c && (b.Z === 'town' && meshes.get(c.id)?.userData.sol && c.t !== 'lamp' ? wallAt(b.x, b.y, b.z) : b.y < 3.4 && c); if (w) { if (w.id) hurtTown(w, b.n * .6); b.l = 0; if (vis) burst(b.x, b.y, b.z, b.c, 4, 3) } if (b.l <= 0) shots.splice(i, 1) }
  for (let i = thrown.length; i--;) { const o = thrown[i]; o.l -= dt; o.vy -= 16 * dt; const nx = o.x + o.vx * dt, nz = o.z + o.vz * dt; const fl = o.Z === 'town' ? floorAt(nx, nz, o.y) : 0; if (o.Z === 'town' ? wallAt(nx, o.y + .1, nz) : solid(o.Z, nx, nz, 'shot')) { o.vx *= -.3; o.vz *= -.3 } else { o.x = nx; o.z = nz } o.y += o.vy * dt; if (o.y < fl + .15) { o.y = fl + .15; o.vy *= -.3; o.vx *= .6; o.vz *= .6 } o.o.position.set(o.x, o.y, o.z); o.o.rotation.x += dt * 9 * (Math.abs(o.vx) + Math.abs(o.vz)) * .1; if (o.l > 0) continue; thrown.splice(i, 1); if (o.b === 'dynamite') boom(o.Z, o.x, o.z, 4.6, 130 * o.m * (1 + S.day * .08), P.zone === o.Z && 0, 1); if (o.b === 'decoy') { decoys.push({ ...o, l: 7 * o.m, o: o.o }); continue } if (o.b === 'flare') { flares.push({ ...o, l: 16 * o.m }); continue } o.o.parent?.remove(o.o); free(o.o) }
  for (const L of [decoys, flares]) for (let i = L.length; i--;) { const o = L[i]; o.l -= dt; if (L === decoys && (o.r = (o.r || 0) - dt) < 0) { o.r = .8; sfx('ding', o); if (o.Z === P.zone) for (const f of foes) if (f.Z === o.Z && Math.hypot(f.x - o.x, f.z - o.z) < 26) f.awake = true } if (o.l <= 0) { o.o.parent?.remove(o.o); free(o.o); L.splice(i, 1) } }
  for (const l of [...zone[P.zone].loot]) { l.t += dt; l.vy -= 14 * dt; l.y = Math.max(l.f + .55, l.y + l.vy * dt); const d = Math.hypot(P.x - l.x, P.z - l.z); if (l.it.type === 'res' && l.t > .5 && d < 1.9 && Math.abs(l.y - P.y) < 2.4 && !P.dead) { const n = l.it.n, left = st.add(S.pack, l.it); if (left < n) { ui.toast(`+${n - left} ${D.RES[l.it.base].n.toLowerCase()}`, D.RES[l.it.base].c, 1.6); sfx('grab') } l.it = { ...l.it, n: left }; if (!left) unloot(P.zone, l) } }
  if (zone.mine && (seeT -= dt) < 0) { seeT = .2; scout() }
  look(); const G = D.STEPS[S.step]; if (G && G[1](S)) { S.step++; sfx('level'); ui.toast(S.step < D.STEPS.length ? 'Done. Something new to do' : 'The claim is yours', '#8dffc0'); gotXp(12) } if (target && (target.t -= dt) <= 0) target = null
}
let time = 0
function draw(dt) {
  time += dt; const mine = P.zone === 'mine', wantAim = aimB && P.slot < 2 && P.load <= 0 && !P.sprint ? 1 : 0; P.aim += (wantAim - P.aim) * Math.min(1, dt * 12); P.kick *= Math.exp(-dt * 11); P.recoil = (P.recoil || 0) * Math.exp(-dt * 13); P.hurt *= Math.exp(-dt * 3); P.draw = (P.draw || 0) * Math.exp(-dt * 9); P.swing = Math.max(0, P.swing - dt * 3.4)
  const b = calm ? 0 : 1; cam.position.set(P.x, P.y + P.off + 1.68 + Math.abs(Math.sin(P.bob)) * .055 * b - (P.dead ? 1.1 : 0), P.z); cam.rotation.set(P.pitch + P.kick, P.yaw, P.dead ? .5 : 0); const s0 = gun() && st.gunStats(gun()), fov = 74 - P.aim * (s0?.zoom ? 46 : 22) + (P.sprint ? 5 : 0); if (Math.abs(cam.fov - fov) > .1) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 14); cam.updateProjectionMatrix() }
  const n = Wd.daylight(S.t, DAY, NIGHT, sun, hemi, scene.fog); Wd.sky.visible = !mine; let dark = n
  if (mine) { const lv = zone.mine.lv; dark = 1; sun.intensity = 0; sun.castShadow = false; hemi.color.set(lv > 5 ? '#5aa08c' : lv > 2 ? '#7a78b8' : '#a8806c'); hemi.groundColor.set('#40302c'); hemi.intensity = .62; scene.fog.color.set(lv > 5 ? '#04140f' : lv > 2 ? '#0a0a18' : '#140a08'); scene.fog.near = 5; scene.fog.far = P.lamp && S.oil > 0 ? 46 : 26; ren.setClearColor(scene.fog.color) } else { sun.castShadow = true; scene.fog.near = 50 - n * 25; scene.fog.far = 330 - n * 170; sun.target.position.set(P.x, 0, P.z); sun.position.copy(sun.userData.dir).multiplyScalar(90).add(sun.target.position) }
  const L = zone[P.zone].lights.filter(l => (!l[5] || n > .15) && (!l[6] || l[6] === P.in) && (!l[7] || l[7].lit) && (!l[4] || l[4].hp > 0) && !(l[1] === '#66ffb0' && lampB().hp <= 0)).concat(flares.filter(f => f.Z === P.zone).map(f => [new T.Vector3(f.x, 1.4, f.z), '#ff6a4a', 50, 18])).map(l => [l, l[0].distanceToSquared(cam.position)]).sort((a, b) => a[1] - b[1]); lamps.forEach((q, i) => { const l = L[i]?.[0]; q.intensity = l ? l[2] * (l[5] ? n : mine || l[6] ? 1 : .35 + n * .65) * (1 + Math.sin(time * 9 + i * 2) * .05) : 0; if (l) { q.position.copy(l[0]); q.color.set(l[1]); q.distance = l[3] } })
  const lit = P.lamp && (S.oil > 0 || !mine) && dark > .3; my.intensity = lit ? 30 * (mine ? 1 : dark * .6) * (st.knows('carbide') ? 1.35 : 1) * (S.oil < 12 && mine ? .6 + .4 * (Math.sin(time * 23) > -.3) : 1) : 0; my.distance = st.knows('carbide') ? 27 : 21; my.position.set(P.x - Math.sin(P.yaw) * .4, P.y + 2, P.z - Math.cos(P.yaw) * .4); flash.intensity *= Math.exp(-dt * 24); hflash.intensity *= Math.exp(-dt * 20)
  for (const [k, on, off] of [['glowwin', '#ffffff', '#5a5a64'], ['glowlamp', '#ffffff', '#8a8478'], ['glowtown', '#ffffff', '#ffffff'], ['glowpane', '#1c2a44', '#a9cbd6']]) mat(k).color.set(off).lerp(dc.set(on), n); if (lampB().hp <= 0) mat('glowtown').color.set('#333')
  for (const q of zone[P.zone].nodes) if (q.shake > 0) { q.shake -= dt; q.m.position.x = q.x + Math.sin(time * 90) * q.shake * .4 } for (const l of zone[P.zone].loot) { l.m.position.set(l.x, l.y + Math.sin(l.t * 2.4) * .06, l.z); l.m.children[0].rotation.y = l.t * 1.3 }
  let i = 0; for (let j = bitsL.length; j--;) { const q = bitsL[j]; q.l -= dt; if (q.l <= 0) { bitsL.splice(j, 1); continue } q.vy -= q.g * dt; q.x += q.vx * dt; q.y = Math.max(.04, q.y + q.vy * dt); q.z += q.vz * dt; dm.position.set(q.x, q.y, q.z); dm.scale.setScalar(q.s); dm.updateMatrix(); bitM.setMatrixAt(i, dm.matrix); bitM.setColorAt(i, dc.set(q.c)); i++ } bitM.count = i; bitM.instanceMatrix.needsUpdate = true; if (bitM.instanceColor) bitM.instanceColor.needsUpdate = true
  // the hands
  const a = P.aim, k = 1 - a * .85, bx = Math.sin(P.bob) * .013 * k * b, by = Math.abs(Math.cos(P.bob)) * .012 * k * b, rl = P.load > 0 ? Math.sin(Math.min(1, (P.loadT - P.load) / P.loadT) * Math.PI) : 0, sw = P.swing > 0 ? Math.sin((1 - P.swing) * Math.PI) : 0, pk = P.slot === 2 || !gun(), sight = gun()?.parts?.sight?.base, asp = Math.min(1, hc.aspect * .8)
  if (pk) { hold.position.set((.24 + bx) * asp - sw * .1, -.2 - by - P.draw * .4, -.62 - sw * .14); hold.rotation.set(-.1 - sw * 1.15 + P.swing * .25, .25 + sw * .3, .12) } else { hold.position.set((.21 * asp + bx) * (1 - a), -.185 - by + a * (sight === 'scope' ? .185 - SCOPEY : sight === 'peep' ? .065 : .098) - P.draw * .35 - rl * .13, -.58 + P.recoil * (sight === 'scope' ? .07 - a * .055 : .07) + a * (sight === 'scope' ? .38 : .05)); hold.rotation.set(P.recoil * .16 * (sight === 'scope' ? 1 - a * .8 : 1) - rl * .55 + (P.sprint ? -.18 : 0), .1 * (1 - a) + (P.sprint ? .5 : 0) * (1 - a), rl * .5) } hold.visible = !P.dead
  hhemi.intensity = mine ? (lit ? 1.15 : .45) : 1.7 - n * 1.15; hhemi.color.copy(hemi.color).lerp(dc.set('#fff'), .3); hsun.intensity = mine ? (lit ? 1.1 : .25) : 2.6 - n * 1.7; hsun.color.copy(mine ? dc.set('#ffc890') : sun.color)
  FU.fogOn.value = mine ? 0 : 1; if (!mine) drawFog(cam, time, n, P.in && meshes.get(P.in.id)?.userData.room)
  ren.setRenderTarget(rt); ren.clear(); const gl = ren.getContext(); gl.depthRange(.02, 1); ren.render(scene, cam); gl.depthRange(0, .02); ren.render(hs, hc); gl.depthRange(0, 1); const U = post.uniforms; U.hurt.value = Math.max(P.hurt, S.hp < Y.hp * .25 ? .35 + Math.sin(time * 5) * .1 * b : 0); U.dark.value = dark; U.fade.value = Math.min(1, U.fade.value + dt * 1.6); ren.setRenderTarget(null); ren.render(ps, pc)
}
// Lights the town like midday and hands it over to be drawn from above.
export const topScene = f => { const v = zone.town.g.visible, m = zone.mine?.g; zone.town.g.visible = true; if (m) m.visible = false; Wd.sky.visible = false; Wd.daylight(DAY * .3, DAY, NIGHT, sun, hemi, scene.fog); scene.fog.near = 1e5; scene.fog.far = 2e5; const hid = [...foes, ...folk].map(o => [o.m, o.m.visible]); for (const [o] of hid) o.visible = false; sun.castShadow = false; my.intensity = flash.intensity = 0; for (const l of lamps) l.intensity = 0; sun.target.position.set(0, 0, 0); sun.position.copy(sun.userData.dir).multiplyScalar(90); f(scene); zone.town.g.visible = v; if (m) m.visible = true; for (const [o, q] of hid) o.visible = q }
const hud = () => ui.hud({ P, S, Y, near, target, node: nodeAt(3.4), foes, zone: zone[P.zone], lamp: lampB(), fog: P.zone === 'town' ? fogAt(P.x, P.z) : 0, boss: foes.find(f => f.F.boss && !f.dead && f.Z === P.zone), decoys })
let last = 0, hudT = 0
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (document.hidden) return; if (started && !ui.isOpen()) step(dt); draw(ui.isOpen() ? 0 : dt); if ((hudT -= dt) <= 0) { hudT = .06; if (started) hud() } }
export const resume = () => { refresh(); syncTown(); hush(false); lock(); st.save() }
export const begin = again => { if (again) { st.wipe(); location.reload(); return } started = true; sfx('level'); resume(); if (isNew) ui.toast('Blackstrap. Nobody has lived here in nine years', '#ffe08a', 6) }
export const zoneOf = () => P.zone, foesIn = () => foes, live = () => S
regrow(); for (let i = 0; i < (S.day === 1 && isNew ? 1 : 0); i++) { const p = wild(); if (p) addNode('town', 'box', ...p) } syncTown(); showGun(); where(); plan(); setFog(S.t, fogLamps(), 0, true); P.yaw = .25; ui.init({ isNew, touch }); requestAnimationFrame(loop)
addEventListener('pagehide', () => { if (started) { keepMine(); st.save() } })
if (location.hash === '#dev') globalThis.dev = { st, P, S: () => S, step, draw, hud, descend, ascend, spawn, foes, syncTown, refresh, zone, ui, nightfall, dawn, fire, swing, dropLoot, near: () => near, key, press, boom, meshes, ren, hurtYou, turrets, hands, solid, fogAt, roomOf, look, USE, clock, wallAt, floorAt }
