import * as THREE from 'three'
// lofts cross sections along x: st(t) -> {w, y0, y1, n} half width, floor, roof, squareness
export function loft(L, stations, seg, st) {
  const v = [], idx = []
  for (let i = 0; i <= stations; i++) {
    const t = .5 - .5 * Math.cos(Math.PI * i / stations), s = st(t), x = (t - .5) * L
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), e = 2 / s.n
      const py = Math.sign(q) * Math.abs(q) ** e, pz = Math.sign(c) * Math.abs(c) ** e
      const tuck = s.tuck ? 1 - s.tuck * Math.max(0, py) : 1
      v.push(x, (s.y0 + s.y1) / 2 + py * (s.y1 - s.y0) / 2, pz * s.w * tuck)
    }
  }
  const k = seg + 1
  for (let i = 0; i < stations; i++) for (let j = 0; j < seg; j++) { const a = i * k + j; idx.push(a, a + 1, a + k, a + 1, a + k + 1, a + k) }
  for (const i of [0, stations]) { const s = st(i / stations), c = v.length / 3; v.push((i / stations - .5) * L, (s.y0 + s.y1) / 2, 0); for (let j = 0; j < seg; j++) { const a = i * k + j; i ? idx.push(a, a + 1, c) : idx.push(a + 1, a, c) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); g.computeVertexNormals()
  return g
}
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }
// splits off the faces of a loft that pass test(t, angle) so roof skin and glass share one flush surface
function split(g, stations, seg, test) {
  const src = g.index.array, on = [], off = []
  for (let q = 0; q < src.length; q += 3) {
    const f = q / 6, i = Math.floor(f / seg), j = Math.floor(f % seg)
    const hit = i < stations && test(.5 - .5 * Math.cos(Math.PI * (i + .5) / stations), (j + .5) / seg * Math.PI * 2)
    ;(hit ? on : off).push(src[q], src[q + 1], src[q + 2])
  }
  g.setIndex([...on, ...off]); g.addGroup(0, on.length, 0); g.addGroup(on.length, off.length, 1)
  return g
}
// a long low coupe, nose towards +x
export function car(color) {
  const g = new THREE.Group(), L = 1
  const paint = new THREE.MeshPhysicalMaterial({ color, roughness: .36, clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#160d22', roughness: .08, clearcoat: 1, side: THREE.DoubleSide })
  const tyre = new THREE.MeshStandardMaterial({ color: '#15101c', roughness: .8 }), rim = new THREE.MeshPhysicalMaterial({ color: '#8f7f92', roughness: .35, metalness: .6 })
  const add = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o }
  add(loft(L, 96, 56, t => {
    const e = Math.sqrt(Math.max(0, 1 - Math.abs(2 * t - 1) ** 9)), plan = Math.sqrt(Math.max(0, 1 - Math.abs(2 * t - 1) ** 7))
    const arch = Math.exp(-(((t - .2) / .11) ** 2)) + .85 * Math.exp(-(((t - .79) / .11) ** 2))
    const top = .15 + .02 * arch - .042 * ss(.68, 1, t) - .008 * ss(.14, 0, t), low = .04, c = (top + low) / 2, h = (top - low) / 2 * (.12 + .88 * e)
    return { w: .214 * (.5 + .5 * plan) * (.2 + .8 * e) + .012 * arch * e, y0: c - h, y1: c + h, n: 3.2, tuck: .16 }
  }), paint)
  const N = 80, S = 64
  add(split(loft(L * .56, N, S, t => {
    const h = Math.sin(Math.PI * t ** .86) ** .8
    return { w: .16 * (.7 + .3 * h), y0: .1, y1: .13 + .118 * h, n: 2.7, tuck: .3 }
  }), N, S, (t, a) => Math.sin(a) > .8 && t < .7), [paint, glass], -.07)
  for (const x of [-.3, .29]) for (const z of [-1, 1]) {
    const w = add(new THREE.CylinderGeometry(.072, .072, .05, 40), tyre, x, .072, z * .187); w.rotation.x = Math.PI / 2
    const r = add(new THREE.TorusGeometry(.043, .007, 10, 40), rim, x, .072, z * .212), hub = add(new THREE.CylinderGeometry(.012, .012, .006, 16), rim, x, .072, z * .213); hub.rotation.x = Math.PI / 2
    for (let i = 0; i < 5; i++) { const s = add(new THREE.BoxGeometry(.01, .042, .004), rim, x + Math.sin(i * 1.2566) * .022, .072 + Math.cos(i * 1.2566) * .022, z * .212); s.rotation.z = -i * 1.2566 }
  }
  return g
}
