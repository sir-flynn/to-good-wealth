import { Color, Vector3 } from 'three'
import { chance } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import { between, Mould, outward } from '../../kit/Mould'

// What grows on dry foothills, drawn rib by rib and blade by blade: nothing here has a leaf that a picture of leaves could stand for.

const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const c = (hex: string) => new Color(hex)

/** How finely: 2 for those that somebody stands beside, 1 as usual, 0 from afar. */
export type Fine = 0 | 1 | 2

/** A golden barrel cactus, one across: a ribbed ball, flat on top, so set with yellow spines that against the sun it wears a rim of light. */
export function barrel(fine: Fine): Shape {
  const random = chance(12)
  const mould = new Mould()
  const ribs = [7, 13, 21][fine]
  const sides = ribs * 2
  const rows = [3, 6, 9][fine]
  const [groove, crest, spine, pale] = ['#41502a', '#7d8a45', '#c9a63c', '#f3e08c'].map(c)
  const spot = (t: number, turn: number, out = 1) => {
    const a = -0.95 + t * 2.52 // from where it stands to its crown
    const r = Math.cos(Math.min(a, 1.45)) * 0.5 * out
    return new Vector3(Math.sin(turn) * r, 0.4 + Math.sin(a) * (a > 0 ? 0.42 : 0.48) * out, Math.cos(turn) * r)
  }
  let before: number[] = []
  for (let j = 0; j <= rows; j++) {
    const t = j / rows
    const ring = Array.from({ length: sides }, (_, i) => {
      const turn = i / sides * Math.PI * 2
      const deep = i % 2 ? 0.86 : 1
      const at = spot(t, turn, deep)
      const light = spot(t, turn).sub(new Vector3(0, 0.36, 0)).normalize()
      return mould.corner(at, light, (i % 2 ? groove : crest).clone().lerp(spine, i % 2 ? 0.05 : 0.45 + t * 0.2).multiplyScalar(0.55 + 0.45 * Math.min(1, t * 2.2)))
    })
    if (j) ring.forEach((now, i) => mould.face(before[i], before[(i + 1) % sides], ring[(i + 1) % sides], now))
    before = ring
  }
  mould.face(...before)
  const up = [3, 8, 14][fine]
  const each = [1, 3, 5][fine]
  for (let i = 0; i < ribs; i++) for (let j = 0; j < up; j++) for (let n = 0; n < each; n++) {
    const turn = i / ribs * Math.PI * 2
    const root = spot(0.12 + 0.86 * (j + 0.5) / up, turn, 0.99)
    const out = root.clone().sub(new Vector3(0, 0.36, 0)).normalize()
    const way = out.clone().add(new Vector3(random() - 0.5, random() - 0.4, random() - 0.5).multiplyScalar(1.5)).normalize()
    mould.blade(root, root.clone().addScaledVector(way, between(random, 0.05, 0.085) * [1.4, 1.15, 1][fine]), [0.05, 0.018, 0.01][fine], out, spine, pale, false)
  }
  return mould.build()
}

/** An agave, one across to each side: thick hollow leaves, blue-green with a pale edge, each ending in a dark thorn. */
export function agave(seed: number, fine: Fine): Shape {
  const random = chance(seed)
  const mould = new Mould()
  const n = [13, 24, 34][fine]
  const steps = [0, 0.3, 0.66, 1]
  const [dark, pale, thorn] = ['#4c6b62', '#a3bdb0', '#4a3126'].map(c)
  for (let i = 0; i < n; i++) {
    const [turn, t] = [i * GOLDEN, i / n]
    const [long, rise] = [1 - t * 0.42, 0.16 + t * 1.2 + random() * 0.1]
    const [x, z] = [Math.sin(turn), Math.cos(turn)]
    const at = (way: number, side: number) => {
      const out = Math.cos(rise) * long * way + 0.03
      const wide = side * 0.15 * Math.sin(Math.min(1, 0.3 + way * 0.72) * Math.PI) ** 0.8 * (fine ? 1 : 1.3)
      return new Vector3(x * out + z * wide, Math.max(0.01, Math.sin(rise) * long * way - (1 - t) * 0.1 * way * way + Math.abs(side) * 0.055 * (1 - way)), z * out - x * wide)
    }
    const light = (side: number) => new Vector3(x * 0.25 - z * side * 0.55 - x * 0.3, 0.85, z * 0.25 + x * side * 0.55 - z * 0.3).normalize()
    const rows = steps.map((way, k) => [-1, 0, 1].map((side) => mould.corner(at(way, k === 3 ? 0 : side), light(side), k === 3 ? thorn : dark.clone().lerp(pale, 0.12 + way * 0.3 + Math.abs(side) * 0.42).multiplyScalar(0.55 + 0.45 * Math.min(1, way * 1.6 + 0.2)))))
    for (let k = 1; k < rows.length; k++) for (const s of [0, 1]) k === 3 ? mould.face(rows[k - 1][s], rows[k - 1][s + 1], rows[k][1]) : mould.face(rows[k - 1][s], rows[k - 1][s + 1], rows[k][s + 1], rows[k][s])
  }
  return mould.build()
}

/** An ocotillo in metres: a sheaf of thorny whips out of one foot, green with small leaves after the rain, and a red flame at each tip. */
export function ocotillo(seed: number, fine: Fine): Shape {
  const random = chance(seed)
  const mould = new Mould()
  const tone = new Color()
  const [grey, green, leaf, flower] = ['#6b5f50', '#75794c', '#6f8a3c', '#d8452a'].map(c)
  const whips = [9, 15, 20][fine]
  const steps = [4, 6, 8][fine]
  for (let i = 0; i < whips; i++) {
    const out = outward(i * GOLDEN + random() * 0.5, 0)
    const [high, lean] = [between(random, 2.7, 4), between(random, 0.1, 0.48) * (0.5 + i / whips)]
    const bend = between(random, -0.12, 0.34)
    const at = (t: number) => out.clone().multiplyScalar(0.08 + high * (lean * t + bend * t * t * 0.6) + Math.sin(t * 7 + i) * 0.05).setY(high * t * (1 - lean * 0.2 * t) - 0.1)
    mould.limb(Array.from({ length: steps + 1 }, (_, k) => ({ at: at(k / steps), r: 0.036 * (1 - 0.72 * k / steps) })), [3, 4, 5][fine], (along, round) => tone.copy(grey).lerp(green, Math.min(1, along / steps + (round % 2) * 0.3)))
    for (let k = 0; k < [7, 34, 64][fine]; k++) {
      const t = between(random, 0.12, 0.96)
      const way = outward(random() * 6.28, between(random, 0, 0.9))
      const root = at(t)
      mould.blade(root, root.clone().addScaledVector(way, between(random, 0.05, 0.09) * [2, 1.15, 1][fine]), [0.09, 0.04, 0.028][fine], way, leaf.clone().multiplyScalar(0.7), leaf.clone().multiplyScalar(0.9 + random() * 0.5), false)
    }
    for (let k = 0; k < [3, 9, 18][fine]; k++) {
      const root = at(1).add(new Vector3(0, -0.02 + k * 0.2 / [3, 9, 18][fine], 0))
      const way = outward(k * GOLDEN, 0.75)
      mould.blade(root, root.clone().addScaledVector(way, 0.1), [0.08, 0.045, 0.03][fine], way, flower.clone().multiplyScalar(0.75), flower, false)
    }
  }
  return mould.build()
}

/** A palo verde, six metres high: green to its last twig, forked from the ground, its crown a cloud of fine yellow-green that the sky shows through. */
export function paloVerde(seed: number, fine: Fine): Shape {
  const random = chance(seed)
  const mould = new Mould()
  const tone = new Color()
  const [old, bark, shade, light] = ['#5f6238', '#83904a', '#5c6a2c', '#b9bc5c'].map(c)
  const tips: { at: Vector3; way: Vector3 }[] = []
  const grow = (from: Vector3, way: Vector3, long: number, r: number, left: number) => {
    const steps = left > 2 ? 3 : 2
    const spots = [{ at: from.clone(), r }]
    const at = from.clone()
    const bend = new Vector3(random() - 0.5, 0.14, random() - 0.5).multiplyScalar(0.8)
    for (let i = 1; i <= steps; i++) {
      way.addScaledVector(bend, 1 / steps).normalize()
      at.addScaledVector(way, long / steps)
      spots.push({ at: at.clone(), r: r * (1 - 0.34 * i / steps) })
    }
    if (left > 0 || fine) mould.limb(spots, left > 2 ? [5, 7, 9][fine] : left ? [3, 4, 5][fine] : 3, (_, j) => tone.copy(old).lerp(bark, 0.35 + (j % 3) * 0.2 + (4 - left) * 0.08))
    if (left <= 1) for (const spot of spots.slice(1)) tips.push({ at: spot.at, way: way.clone() })
    if (left <= 0) return
    const many = left > 3 ? 3 : 2 + (random() < 0.55 ? 1 : 0)
    const turn = random() * 6.28
    for (let i = 0; i < many; i++) {
      const next = way.clone().multiplyScalar(0.75).addScaledVector(outward(turn + i / many * 6.28 + random() * 0.6, between(random, -0.05, 0.6)), 0.78).normalize()
      grow(at.clone(), next, long * between(random, 0.66, 0.92), r * 0.62, left - 1)
    }
  }
  const stems = 3
  for (let i = 0; i < stems; i++) grow(new Vector3(Math.sin(i * 2.1) * 0.12, -0.15, Math.cos(i * 2.1) * 0.12), outward(i * 2.1 + random(), between(random, 0.95, 1.2)), between(random, 1.5, 2), 0.13, 3)
  const each = [5, 15, 34][fine]
  for (const { at, way } of tips) for (let k = 0; k < each; k++) {
    const out = outward(random() * 6.28, between(random, -0.5, 1.2))
    const root = at.clone().addScaledVector(out, random() * 0.42).addScaledVector(way, random() * 0.3)
    const thin = way.clone().multiplyScalar(0.6).add(out).add(new Vector3(0, -0.25, 0)).normalize()
    const lit = new Vector3(at.x, at.y - 2.4, at.z).normalize().addScaledVector(out, 0.7).normalize()
    const up = Math.min(1, Math.max(0, (at.y - 2) / 4))
    mould.blade(root, root.clone().addScaledVector(thin, between(random, 0.16, 0.3) * [2.3, 1.3, 1][fine]), [0.2, 0.066, 0.036][fine], lit, shade.clone().multiplyScalar(0.6 + 0.4 * up), light.clone().multiplyScalar(0.62 + 0.25 * up + random() * 0.25), false)
  }
  return mould.build()
}

/** A tall yucca, two metres high: one or two shaggy stems, each under a shock of stiff yellow-green swords. */
export function yucca(seed: number, fine: Fine): Shape {
  const random = chance(seed)
  const mould = new Mould()
  for (const [x, z, high] of [[0, 0, 1.35], [0.42, 0.2, 0.66]] as const) {
    mould.limb([0, 0.5, 1].map((t) => ({ at: new Vector3(x + t * 0.1, -0.1 + high * t, z), r: 0.15 - t * 0.02 })), [4, 6, 8][fine], (_, j) => c('#8a7357').multiplyScalar(0.8 + (j % 2) * 0.3))
    const many = [22, 60, 110][fine]
    for (let i = 0; i < many; i++) {
      const t = i / many
      const dead = t > 0.5
      const out = outward(i * GOLDEN, dead ? -0.7 - random() * 0.5 : 1.5 - t * 2.2)
      const root = new Vector3(x + 0.1, high - 0.08 - (dead ? (t - 0.5) * high * 1.7 : 0), z)
      mould.blade(root, root.clone().addScaledVector(out, between(random, 0.55, 0.78) * (dead ? 0.66 : 1)), [0.13, 0.066, 0.045][fine], out.clone().setY(out.y + 0.4).normalize(), c(dead ? '#7a6145' : '#55653a'), c(dead ? '#b39a70' : '#b0b168').multiplyScalar(0.8 + random() * 0.3), fine > 0)
    }
  }
  return mould.build()
}

/** Creosote: many thin grey stems that lean out from one foot and fork, in a haze of very small leaves of a dark, oily green. */
export function creosote(seed: number, fine: Fine): Shape {
  const random = chance(seed)
  const mould = new Mould()
  const stems = [7, 13, 22][fine]
  const leaves = [9, 14, 26][fine]
  const [foot, bark, shade, light] = ['#4a4038', '#85786a', '#484f2b', '#96945a'].map(c)
  for (let i = 0; i < stems; i++) {
    const out = outward(i * GOLDEN + random(), between(random, 0.62, 1.35))
    const long = between(random, 0.62, 1.06)
    const fork = out.clone().multiplyScalar(long * 0.5)
    if (fine) mould.blade(new Vector3(0, -0.05, 0), fork, 0.02, out, foot, bark, false)
    const arms = [0, 1].map(() => fork.clone().addScaledVector(out.clone().add(outward(random() * 6.28, between(random, -0.1, 0.8)).multiplyScalar(0.5)).normalize(), long * between(random, 0.4, 0.62)))
    if (fine) for (const tip of arms) mould.blade(fork, tip, 0.014, out, foot, bark, false)
    for (let k = 0; k < leaves; k++) {
      const t = 1 - random() ** 1.5 * 0.9
      const at = fork.clone().lerp(arms[k % 2], t).addScaledVector(outward(random() * 6.28, between(random, -0.8, 1)), 0.075 * random())
      const way = outward(random() * 6.28, between(random, -0.2, 1.3))
      const size = [0.125, 0.085, 0.05][fine] * between(random, 0.75, 1.25)
      mould.blade(at, at.clone().addScaledVector(way, size), size * 0.62, way.clone().addScaledVector(out, 1.4).normalize(), shade.clone().multiplyScalar(0.55 + 0.45 * t), light.clone().multiplyScalar(0.62 + random() * 0.45), false)
    }
  }
  return mould.build()
}

/** Dry bunches low on the sand: buckwheat gone rust brown, and bleached grass. Tinted by whoever sets them down. */
export function tuftOf(seed: number, fine: Fine): Shape {
  const random = chance(seed)
  const mould = new Mould()
  const many = [7, 17, 34][fine]
  for (let i = 0; i < many; i++) {
    const out = outward(i * GOLDEN, between(random, 0.5, 1.45))
    const root = new Vector3(out.x * 0.1, -0.03, out.z * 0.1)
    mould.blade(root, root.clone().addScaledVector(out, between(random, 0.6, 1.05)), [0.2, 0.09, 0.05][fine], out.clone().setY(out.y + 0.3).normalize(), c('#8c8474').multiplyScalar(0.62), c('#ffffff').multiplyScalar(0.72 + random() * 0.28), false)
  }
  return mould.build()
}

/** A bush of the open slope from afar: ragged sprays about a hollow middle, as round as they are many. */
export function scrub(seed: number): Shape {
  const random = chance(seed)
  const mould = new Mould()
  const [dark, light] = ['#585a3c', '#7d7c54'].map(c)
  for (let i = 0; i < 22; i++) {
    const out = outward(i * GOLDEN, -0.1 + (i * 0.618 % 1) * 1.4)
    const root = out.clone().multiplyScalar(between(random, 0.12, 0.34))
    const way = out.clone().addScaledVector(outward(random() * 6.28, random()), 0.45).normalize()
    mould.blade(root, root.clone().addScaledVector(way, between(random, 0.34, 0.5)), between(random, 0.34, 0.5), out.clone().setY(out.y + 0.35).normalize(), dark.clone().multiplyScalar(0.7 + 0.4 * out.y), light.clone().multiplyScalar(0.7 + random() * 0.4), false)
  }
  return mould.build()
}
