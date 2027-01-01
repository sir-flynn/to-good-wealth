import { Vector3 } from 'three'
import type { Random } from '../../kit/random'
import type { Cards } from './Cards'
import { type Clay, mixed } from './Clay'
import type { Share } from './grove'
import { onRound } from './ground'
import { MAPLE_LEAF, MOSS, SIGHTS } from './measures'

export type Limb = ReturnType<Clay['tube']>
const UP = new Vector3(0, 1, 0)
/** What is nearest to a lens gives a place away: so many metres from every spot somebody looks from are kept open. */
const nearEye = ({ x, y, z }: Vector3, metres: number) => y < 7 && SIGHTS.some(([[u, v]]) => Math.hypot(u - x, v - z) < metres)

interface Hung { from?: number; to?: number; /** The longest beard, in metres. */ long: number; /** How low one may hang there. */ low: (u: number, v: number) => number; much?: number; /** The share that hangs in sheets, and not in strings. */ sheets?: number }
/** Beards of moss along the underside of a limb, in ragged sheets and in strings. */
export function hang(cards: Cards, limb: Limb, random: Random, { moss, layers }: Share, { from = 0.1, to = 1, long, low, much = 1, sheets = 0.62 }: Hung) {
  const count = Math.ceil(limb.long * (to - from) * 3.4 * moss * much)
  for (let n = 0; n < count; n++) {
    const t = from + (to - from) * (n + random()) / count
    const way = limb.way(t)
    const level = Math.hypot(way.x, way.z)
    if (random() > 0.25 + level) continue // little hangs from what stands upright
    const sheet = random() < sheets
    for (let layer = 0; layer < layers; layer++) {
      const wide = (sheet ? 0.24 + random() * 0.22 : 0.14 + random() * 0.1) * (moss < 0.5 ? 1.5 : 1) * (0.6 + 0.4 * level)
      // its upper edge lies along the limb, and never stands out into the air
      const [a, b] = [Math.max(0, t - wide / limb.long), Math.min(1, t + wide / limb.long)]
      const p = (random() - 0.5) * 0.3
      const [west, east] = [limb.at(a, p, -limb.thick(a) * 0.55), limb.at(b, p, -limb.thick(b) * 0.55)]
      const at = west.clone().add(east).multiplyScalar(0.5)
      const drop = Math.min((sheet ? 0.35 + random() ** 1.5 * 0.9 : 0.5 + random() * 1.05) * long * (1 - layer * 0.15), at.y - low(at.x, at.z))
      if (drop < 0.16 || nearEye(at, 3.1)) continue
      const side = east.sub(west).multiplyScalar(0.5)
      if (layer) side.applyAxisAngle(UP, (random() - 0.5) * 2.2)
      const light = new Vector3(side.z, 0, -side.x).normalize().multiplyScalar(random() < 0.5 ? 1 : -1).addScaledVector(UP, 0.8).normalize()
      if (random() < 0.5) side.negate()
      const colour = random() < 0.22 ? mixed(MOSS.body, MOSS.dry, 0.9) : mixed(MOSS.body, MOSS.lit, random() * 0.5)
      cards.put(sheet ? 'beard' : 'string', at, side, new Vector3((random() - 0.5) * 0.16, -1, (random() - 0.5) * 0.16).multiplyScalar(drop), light, colour.multiplyScalar(0.75 + random() * 0.35))
    }
  }
}

/** The nap that breaks the edge of a mossy limb: small tufts that stand out of it all round, thickest on top. */
export function nap(cards: Cards, limb: Limb, random: Random, { nap: much }: Share, size = 0.16, often = 15, from = 0) {
  const count = Math.round(limb.long * often * much)
  for (let n = 0; n < count; n++) {
    const t = from + random() * (1 - from)
    const p = 0.5 + (random() - 0.5) * (random() < 0.7 ? 0.6 : 1)
    const foot = limb.at(t, p, -0.03)
    const out = limb.at(t, p, 1).sub(foot).normalize()
    const long = size * (0.6 + random() * 0.7)
    const way = limb.way(t)
    const turn = random() * 3.14
    const side = new Vector3().crossVectors(out, way).multiplyScalar(Math.cos(turn)).addScaledVector(way, Math.sin(turn)).multiplyScalar(long * 0.62)
    // it lies down along the limb, as the rain has combed it
    const along = out.clone().addScaledVector(UP, -0.25 - 0.5 * Math.abs(way.y)).normalize().multiplyScalar(long)
    cards.put('nap', foot, side, along, out.addScaledVector(UP, 0.5).normalize(), mixed(MOSS.body, MOSS.lit, random() * 0.45).multiplyScalar(0.7 + random() * 0.4))
  }
}

/** A clump of fronds from one foot, each an arch. */
export function fronds(cards: Cards, at: Vector3, random: Random, { count, long, wide, rise = 0.9, dark, light }: { count: number; long: number; wide: number; rise?: number; dark: string; light: string }) {
  for (let i = 0; i < count; i++) {
    const turn = (i + random() * 0.7) / count * 6.283
    const reach = long * (0.72 + random() * 0.4)
    const way = new Vector3(Math.sin(turn), 0, Math.cos(turn))
    const side = new Vector3(way.z, (random() - 0.5) * 0.5, -way.x).multiplyScalar(wide * (0.85 + random() * 0.3))
    cards.put('frond', at, side, way.clone().multiplyScalar(reach), way.multiplyScalar(0.25).addScaledVector(UP, 1).multiplyScalar(reach * rise * 2 * (0.75 + random() * 0.5)), mixed(dark, light, 0.3 + random() * 0.7))
  }
}

/** Ferns in rows on the tops of old limbs. */
export function perched(cards: Cards, limb: Limb, random: Random, { moss, fine }: Share, from: number, to: number) {
  const count = Math.round(limb.long * (to - from) * 0.8 * moss)
  for (let n = 0; n < count; n++) {
    const t = from + (to - from) * random()
    fronds(cards, limb.at(t, 0.5 + (random() - 0.5) * 0.24, -0.02), random, { count: fine ? 7 : 4, long: 0.3 + random() * 0.16, wide: 0.055, rise: 0.7, dark: '#4c6b28', light: '#8db145' })
  }
}

/** Broad thin leaves about the end of a shoot, held flat. */
export function sprays(cards: Cards, limb: Limb, random: Random, count: number, from: number, size = 0.36, spread = 1, share = 1) {
  for (let n = 0; n < count; n++) {
    const at = limb.at(from + (1 - from) * random(), random(), 0)
    const turn = random() * 6.283
    const way = new Vector3(Math.sin(turn), -0.12 - random() * 0.35, Math.cos(turn))
    at.addScaledVector(way, random() * spread).addScaledVector(UP, (random() - 0.3) * spread * 0.5)
    if (nearEye(at, 4.2) || (at.y < 6.5 && onRound(at.x, at.z))) continue
    const s = size * (share < 1 ? 1.25 : 1) * (0.75 + random() * 0.5)
    const side = new Vector3(way.z, (random() - 0.5) * 0.6, -way.x).normalize().multiplyScalar(s)
    cards.put('maple', at, side, way.clone().multiplyScalar(s * 2), new Vector3(way.x * 0.3, 1, way.z * 0.3).normalize(), mixed('#7f9238', MAPLE_LEAF, random()))
  }
}
