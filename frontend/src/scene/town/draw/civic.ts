// What a town has besides its twelve blocks: the player's home, the travel office, the first houses, and streets with people in them.
import type { Town } from '../describe'
import type { Bag } from '../kit/bag'
import { boat, bridge, jetty } from '../kit/boats'
import { chance } from '../chance'
import { dice, type Dice } from '../kit/dice'
import { house } from '../kit/house'
import { BLOOMS, COATS, GILT, IRON, K, OPENING, PALE, STONE, TIMBER, bulb, ink, plain } from '../kit/inks'
import { hall, steps } from '../kit/masonry'
import { opening, pot, slab } from '../kit/openings'
import { awning, sign } from '../kit/shop'
import { barrel, bench, bicycle, crates, flagpole, lampPost, person, strung, washing } from '../kit/things'
import { SPREAD, tree } from '../kit/trees'
import { fromLine, inside, type Spot } from '../kit/sums'
import { along } from '../kit/way'
import type { Lot, Plan } from '../plans/plan'
import { garden } from '../recipes/yard'
import { styleOf, type Style } from '../styles'
import { RANKS, type Rank } from '../weights'
import { level } from './block'
import { carve, type Shape } from './statue'

export const onLot = (bag: Bag, lot: Lot, style: Style, draw: () => void) => bag.at(lot.at[0], lot.high, lot.at[1], lot.turn, () => { level(bag, { ...lot, bow: 0 }, style); draw() })
const patch = ({ wide, deep }: Lot, style: Style, r: Dice) => ({ x0: -wide / 2 + 0.1, x1: wide / 2 - 0.1, z0: -deep + 0.1, z1: -0.2, style, r })

/** The player's home: theirs by its door, its lamp and its chimney smoke. It is always there. */
export function drawHome(bag: Bag, lot: Lot, { large, children, look }: Town['home'], style: Style, colour: string) {
  const r = dice(look)
  onLot(bag, lot, style, () => {
    const wide = Math.min(lot.wide * (large ? 0.7 : 0.56), large ? 7.6 : 5.4)
    const x = -lot.wide / 2 + wide / 2 + 0.4
    const like = style.house(r)

    bag.at(x, 0, -1.7, 0, () => {
      house(bag, { ...like, wide, deep: Math.min(6, lot.deep - 2.4), floors: large ? 2 : 1, form: 'eaves', pitch: 1, storey: 2.8, dormers: 2, knee: large ? 0.4 : 0.8, door: colour, porch: true, boxes: 0.9, balcony: large, bays: false, party: [false, false], foot: lot.foot }, r)
      lampPost(bag, wide / 2 + 0.2, 0, 1.2, 2.3)
      bag.glow(0, 1.4, 6, 0.8)
    })
    garden(bag, { ...patch(lot, style, r), x0: x + wide / 2 + 0.5 })
    for (let i = 0; i < Math.min(3, children); i++) {
      if (i === 1) { // a swing
        const [u, z] = [lot.wide / 2 - 1.5, -lot.deep * 0.62]
        for (const k of [-0.7, 0.7]) for (const v of [-0.6, 0.6]) bag.rod([u + k, 0, z + v], [u + k, 1.9, z], 0.05, 0.05, plain(colour))
        bag.rod([u - 0.8, 1.9, z], [u + 0.8, 1.9, z], 0.05, 0.05, plain(colour))
        for (const k of [-0.2, 0.2]) bag.rod([u + k, 1.9, z], [u + k, 0.5, z + 0.3], 0.015, 0.015, IRON, 3)
        bag.box([u - 0.26, u + 0.26], [0.45, 0.5], [z + 0.2, z + 0.45], TIMBER, '')
        person(bag, u, z + 0.3, BLOOMS[i], 0, 0.05, 0.6)
      } else bicycle(bag, x - 0.9 + i * 1.1, -0.9, 1.4, BLOOMS[i], 0.62)
    }
    if (large) washing(bag, x + wide / 2 + 0.6, lot.wide / 2 - 0.4, -lot.deep + 1.6, r)
  })
}

/** The travel office: a key in its window for each hotel, a second floor at two, a globe on its roof at three, a glass hall at four. */
export function drawOffice(bag: Bag, lot: Lot, stakes: number, style: Style, colour: string, look: number) {
  const r = dice(look)
  onLot(bag, lot, style, () => {
    if (!stakes) return garden(bag, patch(lot, style, r), { open: true })
    const [half, back] = [lot.wide / 2 - 0.2, lot.deep - 0.4]
    const high = stakes > 1 ? 6 : 3.4
    const { sides, top } = hall(bag, { x0: -half, x1: half, z0: -back, z1: -0.4, high, wall: ink(K.plaster, '#efe0cd'), roof: ink(K.slate, '#4f6b72'), foot: lot.foot, gable: 'hip', pitch: 0.55, info: stakes > 1 ? [half, 2.7, 5, OPENING.arched + 32] : undefined })
    slab(bag, sides.front, 0, half * 2, 0, 3.2, 0, 0.08, ink(K.plaster, '#efe0cd'))
    opening(bag, sides.front, half * 0.86, 0.5, half * 1.3, 2, OPENING.shop, '#4a3a55', 0.12)
    opening(bag, sides.front, half * 1.72, 0.02, 0.95, 2.4, OPENING.door, colour, 0.12)
    slab(bag, sides.front, 0.1, half * 2 - 0.1, 2.62, 3.24, 0, 0.26, plain(colour))
    // a glass porch comes with the fourth hotel. It stands over the door alone, clear of the name and of the keys
    const porch = stakes > 3 ? half * 1.42 : half * 2
    sign(bag, sides.front, porch / 2, 2.66, Math.min(3.9, porch * 0.9), 0.54, 'TRAVEL', colour, 0.28)
    for (let i = 0; i < Math.min(4, stakes); i++) {
      const s = half * 0.86 + (i - (Math.min(4, stakes) - 1) / 2) * 0.72
      bag.blob(sides.front.at(s, 2.02, 0.2), [0.15, 0.15, 0.05], GILT, undefined, 0, 1)
      bag.rod(sides.front.at(s, 1.95, 0.2), sides.front.at(s, 1.2, 0.2), 0.05, 0.05, GILT)
      bag.quad(sides.front.at(s, 1.2, 0.2), sides.front.at(s + 0.2, 1.2, 0.2), sides.front.at(s + 0.2, 1.34, 0.2), sides.front.at(s, 1.34, 0.2), GILT)
    }
    awning(bag, sides.front, 0.2, Math.min(porch, half * 1.5) - 0.1, 2.6, colour, 0.8)
    bag.glow(0, 1, 5, 1)
    if (stakes > 2) {
      bag.lathe(0, -back / 2, [[0.5, top - 0.5], [0.2, top + 0.2]], PALE, 8)
      bag.blob([0, top + 1.25, -back / 2], [1.1, 1.1, 1.1], bulb(1.1, '#9fc4e0'), undefined, 0, 1)
      bag.lathe(0, -back / 2, [[1.22, top + 1.18], [1.22, top + 1.32]], GILT, 16)
    }
    if (stakes > 3) {
      const [a, b] = [-half + porch + 0.05, half + 0.15]
      const glass = ink(K.glasshouse, '#efe4e2')
      bag.quad([a, 2.9, 1.7], [b, 2.9, 1.7], [b, 3.6, -0.3], [a, 3.6, -0.3], glass)
      bag.quad([b, 0, 1.6], [b, 0, -0.3], [b, 3.5, -0.3], [b, 2.9, 1.6], glass)
      for (const x of [a + 0.08, b - 0.08]) bag.box([x - 0.08, x + 0.08], [0, 2.95], [1.5, 1.66], PALE, 'tb')
      for (let i = 0; i < 4; i++) bag.box([-half + 0.4 + i * 0.62, -half + 0.9 + i * 0.62], [0, 0.45 + (i % 2) * 0.25], [1.1, 1.4], plain(['#8a5a48', '#5f7a9a', '#d9a058', '#4f7a63'][i]))
    }
    pot(bag, half + 0.1, 0.3, '#d3435a')
  })
}

/** A house that belongs to nobody at the table. */
export function drawFolk(bag: Bag, lot: Lot, { style, floors, look, colour, old = false }: { style: Style; floors: number; look: number; colour: string; old?: boolean }) {
  const r = dice(look)
  onLot(bag, lot, style, () => {
    const like = style.house(r)
    const wide = Math.min(lot.wide - 0.4, old ? 6 : lot.wide)
    const x = -(lot.wide - wide) / 2
    let door = like.door
    for (let k = 0; k < 8 && door.toLowerCase() === colour.toLowerCase(); k++) door = style.door(r)
    bag.at(x, 0, -0.3, 0, () => house(bag, { ...like, door, wide, deep: Math.min(like.deep, lot.deep - 0.6), floors: old ? Math.min(2, like.floors) : floors, foot: lot.foot, party: [false, false], porch: old }, r))
    if (lot.wide - wide > 1.4) garden(bag, { ...patch(lot, style, r), x0: x + wide / 2 + 0.3 })
    if (lot.deep - like.deep > 2.4) garden(bag, { ...patch(lot, style, r), z1: -like.deep - 0.8 }, { open: true })
  })
}

/** A market stall under a striped awning. */
function stall(bag: Bag, r: Dice) {
  const hex = r.pick(['#a6483e', '#3f6b80', '#4f7a63', '#b8863c'])
  bag.box([-1.4, 1.4], [0, 0.85], [-0.5, 0.47], ink(K.boards, '#a58478', 0.3, 1))
  bag.quad([-1.35, 0.87, 0.46], [1.35, 0.87, 0.46], [1.35, 1.12, -0.5], [-1.35, 1.12, -0.5], ink(K.flowers, r.pick(['#e7a04f', '#8fae5a', '#d3435a', '#e8c65a']), r() * 9))
  for (const x of [-1.4, 1.4]) for (const [z, y] of [[-0.7, 2.7], [0.7, 2.2]]) bag.rod([x, 0, z], [x, y, z], 0.045, 0.045, TIMBER)
  const by = ink(K.cloth, hex, 0.5, 0.2)
  bag.quad([-1.6, 2.2, 0.95], [1.6, 2.2, 0.95], [1.6, 2.75, -0.85], [-1.6, 2.75, -0.85], by)
  bag.quad([-1.6, 1.95, 0.95], [1.6, 1.95, 0.95], [1.6, 2.2, 0.95], [-1.6, 2.2, 0.95], by)
  bag.blob([0, 1.95, 0], [0.15, 0.17, 0.15], bulb(4, '#ffcf94'), undefined, 0, 0)
  bag.glow(0, 0.8, 3.6, 0.9)
  bag.shade(-1.6, 1.6, -0.85, 0.95, 2.6)
  person(bag, 0.2, -1.1, r.pick(COATS))
  person(bag, -0.5, 1.4, r.pick(COATS), Math.PI)
}

const SAILS = ['#3f6b80', '#a6483e', '#d9a058', '#4f7a63', '#efe4e2', '#7a5f86']

/** Where a street stops short of anything: a ring of stone with a tree in it, and somewhere to sit, so that it ends on purpose. */
export function streetEnds(plan: Plan, here: (from: Rank) => boolean): { at: Spot; turn: number }[] {
  const built = plan.streets.filter(({ from }) => here(from))
  const lots = [...plan.blocks, plan.home, plan.office, plan.landmark, ...plan.old, ...plan.folk.map(({ lot }) => lot)]
  const corners = lots.map(({ at: [x, z], turn, wide, deep }): Spot[] => [[-wide / 2, 0], [wide / 2, 0], [wide / 2, -deep], [-wide / 2, -deep]].map(([u, v]) => [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)]))
  const lines = [...Object.values(plan.works).filter(({ line }) => line.length > 1).map(({ line }) => line), ...plan.piers.map(({ a, b }) => [a, b]), ...plan.bridges.map(({ a, b }) => [a, b])]
  return built.filter(({ kind }) => kind === 'street').flatMap((street) => [street.line, [...street.line].reverse()].flatMap((line) => {
    const [[x, z], [u, v]] = [line[0], line[1]]
    if (built.some((other) => other !== street && fromLine(other.line, x, z) < other.wide / 2 + 2.4)) return []
    if (corners.some((edge) => inside(edge, x, z) || fromLine([...edge, edge[0]], x, z) < 1.7) || lines.some((each) => fromLine(each, x, z) < 3)) return []
    if (!plan.shores.some(({ line: shore }) => inside(shore, x, z)) || plan.shores.some(({ line: shore }) => fromLine([...shore, shore[0]], x, z) < 1.7) || plan.stalls.some(([a, b]) => Math.hypot(a - x, b - z) < 3.4) || Math.hypot(plan.flag[0] - x, plan.flag[1] - z) < 4) return []
    return [{ at: [x, z] as const, turn: Math.atan2(u - x, v - z) }]
  }))
}

/** Streets with steps in them, lamps, trees, stalls, people and boats: whatever the town has grown to. */
export function drawStreets(bag: Bag, plan: Plan, town: Town, colour: string, style: Style, statue?: Shape) {
  // each thing has dice of its own, so that a street the town has grown changes nothing that was there
  const own = (what: string, i = 0) => dice(chance(town.look, what, i))
  const reached = RANKS.indexOf(town.rank)
  const here = (from: Rank) => RANKS.indexOf(from) <= reached
  const ground = (x: number, z: number) => plan.ground(x, z)

  for (const { line, wide, kind, from } of plan.streets) {
    if (kind !== 'steps' || !here(from)) continue
    const way = along(line)
    const tread = bag.least > 0.6 ? 1.4 : 0.42
    const n = Math.ceil(way.long / tread)
    for (let i = 0; i < n; i++) {
      const { x, z, turn } = way.point((i + 0.5) * (way.long / n))
      const [a, b] = [way.point((i * way.long) / n), way.point(((i + 1) * way.long) / n)]
      const y = Math.max(ground(a.x, a.z), ground(b.x, b.z)) + 0.05
      bag.at(x, y, z, turn, () => bag.box([-wide / 2, wide / 2], [-1.1, 0], [-way.long / n / 2, way.long / n / 2 + 0.02], STONE, 'b', ink(K.paving, '#b3a0a6')))
    }
  }
  const ends = streetEnds(plan, here)
  for (const { at: [x, z], turn } of ends) bag.at(x, ground(x, z), z, turn, () => {
    const r = own('end', Math.round(x * 100 + z))
    bag.lathe(0, 0, [[1.35, -0.4], [1.35, 0.42], [1.1, 0.42], [1.05, 0.3]], STONE, 12)
    bag.lathe(0, 0, [[1.08, 0.3], [0, 0.4]], ink(K.flowers, r.pick(BLOOMS), 2), 12)
    tree(bag, 0, 0.3, 0, style.trees.includes('blossom') ? 'blossom' : 'round', 4.2, r)
    bench(bag, 0, 1.9, 0)
  })
  for (const { a, b, from } of plan.bridges) if (here(from)) bridge(bag, a, b, { wide: 4, high: Math.max(0.6, (ground(...a) + ground(...b)) / 2), rise: 1.5, stone: style.stone })
  for (const { a, b, from } of plan.piers) if (here(from)) { jetty(bag, a, b, 1); bag.at(b[0], 1, b[1], 0, () => { lampPost(bag, 0.5, 0, -0.6, 2.6); barrel(bag, -0.5, -0.5) }) }
  for (const { at: [x, z], from } of plan.lamps) if (here(from)) bag.at(x, ground(x, z), z, 0, () => { lampPost(bag, 0, 0, 0); bag.glow(0, 0, 5, 1) })
  // in a metropolis the lamps along the front are joined by strings of small ones
  if (town.rank === 'metropolis') {
    const near = plan.lamps.map(({ at }) => at)
    near.forEach((a, i) => {
      const b = near[i + 1]
      const long = b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0
      if (long > 3 && long < 13) strung(bag, [a[0], ground(...a) + 3.5, a[1]], [b[0], ground(...b) + 3.5, b[1]], 'lamps')
    })
  }
  for (const [i, { at: [x, z], room }] of plan.trees.entries()) {
    const r = own('tree', i)
    const kind = r.chance(0.2) ? 'bush' : r.pick(style.trees)
    const size = Math.min({ bush: 1.7, round: 5.4, blossom: 4.8, poplar: 9, cypress: 8, pine: 8.4, umbrella: 6.4, fruit: 3.8 }[kind], (room * 1.15) / SPREAD[kind]) * r.between(0.82, 1.12)
    tree(bag, x, ground(x, z) - 0.06, z, kind, size, r)
  }
  if (reached > 0) for (const [i, [x, z]] of plan.stalls.entries()) if (i < 2 + reached * 2) bag.at(x, ground(x, z), z, own('stall turn', i).between(-0.3, 0.3), () => stall(bag, own('stall', i)))

  // people, on whatever is walked upon
  const r = own('people')
  const walks = plan.streets.filter(({ from, kind }) => here(from) && kind !== 'steps').map(({ line, wide }) => ({ way: along(line), wide }))
  const count = [6, 16, 28, 40][reached]
  for (let i = 0; i < count && walks.length; i++) {
    const { way, wide } = r.pick(walks)
    const { x, z, turn } = way.point(r() * way.long, (r.chance(0.5) ? 1 : -1) * r.between(wide * 0.2, wide * 0.45))
    if (ends.some(({ at }) => Math.hypot(at[0] - x, at[1] - z) < 2.4)) continue
    bag.at(x, ground(x, z) + 0.03, z, turn + (r.chance(0.5) ? 0 : Math.PI), () => { person(bag, 0, 0, r.pick(COATS)); if (r.chance(0.3)) person(bag, 0.62, 0.1, r.pick(COATS)) })
  }

  for (const [i, { kind, at: [x, z], turn, from }] of plan.boats.entries()) if (here(from)) bag.at(x, 0, z, turn, () => boat(bag, kind, SAILS[(i + town.look) % SAILS.length], i))

  // whose town it is: a flag, and their playing piece cut in stone
  const [x, z] = plan.flag
  bag.at(x, ground(x, z), z, 0, () => {
    bag.lathe(0, 0, [[1.5, 0], [1.5, 0.3], [1.1, 0.3], [1.1, 0.62], [0, 0.62]], STONE, 14)
    flagpole(bag, 0, 0.6, 0, 10 + reached, colour, 3.4)
    if (statue) bag.at(4.4, 0, 0, 0, () => carve(bag, statue))
    else bag.at(2.5, 0, 0.3, 0, () => {
      bag.box([-0.62, 0.62], [0, 0.95], [-0.62, 0.62], STONE)
      steps(bag, -0.8, 0.8, 0.62, 0.3, STONE, 2)
      bag.lathe(0, 0, [[0.55, 0.95], [0.5, 1.15], [0.26, 1.4], [0.2, 1.95], [0.36, 2.05], [0.2, 2.15]], PALE, 14)
      bag.blob([0, 2.42, 0], [0.34, 0.34, 0.34], PALE, undefined, 0, 1)
    })
    bag.glow(0.8, 0.8, 5, 0.8)
    bench(bag, -2.4, 0.4, 0.2)
    if (reached > 1) crates(bag, -3.8, 0, own('crates'), 3)
  })
}
/** The style a town is built in. */
export const townStyle = ({ character, look }: Town) => styleOf(character, look)
