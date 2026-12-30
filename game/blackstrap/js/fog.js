// Blackstrap: the fog. One shape, worked out twice: here for the rules, and in FOGGL for the picture.
import { T } from './art.js'
import { W, H, TILE, DAY, FOG } from './data.js'
const MAX = 16, clamp = v => Math.max(0, Math.min(1, v)), HX = W * TILE / 2 - 8, HZ = H * TILE / 2 - 8
export const U = { fogOn: { value: 0 }, dep: { value: null }, inv: { value: new T.Matrix4() }, eye: { value: new T.Vector3() }, half2: { value: new T.Vector2() }, disc: { value: Array.from({ length: MAX }, () => new T.Vector3()) }, nd: { value: 0 }, room: { value: new T.Vector4(0, 0, -1, -1) }, roomY: { value: 0 }, fogc: { value: new T.Color() }, fogl: { value: new T.Color() }, fogTop: { value: 15 }, ft: { value: 0 } }
const now = new Map(); let discs = [], out = FOG.day
// How far the fog has drawn back: 1 in the day, 0 at night.
export const drawn = t => clamp(t / 16) * (1 - clamp((t - DAY + 8) / FOG.creep))
// lamps: [id, x, z, how far it should reach]. Reaches change gradually, so a lamp going out lets the fog roll in.
export function setFog(t, lamps, dt, first) {
  const k = drawn(t); out = -62 + (62 + FOG.day) * k; const seen = new Set(); discs = []
  for (const [id, x, z, r] of lamps) { seen.add(id); const was = first ? r : now.get(id) ?? 0, v = was + Math.max(-dt * 9, Math.min(dt * 9, r - was)); now.set(id, v); if (v > .1) discs.push([x, z, v]) }
  for (const id of now.keys()) if (!seen.has(id)) now.delete(id)
}
const sd = (x, z) => { const a = Math.abs(x) - HX - out, b = Math.abs(z) - HZ - out; let s = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 8; for (const [X, Z, r] of discs) s = Math.min(s, Math.hypot(x - X, z - Z) - r); return s }
// 0 in the clear, 1 in the thick of it.
export const fogAt = (x, z) => { const v = clamp((sd(x, z) + 2.5) / 6); return v * v * (3 - 2 * v) }
export function drawFog(cam, time, night, room) {
  const e = cam.position; U.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); U.eye.value.copy(e); U.half2.value.set(HX + out, HZ + out); U.ft.value = time
  const d = discs.length > MAX ? [...discs].sort((a, b) => Math.hypot(a[0] - e.x, a[1] - e.z) - a[2] - Math.hypot(b[0] - e.x, b[1] - e.z) + b[2]).slice(0, MAX) : discs; d.forEach((q, i) => U.disc.value[i].set(...q)); U.nd.value = d.length
  if (room) { U.room.value.set(room.cx, room.cz, room.hx, room.hz); U.roomY.value = room.h } else U.roomY.value = 0
  U.fogc.value.set('#c9b29c').lerp(tmp.set('#1b2733'), night); U.fogl.value.set('#ecd3b2').lerp(tmp.set('#4f8f7c'), night); U.fogTop.value = 15 + night * 17
}
const tmp = new T.Color()
export const FOGGL = `uniform highp sampler2D dep;uniform float fogOn,roomY,fogTop,ft;uniform mat4 inv;uniform vec3 eye,fogc,fogl;uniform vec2 half2;uniform vec3 disc[${MAX}];uniform int nd;uniform vec4 room;
float sdFog(vec2 p){vec2 q=abs(p)-half2;float s=length(max(q,0.))+min(max(q.x,q.y),0.)-8.;for(int i=0;i<nd;i++)s=min(s,length(p-disc[i].xy)-disc[i].z);return s;}
vec4 fog(vec2 u,float j){float d=textureLod(dep,u,0.).r;if(fogOn<.5||d<.02)return vec4(0.);d=(d-.02)/.98;vec4 w=inv*vec4(u*2.-1.,d*2.-1.,1.);vec3 v=w.xyz/w.w-eye;float L=min(length(v),130.),t=.2+j*1.1,sum=0.;v=normalize(v);vec3 c=vec3(0.);
for(int i=0;i<34;i++){if(t>L||sum>4.6)break;vec3 p=eye+v*t;if(v.y>0.&&p.y>fogTop+2.)break;float s=sdFog(p.xz)+sin(p.x*.31+ft*.35)*sin(p.z*.27-ft*.28)*1.3+sin(p.x*.9-ft*.6+p.y)*.35;float h=1.+t*.045,k=smoothstep(-2.5,3.5,s)*(1.-smoothstep(fogTop*.5,fogTop,p.y+sin(p.x*.14+p.z*.11+ft*.2)*2.));
vec2 r=abs(p.xz-room.xy)-room.zw;if(p.y<roomY&&max(r.x,r.y)<0.)k=0.;h=max(h,-s-4.3);float a=k*min(h,L-t)*.3;c+=mix(fogc,fogl,exp(-max(s,0.)*.3))*exp(-sum)*(1.-exp(-a));sum+=a;t+=h;}
float f=1.-exp(-sum);return vec4(f>.001?c/f:c,min(1.,f*1.01));}`
