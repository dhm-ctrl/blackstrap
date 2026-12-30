// Blackstrap: the save, and every rule that changes it. No drawing here, so it can be tested on its own.
import * as D from './data.js'
const KEY = 'blackstrap-1', KEEP = { rounds: 1, tonic: 1 }, { RES, RARITY, GUNS, PARTS, GEAR, BUILD, FIXED, JOBS, TECH, SKILL, PERK } = D
let uid = 1
export const id = () => uid++
const pick = a => a[Math.random() * a.length | 0], sum = (a, f) => a.reduce((n, x) => n + f(x), 0)
export const baseOf = it => (it.type === 'gun' ? GUNS : it.type === 'part' ? PARTS : it.type === 'gear' ? GEAR : RES)[it.base]
export const shapeOf = it => baseOf(it).s.split('/').map(r => [...r].map(c => c === 'x' ? 1 : 0))
export const turned = (s, r) => { for (let i = 0; i < (r || 0) % 4; i++) s = s[0].map((_, x) => s.map(q => q[x]).reverse()); return s }

export let S
export const fresh = () => {
  S = { day: 1, t: 12, res: { ...D.START, rounds: 90 }, built: [], jobs: {}, pack: [], stash: [], eq: {}, guns: [null, null], hp: 100, oil: 100, xp: 0, lvl: 1, sp: 0, tech: [], skill: [], deep: 0, at: 0, mines: {}, shop: null, flag: {}, step: 0, kills: 0 }
  D.RUINS.forEach(([t, x, y]) => S.built.push({ id: id(), t, x, y, lvl: 1, hp: BUILD[t].hp * .5, ruin: 1 }))
  S.built.push({ id: id(), t: 'shaft', x: 9, y: 3, lvl: 1, hp: 1, fixed: 1 }, { id: id(), t: 'depot', x: 12, y: 3, lvl: 1, hp: 1, fixed: 1 }, { id: id(), t: 'lamp', x: 10, y: 7, lvl: 1, hp: FIXED.lamp.hp, fixed: 1 }, { id: id(), t: 'store', x: 10, y: 9, lvl: 1, hp: 1, fixed: 1 })
  S.guns[0] = makeGun('revolver', 0, 1); S.eq.clothes = makeGear('flannel', 0, 1); add(S.pack, { type: 'res', base: 'rounds', n: 48 }); add(S.pack, { type: 'res', base: 'tonic', n: 2 }); add(S.pack, makePart('bone', 1)); return fill()
}
// Gives older saves whatever they were made without.
const fill = () => {
  for (const r in RES) S.res[r] ??= 0; S.at ??= Math.min(S.deep, 5); S.mines ??= {}
  if (!S.built.some(b => b.t === 'store')) { // the nearest free ground to the lamp
    let best = null, d = 1e9; for (let y = 0; y < D.H - 1; y++) for (let x = 0; x < D.W - 1; x++) { const q = Math.hypot(x - 10, y - 9); if (q < d && free('store', x, y)) { d = q; best = [x, y] } }
    if (best) S.built.push({ id: id(), t: 'store', x: best[0], y: best[1], lvl: 1, hp: 1, fixed: 1 })
  }
  if (S.shop?.day !== S.day) stock(); return S
}
// Once a save is wiped or replaced the page reloads, and nothing may write the old game back on the way out.
let shut = false
export const save = () => { if (shut) return; try { localStorage.setItem(KEY, JSON.stringify({ ...S, uid })) } catch { /* private window: play on without saving */ } }
export const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); if (!o?.built) return null; uid = o.uid; S = o; if (S.t >= D.DAY) S.t = D.DAY - .1; return fill() } catch { return null } }
export const wipe = () => { shut = true; try { localStorage.removeItem(KEY) } catch { /* nothing saved */ } }
// A save as a file, to keep safe or carry to another computer. Reading one in replaces the game here; it answers whether the file was any good.
export const pack = () => { save(); return JSON.stringify({ game: KEY, save: { ...S, uid } }) }
export const unpack = text => { try { const o = JSON.parse(text), v = o?.save; if (o?.game !== KEY || !Array.isArray(v?.built) || !Array.isArray(v.guns) || !v.res || !Number.isFinite(v.day) || !Number.isFinite(v.uid)) return false; localStorage.setItem(KEY, JSON.stringify(v)); shut = true; return true } catch { return false } }

// ---- grid packs
export const PW = 10, SW = 10, SH = 10
export const packH = () => 5 + (GEAR[S.eq.clothes?.base]?.rows || 0) + (has('back') ? 1 : 0)
export const sizeOf = list => list === S.stash ? [SW, SH] : [PW, packH()]
export const cells = (it, x = it.x, y = it.y, r = it.r) => { const o = []; turned(shapeOf(it), r).forEach((row, j) => row.forEach((c, i) => { if (c) o.push([x + i, y + j]) })); return o }
export const fits = (list, it, x, y, r = it.r || 0, size = sizeOf(list)) => { const full = new Set(); for (const o of list) if (o !== it) for (const [a, b] of cells(o)) full.add(a + ',' + b); return cells(it, x, y, r).every(([a, b]) => a >= 0 && b >= 0 && a < size[0] && b < size[1] && !full.has(a + ',' + b)) }
export const put = (list, it) => { const [w, h] = sizeOf(list); for (const r of [it.r || 0, ((it.r || 0) + 1) % 4]) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (fits(list, it, x, y, r)) { it.x = x; it.y = y; it.r = r; it.id ||= id(); list.push(it); return true } return false }
// Adds an item, topping up piles first. Returns how many would not fit (0 means all of it went in).
export const add = (list, it) => {
  if (it.type !== 'res') return put(list, it) ? 0 : 1
  let n = it.n; const max = RES[it.base].max
  for (const o of list) if (n && o.type === 'res' && o.base === it.base && o.n < max) { const k = Math.min(n, max - o.n); o.n += k; n -= k }
  while (n > 0) { const k = Math.min(n, max); if (!put(list, { type: 'res', base: it.base, n: k })) return n; n -= k } return 0
}
export const drop = (list, it) => { const i = list.indexOf(it); if (i >= 0) list.splice(i, 1); return it }
export const count = base => sum(S.pack, o => o.type === 'res' && o.base === base ? o.n : 0)
export const take = (base, n) => { let got = 0; for (const o of [...S.pack]) if (got < n && o.type === 'res' && o.base === base) { const k = Math.min(n - got, o.n); o.n -= k; got += k; if (!o.n) drop(S.pack, o) } return got }
export const tidy = list => { const all = list.splice(0), area = it => cells(it, 0, 0).length; all.sort((a, b) => area(b) - area(a) || (a.base < b.base ? -1 : 1)); const left = []; for (const it of all) if (it.type === 'res') { const n = add(list, it); if (n) left.push({ ...it, n }) } else { it.r = 0; if (!put(list, it)) left.push(it) } return left }

// ---- loot
const perks = (pool, n, m) => { const o = {}, p = [...pool]; while (n-- > 0 && p.length) { const k = p.splice(Math.random() * p.length | 0, 1)[0], v = PERK[k][1] * m * (.85 + Math.random() * .3); o[k] = k === 'pierce' ? 1 : Math.abs(v) < 5 ? Math.round(v * 10) / 10 : Math.round(v) } return o }
// How far along you are holds the best things back: they come in slowly, and at full rate only once you pass their 'from'.
export const far = (depth = 0) => S.day - 1 + depth * 1.5
export const rollRar = (luck = 0, f = far()) => { const w = RARITY.map((r, i) => r.w * (1 + luck / 100) ** (i * .6) * Math.min(1, (f + 1) / (r.from + 1)) ** 2); let x = Math.random() * sum(w, v => v); for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return i; return 0 }
export const makePart = (base = pick(Object.keys(PARTS)), rar = 0) => ({ type: 'part', base, rar })
export const makeGear = (base = pick(Object.keys(GEAR)), rar = 0, lv = 1) => ({ type: 'gear', base, rar, lv, perks: perks(GEARPERK_FOR(base), RARITY[rar].a, RARITY[rar].m) })
const GEARPERK_FOR = base => D.GEARPERK.filter(k => !(k in GEAR[base]))
export const makeGun = (base = pick(Object.keys(GUNS)), rar = 0, lv = 1) => {
  const g = { type: 'gun', base, rar, lv, up: 0, dye: rar > 1 ? Math.random() * D.DYES.length | 0 : 0, plate: rar > 1 ? Math.random() * D.PLATES.length | 0 : 0, parts: {}, perks: perks(D.GUNPERK, RARITY[rar].a, RARITY[rar].m) }
  if (rar > 3) g.name = pick(D.STORIED)
  const slots = [...D.SLOTS]; for (let i = 0; i < Math.min(5, rar + (Math.random() > .6)); i++) { const s = slots.splice(Math.random() * slots.length | 0, 1)[0]; g.parts[s] = makePart(pick(Object.keys(PARTS).filter(k => PARTS[k].k === s)), Math.max(0, rar - (Math.random() > .5))) }
  g.mag = gunStats(g).mag; return g
}
export const loot = (luck = 0, lv = 1, least = 0, f = far()) => { const rar = Math.max(least, rollRar(luck, f)), x = Math.random(); return x < .36 ? makeGun(undefined, rar, lv) : x < .68 ? makePart(undefined, rar) : makeGear(undefined, rar, lv) }
export const lootLv = depth => Math.max(1, Math.round((S.day + depth * 1.3) / 1.6))

// ---- numbers
export const has = k => S.skill.includes(k), knows = k => S.tech.includes(k)
export const up = t => S.built.filter(b => b.t === t && !b.ruin && b.hp > 0)
export const lvls = t => sum(up(t), b => b.lvl)
const LESS = { load: 1, spread: 1 }, PLAIN = { pel: 1, auto: 1, zoom: 1, pierce: 1 }
// A part's good numbers grow with its rarity. Its drawbacks do not.
export const partStats = p => { const o = {}, m = RARITY[p.rar].m; for (const [k, v] of Object.entries(PARTS[p.base])) if (typeof v === 'number') o[k] = PLAIN[k] ? v : (LESS[k] ? v < 0 : v > 0) ? Math.round(v * m * 10) / 10 : v; return o }
export const gearStats = g => { const o = {}, m = RARITY[g.rar].m * (1 + (g.lv - 1) * .05); for (const k of ['hp', 'armour', 'speed', 'mine', 'luck', 'oil', 'crit', 'regen', 'haul', 'dmg']) { const v = GEAR[g.base][k]; if (v) o[k] = v > 0 ? Math.round(v * m * 10) / 10 : v } for (const [k, v] of Object.entries(g.perks || {})) o[k] = (o[k] || 0) + v; return o }
export const you = () => {
  const o = { hp: 100 + (S.lvl - 1) * 4, armour: 0, speed: 0, mine: 0, luck: lvls('assay') * BUILD.assay.luck, oil: knows('carbide') ? 100 : 0, regen: 0, haul: knows('hauling') ? 20 : 0, crit: 0, dmg: 0, spread: 0, load: 0, last: 0, militia: 0 }
  for (const g of Object.values(S.eq)) if (g) for (const [k, v] of Object.entries(gearStats(g))) o[k] = (o[k] || 0) + v
  for (const k of S.skill) for (const [a, v] of Object.entries(SKILL[k][5])) if (a in o) o[a] += v
  if (relic().curse) o.dmg += 33; o.armour = Math.min(70, o.armour); return o
}
export const relic = () => GEAR[S.eq.relic?.base] || {}
export const gunStats = g => {
  const b = GUNS[g.base], a = { dmg: 0, rate: 0, mag: 0, load: 0, spread: 0, reach: 0, crit: 5, pel: 0, pierce: b.pierce || 0, auto: b.auto || 0, zoom: 0, leech: 0, burn: 0, slow: 0, chain: 0, boom: 0, luck: 0, night: 0, speed: 0 }
  for (const p of Object.values(g.parts)) if (p) for (const [k, v] of Object.entries(partStats(p))) a[k] += v
  for (const [k, v] of Object.entries(g.perks || {})) a[k] += v
  const Y = S?.eq ? you() : { dmg: 0, load: 0, spread: 0, crit: 0 }, f = v => Math.max(.2, 1 + v / 100)
  return { ...a, dmg: b.dmg * RARITY[g.rar].m * (1 + (g.lv - 1) * .09) * (1 + g.up * .12) * f(a.dmg) * f(Y.dmg), rate: b.rate * f(a.rate), mag: Math.max(1, Math.round(b.mag * f(a.mag))), load: b.load * f(a.load + Y.load), spread: b.spread * f(a.spread + Y.spread), reach: b.reach * f(a.reach), pel: b.pel + a.pel, crit: a.crit + Y.crit }
}
export const dps = g => { const s = gunStats(g), n = s.mag / s.rate; return Math.round(s.dmg * s.pel * (1 + s.crit / 100) * s.mag / (n + s.load)) }
const WORD = { spread: 'spread', reach: 'reach', night: 'damage at night' }
export const lines = o => Object.entries(o).filter(([k, v]) => v && !['rows', 'cool'].includes(k)).map(([k, v]) => {
  if (k === 'pel') return ['One more shot each time', 1]; if (k === 'auto') return ['Fires as long as you hold', 1]; if (k === 'zoom') return ['Zooms when you aim', 1]; if (k === 'pierce') return [`Goes through ${v} more`, 1]; if (k === 'rows') return [`${v} more pack rows`, 1]
  const flat = k === 'hp' || k === 'regen'; return [`${v > 0 ? '+' : '−'}${Math.abs(v)}${flat ? '' : '%'} ${WORD[k] || PERK[k]?.[0] || k}`, +(LESS[k] ? v < 0 : v > 0)]
})
export const nameOf = it => it.type === 'res' ? RES[it.base].n : it.name || baseOf(it).n
export const tellOf = it => {
  if (it.type === 'res') return []; const L = []
  if (it.type === 'gun') { const s = gunStats(it); L.push([`${Math.round(s.dmg)}${s.pel > 1 ? ` x ${s.pel}` : ''} damage, ${s.rate.toFixed(1)} a second`], [`${s.mag} rounds, ${s.load.toFixed(1)}s to reload`]); for (const p of Object.values(it.parts)) if (p) L.push([PARTS[p.base].n, 2, RARITY[p.rar].c]); L.push(...lines(it.perks)) }
  if (it.type === 'part') L.push([`Fits the ${PARTS[it.base].k}`], ...lines(partStats(it)))
  if (it.type === 'gear') { const g = GEAR[it.base]; if (g.d) L.push([g.d]); if (g.rows) L.push([`${g.rows} more pack row${g.rows > 1 ? 's' : ''}`, 1]); L.push(...lines(gearStats(it))) } return L
}

// ---- town
export const infoOf = b => BUILD[b.t] || FIXED[b.t]
export const maxHp = b => b.fixed ? (FIXED[b.t].hp || 1) : BUILD[b.t].hp * (1 + (b.lvl - 1) * .6) * (has('walls') ? 1.5 : 1)
export const at = (x, y) => S.built.find(b => { const i = infoOf(b); return x >= b.x && y >= b.y && x < b.x + i.w && y < b.y + i.h })
export const free = (t, x, y, ign) => { const i = BUILD[t] || FIXED[t]; if (x < 0 || y < 0 || x + i.w > D.W || y + i.h > D.H) return false; for (let a = 0; a < i.w; a++) for (let b = 0; b < i.h; b++) { const o = at(x + a, y + b); if (o && o !== ign) return false } return true }
export const cap = () => 150 + lvls('storehouse') * BUILD.storehouse.cap
export const can = c => Object.entries(c).every(([k, v]) => S.res[k] >= v)
export const pay = c => { if (!can(c)) return false; for (const k in c) S.res[k] -= c[k]; return true }
export const gain = (k, n) => { const m = Math.max(0, Math.min(n, cap() - S.res[k])); S.res[k] += m; return m }
const cut = (c, m) => { const o = {}; for (const k in c) o[k] = Math.max(1, Math.round(c[k] * m * (has('thrift') ? .85 : 1))); return o }
export const costOf = t => cut(BUILD[t].cost, 1), restoreCost = b => cut(BUILD[b.t].cost, .5), upCost = b => ({ ...cut(BUILD[b.t].cost, .9 * b.lvl), ...(b.lvl > 1 ? { brass: 12 + (BUILD[b.t].cost.brass || 0) } : {}) })
export const mendCost = b => cut(BUILD[b.t]?.cost || { timber: 12 }, .4 * (1 - b.hp / maxHp(b)))
export const canUp = b => !b.fixed && !b.ruin && b.lvl < 3 && !['wall', 'gate', 'stone', 'lamppost'].includes(b.t)
export const open = t => !BUILD[t].tech || knows(BUILD[t].tech)
export const build = (t, x, y) => { if (!open(t) || !free(t, x, y) || !pay(costOf(t))) return null; const b = { id: id(), t, x, y, lvl: 1, hp: 1 }; b.hp = maxHp(b); S.built.push(b); return b }
export const restore = b => { if (!pay(restoreCost(b))) return false; delete b.ruin; b.hp = maxHp(b); return true }
export const upgrade = b => { if (!canUp(b) || !pay(upCost(b))) return false; b.lvl++; b.hp = maxHp(b); return true }
export const mend = b => { if (b.hp >= maxHp(b) || !pay(mendCost(b))) return false; b.hp = maxHp(b); return true }
export const remove = b => { if (b.fixed) return; const c = BUILD[b.t].cost; for (const k in c) gain(k, Math.floor(c[k] * (b.ruin ? .3 : .5 * Math.max(0, b.hp) / maxHp(b)))); S.built.splice(S.built.indexOf(b), 1); fixJobs() }
export const hands = () => sum(S.built, b => !b.ruin && b.hp > 0 && BUILD[b.t]?.hands ? BUILD[b.t].hands * b.lvl : 0)
export const placesFor = j => JOBS[j][2] + sum(S.built, b => !b.ruin && b.hp > 0 && BUILD[b.t]?.jobs?.[j] ? BUILD[b.t].jobs[j] * b.lvl : 0)
export const busy = () => sum(Object.values(S.jobs), n => n)
export const setJob = (j, d) => { const n = (S.jobs[j] || 0) + d; if (n < 0 || n > placesFor(j) || (d > 0 && busy() >= hands())) return false; S.jobs[j] = n; return true }
export const fixJobs = () => { for (const j in S.jobs) S.jobs[j] = Math.min(S.jobs[j], placesFor(j)); for (const j of Object.keys(S.jobs).reverse()) while (S.jobs[j] && busy() > hands()) S.jobs[j]-- }
export const work = () => (1 + (has('mayor') ? .15 : 0) + (up('saloon').length ? .25 : 0)) * (S.res.food > 0 ? 1 : .5)
export const isNight = () => S.t >= D.DAY
const EAT = 5 / D.DAY, USES = { brass: ['ore', 1.5], rounds: ['sulphur', .12] }
// What the town makes, a day.
export const flow = () => { const o = {}; for (const [j, n] of Object.entries(S.jobs)) if (n && JOBS[j][1]) { const v = n * JOBS[j][1] * work() * D.DAY; o[j] = (o[j] || 0) + v; if (USES[j]) o[USES[j][0]] = (o[USES[j][0]] || 0) - v * USES[j][1] } o.food = (o.food || 0) - hands() * EAT * D.DAY; return o }
export const tick = dt => {
  if (!isNight()) { const w = work(); for (const [j, n] of Object.entries(S.jobs)) { if (!n || !JOBS[j][1]) continue; let v = n * JOBS[j][1] * w * dt; const u = USES[j]; if (u) { v = Math.min(v, S.res[u[0]] / u[1], cap() - S.res[j]); if (v <= 0) continue; S.res[u[0]] -= v * u[1] } gain(j, v) } S.res.food = Math.max(0, S.res.food - hands() * EAT * dt) }
  const m = (S.jobs.mend || 0) * 3 * work() + lvls('tower') * 1.2; if (m) { const h = S.built.find(b => !b.ruin && b.hp > 0 && b.hp < maxHp(b)); if (h) h.hp = Math.min(maxHp(h), h.hp + m * dt) }
}
export const bank = () => { const got = {}; for (const o of [...S.pack]) if (o.type === 'res' && !KEEP[o.base]) { const n = gain(o.base, o.n); if (n) got[o.base] = (got[o.base] || 0) + n; o.n -= n; if (o.n <= 0) drop(S.pack, o) } const need = Math.min(120 - count('rounds'), Math.floor(S.res.rounds)); if (need > 0) S.res.rounds -= need - add(S.pack, { type: 'res', base: 'rounds', n: need }); const o = Math.min(Math.ceil((100 - S.oil) / 20), Math.floor(S.res.oil)); if (o > 0) { S.res.oil -= o; S.oil = Math.min(100, S.oil + o * 20) } return got }

// ---- learning
export const xpFor = l => 40 + l * 35
export const learn = n => { S.xp += n; let up = 0; while (S.xp >= xpFor(S.lvl)) { S.xp -= xpFor(S.lvl); S.lvl++; S.sp++; up++ } return up }
export const canTech = k => !knows(k) && TECH[k][3].every(knows) && can(TECH[k][4])
export const getTech = k => canTech(k) && pay(TECH[k][4]) && !!S.tech.push(k)
export const canSkill = k => !has(k) && S.sp > 0 && SKILL[k][3].every(has)
export const getSkill = k => canSkill(k) && (S.sp--, !!S.skill.push(k))

// ---- the bench
export const benchLvl = () => Math.max(0, ...up('workshop').map(b => b.lvl))
export const fit = (g, p) => { const k = PARTS[p.base].k, old = g.parts[k], list = S.pack.includes(p) ? S.pack : S.stash; drop(list, p); if (old && !put(list, old)) { list.push(p); return false } g.parts[k] = p; g.mag = Math.min(g.mag, gunStats(g).mag); return true }
export const unfit = (g, k) => { const p = g.parts[k]; if (!p || !put(S.pack, p)) return false; delete g.parts[k]; g.mag = Math.min(g.mag, gunStats(g).mag); return true }
export const temperCost = g => { const m = 1 - .15 * (benchLvl() - 1); return { ore: Math.round((6 + g.up * 6) * m), brass: Math.round((4 + g.up * 4) * m) } }
export const temper = g => benchLvl() > 0 && g.up < 10 && pay(temperCost(g)) && !!++g.up
export const forgeCost = g => ({ brass: [8, 14, 22, 34, 50][g.rar], aether: [0, 1, 3, 7, 15][g.rar] || 1 })
// Raises a gun one rarity. It keeps what it has and learns something new.
export const forge = g => { if (!benchLvl() || g.rar > 4 || !pay(forgeCost(g))) return false; g.rar++; const n = RARITY[g.rar].a - Object.keys(g.perks).length; Object.assign(g.perks, perks(D.GUNPERK.filter(k => !(k in g.perks)), n, RARITY[g.rar].m)); if (g.rar > 3) g.name ||= pick(D.STORIED); return true }
export const PARTCOST = { ore: 10, brass: 6, timber: 4 }
export const makeFor = slot => { if (!benchLvl() || !can(PARTCOST)) return null; const p = makePart(pick(Object.keys(PARTS).filter(k => PARTS[k].k === slot)), Math.min(3, rollRar(you().luck + benchLvl() * 15))); if (!put(S.pack, p)) return null; pay(PARTCOST); return p }
export const scrapOf = it => { const m = it.rar + 1; return it.type === 'gun' ? { brass: 3 * m, ore: 2 * m, ...(it.rar > 2 ? { aether: it.rar - 2 } : {}) } : it.type === 'part' ? { brass: 2 * m } : { brass: m, timber: 2 * m } }
export const scrap = it => { const c = scrapOf(it), l = S.pack.includes(it) ? S.pack : S.stash; drop(l, it); if (it.parts) for (const p of Object.values(it.parts)) if (p && !put(l, p)) for (const [k, v] of Object.entries(scrapOf(p))) gain(k, v); for (const k in c) gain(k, c[k]); return c }

// ---- wearing things. Returns false if what comes off has nowhere to go.
export const slotFor = it => it.type === 'gun' ? (S.guns[0] && !S.guns[1] ? 'gun1' : 'gun0') : it.type === 'gear' ? GEAR[it.base].k : null
export const worn = s => s.startsWith('gun') ? S.guns[+s[3]] : S.eq[s]
export const setWorn = (s, it) => { if (s.startsWith('gun')) S.guns[+s[3]] = it; else S.eq[s] = it }
export const goesIn = (s, it) => s.startsWith('gun') ? it.type === 'gun' : it.type === 'gear' && GEAR[it.base].k === s
const spill = () => { const [w, h] = [PW, packH()]; return S.pack.some(o => cells(o).some(([a, b]) => a >= w || b >= h)) }
const snap = () => { const a = [S.pack, S.stash].map(l => [l, l.map(o => [o, { ...o }])]); return () => a.forEach(([l, w]) => l.splice(0, l.length, ...w.map(([o, c]) => Object.assign(o, c)))) }
export const wear = (list, it, s = slotFor(it)) => {
  if (!s || !goesIn(s, it)) return false; const old = worn(s), back = snap(); drop(list, it); setWorn(s, it)
  if ((old && !put(list, old)) || (spill() && tidy(S.pack).length)) { setWorn(s, old); back(); return false } return true
}
export const takeOff = (s, list = S.pack, x, y, r) => {
  const it = worn(s); if (!it) return false; const back = snap(); setWorn(s, null)
  if ((x === undefined ? put(list, it) : fits(list, it, x, y, r) && (Object.assign(it, { x, y, r }), list.push(it))) && !(spill() && tidy(S.pack).length)) return true
  setWorn(s, it); back(); return false
}

// ---- the crafting table. Town goods in, finished things out to your pack.
export const makeOf = k => { const [type, base, n] = D.MAKE[k].out; return type === 'res' ? { type, base, n } : type === 'gear' ? makeGear(base, 0, 1) : plainGun(base) }
const plainGun = base => { const g = { type: 'gun', base, rar: 0, lv: lootLv(0), up: 0, dye: 0, plate: 0, parts: {}, perks: {} }; g.mag = 0; return g }
export const canMake = k => benchLvl() >= (D.MAKE[k].need || 0) && can(D.MAKE[k].cost)
// Puts all of it in the pack or none of it.
export const intoPack = it => { const old = S.pack.map(o => [o, { ...o }]); if (!add(S.pack, it)) return true; S.pack.splice(0, S.pack.length, ...old.map(([o, c]) => Object.assign(o, c))); return false }
export const craft = k => { if (!canMake(k)) return null; const it = makeOf(k); if (!intoPack(it)) return null; pay(D.MAKE[k].cost); return it }

// ---- the store
const price = (it, k = 1) => Math.max(1, Math.round((D.PRICE[it.base] || D.PRICE[it.type]) * D.PRICEBY[it.rar] * (1 + ((it.lv || 1) - 1) * .06) * k))
// Six things to wear or fire and four lots of goods, new every day. Goods cost more on some days than others.
export function stock() {
  const f = far(2), lv = lootLv(0), item = it => ({ it, cost: price(it, .85 + Math.random() * .4) }), r = () => rollRar(20, f), goods = Object.keys(D.GOODS), pickGoods = ['rounds', 'oil', 'tonic']; while (pickGoods.length < 5) { const k = pick(goods); if (!pickGoods.includes(k)) pickGoods.push(k) }
  S.shop = { day: S.day, items: [item(makeGun(undefined, r(), lv)), item(makeGun(undefined, r(), lv)), item(makePart(undefined, r())), item(makePart(undefined, r())), item(makeGear(undefined, r(), lv)), item(makeGear(undefined, r(), lv))], goods: pickGoods.map(k => ({ k, n: D.GOODS[k][1], cost: Math.max(1, Math.round(D.GOODS[k][0] * (.75 + Math.random() * .6))), left: k === 'aether' ? 1 : 4 })) }
}
export const buyItem = i => { const o = S.shop.items[i]; if (!o || o.sold || S.res.brass < o.cost || !intoPack(o.it)) return false; S.res.brass -= o.cost; o.sold = 1; return true }
// Rounds and tonic go to your pack. Everything else goes to the town's stores.
export const buyGoods = i => { const o = S.shop.goods[i]; if (!o || !o.left || S.res.brass < o.cost) return false; if (KEEP[o.k] ? !intoPack({ type: 'res', base: o.k, n: o.n }) : S.res[o.k] + o.n > cap()) return false; KEEP[o.k] || gain(o.k, o.n); S.res.brass -= o.cost; o.left--; return true }
export const worth = it => Math.max(1, Math.round(price(it) * .3))
export const sellItem = it => { const l = S.pack.includes(it) ? S.pack : S.stash; if (!l.includes(it)) return 0; const n = worth(it); drop(l, it); if (it.parts) for (const p of Object.values(it.parts)) if (p && !put(l, p)) gain('brass', worth(p)); gain('brass', n); return n }
export const sellGoods = k => { const [n, lot] = D.SELL[k]; if (S.res[k] < lot || S.res.brass + n > cap()) return false; S.res[k] -= lot; gain('brass', n); return true }

// ---- mine levels, as you left them. The rock stays the same; a new day brings back ore and monsters, and strongboxes every third day.
export const level = (lv, seed) => { const r = S.mines[lv] ||= { seed, day: S.day, box: S.day, gone: [], dead: [], boxes: [], seen: '', loot: [] }; if (r.day !== S.day) { r.day = S.day; r.gone = []; r.dead = []; r.loot = [] } if (S.day - r.box >= 3) { r.box = S.day; r.boxes = [] } return r }
export const drink = () => { const n = take('tonic', 1); return n ? RES.tonic.heal : 0 }
