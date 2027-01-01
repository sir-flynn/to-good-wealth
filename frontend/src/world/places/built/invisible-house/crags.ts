import { Color, Vector3 } from 'three'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { between, Mould } from '../../kit/Mould'
import { smooth } from '../../kit/noise'

// Piles of old granite, as they stand in a high desert. Each was one mass under the ground, cut by joints that stand upright and by others that lie
// level. Water ate along the joints, and then the ground about them went: so its blocks still stand where they grew, side by side with deep dark gaps
// between them, sharp-edged below and worn round on top, and only the smallest have moved.

/** One block: its middle, half its length, height and depth, and how it lies. `worn` is how round its upper edges are, as a share of its least half. */
interface Block { at: Vector3; half: Vector3; turn: number; lean: number; tip: number; worn: number; seed: number; fine: number; tone: number }

/** One pile. Across the front it has a height for each of its columns, as a share of `high`: that is its skyline. */
export interface Crag { at: readonly [u: number, v: number]; wide: number; deep: number; high: number; turn?: number; skyline: readonly number[]; seed: number; /** How far off it is looked at from: 2 close by, 0 on the ridge. */ near: 0 | 1 | 2; /** Nothing lies fallen before it. */ bare?: true }

const [PALE, GREY, STAIN] = ['#c4a88a', '#93867a', '#6e5340'].map((hex) => new Color(hex))
const wave = (x: number, y: number, z: number, seed: number) => Math.sin(x + seed) * Math.sin(y * 1.3 + seed * 2.1) + Math.sin(z * 1.1 + seed * 0.6 + x * 0.4) * 0.7

class Lain {
  readonly c: number
  readonly s: number
  constructor(readonly block: Block) {
    this.c = Math.cos(block.turn)
    this.s = Math.sin(block.turn)
  }

  /** From the block's own axes to those of the house. */
  out(p: Vector3) {
    const { at, lean, tip } = this.block
    const [x, y, z] = [p.x - p.y * lean, p.y + p.x * lean - p.z * tip, p.z + p.y * tip]
    return p.set(at.x + x * this.c + z * this.s, at.y + y, at.z - x * this.s + z * this.c)
  }

  /** How deep a spot lies in the block, as if it were a box: less than nought outside. */
  depth(p: Vector3) {
    const { at, half, lean, tip } = this.block
    const [a, b, d] = [p.x - at.x, p.y - at.y, p.z - at.z]
    const [x, z] = [a * this.c - d * this.s, a * this.s + d * this.c]
    return Math.min(half.x - Math.abs(x + b * lean), half.y - Math.abs(b - x * lean + z * tip), half.z - Math.abs(z - b * tip))
  }
}

/** The surface of one block: a box whose edges are worn, more above than below, with a slab or two gone from its sides. */
function carve({ half, worn, seed, fine }: Block) {
  const random = chance(seed)
  const least = Math.min(half.x, half.y, half.z)
  const slabs = Array.from({ length: 4 }, () => {
    const way = new Vector3(random() - 0.5, between(random, 0.05, 0.75), random() - 0.5).normalize()
    return { way, off: (Math.abs(way.x) * half.x + Math.abs(way.y) * half.y + Math.abs(way.z) * half.z) * between(random, 0.62, 0.9) }
  })
  const [phase, swell] = [random() * 20, between(random, 0.045, 0.085) * least]
  const [inner, away] = [new Vector3(), new Vector3()]
  // dots lie close together along the edges, where the block is round, and far apart on its sides
  const step = (t: number) => Math.sign(t) * (1 - (1 - Math.abs(t)) ** 1.35)
  return Array.from({ length: 6 }, (_, face) => Array.from({ length: (fine + 1) ** 2 }, (_, i) => {
    const [a, b] = [step(i % (fine + 1) / fine * 2 - 1), step(Math.floor(i / (fine + 1)) / fine * 2 - 1)]
    const sign = face % 2 ? 1 : -1
    const at = [new Vector3(sign, a * sign, b), new Vector3(b, sign, a * sign), new Vector3(a * sign, b, sign)][face >> 1].multiply(half)
    const top = smooth(-0.5, 0.75, at.y / half.y)
    const r = least * worn * (0.28 + 0.72 * top) * (1 + 0.3 * wave(at.x / least, at.y / least, at.z / least, phase))
    inner.set(Math.max(r - half.x, Math.min(half.x - r, at.x)), Math.max(r - half.y, Math.min(half.y - r, at.y)), Math.max(r - half.z, Math.min(half.z - r, at.z)))
    away.copy(at).sub(inner)
    if (away.lengthSq() > 1e-9) at.copy(inner).addScaledVector(away.normalize(), r)
    for (const { way, off } of slabs) at.addScaledVector(way, -Math.max(0, at.dot(way) - off) * 0.93)
    const more = swell * (wave(at.x * 1.7 / least, at.y * 1.7 / least, at.z * 1.7 / least, phase) + (fine > 5 ? 0.4 * wave(at.x * 4.3 / least, at.y * 4.3 / least, at.z * 4.3 / least, phase + 5) : 0))
    return at.addScaledVector(away, more)
  }))
}

/** Draws many blocks as one shape. What is hidden in others is left out, and where no sky finds its way in between two of them it is dark. */
export function heapOf(blocks: readonly Block[], mould: Mould, tint: number) {
  const lain = blocks.map((block) => new Lain(block))
  const [p, q, normal, tone] = [new Vector3(), new Vector3(), new Vector3(), new Color()]
  lain.forEach((one, mine) => {
    const { block } = one
    const reach = block.half.length()
    const others = lain.filter((each, i) => i !== mine && each.block.at.distanceTo(block.at) < reach + each.block.half.length() + 2)
    const { fine } = block
    const faces = carve(block)
    // dots on an edge belong to two faces, and are to be lit as one
    const known = new Map<string, { at: Vector3; light: Vector3; corner: number; hid: number }>()
    const dots = faces.map((face) => face.map((at) => {
      const key = `${Math.round(at.x * 200)},${Math.round(at.y * 200)},${Math.round(at.z * 200)}`
      const found = known.get(key) ?? { at: one.out(at.clone()), light: new Vector3(), corner: -1, hid: 0 }
      known.set(key, found)
      return found
    }))
    const all: (typeof dots)[number][] = []
    for (const face of dots) for (let j = 0; j < fine; j++) for (let i = 0; i < fine; i++) {
      const [a, b, c, d] = [face[j * (fine + 1) + i], face[j * (fine + 1) + i + 1], face[(j + 1) * (fine + 1) + i + 1], face[(j + 1) * (fine + 1) + i]]
      for (const three of [[a, b, c], [a, c, d]]) {
        if (three[0] === three[1] || three[1] === three[2] || three[0] === three[2]) continue
        normal.crossVectors(p.copy(three[1].at).sub(three[0].at), q.copy(three[2].at).sub(three[0].at))
        for (const dot of three) dot.light.add(normal)
        all.push(three)
      }
    }
    for (const dot of known.values()) {
      dot.light.normalize()
      dot.hid = Math.max(-9, ...others.map((each) => each.depth(dot.at)))
      let open = 1
      for (const far of [0.35, 1.1, 2.6]) {
        p.copy(dot.at).addScaledVector(dot.light, far).y += far * 0.35
        const deep = Math.max(-9, ...others.map((each) => each.depth(p)))
        open *= 1 - 0.5 * smooth(-far * 0.35, far * 0.3, deep)
      }
      const up = (dot.at.y - block.at.y) / block.half.y
      const mix = wave(dot.at.x * 0.21, dot.at.y * 0.33, dot.at.z * 0.24, tint)
      tone.copy(GREY).lerp(PALE, Math.min(1, Math.max(0, 0.58 + 0.34 * mix + block.tone * 0.55)))
      // what runs off the top leaves a brown stain down the sides
      const side = smooth(0.75, 0.3, dot.light.y) * smooth(0.25, 0.9, Math.sin(dot.at.x * 1.15 + tint * 3) * Math.sin(dot.at.z * 0.93 + tint) + 0.45) * smooth(-0.9, 0.5, up)
      tone.lerp(STAIN, side * 0.5).multiplyScalar((1 + block.tone * 0.2) * (0.7 + 0.3 * smooth(-1, 0.1, up)) * open)
      dot.corner = dot.hid > 0.05 ? -2 : mould.corner(dot.at, dot.light, tone)
    }
    for (const three of all) {
      if (three.every(({ corner }) => corner === -2)) continue
      for (const dot of three) if (dot.corner === -2) dot.corner = mould.corner(dot.at, dot.light, tone.copy(GREY).multiplyScalar(0.16))
      mould.face(...three.map(({ corner }) => corner))
    }
  })
}

/** How finely the blocks are cut: for the smallest screens, for a phone, and for the rest. */
const FINE = [[2, 3, 4], [2, 4, 5], [4, 7, 9]] as const

/** Splits a pile into its blocks: columns between the upright joints, in two or three rows, each cut once or twice where a level one runs. */
export function blocksOf({ at: [u, v], wide, deep, high, turn = 0.1, skyline, seed, near, bare }: Crag, at: Work['at'], { shadows, garden }: Work['detail']): Block[] {
  const random = chance(seed)
  const plain = garden !== 'whole'
  const fine = FINE[plain ? (shadows ? 1 : 0) : 2][near]
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const blocks: Block[] = []
  const shares = skyline.map(() => 0.45 + 1.5 * random() ** 1.3)
  const whole = shares.reduce((sum, each) => sum + each, 0)
  // all columns of a pile were cut by the same level joints
  const beds = [between(random, 0.3, 0.42), between(random, 0.68, 0.8)].map((each) => each * high)
  const put = (x: number, z: number, low: number, top: number, half: readonly [number, number], more: Partial<Block> = {}) => {
    const [p, q] = [u + x * c + z * s, v - x * s + z * c]
    const block: Block = { at: new Vector3(p, (low + top) / 2, q), half: new Vector3(half[0], (top - low) / 2, half[1]), turn: turn + (random() - 0.5) * 0.07, lean: (random() - 0.5) * 0.05, tip: (random() - 0.5) * 0.05, worn: between(random, 0.3, 0.6), seed: seed * 97 + blocks.length, fine, tone: random() * 2 - 1, ...more }
    blocks.push(block)
    return block
  }
  const dip = (random() - 0.5) * 0.16
  const rows = deep > 9 ? 3 : 2
  let x = -wide / 2
  skyline.forEach((share, i) => {
    const w = shares[i] / whole * wide
    const middle = x + w / 2
    x += w
    for (let row = 0; row < rows; row++) {
      // the row in front is low and broken, the middle one carries the skyline
      const top = high * share * (rows === 3 ? [0.56, 1, 0.74] : [1, 0.72])[row] * between(random, 0.9, 1.08)
      const d = deep / rows
      const z = (rows / 2 - row - 0.5) * d + (random() - 0.5) * d * 0.55
      const [p, q] = [u + middle * c + z * s, v - middle * s + z * c]
      const ground = Math.min(at(p, q), at(p + w * 0.4, q), at(p - w * 0.4, q), at(p, q + d * 0.5))
      // many stand whole from foot to top; the others are cut where a bed runs, and the beds dip a little from one to the next
      const joints = beds.map((bed) => bed * between(random, 0.86, 1.14)).filter((bed) => bed < top - high * 0.16 && bed > high * 0.1 && random() < 0.58)
      let low = -0.8
      for (const upto of [...joints, top]) {
        const last = upto === top
        // they all but touch, and some have slid out a little over those below
        const slid = (random() - 0.5) * (low > 0 ? 0.24 : 0.06)
        put(middle + slid * w, z + (random() - 0.5) * d * 0.26, ground + low, ground + upto + 0.04, [w / 2 * between(random, 0.97, 1.1), d / 2 * between(random, 0.98, 1.2)], { worn: last ? between(random, 0.62, 1) : between(random, 0.16, 0.34), lean: dip + (random() - 0.5) * 0.05 })
        low = upto - 0.04
      }
      // a small one caught on top, over the joint
      if (random() < 0.3 && share > 0.4 && near) {
        const r = w * between(random, 0.16, 0.26)
        put(middle + w * 0.42, z, ground + top - r * 0.9, ground + top + r * 0.5, [r, r * 0.9], { worn: 0.8, lean: (random() - 0.5) * 0.3, fine: Math.max(2, fine - 3) })
      }
    }
  })
  // and what has come off it lies about its foot: a few great pieces, and ever more small ones
  const fallen = bare ? 0 : near ? 26 : 9
  for (let i = 0; i < (fallen * (plain ? (shadows ? 0.45 : 0.22) : 1)); i++) {
    const r = high * (0.035 + 0.17 * random() ** 2.4)
    const [along, before] = [(random() - 0.5) * wide * 1.24, deep * 0.5 - r * 0.2 + random() ** 1.8 * deep * 0.42]
    const [p, q] = [u + along * c + before * s, v - along * s + before * c]
    const ground = at(p, q)
    put(along, before, ground - r * 0.4, ground + r * between(random, 0.6, 1.15), [r * between(random, 0.85, 1.6), r * between(random, 0.7, 1.15)], { worn: between(random, 0.35, 0.85), turn: random() * 3, lean: (random() - 0.5) * 0.6, tip: (random() - 0.5) * 0.5, fine: r > high * 0.1 ? Math.max(3, fine - 2) : r > 0.9 && !plain ? 3 : 2 })
  }
  return blocks
}
