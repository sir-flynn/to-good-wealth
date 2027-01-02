import { Color, Vector3 } from 'three'
import type { Stand } from '../../kit/parts'
import type { Random } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import { Cards } from './Cards'
import { Clay, mixed, noise, type Station, tone } from './Clay'
import type { Conifer, Grove, Sort } from './grove'
import { CEDAR_BARK, CELL, GIANT, HEMLOCK_BARK, ROW, SPRUCE_BARK, beyond } from './measures'
import { hang, nap } from './moss'

const BARK: Record<Sort, string> = { spruce: SPRUCE_BARK, hemlock: HEMLOCK_BARK, cedar: CEDAR_BARK }
/** How far down the crown comes, as a share of the height, and how wide it is for its length. */
const CROWN: Record<Sort, readonly [from: number, wide: number]> = { spruce: [0.5, 0.25], hemlock: [0.4, 0.27], cedar: [0.38, 0.25] }

interface Bole { at: Vector3; high: number; /** Radius at the breast, and at the ground. */ breast: number; foot: number; /** Ridges that run down into roots: how many, and where the first lies. */ ridges: number; turn: number; lean?: number; sides: number; rows: readonly number[]; colour: string; under: number; moss: number }
/** A trunk as it swells to its foot: metres from its middle at a height, for a way round. */
const swell = ({ high, breast, foot, ridges, turn }: Pick<Bole, 'high' | 'breast' | 'foot' | 'ridges' | 'turn'>, a: number, y: number) => {
  const taper = breast * Math.max(0.05, 1 - Math.max(0, y - 1.4) / high * 0.86) ** 0.85
  const flare = (foot - breast) * Math.exp(-Math.max(0, y) / (breast * 0.62))
  const ridge = Math.max(0, Math.cos((a - turn) * ridges + 0.9 * Math.sin(a * 2 + turn))) ** 1.4
  return taper * (1 + 0.05 * (noise(Math.cos(a) * 2 + y * 0.4, Math.sin(a) * 2 + high) - 0.5)) + flare * (0.35 + 1.05 * ridge) + breast * 0.17 * ridge * Math.exp(-y / (breast * 3.4))
}

function bole(wood: Clay, tree: Bole) {
  const { at, lean = 0, turn, sides, rows, colour, under, moss, breast, foot } = tree
  // moss climbs the foot, and higher on the side away from the sun
  wood.coat = (q, p) => {
    const y = rows[Math.round(q * (rows.length - 1))]
    return [moss * (0.16 + 0.84 * Math.exp(-y / (breast * 3.2))) * (0.8 + 0.3 * Math.cos(p * 6.283 - 2.4)), under]
  }
  const dark = tone(colour).clone().multiplyScalar(0.62)
  wood.skin(sides, rows.length - 1, (p, q, out) => {
    const y = rows[Math.round(q * (rows.length - 1))]
    const a = (p === 1 ? 0 : p) * Math.PI * 2
    const r = swell(tree, a, y)
    return out.set(at.x + Math.sin(a) * r + Math.sin(turn) * lean * y, at.y + y, at.z + Math.cos(a) * r + Math.cos(turn) * lean * y)
  }, (q) => dark.clone().lerp(tone(colour), 0.35 + 0.65 * Math.min(1, rows[Math.round(q * (rows.length - 1))] / 3)), (p, q) => { const y = rows[Math.round(q * (rows.length - 1))]; return [(p - 0.5) * 6.283 * (breast + (foot - breast) * 0.6 * Math.exp(-Math.max(0, y) / (breast * 0.62))), y] }, true)
}

/** Boughs about a stem, a unit high and a unit wide: flat sprays that droop, darker within and below. */
function crown(random: Random, rows: number, round: number, steps: number, drooping: boolean, young = false): Shape {
  const cards = new Cards()
  for (let j = 0; j < rows; j++) for (let i = 0; i < round; i++) {
    const t = (j + random() * 0.7) / rows
    const long = (1 - t) ** (young ? 0.95 : 0.72) * (t < 0.16 && !young ? 0.72 : 1) * (0.72 + random() * 0.38) + 0.05
    const a = (i + j * 0.42 + random() * 0.55) / round * 6.283
    const way = new Vector3(Math.sin(a), 0, Math.cos(a))
    const fall = (young ? 0.1 : drooping ? 0.14 : 0.1) * long
    const root = new Vector3(0, t * 0.97, 0)
    const line = Array.from({ length: steps + 1 }, (_, k) => { const s = k / steps; return root.clone().addScaledVector(way, long * s).setY(root.y + 0.02 * s - fall * s * s) })
    const side = new Vector3(way.z, (random() - 0.5) * 0.16, -way.x).multiplyScalar(long * (young ? 0.3 : steps > 1 ? 0.36 : 0.44))
    cards.strip(CELL.bough, line, side, new Vector3(way.x * 0.6, 0.75, way.z * 0.6).normalize(), [mixed('#1a2812', '#2b3f1b', t), mixed('#3a5226', '#5c7838', 0.25 + 0.5 * t + random() * 0.25)], { loose: 0.006 })
  }
  return cards.shape()
}

const rowsFor = (high: number, breast: number, fine: number) => [-0.6, 0, ...[0.14, 0.3, 0.55, 0.9, 1.5, 2.4, 4].filter((_, i) => fine > 0.9 || i % 2).map((each) => each * breast * 1.4), high * 0.18, high * 0.36, high * 0.6, high].filter((y, i, all) => !i || y > all[i - 1] + 0.05)

const TURN = 0.5
/** The old spruce: as thick as a room at its foot, its roots like walls, and no bough for the first twenty-eight metres. */
function giant({ floor, random: chance, share, work: { to } }: Grove) {
  const random = chance(9)
  const [wood, cards] = [new Clay(Math.max(0.75, share.trunks)), new Cards()]
  const { at: [u, v], high, breast, foot, roots } = GIANT
  const at = new Vector3(u, floor(u, v) - 0.1, v)
  const turn = TURN
  const sides = share.fine ? 84 : 42
  bole(wood, { at, high, breast, foot, ridges: roots, turn, sides, rows: [-0.5, ...Array.from({ length: 20 }, (_, i) => high * (i / 19) ** 3.1)], colour: SPRUCE_BARK, under: 1, moss: 0.66 })
  // roots go on from its ridges, half in the ground, with moss on their backs
  wood.coat = (_, round) => [0.34 + 0.6 * Math.sin(round * Math.PI), 1]
  wood.lumps = [0.14, 1.6]
  for (let k = 0; k < roots; k++) {
    // from the crest of a ridge
    const crest = (a: number) => swell({ high, breast, foot, ridges: roots, turn }, a, 0.4)
    const a = Array.from({ length: 24 }, (_, i) => turn + (k + i / 24) / roots * 6.283).reduce((best, each) => (crest(each) > crest(best) ? each : best))
    const long = 3.2 + random() * 2
    const bend = (random() - 0.5) * 0.9
    const on = (t: number, lift: number, thick: number): Station => {
      const [x, z] = [u + Math.sin(a + bend * t * t) * (2.2 + long * t), v + Math.cos(a + bend * t * t) * (2.2 + long * t)]
      return [x, floor(x, z) + lift, z, thick]
    }
    const root = wood.tube([on(-0.3, 0.85, 0.36), on(-0.08, 0.5, 0.37), on(0.16, 0.22, 0.35), on(0.38, 0.1, 0.3), on(0.6, 0, 0.24), on(0.82, -0.03, 0.16), on(1, -0.16, 0.07)], SPRUCE_BARK, 10, 18)
    nap(cards, root, random, share, 0.13, 30, 0.25)
    if (share.fine) { // and part in two
      const end = on(0.5, -0.02, 0.18)
      const [x, z] = [end[0] + Math.sin(a + 0.9) * 1.6, end[2] + Math.cos(a + 0.9) * 1.6]
      wood.tube([end, [(end[0] + x) / 2 + 0.1, floor(x, z) + 0.03, (end[2] + z) / 2, 0.12], [x, floor(x, z) - 0.1, z, 0.05]], SPRUCE_BARK, 7, 6)
    }
  }
  // dead stubs below the crown, with moss on them
  for (let k = 0; k < 16; k++) {
    const [a, y] = [random() * 6.283, 9 + random() * 19]
    const long = 0.8 + random() * 2.2
    const r = swell({ high, breast, foot, ridges: roots, turn }, a, y) - 0.1
    const dir = new Vector3(Math.sin(a), 0, Math.cos(a))
    const p = (t: number, drop: number, thick: number): Station => [u + dir.x * (r + long * t), at.y + y - drop, v + dir.z * (r + long * t), thick]
    wood.coat = [0.5, 0]
    hang(cards, wood.tube([p(0, 0, 0.08), p(0.5, 0.05, 0.05), p(1, 0.3, 0.015)], '#4f4238', 5, 4), random, share, { long: 1.2, low: () => 0, from: 0.1, sheets: 0.2 })
  }
  wood.raise(to, 'giant')
  cards.raise(to, 'giant moss')
  const fine = to.shape('crown of the giant', () => crown(chance(12), share.fine ? 22 : 9, share.fine ? 9 : 6, share.fine ? 2 : 1, false))
  to.crowd(fine, [{ at: [u, at.y + GIANT.boughs, v], size: [8, high - GIANT.boughs, 8] }], { name: 'forest giant crown', frame: 'building', finish: 'foliage' })
}

/** Five trunks in one straight line, standing on roots like stilts about a log that has long rotted away. */
function colonnade({ floor, random: chance, share, work: { to } }: Grove) {
  const random = chance(15)
  const [wood, cards] = [new Clay(share.trunks), new Cards()]
  wood.lumps = [0.12, 1.5]
  const crowns: Stand[] = []
  for (let i = 0; i < ROW.count; i++) {
    const [u, v] = beyond(ROW.at, i * ROW.apart, ROW.way)
    const at = new Vector3(u, floor(u, v) + 1.15, v)
    const [breast, high] = [0.42 + random() * 0.14, 34 + random() * 8]
    bole(wood, { at, high, breast, foot: breast * 1.35, ridges: 6, turn: random() * 6, sides: 14, rows: [-0.25, 0, 0.3, 0.8, 2, 5, 10, 18, 26, high], colour: HEMLOCK_BARK, under: 0, moss: 0.6 })
    wood.coat = (_, round) => [0.4 + 0.5 * Math.sin(round * Math.PI), 0]
    for (let k = 0; k < 7; k++) {
      const a = k / 7 * 6.283 + random() * 0.5
      const reach = 1.1 + random() * 0.8
      const on = (out: number, y: number, thick: number): Station => [u + Math.sin(a) * out, y, v + Math.cos(a) * out, thick]
      const end = floor(u + Math.sin(a) * reach, v + Math.cos(a) * reach)
      const root = wood.tube([on(breast * 0.5, at.y + 0.5, 0.2), on(breast * 1.15, at.y - 0.05, 0.17), on(reach * 0.72, end + 0.55, 0.12), on(reach, end + 0.02, 0.1), on(reach * 1.5, end - 0.12, 0.05)], HEMLOCK_BARK, 7, 10)
      nap(cards, root, random, share, 0.1, 9)
    }
    crowns.push({ at: [u, at.y + high * 0.4, v], turn: random() * 6, size: [high * 0.16, high * 0.62, high * 0.16] })
  }
  wood.raise(to, 'colonnade')
  cards.raise(to, 'colonnade moss')
  to.crowd(crownOf({ share, random: chance, work: { to } }, 'hemlock', true), crowns, { name: 'forest colonnade crowns', frame: 'building', finish: 'foliage' })
}

/** How far out its bark is on one side of the giant, by bearing, at a height. */
const barkOf = (bearing: number, y: number) => swell({ ...GIANT, ridges: GIANT.roots, turn: TURN }, Math.PI - bearing * Math.PI / 180, y)
/** The hollow between two roots nearest to a side, where somebody can come close, and how far out their feet are there. */
export function hollowBy(bearing: number): { side: number; out: number } {
  const side = Array.from({ length: 50 }, (_, i) => bearing - 25 + i).reduce((best, each) => (barkOf(each, 0.3) < barkOf(best, 0.3) ? each : best))
  return { side, out: Math.max(barkOf(side, 0.1), barkOf(side, 1.3) + 0.44) }
}

export const crownOf = ({ share, random, work: { to } }: Pick<Grove, 'share' | 'random'> & { work: Pick<Grove['work'], 'to'> }, sort: Sort, near: boolean) => {
  const [rows, round, steps] = share.fine ? near ? [12, 6, 1] : [8, 5, 1] : near ? [8, 5, 1] : [5, 4, 1]
  return to.shape(`crown of ${sort}, ${near ? 'near' : 'far'}`, () => crown(random(sort.length * 7), rows, round, steps, sort !== 'spruce'))
}

/** The columns that go up out of sight, and far above them their crowns. */
export function conifers(grove: Grove) {
  giant(grove)
  colonnade(grove)
  const { trees, floor, random: chance, share, work: { to } } = grove
  const random = chance(33)
  const [wood, cards] = [new Clay(1), new Cards()]
  const crowns = new Map<string, { sort: Sort; near: boolean; stands: Stand[] }>()
  trees.forEach(({ at: [u, v], thick, high, sort }: Conifer) => {
    const far = Math.hypot(u, v)
    const at = new Vector3(u, floor(u, v) - 0.05, v)
    const near = far < 48
    const turn = random() * 6.283
    const [from, wide] = CROWN[sort]
    if (far < share.wall) {
      const sides = Math.max(5, Math.round((near ? 22 : far < 70 ? 9 : 6) * share.trunks))
      bole(wood, { at, high, breast: thick, foot: thick * (1.5 + random() * 0.35), ridges: 4 + Math.floor(random() * 3), turn, lean: (random() - 0.5) * 0.05, sides, rows: rowsFor(high, thick, near ? share.fine : 0), colour: BARK[sort], under: sort === 'spruce' ? 1 : 0, moss: 0.5 + random() * 0.14 })
      wood.coat = (_, round) => [0.34 + 0.55 * Math.sin(round * Math.PI), 0]
      if (near && share.trunks > 0.45) for (let k = 0; k < 5; k++) { // roots that show
        const [a, long] = [turn + k * 1.257 + random() * 0.4, thick * (2 + random() * 1.4)]
        const on = (out: number, lift: number, r: number): Station => { const [x, z] = [u + Math.sin(a) * out, v + Math.cos(a) * out]; return [x, floor(x, z) + lift, z, r * thick] }
        wood.tube([on(thick * 0.9, 0.2 * thick, 0.3), on(thick * 1.6, 0.06, 0.22), on(thick * 1.3 + long * 0.5, 0, 0.14), on(thick * 1.3 + long, -0.1, 0.05)], BARK[sort], 6 * share.trunks + 1, 7)
      }
      // dead limbs below the crown, bare or hung with a little moss
      if (far < 70) for (let k = 0; k < (share.fine ? 9 : 4); k++) {
        const [a, y, long] = [random() * 6.283, high * (0.1 + random() * 0.34), 0.7 + random() * 2.4]
        const on = (t: number, drop: number, r: number): Station => [u + Math.sin(a) * (thick * 0.7 + long * t), at.y + y - drop, v + Math.cos(a) * (thick * 0.7 + long * t), r]
        const stub = wood.tube([on(0, 0, 0.05), on(0.45, -0.08, 0.035), on(1, 0.15 + random() * 0.6, 0.01)], '#4b4036', 4, 3)
        if (near || share.fine) hang(cards, stub, random, share, { long: 0.9, low: () => 0, from: 0.05, much: near ? 0.7 : 0.4, sheets: 0.12 })
      }
    }
    const key = `${sort} ${far < 60}`
    const some = crowns.get(key) ?? { sort, near: far < 60, stands: [] }
    some.stands.push({ at: [u, at.y + high * from, v], turn, size: [high * wide * (0.62 + random() * 0.2), high * (1 - from) * 1.03, high * wide * (0.62 + random() * 0.2)], colour: new Color().setScalar(0.85 + random() * 0.4) })
    crowns.set(key, some)
  })
  wood.raise(to, 'trunks')
  cards.raise(to, 'trunks moss')
  for (const { sort, near, stands } of crowns.values()) to.crowd(crownOf(grove, sort, near), stands, { name: `forest crowns ${sort}${near ? '' : ' far'}`, frame: 'building', finish: 'foliage' })
}

/** Young hemlocks that grow in the gaps, clothed to the ground, their heads bowed. */
export function saplings(grove: Grove, spots: readonly { at: readonly [u: number, y: number, v: number]; high: number }[], name: string, close = false) {
  const { random: chance, share, work: { to } } = grove
  const random = chance(name.length * 3)
  const wood = new Clay(1)
  wood.coat = [0.25, 0]
  for (const { at: [u, y, v], high } of spots) if (high > 1) wood.tube([[u, y - 0.1, v, 0.012 * high + 0.01], [u + 0.01 * high, y + high * 0.5, v, 0.008 * high + 0.006], [u + 0.04 * high, y + high * 0.98, v, 0.004]], HEMLOCK_BARK, 5, 3)
  wood.raise(to, `${name} stems`)
  const shape = close && share.fine ? to.shape('young hemlock', () => crown(chance(14), 17, 7, 2, true, true)) : crownOf(grove, 'hemlock', share.fine > 0)
  to.crowd(shape, spots.map(({ at: [u, y, v], high }) => ({ at: [u, y + high * 0.12, v], turn: random() * 6.283, size: [high * 0.32, high * 0.9, high * 0.32], colour: new Color(2, 1.75, 0.9).multiplyScalar(0.8 + random() * 0.5) })), { name: `forest ${name}`, frame: 'building', finish: 'foliage', casts: true, receives: true })
}
