import { Vector3 } from 'three'
import type { Spot } from '../../kit/building/Faces'
import type { Random } from '../../kit/random'
import { Cards } from './Cards'
import { Clay, type Station } from './Clay'
import { ARCH_FEET, type Grove, type Maple, MAPLES } from './grove'
import { offPath, onRound } from './ground'
import { ARCH, MAPLE_BARK } from './measures'
import { hang, type Limb, nap, perched, sprays } from './moss'

const RAD = Math.PI / 180
const ahead = (bearing: number, climb: number) => new Vector3(Math.sin(bearing * RAD) * Math.cos(climb * RAD), Math.sin(climb * RAD), -Math.cos(bearing * RAD) * Math.cos(climb * RAD))
const station = ({ x, y, z }: Vector3, thick: number): Station => [x, y, z, thick]

/** Builds the old maples: crooked, leaning, and clothed in moss from foot to twig. */
class Builder {
  constructor(private readonly grove: Grove, private readonly wood: Clay, private readonly cards: Cards, private readonly random: Random, /** For moss and leaves, of which each level has its own number: the limbs are the same at all of them. */ private readonly soft: Random) {}

  /** Nothing hangs in anybody's face. */
  private readonly low = (u: number, v: number) => this.grove.floor(u, v) + (onRound(u, v) ? 3.7 : offPath(u, v) < 2.2 ? 2.45 : 1.3)

  /** A limb that goes its crooked way: `turns` gives for each piece how long it is, how far it swings and how steeply it climbs. */
  private limb(from: Vector3, bearing: number, thick: number, end: number, turns: readonly (readonly [long: number, swing: number, climb: number])[], sides = 9): Limb {
    const at = from.clone()
    const stations = [station(at, thick)]
    let way = bearing
    turns.forEach(([long, swing, climb], i) => {
      way += swing
      at.addScaledVector(ahead(way, climb), long)
      at.y = Math.max(at.y, this.grove.floor(at.x, at.z) + 0.3)
      stations.push(station(at, thick + (end - thick) * ((i + 1) / turns.length) ** 0.8))
    })
    return this.wood.tube(stations, MAPLE_BARK, sides, turns.length * 3)
  }

  private clothe(limb: Limb, long: number, much = 1, tufts = 15, from = 0.06) {
    const { cards, soft, grove: { share }, low } = this
    hang(cards, limb, soft, share, { from, long, low, much })
    nap(cards, limb, soft, share, 0.15, tufts)
  }

  /** Thin wood that climbs from a limb into the light, with leaves at its end. */
  private shoot(from: Vector3, bearing: number, high: number, thick: number, leaves: number) {
    const { random, soft, cards, grove: { share } } = this
    const swing = () => (random() - 0.5) * 70
    const limb = this.limb(from, bearing, thick, 0.018, [[high * 0.3, 0, 38 + random() * 25], [high * 0.35, swing(), 62 + random() * 22], [high * 0.35, swing(), 50 + random() * 30]], 6)
    hang(cards, limb, soft, share, { from: 0.05, to: 0.75, long: 0.55, low: this.low, much: 0.7 })
    nap(cards, limb, soft, share, 0.11, 7)
    sprays(cards, limb, soft, Math.round(leaves * share.leaves), 0.4, 0.36, 1.3, share.leaves)
  }

  grow({ at: [u, v], lean, tilt, high, thick, stems, back }: Maple) {
    const { random, soft, cards, wood, grove: { floor, share } } = this
    const much = back ? 0.45 : 1
    for (let s = 0; s < stems; s++) {
      const away = (s - (stems - 1) / 2) * 62
      const bearing = lean + away + (random() - 0.5) * 20
      const r = thick * (s ? 0.72 + random() * 0.15 : 1)
      const foot = new Vector3(u, 0, v).addScaledVector(ahead(bearing, 0), stems > 1 ? thick * 0.75 : 0)
      foot.y = floor(foot.x, foot.z)
      const tall = high * (s ? 0.76 + random() * 0.2 : 1)
      const fork = 2.5 + random() * 1.5
      const up = (y: number, out: number, aside: number) => foot.clone().addScaledVector(ahead(bearing, 0), out).addScaledVector(ahead(bearing + 90, 0), aside).setY(foot.y + y)
      const over = Math.tan(tilt * (1 + Math.abs(away) / 90) * RAD)
      const kink = () => (random() - 0.5) * 0.9
      const trunk = wood.tube([
        station(up(-0.5, -0.1, 0), r * 2), station(up(0.12, 0, 0), r * 1.5), station(up(0.8, over * 0.5, 0), r * 1.08), station(up(fork, over * fork * 1.1, kink() * 0.5), r),
        station(up(tall * 0.38, over * tall * 0.42, kink()), r * 0.66), station(up(tall * 0.6, over * tall * 0.52, kink() * 1.6), r * 0.42), station(up(tall * 0.82, over * tall * 0.7, kink() * 2), r * 0.24), station(up(tall, over * tall * 0.72, kink() * 2.6), 0.03),
      ], MAPLE_BARK, back ? 7 : 12, back ? 14 : 30)
      nap(cards, trunk, soft, share, 0.17, back ? 5 : 30)
      hang(cards, trunk, soft, share, { from: 0.18, to: 0.8, long: 0.7, low: this.low, much: 0.6 * much })
      sprays(cards, trunk, soft, Math.round(46 * share.leaves * much), 0.66, 0.38, 2.4, share.leaves)
      if (!back) perched(cards, trunk, soft, share, 0.1, 0.4)

      const limbs = back ? 2 : s ? 3 : 4
      for (let k = 0; k < limbs; k++) {
        const start = trunk.at(0.3 + 0.27 * k / limbs + random() * 0.03, 0, -r * 0.6)
        const way = lean + (k - (limbs - 1) / 2) * 74 + away * 0.6 + (random() - 0.5) * 30
        const long = (k === 1 || k === 2 ? 1 : 0.72) * (6.4 + random() * 2.6)
        const elbow = () => (random() < 0.5 ? -1 : 1) * (18 + random() * 34)
        const limb = this.limb(start, way, r * (0.44 + random() * 0.14), 0.045, [[long * 0.16, 0, 34 + random() * 16], [long * 0.24, elbow(), 4 + random() * 16], [long * 0.22, elbow(), random() * 16 - 9], [long * 0.2, elbow(), 8 + random() * 24], [long * 0.18, elbow(), random() * 20 - 14]], back ? 6 : 10)
        this.clothe(limb, 1.15, much, back ? 9 : 24)
        if (!back) perched(cards, limb, soft, share, 0.08, 0.7)
        for (const t of back ? [0.6] : [0.34, 0.6, 0.93]) this.shoot(limb.at(t, 0.5, -0.05), way + (random() - 0.5) * 120, (tall - 5) * (0.34 + random() * 0.3), r * 0.17, back ? 12 : 17)
        sprays(cards, limb, soft, Math.round(9 * share.leaves * much), 0.7, 0.34, 1, share.leaves)
      }
    }
  }

  /** Two that lean to each other over the path, cross, and grow on: the picture on every postcard. */
  arch() {
    const { random, soft, cards, wood, grove: { floor, share } } = this
    ARCH_FEET.forEach(([u, v]: Spot, i) => {
      const way = ARCH.way + (i ? -90 : 90)
      const r = i ? 0.4 : 0.46
      const foot = new Vector3(u, floor(u, v), v)
      const up = (y: number, out: number, aside: number) => foot.clone().addScaledVector(ahead(way, 0), out).addScaledVector(ahead(ARCH.way, 0), aside).setY(foot.y + y)
      const side = i ? 0.32 : -0.32
      const bow = wood.tube([
        station(up(-0.5, -0.3, 0), r * 2.1), station(up(0.1, -0.15, 0), r * 1.6), station(up(0.9, -0.2, side * 0.3), r * 1.15), station(up(2.4, -0.1, side * 0.6), r), station(up(3.7, 0.55, side), r * 0.86), station(up(ARCH.clear + 0.42, ARCH.half * 0.72, side), r * 0.76),
        station(up(ARCH.clear + 0.62, ARCH.half * 1.25, side), r * 0.68), station(up(ARCH.clear + 1.2, ARCH.half * 1.9, side * 1.5), r * 0.52), station(up(ARCH.clear + 3, ARCH.half * 2.3, side * 2), r * 0.36), station(up(ARCH.clear + 7, ARCH.half * 2.7, side * 3), 0.05),
      ], MAPLE_BARK, 12, 34)
      nap(cards, bow, soft, share, 0.18, 46)
      hang(cards, bow, soft, share, { from: 0.26, to: 0.78, long: 1.25, low: this.low, much: 2.4 })
      perched(cards, bow, soft, share, 0.3, 0.75)
      sprays(cards, bow, soft, Math.round(30 * share.leaves), 0.75, 0.36, 1.6, share.leaves)
      for (const [t, swing, high] of [[0.3, 150, 9], [0.45, -60, 10], [0.62, 40, 8]] as const) this.shoot(bow.at(t, 0.5, -0.06), way + swing, high, r * 0.34, 26)
      for (const swing of [70, -80]) {
        const limb = this.limb(bow.at(0.33 + random() * 0.1, 0.5, -0.1), way + swing, r * 0.5, 0.04, [[1.2, 0, 30], [1.6, 24, 8], [1.5, -30, 2], [1.3, 20, 18]], 9)
        this.clothe(limb, 1.1, 1.2, 24)
        perched(cards, limb, soft, share, 0.1, 0.8)
        this.shoot(limb.at(0.6, 0.5, -0.04), way + swing, 6, 0.07, 18)
      }
    })
  }
}

/** Of the halls that chance grew, the one that stands best from the door. */
const SEED = 620

/** The maples of the hall, which are what it is famous for. */
export function maples(grove: Grove) {
  const { share, work: { to } } = grove
  const [near, far] = [[new Clay(share.limbs), new Cards()], [new Clay(share.limbs), new Cards()]] as [Clay, Cards][]
  // thicker above than below, and worn thin about the foot
  for (const [wood] of [near, far]) { wood.coat = (_, round) => [0.56 + 0.42 * Math.sin(round * Math.PI), 0]; wood.lumps = [0.16, 2.2] }
  const builder = new Builder(grove, ...near, grove.random(5), grove.random(6))
  builder.arch()
  MAPLES.forEach((each, i) => (each.back ? new Builder(grove, ...far, grove.random(40 + i), grove.random(140 + i)) : new Builder(grove, ...near, grove.random(SEED + i), grove.random(120 + i))).grow(each))
  near[0].raise(to, 'maples')
  near[1].raise(to, 'moss and leaves', { casts: true })
  far[0].raise(to, 'maples further off')
  far[1].raise(to, 'moss further off')
}
