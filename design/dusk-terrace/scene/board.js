import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { stoneMaps, deckMaps, iconTexture, rnd } from './textures.js'
import { C } from './palette.js'

const range = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const innerKind = i => [0, 8, 16].includes(i) ? 'payday' : [2, 10, 18].includes(i) ? 'splurge' : [6, 14, 22].includes(i) ? 'market'
  : [7, 15, 23].includes(i) ? 'bill' : { 4: 'giving', 12: 'baby', 20: 'redundancy' }[i] || 'opportunity'
const outerKind = i => i % 8 === 0 ? 'payday' : i % 8 === 4 ? 'dream' : [6, 22].includes(i) ? 'setback' : [14, 30].includes(i) ? 'giving'
  : [2, 10, 18, 26, 5, 13, 21, 29].includes(i) ? 'visit' : 'venture'

// clockwise from the near right corner
export function place(i, nx, nz, p) {
  const X = (nx - 1) * p / 2, Z = (nz - 1) * p / 2, a = nx - 1, b = nz - 1
  if (i < a) return { x: X - i * p, z: Z, out: [0, 1], yaw: Math.PI }
  i -= a; if (i < b) return { x: -X, z: Z - i * p, out: [-1, 0], yaw: Math.PI / 2 }
  i -= b; if (i < a) return { x: -X + i * p, z: -Z, out: [0, -1], yaw: 0 }
  i -= a; return { x: X, z: -Z + i * p, out: [1, 0], yaw: -Math.PI / 2 }
}
export const RINGS = {
  inner: { n: 24, nx: 8, nz: 6, p: 1.3, y: .46, kind: innerKind, icon: .74 },
  outer: { n: 32, nx: 10, nz: 8, p: 1.5, y: .24, step: .32, kind: outerKind, icon: .84 },
}
let stone, deck
export const stoneMat = (color, o = {}) => {
  stone ??= stoneMaps()
  return new THREE.MeshPhysicalMaterial({ color, map: stone.map, roughnessMap: stone.rough, bumpMap: stone.bump, bumpScale: .1, roughness: .62, ...o })
}
export const deckMat = (color, o = {}) => {
  deck ??= deckMaps()
  return new THREE.MeshPhysicalMaterial({ color, map: deck.map, bumpMap: deck.bump, bumpScale: 2, roughness: .58, ...o })
}
function boxUV(g, ox, oz, k, turn) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i))
    let u = ay > .5 ? p.getX(i) : ax > .5 ? p.getZ(i) : p.getX(i), v = ay > .5 ? p.getZ(i) : p.getY(i)
    if (turn) [u, v] = [v, u]
    uv.setXY(i, u * k + ox, v * k + oz)
  }
  return g
}
export function slab(w, h, d, mat, { r = .012, k = .22, turn = false, ox = rnd(), oz = rnd() } = {}) {
  const m = new THREE.Mesh(boxUV(new RoundedBoxGeometry(w, h, d, 2, r), ox, oz, k, turn), mat)
  m.castShadow = m.receiveShadow = true
  return m
}
function frame(w, d, t, h, mat) {
  const g = new THREE.Group()
  for (const [x, z, a, b] of [[0, d / 2 - t / 2, w, t], [0, -d / 2 + t / 2, w, t], [w / 2 - t / 2, 0, t, d - 2 * t], [-w / 2 + t / 2, 0, t, d - 2 * t]]) {
    const m = slab(a, h, b, mat); m.position.set(x, 0, z); g.add(m)
  }
  return g
}
export function buildBoard(active) {
  const g = new THREE.Group()
  const mats = {
    honed: stoneMat('#8b7192', { roughness: .85, specularIntensity: .6 }), polished: stoneMat('#c9b6c6', { roughness: .4 }), dark: stoneMat('#5b476a', { roughness: .9, specularIntensity: .4 }),
    deck: deckMat('#94737f'), light: stoneMat('#ab93ad'),
  }
  const finish = { payday: 'polished', dream: 'polished', splurge: 'deck', visit: 'deck', bill: 'dark', setback: 'dark', redundancy: 'dark', market: 'light', giving: 'light', baby: 'light' }
  const base = stoneMat('#433352'), stepStone = stoneMat('#5f4b6d')
  const inlay = new Map()
  const inlayMat = (name, dark, lit) => {
    const key = name + dark + lit
    if (!inlay.has(key)) {
      const t = iconTexture(name)
      inlay.set(key, new THREE.MeshPhysicalMaterial({
        color: lit ? C.lamp : dark ? '#2a1639' : '#f3e7ee', map: t, transparent: true, roughness: dark ? .95 : .5, metalness: 0, specularIntensity: dark ? .2 : .6,
        polygonOffset: true, polygonOffsetFactor: -2, ...(!lit && !dark ? { emissive: '#f3e7ee', emissiveMap: t, emissiveIntensity: .16 } : {}), ...(lit ? { emissive: C.lamp, emissiveMap: t, emissiveIntensity: 1.5 } : {}),
      }))
    }
    return inlay.get(key)
  }
  for (const [ring, R] of Object.entries(RINGS)) {
    const T = .1
    // recessed base under the paving, reading as a floating terrace
    const f = frame(R.nx * R.p - .14, R.nz * R.p - .14, R.p - .28, .7, base); f.position.y = R.y - T - .35; g.add(f)
    const sub = frame(R.nx * R.p - .05, R.nz * R.p - .05, R.p - .05, .1, base); sub.position.y = R.y - T + .03; g.add(sub)
    // a bathing step runs round the outer terrace, just above the water
    if (R.step) { const e = R.step, step = frame(R.nx * R.p + 2 * e, R.nz * R.p + 2 * e, e + .1, .14, stepStone); step.position.y = -.02; g.add(step) }
    for (let i = 0; i < R.n; i++) {
      const s = place(i, R.nx, R.nz, R.p), kind = R.kind(i), fin = finish[kind] || 'honed', w = R.p - .04
      const lit = active.ring === ring && active.i === i
      const tile = slab(w, T, w, mats[fin], fin === 'deck' ? { k: 1 / w, ox: .5, oz: .5, turn: s.out[0] !== 0 } : {})
      tile.position.set(s.x, R.y - T / 2, s.z); g.add(tile)
      const ic = new THREE.Mesh(new THREE.PlaneGeometry(R.icon, R.icon), inlayMat(kind, fin === 'polished' || fin === 'light', lit))
      ic.rotation.x = -Math.PI / 2
      const off = R.p * .2
      ic.position.set(s.x + s.out[0] * off, R.y + .002, s.z + s.out[1] * off); ic.receiveShadow = true; g.add(ic)
      if (lit) g.add(litEdge(s, R, w))
    }
  }
  // three floating pads bridge The Grind to The Good Life
  range(3, i => { const m = slab(.56, .08, .42, mats.light); m.position.set(-5.6, .3, -1.3 + i * .52); g.add(m) })
  return g
}
function litEdge(s, R, w) {
  const g = new THREE.Group(), t = .045
  const m = new THREE.MeshStandardMaterial({ color: C.lamp, emissive: C.lamp, emissiveIntensity: 2.6 })
  for (const [x, z, a, b] of [[0, w / 2, w + t, t], [0, -w / 2, w + t, t], [w / 2, 0, t, w], [-w / 2, 0, t, w]]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(a, .02, b), m); e.position.set(s.x + x, R.y + .004, s.z + z); g.add(e)
  }
  const l = new THREE.PointLight(C.lamp, 1.1, 2.6, 2); l.position.set(s.x, R.y + .5, s.z + .5); g.add(l)
  return g
}
