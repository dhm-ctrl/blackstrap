// Frontier: the camera, input, shooting and the render loop.
import { T, held, wind, halo, reseed } from './kit.js'
import { RoomEnvironment } from '../office/three/RoomEnvironment.js'
import { build } from './scenes.js'

export function mount(cv, { onHit, onChest, onReady }) {
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' })
  R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.02; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; R.autoClear = false
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(66, 1, .08, 1400), near = new T.Scene(), ncam = new T.PerspectiveCamera(50, 1, .01, 10)
  const env = new T.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; scene.environment = near.environment = env; scene.environmentIntensity = .28; near.environmentIntensity = .65
  const sun = new T.DirectionalLight(), hemi = new T.HemisphereLight(), ns = new T.DirectionalLight(), nh = new T.HemisphereLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05
  scene.add(sun, sun.target, hemi); near.add(ns, nh)
  const made = []; let S = null, gun = null, id = 0, yaw = 0, pitch = 0, pos = new T.Vector3(), aim = new T.Vector2(), kick = 0, bob = 0, keys = {}, seen = true, last = 0, clock = 6, frames = 0, bits = [], lid = 0
  const flash = halo(near, '#ffd08a', .34, [0, 0, 0], 0), ray = new T.Raycaster(), hold = new T.Group(); near.add(hold)
  const chip = new T.BoxGeometry(.08, .08, .08)

  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(1.75, devicePixelRatio || 1)); R.setSize(w, h, false); cam.aspect = ncam.aspect = w / h; cam.fov = w < h ? 76 : 64; cam.updateProjectionMatrix(); ncam.updateProjectionMatrix(); paint() }
  const show = (i, stage) => {
    id = i; if (!made[i]) made[i] = build[i](); if (S) { scene.remove(S.root, S.sky) } S = made[i]; scene.add(S.root, S.sky)
    scene.fog = new T.Fog(S.fog[0], S.fog[1], S.fog[2]); sun.color.set(S.sun[0]); sun.intensity = S.sun[1]; sun.position.set(...S.sun[2]); hemi.color.set(S.amb[0]); hemi.groundColor.set(S.amb[1]); hemi.intensity = S.amb[2]; ns.color.copy(sun.color); ns.intensity = 2.6; ns.position.set(S.sun[2][0] > 0 ? 1 : -1, 1.6, .5); nh.color.copy(hemi.color); nh.groundColor.copy(hemi.groundColor); nh.intensity = 1.6
    const c = sun.shadow.camera, d = S.shadow || 34; sun.target.position.set(0, 0, -14); sun.position.add(sun.target.position); Object.assign(c, { left: -d, right: d, top: d, bottom: -d, near: 1, far: 220 }); c.updateProjectionMatrix()
    pos.set(...S.cam.slice(0, 3)); yaw = S.cam[3]; pitch = S.cam[4]; aim.set(0, 0); lid = 0; setStage(stage); tick(0); size()
  }
  const setStage = n => { if (S.set) S.set(n); else S.stages.forEach((g, i) => { g.visible = i <= n }); R.shadowMap.needsUpdate = true; if (still) paint() }
  const setGun = r => { if (gun) { hold.remove(gun); gun.traverse(o => o.geometry?.dispose()) } gun = held(id, r); hold.add(gun); if (still) paint() }

  const tick = d => {
    clock += d; wind.value = clock; S.tick(clock, d); S.sky.position.copy(cam.position)
    const f = (keys.w ? 1 : 0) - (keys.s ? 1 : 0), s = (keys.d ? 1 : 0) - (keys.a ? 1 : 0); if (f || s) { const v = 3.2 * d; pos.x += (-Math.sin(yaw) * f + Math.cos(yaw) * s) * v; pos.z += (-Math.cos(yaw) * f - Math.sin(yaw) * s) * v; bob += d * 9 }
    if (S.box) { pos.x = Math.max(S.cam[0] - S.box[0], Math.min(S.cam[0] + S.box[0], pos.x)); pos.z = Math.max(S.cam[2] - S.box[1], Math.min(S.cam[2] + S.box[1], pos.z)) } else { const l = Math.hypot(pos.x, pos.z); if (l > 3.2) { pos.x *= 3.2 / l; pos.z *= 3.2 / l } }
    kick *= Math.exp(-d * 9); lid += ((S.chest.userData.open ? 1 : 0) - lid) * Math.min(1, d * 6); S.chest.userData.lid.rotation.x = -1.75 * lid; S.chest.userData.glow.material.opacity = lid * .8; flash.material.opacity *= Math.exp(-d * 26)
    S.targets.forEach(o => { const u = o.userData; if (u.down) { u.down -= d; o.visible = false; if (u.down <= 0) { u.down = 0; u.hp = u.max; o.visible = true } } })
    bits = bits.filter(b => { b.userData.l -= d; b.userData.v.y -= 9 * d; b.position.addScaledVector(b.userData.v, d); b.rotation.x += d * 9; if (b.userData.l <= 0) { scene.remove(b); b.material.dispose(); return false } return true })
  }
  const paint = () => {
    if (!S) return
    const e = still ? 0 : 1; cam.position.set(pos.x, pos.y + Math.sin(bob) * .035 + (S.box ? Math.sin(clock * 9) * .008 * e : 0), pos.z); cam.rotation.set(pitch + kick * .05, yaw, 0, 'YXZ'); S.sky.position.copy(cam.position)
    const a = ncam.aspect, sm = a < 1; hold.position.set((sm ? .13 : .235) + Math.sin(bob * .5) * .006, (sm ? -.17 : -.195) + Math.sin(clock * 1.3) * .002 * e, -.62 + kick * .06); hold.rotation.set(aim.y * .1 + kick * .11 + .02, .1 - aim.x * .16, 0, 'YXZ'); hold.scale.setScalar(sm ? .8 : .92)
    if (gun) { gun.updateWorldMatrix(true, false); flash.position.copy(gun.localToWorld(gun.userData.tip.clone())) }
    R.clear(); R.render(scene, cam); R.clearDepth(); R.render(near, ncam)
  }
  const loop = n => { requestAnimationFrame(loop); if (!seen || document.hidden || !S) { last = n; return } const d = Math.min(.05, (n - last) / 1000); last = n; if (!still) { if (frames++ % 3 === 0) R.shadowMap.needsUpdate = true; tick(d); paint() } else if (kick > .01 || bits.length || Object.values(keys).some(Boolean) || Math.abs((S.chest.userData.open ? 1 : 0) - lid) > .01) { const c = clock; tick(d); clock = c; paint() } }

  const hitAt = (x, y) => {
    ray.setFromCamera(new T.Vector2(x, y), cam); const live = S.targets.filter(o => o.visible), hits = ray.intersectObjects([...live, S.chest], true); const h = hits.find(q => !q.object.isSprite); let o = h?.object; while (o && !o.userData.t && o !== S.chest) o = o.parent
    return [o, h]
  }
  const shoot = (x, y) => {
    const [o, h] = hitAt(x, y); if (o && o === S.chest) return onChest()
    kick = 1; flash.material.opacity = 1; flash.material.rotation = Math.random() * 6
    if (o) { const u = o.userData; u.hp--; const m = u.hp <= 0; for (let i = 0; i < (m ? 22 : 8); i++) { const b = new T.Mesh(chip, new T.MeshStandardMaterial({ color: h.object.material.color })); b.position.copy(h.point); b.scale.setScalar(.4 + Math.random() * (m ? 2 : 1)); b.userData = { l: .9, v: new T.Vector3(Math.random() - .5, Math.random(), Math.random() - .5).multiplyScalar(m ? 7 : 4) }; scene.add(b); bits.push(b) } if (m) u.down = 4; onHit(m) }
    if (still) paint()
  }
  let drag = null; const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2] }
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0 }; cv.setPointerCapture(e.pointerId) })
  cv.addEventListener('pointermove', e => { const [x, y] = at(e); if (e.pointerType === 'mouse') aim.set(x, y); if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); if (drag.m > 6) { yaw += dx * .0042; pitch = Math.max(-.7, Math.min(.9, pitch + (e.pointerType === 'mouse' ? dy * .0035 : 0))) } drag.x = e.clientX; drag.y = e.clientY; if (still) paint() } else cv.style.cursor = hitAt(x, y)[0] === S.chest ? 'pointer' : 'crosshair' })
  cv.addEventListener('pointerup', e => { if (drag && drag.m <= 6) { const [x, y] = at(e); aim.set(x, y); shoot(x, y) } drag = null }); cv.addEventListener('pointercancel', () => { drag = null })
  const key = (e, v) => { const k = e.key.toLowerCase(); if ('wasd'.includes(k) && k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) keys[k] = v && seen }
  addEventListener('keydown', e => key(e, true)); addEventListener('keyup', e => key(e, false)); addEventListener('blur', () => { keys = {} })
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) keys = {} }).observe(cv); new ResizeObserver(size).observe(cv)
  requestAnimationFrame(loop)
  return { show, setStage, setGun, fire: () => shoot(0, 0), open: v => { S.chest.userData.open = v; if (still) paint() }, info: () => ({ ...R.info.render, ...R.info.memory }) }
}
