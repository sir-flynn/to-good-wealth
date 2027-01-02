import type { Spot } from '../../kit/building/Faces'
import { column, entablature, soffit } from '../../kit/building/classical'
import { offset } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { Mass } from '../../plain/Mass'
import { rect } from '../curves'
import { BACK, COURT, CORNICE, DOOR, EAVES, FIRST, HALF, LEAD, PALE, PAVILION, ROOF, SECOND, SIDE, SLATE, SOOT, STATION, STONE, THIRD } from './measures'
import { ball, bracket, dome, dormer, drum, gable, garland, limb, lucarne, prism, rounded, SAND, shield, stack } from './parts'
import type { Site, StreetKit } from './rise'

/** Some rooms are empty this evening. */
const evening = chance(1902)
const asleep = () => evening() < 0.42

type Side = 'north' | 'east' | 'south' | 'west'
const SIDES: Record<Side, Wall> = {
  north: wall([-HALF, -HALF], [HALF, -HALF]), east: wall([HALF, -HALF], [HALF, HALF]), south: wall([HALF, HALF], [-HALF, HALF]), west: wall([-HALF, HALF], [-HALF, -HALF]),
}
const MIDDLE = SIDE / 2
/** Half the width of what stands forward in the middle of each side, and how far. */
const FORWARD: Record<Side, readonly [half: number, out: number]> = { north: [4.6, 0.7], east: [4.6, 0.25], south: [9, 0.3], west: [9, 0.3] }

const sash = { nx: 1, ny: 1, type: GLAZING.plate, recess: 0.34, sill: false } as const
/** So many windows about a spot, each as wide as the next. */
const wide = (s: number, n: number, w: number, apart: number) => Array.from({ length: n }, (_, i) => ({ s: s + (i - (n - 1) / 2) * apart, w }))

/** The windows of one bay, floor by floor. `street` leaves the ground floor to its shops and doors. */
function bay(k: StreetKit, W: Wall, s: number, out: number, { n = 2, ground = true, first = true, top = true, foot = 0 }: { n?: number; ground?: boolean; first?: boolean; top?: boolean; foot?: number }): Opening[] {
  const apart = n === 3 ? 1.62 : 1.78
  const tall = (y0: number, y1: number, floor: number): Opening => ({ s, w: n === 3 ? 3.1 : 2, y0, y1, floor, ...sash })
  const list: Opening[] = []
  if (ground) list.push(tall(0.95, 4.35, 0))
  if (first) list.push(tall(FIRST + 0.55, FIRST + 4.1, 1))
  const rounds = [...list]
  const flats = [
    ...wide(s, n, 1.16, apart).map((each): Opening => ({ ...each, y0: SECOND + 0.85, y1: SECOND + 3.25, floor: 2, ...sash })),
    ...wide(s, n, 1.06, apart).map((each): Opening => ({ ...each, y0: THIRD + 0.75, y1: THIRD + 2.75, floor: 3, ...sash })),
    ...(top ? wide(s, n, 1, apart).map((each): Opening => ({ ...each, y0: CORNICE + 1.15, y1: CORNICE + 3.15, floor: 4, ...sash })) : []),
  ]
  for (let floor = 1, y = -4.4; y > foot; floor++, y -= 4.1) flats.push(...wide(s, n, 1.2, apart).map((each): Opening => ({ ...each, y0: y + 0.7, y1: y + 3.1, floor: 5, ...sash })))
  for (const each of rounds) {
    rounded(k, W, each, out, STONE)
    // a post of stone between the lights, and a bar where the round head begins
    const mid = out - 0.2
    if (k.fine) k.block(SAND, W, each.s - each.w / 2, each.s + each.w / 2, each.y1 - each.w / 2 - 0.1, each.y1 - each.w / 2 + 0.08, mid - 0.1, mid, PALE)
  }
  for (const each of [...rounds, ...flats]) each.dark = asleep()
  for (const each of flats) k.frame(W, each, each.floor === 2 ? (n === 3 ? 'bow' : 'hood') : 'plain', out)
  return [...rounds, ...flats]
}

/** A bow with three lights on each floor, standing out from a wall between two heights, with a balustrade on top. */
function bow(k: StreetKit, W: Wall, s: number, half: number, deep: number, y0: number, y1: number, storeys: readonly (readonly [y0: number, y1: number])[], deeper: readonly (readonly [y0: number, y1: number])[] = [], corbel = false) {
  const floors = [...storeys, ...deeper]
  const parts = [[-1, 0], [-0.92, 0.42], [-0.44, 0.93], [-0.32, 1], [0.32, 1], [0.44, 0.93], [0.92, 0.42], [1, 0]] as const
  const line = parts.map(([a, d]) => W.spot(s + a * half, d * deep))
  for (let i = 0; i + 1 < line.length; i++) {
    const F = wall(line[i], line[i + 1])
    k.front(SAND, F, y0, y1, i % 2 ? floors.map(([a, b], floor): Opening => ({ s: F.length / 2, w: F.length - 0.3, y0: a, y1: b, floor, ...sash, nx: i === 3 ? 3 : 2, ny: 3, dark: asleep() })) : [], STONE)
  }
  for (const [a] of storeys.slice(1)) k.sweep(SAND, line, [[0, a - 0.75], [0.16, a - 0.68], [0.16, a - 0.5], [0, a - 0.42]], PALE, false)
  k.sweep(SAND, line, [[0, y1 - 0.5], [0.14, y1 - 0.4], [0.42, y1 - 0.1], [0.42, y1 + 0.05], [-0.1, y1 + 0.1]], PALE, false)
  k.cap('lead', line, y1 + 0.08, LEAD)
  k.parapet(line, y1 + 0.08, { style: 'turned', h: 0.95, colour: PALE, finish: SAND, piers: false })
  if (!corbel) return
  const under = (t: number) => parts.map(([a, d]) => W.spot(s + a * half * t, d * deep * t))
  const rings = [[0.35, y0 - 1.9], [0.72, y0 - 1.1], [0.8, y0 - 0.5], [1, y0]] as const
  for (let n = 1; n < rings.length; n++) {
    const [[t0, a], [t1, b]] = [rings[n - 1], rings[n]]
    const [low, high] = [under(t0), under(t1)]
    for (let i = 0; i + 1 < low.length; i++) k.quad(SAND, [low[i + 1][0], a, low[i + 1][1]], [low[i][0], a, low[i][1]], [high[i][0], b, high[i][1]], [high[i + 1][0], b, high[i + 1][1]], SOOT)
  }
}

/** Flat piers up a wall between its ledges, each with the shade that it throws. */
function piers(k: StreetKit, W: Wall, out: number, at: readonly number[]) {
  const floors = [[SECOND + 0.06, THIRD - 0.4], [THIRD + 0.06, CORNICE - 1.1], [CORNICE + 0.1, EAVES - 0.6]] as const
  for (const s of at) for (const [y0, y1] of floors) {
    k.block(SAND, W, s - 0.3, s + 0.3, y0, y1, out, out + 0.16, PALE, 'b')
    if (!k.fine) continue
    for (const d of [-0.4, 0.4]) k.face(SAND, W, s + d - 0.1, s + d + 0.1, y0, y1, out + 0.012, SOOT)
    k.block(SAND, W, s - 0.38, s + 0.38, y1 - 0.32, y1, out, out + 0.24, PALE, 't')
  }
}

/** The floors below the street on the sides where the ground falls away, down to the foot of the wall. */
const below = (foot: number) => [-3.7, -7.8, -11.9].filter((y) => y > foot).map((y) => [y, y + 2.4] as const)

/** One whole side: two pavilions, the walls between, and what stands forward in the middle. */
function side(k: StreetKit, which: Side) {
  const W = SIDES[which]
  const [half, out] = FORWARD[which]
  const street = which === 'north'
  const deep = which === 'south' ? STATION : which === 'west' ? -9 : -1
  const foot = (deep < -4 ? deep - 1.5 : deep - 2)
  const [from, to] = [PAVILION, MIDDLE - half]
  const shops = which === 'east'
  const draw = (s0: number, s1: number, d: number, bays: readonly (readonly [s: number, n: number])[], { more = [], ...kept }: { first?: boolean; ground?: boolean; more?: Opening[] } = {}) => {
    const openings = bays.flatMap(([s, n]) => bay(k, W, s, d, { n, foot: deep, ground: !shops, ...kept })).concat(more)
    k.front(SAND, W, foot, EAVES, openings, STONE, d, s0, s1)
    piers(k, W, d, [s0 + 0.42, s1 - 0.42, ...bays.slice(1).map(([s], i) => (s + bays[i][0]) / 2).filter((s) => Math.abs(s - MIDDLE) > 3)])
  }
  for (const [a, b] of [[0, PAVILION], [SIDE - PAVILION, SIDE]] as const) { // the pavilions, each with its bow
    const s = (a + b) / 2
    draw(a, b, 0, [[s, 3]], { first: false, ground: false })
    bow(k, W, s, 3.7, 1.5, which === 'north' || shops ? -1 : deep, SECOND - 0.1, [...(shops ? [[0.9, 4.4]] as const : [[0.95, 4.3]] as const), [FIRST + 0.7, FIRST + 3.9]], below(which === 'north' || shops ? 0 : deep))
  }
  for (const mirror of [false, true]) {
    const at = (s: number) => (mirror ? SIDE - s : s)
    const n = to - from > 10 ? 3 : 2
    const bays = Array.from({ length: n }, (_, i) => [at(from + (i + 0.5) * (to - from) / n), 2] as const)
    const [a, b] = mirror ? [at(to), at(from)] : [from, to]
    draw(a, b, -BACK, bays)
    // the shallow sides of what stands forward
    for (const [s, d] of [[from, 0], [to, out]] as const) {
      const edge = at(s)
      const [inner, outer] = [W.spot(edge, -BACK), W.spot(edge, d)]
      const F = (s === from) !== mirror ? wall(outer, inner) : wall(inner, outer)
      k.face(SAND, F, 0, F.length, foot, EAVES, 0, SOOT)
    }
    // the balcony along the first floor, and under its edge a shadow
    const line = [W.spot(a, 0.35), W.spot(b, 0.35)]
    k.sweep(SAND, line, [[-1.1, FIRST - 0.32], [0, FIRST - 0.25], [0.08, FIRST], [0, FIRST + 0.04]], PALE, false)
    k.parapet(line, FIRST + 0.04, { style: 'turned', h: 0.92, colour: PALE, finish: SAND, piers: true })
    k.quad('lead', [W.spot(b, 0.35)[0], FIRST + 0.02, W.spot(b, 0.35)[1]], [W.spot(a, 0.35)[0], FIRST + 0.02, W.spot(a, 0.35)[1]], [W.spot(a, -BACK)[0], FIRST + 0.02, W.spot(a, -BACK)[1]], [W.spot(b, -BACK)[0], FIRST + 0.02, W.spot(b, -BACK)[1]], LEAD)
  }
  const [a, b] = [MIDDLE - half, MIDDLE + half]
  if (street) portal(k, W, out, a, b)
  else if (shops) draw(a, b, out, [[MIDDLE - 2.3, 2], [MIDDLE + 2.3, 2]])
  else {
    const below = bay(k, W, MIDDLE, out, { n: 3, ground: false, first: false, top: false, foot: deep }).filter(({ y1 }) => y1 < 0)
    draw(a, b, out, [[MIDDLE - 6, 2], [MIDDLE + 6, 2]], { more: below })
    const oriel = [[FIRST + 0.7, FIRST + 3.9], [SECOND + 0.8, SECOND + 3.3], [THIRD + 0.7, THIRD + 2.9]] as const
    const over = wide(MIDDLE, 3, 1.15, 1.72).map((each): Opening => ({ ...each, y0: CORNICE + 0.75, y1: CORNICE + 3.5, floor: 4, ...sash }))
    for (const each of over) k.pane(W, each.s - each.w / 2, each.s + each.w / 2, each.y0, each.y1, out + 0.03, { ...sash, floor: 4, dark: asleep() })
    for (const each of over) k.frame(W, each, 'plain', out)
    k.block(SAND, W, MIDDLE - 2.9, MIDDLE + 2.9, CORNICE + 3.7, CORNICE + 3.95, out, out + 0.3, PALE)
    bow(k, { ...W, spot: (s, d = 0) => W.spot(s, d + out) }, MIDDLE, 2.6, 1.3, FIRST - 0.1, CORNICE - 0.4, oriel, [], true)
  }
  if (shops) shopfronts(k, W)
}

/** The door on Princes Street: paired columns, a round arch with its fanlight, and bowed windows between fluted columns over it. */
function portal(k: StreetKit, W: Wall, out: number, a: number, b: number) {
  const door: Opening = { s: MIDDLE, w: 2.7, y0: 0.15, y1: 4.5, floor: 0, ...sash, recess: 0.9 }
  const floors: Opening[] = [
    { s: MIDDLE, w: 3.4, y0: FIRST + 0.6, y1: FIRST + 4, floor: 1, ...sash, nx: 4, ny: 3 },
    ...wide(MIDDLE, 3, 1.3, 1.75).map((each): Opening => ({ ...each, y0: SECOND + 0.8, y1: SECOND + 3.3, floor: 2, ...sash })),
    ...wide(MIDDLE, 3, 1.16, 1.75).map((each): Opening => ({ ...each, y0: THIRD + 0.75, y1: THIRD + 2.8, floor: 3, ...sash })),
    ...wide(MIDDLE, 3, 1.1, 1.75).map((each): Opening => ({ ...each, y0: CORNICE + 1.1, y1: CORNICE + 3.3, floor: 4, ...sash })),
  ]
  k.front(SAND, W, -2, EAVES, [door, ...floors], STONE, out, a, b)
  rounded(k, W, door, out, STONE, true)
  const D = out - 0.85
  for (const s of [-0.66, 0.66]) k.block('gloss', W, MIDDLE + s - 0.62, MIDDLE + s + 0.62, 0.15, 3.1, D, D + 0.07, DOOR)
  for (const s of [-0.66, 0.66]) k.face('shine', W, MIDDLE + s - 0.4, MIDDLE + s + 0.4, 1.3, 2.8, D + 0.09, '#e0a45c')
  k.face('shine', W, MIDDLE - 1.3, MIDDLE + 1.3, 3.2, 4.45, D + 0.02, '#ffc98a')
  for (const row of [0, 1]) for (const s of [-3.9, -3.05, 3.05, 3.9]) {
    const y = row ? FIRST + 0.35 : 0
    const spot = W.spot(MIDDLE + s, out + 0.62)
    k.block(SAND, W, MIDDLE + s - 0.44, MIDDLE + s + 0.44, y, y + (row ? 0.3 : 0.7), out, out + 1.06, PALE)
    column(k, SAND, spot, y + (row ? 0.3 : 0.7), y + 4.5, row ? 0.27 : 0.31, PALE, k.fine ? 12 : 6)
    k.block(SAND, W, MIDDLE + s - 0.4, MIDDLE + s + 0.4, y + 4.4, y + 4.66, out, out + 1.02, PALE)
  }
  for (const y of [4.62, FIRST + 4.98]) {
    const line: Spot[] = [W.spot(a, out), W.spot(a, out + 1.1), W.spot(b, out + 1.1), W.spot(b, out)]
    entablature(k, line, y, y > 6 ? 0.5 : 0.62, { colour: PALE, finish: SAND, blocks: 0 })
    k.cap('lead', line, y + (y > 6 ? 0.5 : 0.62), LEAD)
    soffit(k, SAND, line, y + 0.02, SOOT)
  }
  k.parapet([W.spot(a, out + 1.1), W.spot(b, out + 1.1)], SECOND + 0.15, { style: 'turned', h: 0.9, colour: PALE, finish: SAND })
}

/** Shops on the bridge, each a wide pane between dark posts with a lit floor above, and doors under gables in the middle and at both ends. */
function shopfronts(k: StreetKit, W: Wall) {
  const [from, to] = [PAVILION + 0.4, SIDE - PAVILION - 0.4]
  const n = 8
  for (let i = 0; i < n; i++) {
    const [s, w] = [from + (i + 0.5) * (to - from) / n, (to - from) / n - 0.8]
    const middle = Math.abs(s - MIDDLE) < 4.6
    const out = (middle ? FORWARD.east[1] : -BACK) + 0.03
    k.block('gloss', W, s - w / 2 - 0.16, s + w / 2 + 0.16, 0, 4.4, out - 0.05, out + 0.08, '#20262a')
    k.face('display', W, s - w / 2, s + w / 2, 0.7, 2.95, out + 0.1, '#f0cf9c')
    k.face('shine', W, s - w / 2, s + w / 2, 3.15, 4.2, out + 0.1, '#c98f58')
  }
}

/** The outline all ledges follow, clockwise from the north-west corner. */
const OUTLINE: Spot[] = (['north', 'east', 'south', 'west'] as const).flatMap((which) => {
  const [W, [half, out]] = [SIDES[which], FORWARD[which]]
  return [[0, 0], [PAVILION, 0], [PAVILION, -BACK], [MIDDLE - half, -BACK], [MIDDLE - half, out], [MIDDLE + half, out], [MIDDLE + half, -BACK], [SIDE - PAVILION, -BACK], [SIDE - PAVILION, 0]].map(([s, d]) => W.spot(s, d))
})

function ledges(k: StreetKit) {
  const band = (y: number, out: number, high: number) => k.sweep(SAND, OUTLINE, k.fine ? [[0, y - high], [out * 0.7, y - high * 0.45], [out, y - high * 0.3], [out, y], [0, y + 0.06]] : [[0, y - high], [out, y - high * 0.3], [0, y + 0.02]], PALE)
  for (const y of [SECOND, THIRD]) band(y, 0.3, 0.4)
  k.sweep(SAND, OUTLINE, [[0, CORNICE - 1.1], [0.1, CORNICE - 1], [0.1, CORNICE - 0.62]], STONE)
  k.sweep(SAND, OUTLINE, [[0.1, CORNICE - 0.62], [1.02, CORNICE - 0.5]], '#4a4237') // its underside, always in the shade
  k.sweep(SAND, OUTLINE, [[1.02, CORNICE - 0.5], [1.02, CORNICE - 0.22], [1.2, CORNICE - 0.02], [0, CORNICE + 0.08]], PALE)
  band(EAVES, 0.55, 0.6)
  if (!k.fine) return
  // the blocks that carry the great cornice
  OUTLINE.forEach((a, i) => {
    const W = wall(a, OUTLINE[(i + 1) % OUTLINE.length])
    const n = Math.floor(W.length / 1.15)
    for (let j = 0; j < n; j++) {
      const s = (j + 0.5) * W.length / n
      k.block(SAND, W, s - 0.15, s + 0.15, CORNICE - 0.96, CORNICE - 0.55, 0.05, 0.82, PALE, 't')
    }
  })
}

/** Brackets under the balconies, and on High and Ultra the carver's work: shields in the great gables and over the bows, and garlands between the windows of the pavilions. */
function carving({ k, many }: Site) {
  if (!k.fine) return
  const [brackets, shields, garlands]: Stand[][] = [[], [], []]
  const put = (list: Stand[], W: Wall, s: number, y: number, out: number, size?: Stand['size']) => {
    const [u, v] = W.spot(s, out)
    list.push({ at: [u, y, v], turn: Math.atan2(W.facing[0], W.facing[1]), ...(size && { size }) })
  }
  for (const which of ['north', 'east', 'south', 'west'] as const) {
    const [W, [half, out]] = [SIDES[which], FORWARD[which]]
    const long = MIDDLE - half - PAVILION
    const n = Math.round(long / 1.5)
    for (let i = 0; i < n; i++) for (const mirror of [false, true]) {
      const s = PAVILION + (i + 0.5) * long / n
      put(brackets, W, mirror ? SIDE - s : s, FIRST - 0.3, -BACK)
    }
    if (which !== 'north') put(shields, W, MIDDLE, EAVES + 2.5, out + 0.02, which === 'east' ? 1.25 : 1.7)
    for (const s of [PAVILION / 2, SIDE - PAVILION / 2]) {
      put(garlands, W, s, CORNICE - 1.02 + 0.05, 0.02, [1, 0.55, 1])
      put(shields, W, s, SECOND + 4.1 - 0.05, 0.02, [0.62, 0.36, 0.7])
      put(garlands, W, s, EAVES - 0.62, 0.02, [1.15, 0.7, 1])
    }
  }
  many('bracket', (f) => bracket(f, k.rich), brackets)
  if (!k.rich) return
  many('shield', shield, shields)
  many('garland', garland, garlands, { casts: false })
}

/** Slates at 65 degrees between the pavilions, gables, domes, turrets, dormers, chimneys, and the court within. */
function roof({ k, many, detail }: Site) {
  const fine = detail.mouldings
  const edge = rect(-HALF + BACK + 0.2, -HALF + BACK + 0.2, HALF - BACK - 0.2, HALF - BACK - 0.2)
  const flat = offset(edge, -4.3)
  const [u0, v0, u1, v1] = COURT
  const court = rect(u0, v0, u1, v1)
  edge.forEach(([u, v], i) => {
    const j = (i + 1) % 4
    k.quad('slate', [edge[j][0], EAVES, edge[j][1]], [u, EAVES, v], [flat[i][0], ROOF, flat[i][1]], [flat[j][0], ROOF, flat[j][1]], SLATE)
  })
  // rolls of lead down the corners, and a cresting of iron along the top
  edge.forEach(([u, v], i) => limb(k, 'lead', [u, EAVES, v], [flat[i][0], ROOF, flat[i][1]], 0.16, 0.16, LEAD, fine ? 6 : 4))
  if (k.rich) flat.forEach((a, i) => {
    const W = wall(a, flat[(i + 1) % 4])
    for (let s = 0.5; s < W.length; s += 0.62) {
      const at = (d: number, y: number): readonly [number, number, number] => W.at(s + d, ROOF + 0.3 + y, 0.02)
      for (const way of [1, -1]) k.quad('iron', at(way * 0.04, 0), at(-way * 0.04, 0), at(-way * 0.02, 0.5), at(way * 0.02, 0.5), '#2b2e33')
      k.quad('iron', at(0.12, 0.3), at(0, 0.18), at(-0.12, 0.3), at(0, 0.62), '#2b2e33')
    }
    k.block('iron', W, 0, W.length, ROOF + 0.4, ROOF + 0.44, 0, 0.04, '#2b2e33')
  })
  k.sweep('lead', flat, [[0.05, ROOF - 0.2], [0.25, ROOF], [0.1, ROOF + 0.3], [-0.3, ROOF + 0.3]], LEAD)
  const top = new Mass()
  top.cap(flat, ROOF + 0.05, '#5d6166', [court.toReversed()])
  const walls = new Mass(true)
  court.toReversed().forEach((a, i, all) => {
    const b = all[(i + 1) % 4]
    walls.wall(a, b, -2, 0, ROOF + 0.05, '#9d907a', [Math.hypot(b[0] - a[0], b[1] - a[1]) / 5, 4.1, 7, 3 + i])
  })
  const [gables, lucarnes, drums, domes, low, high, lit, stacks]: Stand[][] = [[], [], [], [], [], [], [], []]
  for (const which of ['north', 'east', 'south', 'west'] as const) {
    const W = SIDES[which]
    const turn = Math.atan2(W.facing[0], W.facing[1])
    const put = (list: Stand[], s: number, y: number, out: number, size?: Stand['size']) => {
      const [u, v] = W.spot(s, out)
      list.push({ at: [u, y, v], turn, ...(size && { size }) })
    }
    const [half, out] = FORWARD[which]
    const long = which === 'north' || which === 'east'
    const free = long ? [PAVILION + 2.15, PAVILION + 10.75] : [PAVILION + 1.9, PAVILION + 6.6]
    for (const mirror of [1, -1]) {
      const at = (s: number) => MIDDLE + mirror * (MIDDLE - s)
      if (long) put(gables, at(PAVILION + 6.45), EAVES, -BACK + 0.1)
      free.forEach((s, i) => {
        put((i + (mirror > 0 ? 1 : 0)) % 2 ? lit : low, at(s), EAVES + 1, -BACK - 0.55)
        put(high, at(s), EAVES + 4.3, -BACK - 2.1, 0.82)
      })
      put(lucarnes, at(PAVILION / 2), EAVES, 0.05)
      put(drums, at(0.5), EAVES - 0.4, -0.5)
      put(drums, at(PAVILION - 0.6), EAVES - 0.4, -0.4, [0.8, 0.95, 0.8])
      put(stacks, at(PAVILION + 0.4), ROOF - 2.4, -6.2)
    }
    if (long && which !== 'north') put(gables, MIDDLE, EAVES, out - 0.1, [1.35, 1.3, 1])
    if (!long) { // a broad gable between two round turrets
      put(gables, MIDDLE, EAVES, out - 0.1, [1.75, 1.5, 1])
      for (const way of [-1, 1]) put(gables, MIDDLE + way * 6, EAVES, out - 0.1, [0.72, 0.8, 1])
      for (const way of [-1, 1]) {
        const spot = W.spot(MIDDLE + way * half, out)
        const sides = fine ? 12 : 8
        k.lathe(SAND, ...spot, [[1.3, (which === 'west' ? -9 : STATION) - 1], [1.3, EAVES + 2.6], [1.55, EAVES + 2.8], [1.55, EAVES + 3.1], [1.35, EAVES + 3.15]], STONE, sides)
        for (const y of [FIRST, SECOND, THIRD, CORNICE, EAVES]) k.lathe(SAND, ...spot, [[1.3, y - 0.35], [1.52, y - 0.1], [1.3, y + 0.05]], PALE, sides)
        k.lathe('lead', ...spot, [[1.5, EAVES + 3.1], [1.3, EAVES + 4.1], [0.8, EAVES + 5.3], [0.3, EAVES + 6.3], [0.1, EAVES + 7.4]], LEAD, sides)
        ball(k, [spot[0], EAVES + 7.3, spot[1]], 0.2, fine)
      }
      put(stacks, MIDDLE - 4.5, ROOF - 2.4, -6.4)
      put(stacks, MIDDLE + 4.5, ROOF - 2.4, -6.4)
    }
    if (which === 'south') prism(k, 'slate', W.spot(MIDDLE, -6.5), 4, [[5, ROOF - 3], [4.6, ROOF], [0.001, ROOF + 4.4]], SLATE)
  }
  const deep = HALF - PAVILION / 2
  for (const u of [-deep, deep]) for (const v of [-deep, deep]) {
    k.box(SAND, [u - PAVILION / 2 + 0.2, EAVES - 0.5, v - PAVILION / 2 + 0.2], [u + PAVILION / 2 - 0.2, EAVES + 1.8, v + PAVILION / 2 - 0.2], STONE)
    domes.push({ at: [u, EAVES + 2.2, v] })
  }
  many('gable', (f) => gable(f, fine), gables)
  many('lucarne', (f) => lucarne(f, fine), lucarnes)
  many('drum', (f) => drum(f, fine), drums)
  many('dome', (f) => dome(f, fine), domes)
  many('dormer', (f) => dormer(f, false), [...low, ...high])
  many('lit dormer', (f) => dormer(f, true), lit)
  many('stack', (f) => stack(f, fine), stacks)
  return { walls, top }
}

export function hotel(site: Site) {
  const { k, mass } = site
  k.group = 'own hotel'
  for (const which of ['north', 'east', 'south', 'west'] as const) side(k, which)
  k.group = 'own ledges'
  ledges(k)
  carving(site)
  k.group = 'own roof'
  const { walls, top } = roof(site)
  mass('court', walls, 'fronts')
  mass('flat roof', top, 'lead')
}
