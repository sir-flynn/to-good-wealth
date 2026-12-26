import * as THREE from 'three'
import { ICONS } from './icons.js'
let seed = 7
export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
export function tex(c, { srgb = false, repeat = true } = {}) {
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 16
  return t
}
// tileable value noise
function noise(n) {
  const g = new Float32Array(n * n).map(rnd)
  return (x, y) => {
    x *= n; y *= n
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
    const s = t => t * t * (3 - 2 * t), a = (i, j) => g[((i % n + n) % n) + ((j % n + n) % n) * n]
    const u = s(fx), v = s(fy)
    return (a(xi, yi) * (1 - u) + a(xi + 1, yi) * u) * (1 - v) + (a(xi, yi + 1) * (1 - u) + a(xi + 1, yi + 1) * u) * v
  }
}
function field(size, fn) {
  const c = canvas(size), x = c.getContext('2d'), im = x.createImageData(size, size)
  for (let j = 0, k = 0; j < size; j++) for (let i = 0; i < size; i++, k += 4) {
    const v = Math.max(0, Math.min(255, fn(i / size, j / size) * 255))
    im.data[k] = im.data[k + 1] = im.data[k + 2] = v; im.data[k + 3] = 255
  }
  x.putImageData(im, 0, 0)
  return c
}
export function stoneMaps() {
  const a = noise(5), b = noise(17), c = noise(64), d = noise(256), v = noise(9)
  const cloud = (x, y) => a(x, y) * .5 + b(x, y) * .3 + c(x, y) * .2
  const vein = (x, y) => Math.pow(1 - Math.abs(Math.sin((y * 6 + v(x, y) * 1.5 + b(x, y) * .3) * Math.PI)), 6)
  return {
    map: tex(field(1024, (x, y) => .76 + cloud(x, y) * .24 + (d(x, y) - .5) * .07 - vein(x, y) * .07), { srgb: true }),
    rough: tex(field(512, (x, y) => .72 + cloud(x, y) * .3)),
    bump: tex(field(1024, (x, y) => .5 + (d(x, y) - .5) * .5 + (c(x, y) - .5) * .3)),
  }
}
export function deckMaps(n = 8) {
  const g = noise(128), h = noise(12), tone = Array.from({ length: n }, () => .84 + rnd() * .16)
  const edge = y => { const f = (y * n) % 1; return Math.min(f, 1 - f) }
  return {
    map: tex(field(1024, (x, y) => edge(y) < .045 ? .22 : tone[Math.floor(y * n) % n] * (.86 + .1 * g(x * .12, y * 2) + .06 * h(x * .3, y))), { srgb: true }),
    bump: tex(field(1024, (x, y) => Math.min(1, edge(y) / .08) * .8 + g(x * .12, y * 2) * .08)),
  }
}
export function iconTexture(name) {
  const c = canvas(512), x = c.getContext('2d')
  x.scale(512 / 100, 512 / 100)
  x.strokeStyle = x.fillStyle = '#fff'; x.lineWidth = 5.4; x.lineCap = 'butt'; x.lineJoin = 'miter'
  for (const [kind, d] of ICONS[name]) x[kind](new Path2D(d))
  const t = tex(c, { repeat: false }); t.colorSpace = THREE.SRGBColorSpace
  return t
}
