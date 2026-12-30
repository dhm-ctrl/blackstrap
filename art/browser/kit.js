// Frontier: small modelling kit shared by the four scenes.
import * as T from 'three'
export { T }

let seed = 7
export const reseed = n => { seed = n }
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a) }
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
export const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b
}
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a /= 2 } return s }
export const step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }

const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t }
const TEX = {}
const DRAW = {
  wood: (g, w, h) => { for (let p = 0; p < 4; p++) { const v = 205 + Math.random() * 50; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(p * w / 4, 0, w / 4, h); for (let i = 0; i < 34; i++) { g.fillStyle = `rgba(40,20,10,${Math.random() * .16})`; g.fillRect(p * w / 4 + Math.random() * w / 4, 0, 1 + Math.random() * 2, h) } g.fillStyle = 'rgba(15,8,4,.75)'; g.fillRect(p * w / 4, 0, 3, h) } },
  iron: (g, w, h) => { for (let x = 0; x < w; x++) { const v = 180 + 70 * Math.sin(x / w * Math.PI * 16); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h) } for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(150,70,30,${Math.random() * .25})`; g.fillRect(Math.random() * w, Math.random() * h, 5 + Math.random() * 14, 20 + Math.random() * 70) } },
  stone: (g, w, h) => { g.fillStyle = '#4b4844'; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; r++) { const rh = 24 + Math.random() * 16; for (let x = -Math.random() * 30; x < w;) { const rw = 28 + Math.random() * 48, v = 165 + Math.random() * 85; g.fillStyle = `rgb(${v},${v * .98},${v * .94})`; g.beginPath(); g.roundRect(x + 2, y + 2, rw - 4, rh - 4, 6); g.fill(); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x + 4, y + rh - 9, rw - 8, 5); x += rw } y += rh } },
  plate: (g, w, h) => { g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); for (let i = 8; i < w; i += 16) for (const [x, y] of [[i, 10], [10, i], [i, h - 9], [w - 9, i]]) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, y + 1, 3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill() } },
  grit: (g, w, h) => { g.fillStyle = '#eee'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = Math.random() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},.13)`; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3) } },
  salt: (g, w, h) => {
    const n = 7, pt = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pt.push([(i + .15 + Math.random() * .7) * w / n, (j + .15 + Math.random() * .7) * h / n])
    const im = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 1e9, b = 1e9; for (const [p, q] of pt) { let dx = Math.abs(x - p), dy = Math.abs(y - q); dx = Math.min(dx, w - dx); dy = Math.min(dy, h - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d } else if (d < b) b = d } const e = Math.min(1, (b - a) / 6), v = 208 + 38 * e + Math.random() * 9, k = (y * w + x) * 4; im.data[k] = v; im.data[k + 1] = v - 1; im.data[k + 2] = v - 3; im.data[k + 3] = 255 }
    g.putImageData(im, 0, 0)
  },
}
export const tex = (k, rx = 1, ry = 1) => { const b = TEX[k] ||= canvas(256, 256, DRAW[k]); if (rx === 1 && ry === 1) return b; const t = b.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return t }

const MAT = {}
export const mat = (color, k, o = {}) => MAT[color + k + JSON.stringify(o)] ||= new T.MeshStandardMaterial({ color, roughness: .85, flatShading: true, map: k ? tex(k) : null, ...o })
export const metal = (color, r = .42) => mat(color, '', { metalness: .75, roughness: r, flatShading: false })
export const glow = (color, i = 2) => mat(color, '', { emissive: color, emissiveIntensity: i })

const put = (m, p, r) => { if (p) m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = m.receiveShadow = true; return m }
export const box = (g, w, h, d, m, p, r) => { const o = put(new T.Mesh(new T.BoxGeometry(w, h, d), m), p, r); g.add(o); return o }
export const cyl = (g, a, b, h, m, p, r, n = 14) => { const o = put(new T.Mesh(new T.CylinderGeometry(a, b, h, n), m), p, r); g.add(o); return o }
export const ball = (g, s, m, p, d = 1, sc) => { const o = put(new T.Mesh(new T.IcosahedronGeometry(s, d), m), p); if (sc) o.scale.set(...sc); g.add(o); return o }
export const grp = (g, p, r, s) => { const o = new T.Group(); if (p) o.position.set(...p); if (r) o.rotation.set(...r); if (s) o.scale.setScalar(s); g.add(o); return o }
// A beam between two points.
export const beam = (g, a, b, w, m) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), o = box(g, w, w, A.distanceTo(B), m); o.position.copy(A).add(B).multiplyScalar(.5); const d = B.sub(A).normalize(); o.rotation.set(-Math.asin(d.y), Math.atan2(d.x, d.z), 0, 'YXZ'); return o }
// A pitched roof: ridge runs along z.
export const roof = (g, w, h, d, m, p) => {
  const a = Math.atan2(h, w / 2), l = Math.hypot(h, w / 2) + .25, o = grp(g, p)
  for (const s of [-1, 1]) box(o, l, .09, d, m, [s * w / 4 * 1.04, h / 2, 0], [0, 0, -s * a])
  const f = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)])
  return [o, f]
}
export const gable = (g, f, m, p) => { const o = put(new T.Mesh(new T.ShapeGeometry(f), m), p); m.side = T.DoubleSide; g.add(o); return o }

export const ground = (size, seg, h, col, k = 'grit', rep = 60) => {
  const q = new T.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), p = q.attributes.position, c = new Float32Array(p.count * 3), C = new T.Color()
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y); C.set(col(x, z, y)); C.toArray(c, i * 3) }
  q.setAttribute('color', new T.BufferAttribute(c, 3)); q.computeVertexNormals()
  const m = new T.Mesh(q, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, map: tex(k, rep, rep) })); m.receiveShadow = true; return m
}

// Sky dome: three-stop gradient with up to two discs { d:[x,y,z], s:size, c:colour, g:glow }.
export const sky = (top, mid, low, discs) => {
  const L = h => new T.Color(h), D = [0, 1].map(i => discs[i] || { d: [0, -1, 0], s: 0, c: '#000', g: 0 })
  return new T.Mesh(new T.SphereGeometry(900, 48, 32), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: L(top) }, b: { value: L(mid) }, c: { value: L(low) }, d: { value: D.map(o => new T.Vector3(...o.d).normalize()) }, e: { value: D.map(o => L(o.c)) }, s: { value: D.map(o => new T.Vector2(o.s, o.g)) } },
    vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 a,b,c,d[2],e[2];uniform vec2 s[2];
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float m(vec2 p){float r=0.,k=.5;for(int i=0;i<5;i++){r+=k*n(p);p=p*2.1+7.;k*=.5;}return r;}
    void main(){vec3 q=normalize(v);float y=max(q.y,0.);vec3 k=mix(c,b,smoothstep(0.,.22,y));k=mix(k,a,smoothstep(.16,.8,y));
    vec2 u=q.xz/(y+.16);float w=smoothstep(.5,.78,m(u*vec2(.7,1.9)+3.))*smoothstep(.02,.2,y);k=mix(k,mix(c,vec3(1.),.45),w*.55);
    for(int i=0;i<2;i++){float t=acos(clamp(dot(q,d[i]),-1.,1.));k+=e[i]*s[i].y*exp(-t*5.);float o=1.-smoothstep(s[i].x-.004,s[i].x+.002,t);k=mix(k,e[i]*(1.-.18*smoothstep(0.,s[i].x,t)*(.6+m(q.xy*14.))),o);}
    gl_FragColor=vec4(k,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
  }))
}

export const mesa = (g, r, h, cols, p) => {
  const o = grp(g, p), n = 13, j = Array.from({ length: n + 1 }, () => rnd(.72, 1.2)); j[n] = j[0]; let y = -2
  cols.forEach((c, i) => {
    const k = h / cols.length * rnd(.7, 1.3), s = r * (1.25 - i * .07) * (i % 2 ? .94 : 1.03), q = new T.CylinderGeometry(s * .95, s * 1.04, k, n, 2), a = q.attributes.position
    for (let v = 0; v < a.count; v++) { const e = (Math.round((Math.atan2(a.getX(v), a.getZ(v)) / 6.2832 + 1) * n)) % n; a.setX(v, a.getX(v) * j[e]); a.setZ(v, a.getZ(v) * j[e]) }
    const m = put(new T.Mesh(q, mat(c, 'grit')), [0, y + k / 2, 0]); o.add(m); y += k
  })
  return o
}

export const scatter = (g, geo, m, n, f) => {
  const o = new T.InstancedMesh(geo, m, n), d = new T.Object3D(), c = new T.Color()
  for (let i = 0; i < n; i++) { d.rotation.set(0, 0, 0); d.scale.setScalar(1); const k = f(d, i); d.updateMatrix(); o.setMatrixAt(i, d.matrix); if (k) o.setColorAt(i, c.set(k)) }
  o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o
}

// Clumps of blades that bend in the wind. wind.value is the clock.
export const wind = { value: 0 }
export const tuft = (blades, h, w) => {
  const p = [], uvs = []
  for (let i = 0; i < blades; i++) { const a = i / blades * 6.283 + rnd(.6), l = rnd(.15, .5) * h, x = Math.cos(a), z = Math.sin(a), H = h * rnd(.7, 1.1), bx = x * .1, bz = z * .1, sx = -z * w, sz = x * w, m = [bx + x * l * .35, H * .62, bz + z * l * .35], t = [bx + x * l, H, bz + z * l]
    p.push(bx - sx, 0, bz - sz, bx + sx, 0, bz + sz, m[0] - sx * .7, m[1], m[2] - sz * .7, bx + sx, 0, bz + sz, m[0] + sx * .7, m[1], m[2] + sz * .7, m[0] - sx * .7, m[1], m[2] - sz * .7, m[0] - sx * .7, m[1], m[2] - sz * .7, m[0] + sx * .7, m[1], m[2] + sz * .7, ...t) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  for (let i = 0; i < p.length; i += 3) { const v = .62 + .38 * p[i + 1] / h; uvs.push(v, v, v) } g.setAttribute('color', new T.Float32BufferAttribute(uvs, 3)); return g
}
export const blade = () => { const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.w = wind; s.vertexShader = 'uniform float w;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 o=instanceMatrix[3].xyz;float k=position.y*position.y*.16*(sin(w*1.7+o.x*.22+o.z*.13)+.5*sin(w*3.9+o.x*.9));transformed.x+=k;transformed.z+=k*.5;') }; return m }

const puffT = () => TEX.puff ||= canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) })
export const halo = (g, color, s, p, o = .7) => { const h = new T.Sprite(new T.SpriteMaterial({ map: puffT(), color, blending: T.AdditiveBlending, depthWrite: false, opacity: o, fog: false })); h.scale.setScalar(s); h.position.set(...p); g.add(h); return h }
// Smoke: puffs that rise from p and drift by d. Returns a tick.
export const smoke = (g, color, n, p, d, size, life = 5, op = .5) => {
  const a = Array.from({ length: n }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: puffT(), color, transparent: true, depthWrite: false, opacity: 0 })); g.add(s); return [s, i / n] })
  return t => a.forEach(([s, o]) => { const k = (t / life + o) % 1; s.position.set(p[0] + d[0] * k + Math.sin(o * 40 + k * 4) * size * .3, p[1] + d[1] * k, p[2] + d[2] * k + Math.cos(o * 31) * size * .2); s.scale.setScalar(size * (.35 + k * 1.6)); s.material.opacity = op * Math.min(1, k * 8) * (1 - k) })
}

// The gun and hands, held in camera space. Rebuilt whenever a gun is found.
export const held = (kind, r) => {
  const g = new T.Group(), K = [
    { wood: '#6b3018', steel: '#3b3a40', trim: '#c8962e', glove: '#8a5a30', sleeve: '#7d1f22' },
    { wood: '#8a5a33', steel: '#59636b', trim: '#a9b4b8', glove: '#5a3f2b', sleeve: '#2f4a5c' },
    { wood: '#2e2b2b', steel: '#8d3a22', trim: '#d08a3e', glove: '#d8c9a8', sleeve: '#23303c' },
    { wood: '#e9dfe2', steel: '#4a3550', trim: '#47e0cf', glove: '#33273a', sleeve: '#e8743b' }][kind]
  const W = mat(K.wood, kind === 3 ? '' : 'wood', { roughness: .55, flatShading: false }), S = metal(K.steel), B = metal(K.trim, .3), short = r.frame === 1 ? .72 : r.frame === 2 ? .6 : 1, L = .72 * short
  box(g, .052, .085, .24, r.rare > 0 ? B : S, [0, 0, 0]); box(g, .056, .03, .2, S, [0, .045, -.01])
  if (kind === 3) { for (const x of [-.016, .016]) box(g, .012, .034, L, S, [x, .02, -.12 - L / 2]); for (let i = 0; i < 6 * short; i++) box(g, .058, .05, .018, i % 2 ? S : mat('#efe6ea'), [0, .02, -.2 - i * .085]); box(g, .008, .012, L * .9, glow(K.trim, 1.6), [0, .02, -.12 - L / 2]) }
  else { const w = r.frame === 1 ? .021 : .016; if (r.frame === 1) for (const x of [-.02, .02]) cyl(g, w, w, L, S, [x, .025, -.12 - L / 2], [Math.PI / 2, 0, 0], 12); else { cyl(g, w, w * 1.15, L, S, [0, .03, -.12 - L / 2], [Math.PI / 2, 0, 0], kind ? 16 : 8); if (kind !== 1) cyl(g, .012, .012, L * .82, S, [0, -.005, -.12 - L * .41], [Math.PI / 2, 0, 0], 10) } }
  if (kind === 2) { cyl(g, .05, .05, .13, B, [0, -.075, .0], [0, 0, Math.PI / 2], 18); cyl(g, .026, .026, .012, mat('#f4efe2'), [-.034, .05, .05], [0, 0, Math.PI / 2], 18); for (let i = 0; i < 5; i++) { const t = new T.Mesh(new T.TorusGeometry(.027, .005, 6, 16), B); t.position.set(0, .03, -.3 * short - i * .03); g.add(t) } }
  if (kind < 3) box(g, .05, .05, .27 * short, W, [0, -.012, -.25 * short]); if (kind < 2) for (const z of [-.14, -.38 * short]) box(g, .053, .053, .014, B, [0, -.011, z])
  box(g, .044, .1, .3, W, [0, -.055, .25], [-.2, 0, 0]); box(g, .046, .13, .02, B, [0, -.09, .4], [-.2, 0, 0])
  if (kind === 0) { const l = new T.Mesh(new T.TorusGeometry(.036, .007, 6, 16), B); l.scale.set(1, 1, 1.4); l.rotation.y = Math.PI / 2; l.position.set(0, -.075, .07); g.add(l) }
  box(g, .006, .026, .008, B, [0, .06, -.1 - L * .96])
  if (r.scope) { cyl(g, .021, .021, .2, S, [0, .098, -.02], [Math.PI / 2, 0, 0], 16); for (const z of [-.13, .09]) cyl(g, .028, .026, .05, B, [0, .098, z], [Math.PI / 2, 0, 0], 16); for (const z of [-.07, .04]) box(g, .012, .04, .014, B, [0, .07, z]) }
  if (r.rare === 3) for (let i = 0; i < 4; i++) box(g, .054, .012, .012, glow('#ff6a33', 1.2), [0, -.02 + (i % 2) * .03, .07 - i * .04])
  const G = mat(K.glove, '', { flatShading: false, roughness: .7 }), V = mat(K.sleeve, 'grit', { flatShading: false }), hand = grp(g, [-.004, -.062, -.27 * short])
  const cap = (h, a, b, w, m = G) => { const A = new T.Vector3(...a), D = new T.Vector3(...b).sub(A), o = new T.Mesh(new T.CapsuleGeometry(w, D.length(), 5, 12), m); o.position.copy(A).addScaledVector(D, .5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize()); o.castShadow = o.receiveShadow = true; h.add(o) }
  cap(hand, [-.012, -.006, .03], [-.012, -.006, -.04], .029); for (let i = 0; i < 4; i++) { cap(hand, [.022, .0, .034 - i * .024], [.034, .036, .032 - i * .024], .0115) } cap(hand, [-.03, .0, .03], [-.036, .046, -.01], .013)
  cap(hand, [-.02, -.02, .03], [-.07, -.075, .11], .027); cap(hand, [-.075, -.08, .12], [-.27, -.3, .5], .05, V); cap(hand, [-.066, -.07, .105], [-.084, -.09, .135], .054, V)
  const h2 = grp(g, [.004, -.075, .12]); cap(h2, [.03, -.0, .03], [.02, -.03, .06], .03); for (let i = 0; i < 3; i++) cap(h2, [.03, .01 - i * .022, .0], [-.022, .006 - i * .022, -.004], .012); cap(h2, [.03, -.05, .08], [.17, -.26, .42], .05, V)
  g.userData.tip = new T.Vector3(0, .03, -.14 - L); return g
}
