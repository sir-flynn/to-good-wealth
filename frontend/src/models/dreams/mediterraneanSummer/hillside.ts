import { IcosahedronGeometry, Matrix4, Vector3 } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Detail } from '../../materials/solid'
import { finish, PATTERN } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { olive } from '../../kit/plants/garden'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { smooth } from '../../kit/shapes/hull'
import { blend, surface } from '../../kit/shapes/surface'

const scrub = finish('#5f6a58', 0.95)
const scrubLight = finish('#7c8168', 0.95)
const pine = finish('#56664f', 0.9, { pattern: PATTERN.leaf })
const cypress = finish('#46564b', 0.9)

export const CHURCH = { x: -0.62, z: -1.02, y: 0.66 }
const FOOT = -0.72
const EDGE = 1.426 // just outside the water it stands in
const BACK = -EDGE

/** The hill behind the harbour, with a level shelf cut in it for the church. */
export function hillHeight(x: number, z: number): number {
  const rise = smooth(FOOT, BACK, z)
  const crest = 0.86 + 0.1 * Math.sin(x * 2.1 + 0.6) + 0.05 * Math.sin(x * 5.3)
  const slope = 0.12 + crest * rise ** 0.8 + 0.018 * Math.sin(x * 17) * Math.sin(z * 19) * rise
  const shelf = smooth(0.46, 0.3, Math.abs(x - CHURCH.x - 0.05)) * smooth(-0.86, -0.98, z)
  return slope + (CHURCH.y - slope) * shelf
}

function foliage(s: Sculptor, centre: Vector3, size: Vector3, detail: number, material: Finish, random: Random): void {
  const sphere = new IcosahedronGeometry(1, detail)
  sphere.deleteAttribute('normal')
  sphere.deleteAttribute('uv')
  const ball = mergeVertices(sphere)
  const position = ball.getAttribute('position')
  const p = new Vector3()
  const [a, b] = [random() * 6, random() * 6]
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    p.multiplyScalar(0.86 + 0.2 * Math.sin(p.x * 5 + a) * Math.sin(p.y * 4 + b) + 0.1 * Math.sin(p.z * 7 + a))
    position.setXYZ(i, p.x, p.y, p.z)
  }
  ball.computeVertexNormals()
  s.add(ball, material, new Matrix4().makeScale(size.x, size.y, size.z).setPosition(centre))
}

/** A stone pine: a bare leaning trunk under a flat green parasol. */
function stonePine(s: Sculptor, x: number, z: number, height: number, high: boolean, random: Random): void {
  const root = new Vector3(x, hillHeight(x, z) - 0.02, z)
  const crown = root.clone().add(new Vector3((random() - 0.5) * 0.1, height, 0.03))
  const fork = root.clone().lerp(crown, 0.68)
  limb(s, root, fork, 0.014, 0.01, 6, P.bark)
  const spread = height * 0.48
  for (let i = 0; i < 4; i++) {
    const turn = i * 1.7 + random()
    limb(s, fork, crown.clone().add(new Vector3(Math.cos(turn) * spread * 0.55, 0, Math.sin(turn) * spread * 0.4)), 0.007, 0.004, 4, P.bark)
  }
  for (let i = 0; i < (high ? 6 : 3); i++) {
    const turn = i * 2.399
    const out = i === 0 ? 0 : spread * 0.55
    foliage(s, crown.clone().add(new Vector3(Math.cos(turn) * out, 0.02 - (i ? 0.012 : 0), Math.sin(turn) * out * 0.8)), new Vector3(spread * 0.62, height * 0.15, spread * 0.55), high ? 1 : 0, pine, random)
  }
}

function cypressTree(s: Sculptor, x: number, z: number, height: number, sides: number): void {
  const foot = new Vector3(x, hillHeight(x, z) - 0.01, z)
  const at = (t: number) => foot.clone().add(new Vector3(0, height * t, 0))
  limb(s, at(0), at(0.12), 0.012, height * 0.09, sides, cypress)
  limb(s, at(0.12), at(0.5), height * 0.09, height * 0.085, sides, cypress)
  limb(s, at(0.5), at(1), height * 0.085, 0.002, sides, cypress)
}

export function hillside(s: Sculptor, detail: Detail, random: Random): void {
  const high = detail === 'high'
  const across = (t: number) => (t * 2 - 1) * EDGE
  const back = (t: number) => FOOT + (BACK - FOOT) * t
  surface(s, high ? 34 : 20, high ? 14 : 8, (u, v) => new Vector3(across(u), hillHeight(across(u), back(v)), back(v)),
    (u, v) => blend(scrub, scrubLight, 0.5 + 0.5 * Math.sin(u * 40 + v * 9) * Math.sin(v * 31)))
  // the far side drops as broken rock, green along the top
  const rock = (along: number, v: number) => 0.045 * smooth(0.12, 0.4, v) * Math.sin(Math.PI * v) * (1 + Math.sin(along * 9 + v * 5) * Math.sin(v * 13 - along * 4))
  const cliff = (x: number, z: number, v: number) => new Vector3(x, 0.06 + (hillHeight(x, z) - 0.06) * v, z)
  const growth = (u: number, v: number) => blend(P.sandstone, scrub, (v - 0.68 - 0.16 * Math.sin(u * 31) * Math.sin(u * 13)) * 5)
  const rows = high ? 10 : 4
  surface(s, high ? 34 : 20, rows, (u, v) => cliff(across(u), BACK, v).add(new Vector3(0, 0, rock(across(u), v))), growth, { flip: true })
  for (const side of [-1, 1]) {
    surface(s, high ? 14 : 8, rows, (u, v) => cliff(side * EDGE, back(u), v).add(new Vector3(-side * rock(back(u), v) * Math.sin(Math.PI * u), 0, 0)), growth, { flip: side < 0 })
  }

  stonePine(s, -0.02, -1.24, 0.36, high, random)
  stonePine(s, 0.42, -1.12, 0.32, high, random)
  stonePine(s, -1.2, -1.22, 0.3, high, random)
  for (const [x, z, height] of [[0.76, -1.24, 0.34], [0.86, -1.18, 0.4], [0.96, -1.25, 0.33], [-1.04, -1.3, 0.3]]) cypressTree(s, x, z, height, high ? 8 : 5)
  for (const [x, z] of [[0.62, -0.98], [1.18, -1.08], [0.24, -0.98]]) olive(s, new Vector3(x, hillHeight(x, z) - 0.02, z), 0.24, high ? 90 : 36, random)
  for (let i = 0; i < (high ? 24 : 10); i++) {
    const x = -1.34 + 2.68 * random()
    const z = -0.82 - 0.54 * random()
    if (Math.abs(x - CHURCH.x - 0.06) < 0.36 && z < -0.86) continue
    const size = 0.035 + 0.045 * random()
    foliage(s, new Vector3(x, hillHeight(x, z) + size * 0.25, z), new Vector3(size, size * 0.8, size * 0.9), high ? 1 : 0, random() < 0.5 ? scrub : pine, random)
  }
}
