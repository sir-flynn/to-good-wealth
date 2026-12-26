import * as THREE from 'three'
// a slim 112 m motor yacht: plumb bow, long sheer, stepped aft decks. Bow towards +x.
export function buildYacht(L = 7.6) {
  const g = new THREE.Group(), k = L / 112
  const white = new THREE.MeshPhysicalMaterial({ color: '#e6d9e2', roughness: .28, clearcoat: .6, clearcoatRoughness: .15, side: THREE.DoubleSide, emissive: '#b79ab8', emissiveIntensity: .13 })
  const teak = new THREE.MeshStandardMaterial({ color: '#a98d92', roughness: .7 })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#2a1a3c', roughness: .1, clearcoat: 1 })
  const port = new THREE.MeshStandardMaterial({ color: '#c98f5e', emissive: '#ffb469', emissiveIntensity: .7 })
  const boot = new THREE.MeshStandardMaterial({ color: '#2a1a3a', roughness: .5 })
  const add = (geo, m, x, y, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x * k, y * k, z * k); o.castShadow = o.receiveShadow = true; g.add(o); return o }
  const beam = 7.6
  const half = t => beam * Math.min(1, .86 + t * .4) * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - .42) / .58), 2.3)), .85) + .12
  // hull side: open section from keel to deck edge
  const v = [], idx = [], N = 120, M = 10
  for (let i = 0; i <= N; i++) { const t = i / N, sheer = 6.4 + 2.6 * Math.pow(t, 2.2)
    for (let j = 0; j <= 2 * M; j++) { const s = Math.abs(j - M) / M, side = j < M ? -1 : 1, y = -1.5 + (sheer + 1.5) * s
      v.push((t - .5) * 112 * k + (t > .9 ? (s - 1) * 1.2 * k * (t - .9) * 10 : 0), y * k, side * half(t) * (.8 + .2 * Math.pow(s, .6)) * k) } }
  const q = 2 * M + 1
  for (let i = 0; i < N; i++) for (let j = 0; j < 2 * M; j++) { const a = i * q + j; idx.push(a, a + q, a + 1, a + 1, a + q, a + q + 1) }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); hg.setIndex(idx); hg.computeVertexNormals(); add(hg, white, 0, 0)
  // plan shape between two stations, rounded fore end
  const plan = (x0, x1, w, h, round = 1) => {
    const s = new THREE.Shape(), n = 40, pts = []
    for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, nose = Math.pow(Math.max(0, 1 - Math.pow(t, 5)), .5), tail = Math.pow(Math.max(0, 1 - Math.pow(1 - t, 26)), .5)
      pts.push([x, Math.min(half(x / 112 + .5) - .15, w) * (round ? nose * tail : 1)]) }
    pts.forEach(([x, z], i) => (i ? s.lineTo(x * k, z * k) : s.moveTo(x * k, z * k))); pts.reverse().forEach(([x, z]) => s.lineTo(x * k, -z * k))
    const e = new THREE.ExtrudeGeometry(s, { depth: h * k, bevelEnabled: false, curveSegments: 4 }); e.rotateX(-Math.PI / 2); return e
  }
  add(plan(-55.5, 55.8, 99, .3, 0), teak, 0, 6.1)
  add(plan(-61, -50, 6.2, .5, 0), teak, 0, 1.2)
  let y = 6.4
  for (const [a, b, w] of [[-34, 35, 6.6], [-25, 30, 6.2], [-14, 24, 5.6], [-3, 15, 4.4]]) {
    add(plan(a, b, w - .5, 1.95), glass, 0, y); y += 1.95
    add(plan(a - 8, b + 2.6, w + .8, .42), white, 0, y); y += .42
    add(plan(a - 7.6, b - 6, w + .3, .1), teak, 0, y)
  }
  add(new THREE.CylinderGeometry(.1 * k, .28 * k, 5 * k, 10), white, 5, y + 2.4)
  add(new THREE.BoxGeometry(1.2 * k, .25 * k, 5 * k), white, 5, y + 3)
  for (const s of [-1, 1]) add(new THREE.SphereGeometry(.9 * k, 20, 14), white, 1, y + .9, s * 2.2)
  // aft pool
  add(new THREE.BoxGeometry(9 * k, .15 * k, 4.6 * k), new THREE.MeshPhysicalMaterial({ color: '#a68fb8', roughness: .05, clearcoat: 1 }), -47, 6.5)
  // boot line and a lit row of hull windows
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const x = -30 + i * 3, w = add(new THREE.BoxGeometry(1.7 * k, .55 * k, .12 * k), port, x, 4.2, s * (half(x / 112 + .5) * .965)); w.castShadow = false }
  add(plan(-56, 55, 99, .9, 0), boot, 0, -.6).scale.set(1, 1, .93)
  return g
}
