import * as THREE from 'three'
import { slab, stoneMat, deckMat } from './board.js'
import { rnd } from './textures.js'
import { C } from './palette.js'
export function buildHouse() {
  const g = new THREE.Group()
  const terrace = stoneMat('#8f7a93'), wall = stoneMat('#7b6581', { roughness: .8 }), plaster = new THREE.MeshPhysicalMaterial({ color: '#cbb9c6', roughness: .7 })
  const soffit = deckMat('#a07a72'), dark = new THREE.MeshStandardMaterial({ color: '#2b1c38', roughness: .5, metalness: .3 })
  const warmWall = new THREE.MeshStandardMaterial({ color: '#d9a878', roughness: .9, emissive: C.lamp, emissiveIntensity: 1.15 })
  const warmCeil = new THREE.MeshStandardMaterial({ color: '#ffd7a8', roughness: .9, emissive: C.lamp, emissiveIntensity: 1.6 })
  const floor = stoneMat('#d2b3a2', { roughness: .5 }), sofa = new THREE.MeshPhysicalMaterial({ color: '#5c4258', roughness: .9 })
  const bulb = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffcf96', emissiveIntensity: 4 })
  const glass = new THREE.MeshPhysicalMaterial({ color: '#cbb6d6', roughness: .03, metalness: 0, transparent: true, opacity: .07, depthWrite: false })
  // box from corner to corner
  const box = (x0, x1, y0, y1, z0, z1, m, r) => { const o = slab(x1 - x0, y1 - y0, z1 - z0, m, { r: r ?? .008, k: .3 }); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); g.add(o); return o }
  // plinth, pool cut into its front left
  box(-6.6, 6.6, -.4, .34, -5, -1.75, terrace); box(.9, 6.6, -.4, .34, -1.75, 0, terrace); box(-6.6, -6.2, -.4, .34, -1.75, 0, terrace)
  box(-6.2, .9, -.4, .12, -1.75, 0, stoneMat('#a992b4'))
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(7.1, 1.72), new THREE.MeshPhysicalMaterial({ color: '#75639a', roughness: .3, specularIntensity: .4, transparent: true, opacity: .7, emissive: '#8f7fb4', emissiveIntensity: .13 }))
  pool.rotation.x = -Math.PI / 2; pool.position.set(-2.65, .3, -.87); g.add(pool)
  for (let i = 0; i < 5; i++) box(1.05 + i * 1.1, 2.12 + i * 1.1, .34, .37, -1.7, -.08, terrace)
  // interior shell of a glazed room
  const room = (x0, x1, y0, h, z0, z1, bays) => {
    box(x0, x1, y0, y0 + h, z0, z0 + .06, warmWall); box(x0, x1, y0 + h - .03, y0 + h, z0, z1, warmCeil); box(x0, x1, y0, y0 + .02, z0, z1, floor)
    const p = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, h, .012), glass); p.position.set((x0 + x1) / 2, y0 + h / 2, z1); g.add(p)
    for (const x of [x0, x1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(.012, h, z1 - z0), glass); e.position.set(x, y0 + h / 2, (z0 + z1) / 2); g.add(e) }
    for (let i = 0; i <= bays; i++) { const x = x0 + (x1 - x0) * i / bays; box(x - .014, x + .014, y0, y0 + h, z1 - .02, z1 + .02, dark, .002) }
  }
  room(-2.6, 2.3, .34, 1.04, -4.6, -2.35, 6)
  room(3.0, 5.7, .34, 1.04, -4.6, -2.1, 3)
  room(-5.3, 1.5, 1.62, .92, -4.4, -1.55, 8)
  // floating planes: first floor slab, roofs
  box(-5.7, 2.35, 1.4, 1.62, -4.7, -1.15, plaster); box(-5.66, 2.3, 1.385, 1.4, -4.66, -1.19, soffit)
  box(-6.15, 2.35, 2.54, 2.68, -4.9, -.72, plaster); box(-6.1, 2.3, 2.525, 2.54, -4.86, -.77, soffit)
  box(2.2, 6.5, 1.4, 1.54, -4.9, -1.25, plaster); box(2.25, 6.45, 1.385, 1.4, -4.86, -1.3, soffit)
  // roof insets: ballast, a long skylight, a plant screen
  const ballast = stoneMat('#8d7a94', { roughness: .95, bumpScale: 2 })
  box(-5.95, 2.15, 2.675, 2.69, -4.7, -.92, ballast); box(2.85, 6.3, 1.535, 1.55, -4.7, -1.45, ballast)
  box(-4.6, .2, 2.68, 2.73, -2.35, -2.0, dark); box(-4.56, .16, 2.7, 2.74, -2.31, -2.04, warmCeil)
  box(.7, 1.8, 2.68, 2.86, -4.4, -3.3, wall)
  // blade walls
  box(2.35, 2.72, -.2, 3.0, -4.95, -1.35, wall); box(-3.0, -2.62, .3, 1.4, -4.7, -1.9, wall)
  for (const x of [-5.5, 6.2]) box(x, x + .06, .1, 1.4, -1.6, -1.54, dark)
  box(-6.2, -6.0, -.1, .3, -1.75, -1.7, dark)
  // furniture silhouettes
  for (const [x, z, w, d, h] of [[-1.9, -3.3, 1.2, .4, .22], [-.2, -3.4, .9, .4, .26], [1.1, -3.5, .7, .35, .3], [3.6, -3, 1.3, .45, .2]]) { box(x, x + w, .36, .36 + h * .5, z, z + d, sofa, .03); box(x, x + w, .4, .4 + h, z - .06, z + .05, sofa, .03) }
  for (const [x, w] of [[-4.6, 1.1], [-2.2, .9], [-.3, 1]]) { box(x, x + w, 1.64, 1.75, -3.3, -2.85, sofa, .03); box(x, x + w, 1.7, 1.86, -3.36, -3.25, sofa, .03) }
  for (const [x, y, z] of [[-.9, 1.05, -2.9], [-.5, 1.12, -2.9], [-.1, 1.02, -2.9], [4.3, 1.08, -2.8], [-3.6, 2.28, -2.4], [.4, 2.28, -2.4]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.055, 20, 14), bulb); b.position.set(x, y, z); g.add(b) }
  // low balustrade glass
  { const p = new THREE.Mesh(new THREE.BoxGeometry(7.9, .3, .012), glass); p.position.set(-1.7, 1.77, -1.2); g.add(p) }
  // sun loungers
  for (let i = 0; i < 4; i++) { const x = 1.5 + i * .62; box(x, x + .3, .42, .47, -1.35, -.65, plaster, .015); const b = box(x, x + .3, .42, .46, -1.62, -1.32, plaster, .015); b.rotation.x = .7; b.position.y += .09 }
  for (const [x, y, z, p, d] of [[-.6, 1.15, -1.9, 7, 9], [4.4, 1.15, -1.7, 6, 8], [-3.6, 2.35, -1.2, 5, 8], [.2, 2.35, -1.2, 5, 8]]) { const l = new THREE.PointLight('#ffa552', p, d, 1.8); l.position.set(x, y, z); g.add(l) }
  const spill = new THREE.SpotLight('#ffa552', 14, 16, 1.0, .9, 1.7); spill.position.set(-.8, 1.9, -1.0); spill.target.position.set(-.5, 0, 5); spill.castShadow = true
  spill.shadow.mapSize.set(2048, 2048); spill.shadow.radius = 7; spill.shadow.bias = -.0006; spill.shadow.normalBias = .02; spill.shadow.camera.near = .6; g.add(spill, spill.target)
  return g
}
function leafTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512; const x = c.getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 4
  x.beginPath(); x.moveTo(64, 512); x.lineTo(64, 0); x.stroke(); x.lineWidth = 6
  for (let y = 16; y < 480; y += 15) { const w = 62 * Math.pow(Math.sin(Math.PI * Math.min(1, (y + 40) / 540)), .6); for (const s of [-1, 1]) { x.beginPath(); x.moveTo(64, y + 14); x.lineTo(64 + s * w, y - 16); x.stroke() } }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t
}
let leaf
export function palm(h = 3) {
  leaf ??= new THREE.MeshStandardMaterial({ color: '#5a5068', alphaMap: leafTexture(), alphaTest: .35, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .6 })
  const g = new THREE.Group(), lean = (rnd() - .5) * .3
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(lean * .2, h * .5, 0), new THREE.Vector3(lean, h, lean * .4))
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .035, 10), new THREE.MeshStandardMaterial({ color: '#6b5566', roughness: .9 })); trunk.castShadow = true; g.add(trunk)
  for (let i = 0; i < 20; i++) {
    const L = .95 + rnd() * .25, p = new THREE.PlaneGeometry(.3, L, 2, 12), a = p.attributes.position, up = .9 - (i % 5) * .32
    for (let j = 0; j < a.count; j++) { const t = a.getY(j) / L + .5, r = t * L; a.setXYZ(j, a.getX(j), Math.sin(up) * r - .55 * r * r * 1.0 - Math.abs(a.getX(j)) * .4, Math.cos(up) * r * (1 - .12 * r)) }
    p.computeVertexNormals(); const m = new THREE.Mesh(p, leaf); m.castShadow = true; m.rotation.y = i * 2.399; m.position.set(lean, h, lean * .4); g.add(m)
  }
  return g
}
export function agave(s = .3) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#7d7a8c', roughness: .6 })
  for (let i = 0; i < 26; i++) { const c = new THREE.ConeGeometry(.09 * s, s, 5); c.translate(0, s / 2, 0); c.scale(1, 1, .35); const o = new THREE.Mesh(c, m); o.castShadow = true; o.rotation.order = 'YXZ'; o.rotation.set(.15 + (i / 26) * 1.15, i * 2.399, 0); g.add(o) }
  return g
}
