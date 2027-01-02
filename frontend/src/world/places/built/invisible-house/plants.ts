import { Color, Vector3 } from 'three'
import { chance } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import { between, Mould, outward } from '../../kit/Mould'

// What grows in the high desert, each drawn blade by blade: nothing here has a leaf that a picture of leaves could stand for.

const GOLDEN = 239.996e-2
const c = (hex: string) => new Color(hex)
const [BARK, CREST, FRESH, TIP, DEAD, GONE] = ['#5d4c3e', '#8d7a66', '#4f7440', '#9dbb6c', '#7d6548', '#ab9270'].map(c)

/** How finely: 2 for those that somebody stands beside, 1 as usual, 0 from afar. */
export type Fine = 0 | 1 | 2
const BLADES = [[13, 5], [34, 14], [78, 40]] as const

/**
 * A Joshua tree about its foot, in metres. It grows straight until it first flowers, and forks wherever it has: so each arm is short, thick and
 * bent, ends in a ball of daggers, and wears the dead ones below like fur.
 */
export function joshua(seed: number, fine: Fine, { high = 6, forks = 3, spread = 1 } = {}): Shape {
  const random = chance(seed)
  const mould = new Mould()
  const [live, dead] = BLADES[fine]
  const sides = [4, 6, 9][fine]
  const tone = new Color()
  const bark = (along: number, round: number) => tone.copy(BARK).lerp(CREST, ((along * 7 + round * 13) % 5) / 6 + random() * 0.25)

  const head = (at: Vector3, way: Vector3, r: number) => {
    const long = between(random, 0.3, 0.38) * (fine ? 1 : 1.12)
    const root = new Vector3()
    for (let i = 0; i < live; i++) { // a ball of blades about the last of the arm
      const t = (i + 0.5) / live
      const rise = 1.45 - t * 2.05
      const out = outward(i * GOLDEN, rise)
      // turned from straight up to the way the arm goes
      out.addScaledVector(way, 0.55 * (1 - t)).addScaledVector(new Vector3(0, 1, 0), -0.3 * (1 - t)).normalize()
      root.copy(at).addScaledVector(way, 0.14 - 0.42 * t)
      const tip = root.clone().addScaledVector(out, long * between(random, 0.9, 1.18))
      const shade = 0.5 + 0.5 * (1 - t)
      mould.blade(root, tip, [0.15, 0.085, 0.05][fine], out.clone().multiplyScalar(0.8).add(new Vector3(0, 0.35, 0)).normalize(), tone.copy(FRESH).multiplyScalar(shade * 0.8).clone(), TIP.clone().multiplyScalar(0.72 + shade * 0.3 + random() * 0.16), fine > 0)
    }
    for (let i = 0; i < dead; i++) { // and last year's, hanging
      const down = i / dead
      root.copy(at).addScaledVector(way, -0.24 - down * 0.62)
      const out = outward(i * GOLDEN, -0.75 - down * 0.35)
      const tip = root.clone().addScaledVector(out, r + long * between(random, 0.5, 0.85))
      mould.blade(root.addScaledVector(out, r * 0.7), tip, [0.17, 0.1, 0.065][fine], out.setY(0.1).normalize().clone(), DEAD.clone().multiplyScalar(0.6 + random() * 0.3), GONE.clone().multiplyScalar(0.75 + random() * 0.35), fine > 1)
    }
  }

  const grow = (from: Vector3, way: Vector3, long: number, r: number, left: number, first: boolean) => {
    const steps = [2, 3, 4][fine] + (first ? 1 : 0)
    const spots = [{ at: from.clone(), r: first ? r * 1.35 : r }]
    const at = from.clone()
    const bend = new Vector3(random() - 0.5, 0.42, random() - 0.5).multiplyScalar(first ? 0.14 : 0.52)
    for (let i = 1; i <= steps; i++) {
      way.addScaledVector(bend, 1 / steps).normalize()
      at.addScaledVector(way, long / steps)
      spots.push({ at: at.clone(), r: r * (1 - 0.2 * i / steps) * between(random, 0.95, 1.08) })
    }
    mould.limb(spots, sides, bark, () => between(random, 0.88, 1.14))
    if (left <= 0) return head(at, way.clone(), r * 0.8)
    const many = random() < 0.34 ? 3 : 2
    const turn = random() * 6.28
    for (let i = 0; i < many; i++) {
      const out = outward(turn + i / many * 6.28 + (random() - 0.5) * 0.9, between(random, 0.02, 0.6))
      const next = way.clone().multiplyScalar(0.55).addScaledVector(out, 0.92 * spread).normalize()
      // an arm that stops early keeps a tree from looking like a candlestick
      grow(at.clone().addScaledVector(way, -r * 0.5), next, long * between(random, 0.42, 0.78) * (first ? 0.86 : 1), r * 0.76, left - 1 - (random() < 0.24 ? 1 : 0), false)
    }
  }
  grow(new Vector3(0, -0.25, 0), new Vector3((random() - 0.5) * 0.16, 1, (random() - 0.5) * 0.16).normalize(), high * between(random, 0.34, 0.42), high * 0.036 + 0.04, forks, true)
  return mould.build()
}

/** What is left of a tree that fell long ago: a grey shell of a trunk, split along its length, with the stumps of two arms. */
export function fallen(fine: Fine): Shape {
  const random = chance(61)
  const mould = new Mould()
  const tone = new Color()
  const grey = (along: number, round: number) => tone.copy(c('#7a6d60')).lerp(c('#9d8f7e'), ((along * 5 + round * 7) % 6) / 6)
  const run = (spots: [number, number, number, number][]) => mould.limb(spots.map(([x, y, z, r]) => ({ at: new Vector3(x, y, z), r })), [5, 8, 11][fine], grey, () => between(random, 0.78, 1.16))
  run([[-1.75, 0.2, 0.1, 0.05], [-1.68, 0.18, 0.1, 0.19], [-1.5, 0.15, 0.08, 0.16], [-0.9, 0.14, 0, 0.165], [0, 0.16, 0.1, 0.15], [0.9, 0.13, 0.02, 0.14], [1.5, 0.12, -0.18, 0.11], [1.9, 0.1, -0.3, 0.03]])
  run([[0.5, 0.2, 0, 0.13], [0.75, 0.48, 0.22, 0.12], [0.85, 0.82, 0.3, 0.1], [0.87, 0.9, 0.3, 0.02]])
  run([[1, 0.16, 0, 0.13], [1.3, 0.24, 0.4, 0.11], [1.72, 0.2, 0.66, 0.09], [1.8, 0.2, 0.7, 0.02]])
  return mould.build()
}

/** A tall yucca: a shock of long stiff swords, a metre high, with the dead ones under it. */
export function yucca(seed: number, fine: Fine): Shape {
  const random = chance(seed)
  const mould = new Mould()
  const many = [16, 40, 90][fine]
  for (let i = 0; i < many; i++) {
    const t = i / many
    const out = outward(i * GOLDEN, 1.5 - t * 1.75)
    const root = new Vector3(0, 0.34 - t * 0.2, 0)
    const old = t > 0.78
    mould.blade(root, root.clone().addScaledVector(out, between(random, 0.62, 0.86) * (old ? 0.7 : 1)), [0.13, 0.075, 0.05][fine], out.clone().setY(out.y + 0.4).normalize(),
      c(old ? '#7a6145' : '#3f5c33'), c(old ? '#b39a70' : '#9cb061').multiplyScalar(0.8 + random() * 0.3), fine > 0)
  }
  return mould.build()
}

/** Creosote: many thin grey stems that lean out from one foot and fork, in a haze of very small leaves of a dark, oily green. */
export function creosote(seed: number, fine: Fine): Shape {
  const random = chance(seed)
  const mould = new Mould()
  const stems = [7, 13, 22][fine]
  const leaves = [9, 14, 26][fine]
  const [foot, bark, shade, light] = ['#4a4038', '#85786a', '#3d5426', '#8f9f4f'].map(c)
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

/** Cholla: thin joints, one on another, so thick with spines that against the light they are a pale gold fur. */
export function cholla(seed: number, fine: Fine): Shape {
  const random = chance(seed)
  const mould = new Mould()
  const tone = new Color()
  const joint = (from: Vector3, way: Vector3, long: number, r: number, left: number) => {
    const end = from.clone().addScaledVector(way, long)
    const old = left > 2
    mould.limb([0, 0.2, 0.8, 1].map((t, i) => ({ at: from.clone().lerp(end, t), r: r * [0.6, 1, 0.95, 0.35][i] })), fine ? 5 : 3, (_, j) => tone.set(old ? '#45382a' : '#7c7a4e').multiplyScalar(0.7 + (j % 3) * 0.12))
    for (let i = 0; i < [7, 16, 30][fine]; i++) {
      const out = outward(random() * 6.28, between(random, -0.5, 1.1))
      const at = from.clone().lerp(end, random()).addScaledVector(out, r * 0.7)
      mould.blade(at, at.clone().addScaledVector(out, 0.045 + r * 0.7), [0.05, 0.016, 0.009][fine], out, c(old ? '#5e4f39' : '#b9a86a'), c(old ? '#84714f' : '#efe2b2'), false)
    }
    if (left) for (let i = 0; i < 2 + (random() < 0.4 ? 1 : 0); i++) joint(end.clone().addScaledVector(way, -r * 0.4), way.clone().multiplyScalar(0.62).add(outward(random() * 6.28, between(random, -0.1, 0.7))).normalize(), long * between(random, 0.55, 0.85), r * 0.82, left - 1)
  }
  joint(new Vector3(0, -0.05, 0), new Vector3(0, 1, 0), 0.36, 0.042, 3)
  return mould.build()
}
