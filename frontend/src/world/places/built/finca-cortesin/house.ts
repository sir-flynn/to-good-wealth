import type { Spot } from '../../kit/building/Faces'
import { column, soffit } from '../../kit/building/classical'
import type { Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall, wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import type { Work } from '../kind'
import { ARCH, BLACK, COURT, EAST, EAVES, FIRST, NARROW, NORTH, PAVING, PITCH, SECOND, SECOND_HOUSE, SET_BACK, SHADE, SOUTH, TERRACE, TOWER, WEST, WHITE } from './measures'
import { arches, awning, balcony, chimney, eaves, french, grille, hipped, leanTo, LIME, pierced, type Plot, shutters, small, stain } from './parts'

const FOOT = -1.5

interface Front {
  /** Middles of the windows on each floor, along the wall. */
  tall?: readonly number[]
  top?: readonly number[]
  ground?: readonly Opening[]
  /** Which of those at the top have an awning, by their number. */
  awnings?: readonly number[]
  /** Which of the tall ones have shutters, and which at the top. */
  shut?: readonly number[]
  shutTop?: readonly number[]
  grilles?: boolean
  foot?: number
  from?: number
  colour?: string
}

/** How shutters were left, each pair in degrees from the wall. */
const LEFT: readonly (readonly [number, number])[] = [[5, 62], [78, 5], [5, 5], [48, 96], [112, 70]]

/** One front of three storeys, most of it plain wall. */
function front(k: Kit, W: Wall, { tall = [], top = [], ground = [], awnings = [], shut = [], shutTop = [], grilles = false, foot = FOOT, from = foot, colour = WHITE }: Front) {
  const first = tall.map((s) => french(s, FIRST))
  const second = top.map((s) => small(s, SECOND + 0.5))
  pierced(k, W, from, EAVES, [...ground, ...first, ...second], colour)
  // where a row of windows begins and ends, pieces of wall of different lengths meet, and light would show through the joints
  for (const row of [ground, first, second]) if (row.length) for (const y of [Math.min(...row.map(({ y0 }) => y0)) - 0.07, Math.max(...row.map(({ y1 }) => y1))]) k.face(LIME, W, 0, W.length, y, y + 0.07, -0.02, colour)
  first.forEach((each, i) => {
    balcony(k, W, each.s, 1.05, FIRST)
    if (shut.includes(i)) shutters(k, W, each, LEFT[(i * 2 + Math.round(each.s)) % LEFT.length])
    stain(k, W, each.s, 1, FIRST - 0.16, 1)
  })
  second.forEach((each, i) => {
    if (awnings.includes(i)) awning(k, W, each.s, 1.5, each.y1 + 0.16)
    else if (shutTop.includes(i)) shutters(k, W, each, LEFT[(i + Math.round(each.s * 3)) % LEFT.length])
    stain(k, W, each.s, 0.66, each.y0 - 0.16, 1.1)
  })
  if (grilles && k.fine) for (const each of ground) if (each.y0 > 0.6) grille(k, W, each)
}

const low = (s: number): Opening => ({ s, w: 1.2, y0: 1, y1: 2.9, nx: 2, ny: 3, type: GLAZING.door, recess: 0.36, floor: 0 })
const door = (s: number): Opening => ({ s, w: 1.7, y0: TERRACE + 0.05, y1: 2.85, nx: 4, ny: 4, type: GLAZING.greenFrame, recess: 0.38, sill: false, floor: 0 })

/** The front that the morning falls on: two ends, and between them seven arches before a shaded walk, with the lit salon behind the middle three. */
function eastFront(k: Kit) {
  const { u, from, to } = SET_BACK
  const north = wall([EAST, NORTH], [EAST, from])
  const at = (v: number) => v - NORTH
  front(k, north, { tall: [-23.4, -18.9, -14.4].map(at), top: [-23.4, -18.9, -14.4].map(at), awnings: [0, 2], shut: [0, 1, 2], shutTop: [1], ground: [low(at(-23.4)), low(at(-14.4))], grilles: true })
  const south = wall([EAST, to], [EAST, SOUTH])
  front(k, south, { tall: [2.7, 7.2], top: [2.7, 7.2], awnings: [0], ground: [low(4.95)], grilles: true, shut: [0, 1], shutTop: [1] })
  front(k, wall([EAST, from], [u, from]), {})
  front(k, wall([u, to], [EAST, to]), {})

  const middle = wall([u, from], [u, to])
  const bays = Array.from({ length: 7 }, (_, i) => ARCH.middle + (i - 3) * ARCH.step - from)
  arches(k, middle, { at: bays, wide: ARCH.wide, foot: TERRACE, spring: ARCH.high - ARCH.wide / 2, y0: FOOT, y1: FIRST, deep: ARCH.deep, soft: k.fine ? 0.07 : 0 })
  const tall = [0, 2, 3, 4, 6].map((i) => bays[i])
  front(k, middle, { from: FIRST, tall, top: tall, awnings: [1, 3], shut: [0, 1, 2, 3, 4], shutTop: [0, 2, 4] })
  k.block(LIME, middle, 0, middle.length, FIRST - 0.26, FIRST + 0.03, 0, 0.12, WHITE)

  // behind the arches: a cool walk, its floor and its ceiling, and doors to the rooms
  const DEEP = 4.2
  const back = wall([u - DEEP, from], [u - DEEP, to])
  pierced(k, back, TERRACE, FIRST, bays.map((s, i) => ({ ...door(s), w: i > 1 && i < 5 ? 2.5 : 1.7, y1: 3.1, floor: 1 })), '#d9cfbd')
  k.face(LIME, wall([u - ARCH.deep, from], [u - DEEP, from]), 0, DEEP - ARCH.deep, TERRACE, FIRST, 0, SHADE)
  k.face(LIME, wall([u - DEEP, to], [u - ARCH.deep, to]), 0, DEEP - ARCH.deep, TERRACE, FIRST, 0, SHADE)
  soffit(k, 'boards', rect(u - DEEP, from, u - ARCH.deep, to), FIRST - 0.35, '#8a7456')
  k.cap('slabs', rect(u - DEEP - 0.4, from, u + 0.02, to), TERRACE + 0.03, PAVING)
}

/** Three open bays with square white posts under the eaves. */
function loggia(k: Kit, W: Wall, s0: number, s1: number, bays: number) {
  const [floor, deep] = [SECOND, 2.4]
  pierced(k, W, floor, EAVES, [], WHITE, 0, 0, s0)
  pierced(k, W, floor, EAVES, [], WHITE, 0, s1, W.length)
  const step = (s1 - s0) / bays
  pierced(k, W, floor, EAVES, Array.from({ length: bays }, (_, i) => french(s0 + (i + 0.5) * step, floor + 0.05, { floor: 2, y1: floor + 2.2 })), SHADE, -deep, s0, s1)
  k.block(LIME, W, s0, s1, EAVES - 0.5, EAVES, -0.35, 0, WHITE)
  for (let i = 0; i <= bays; i++) k.block(LIME, W, s0 + i * step - 0.17, s0 + i * step + 0.17, floor, EAVES - 0.5, -0.34, 0, WHITE)
  const spot = (s: number, out: number): Spot => W.spot(s, out)
  k.cap('paving', [spot(s0, -deep), spot(s1, -deep), spot(s1, 0), spot(s0, 0)], floor + 0.02, PAVING)
  soffit(k, LIME, [spot(s0, -deep), spot(s1, -deep), spot(s1, 0), spot(s0, 0)], EAVES - 0.5, '#a9a7a8')
  for (const [s, way] of [[s0, 1], [s1, -1]]) k.quad(LIME, ...(way > 0 ? [W.at(s, floor, -deep), W.at(s, floor, 0), W.at(s, EAVES, 0), W.at(s, EAVES, -deep)] as const : [W.at(s, floor, 0), W.at(s, floor, -deep), W.at(s, EAVES, -deep), W.at(s, EAVES, 0)] as const), SHADE)
  for (let i = 0; i < bays; i++) k.quad('railing', W.at(s0 + (i + 1) * step - 0.17, floor, -0.17), W.at(s0 + i * step + 0.17, floor, -0.17), W.at(s0 + i * step + 0.17, floor + 1, -0.17), W.at(s0 + (i + 1) * step - 0.17, floor + 1, -0.17), BLACK, [[step, 0], [0.34, 0], [0.34, 1], [step, 1]])
}

function otherFronts(k: Kit) {
  // the south front steps down to the gardens
  const south = wall([EAST, SOUTH], [-17, SOUTH])
  const s = (u: number) => EAST - u
  const tall = [36.6, 32.1, 20.4, 15.9, 11.4, -0.3, -4.8, -12].map(s)
  const first = tall.map((each) => french(each, FIRST))
  pierced(k, south, FOOT - 1.5, SECOND, [...[36.6, 32.1, 11.4, -0.3, -12].map((u) => low(s(u))), ...[18, 4.5, -5].map((u) => door(s(u))), ...first], WHITE)
  first.forEach((each, i) => {
    balcony(k, south, each.s, 1.05, FIRST)
    if (i % 2) shutters(k, south, each, LEFT[i % LEFT.length])
    stain(k, south, each.s, 1, FIRST - 0.16, 1)
  })
  const top = [36.6, 32.1, -4.8, -12].map((u) => small(s(u), SECOND + 0.5))
  const [a, b] = [s(24.5), s(3)]
  pierced(k, south, SECOND, EAVES, top.filter((each) => each.s < a), WHITE, 0, 0, a)
  pierced(k, south, SECOND, EAVES, top.filter((each) => each.s > b), WHITE, 0, b, south.length)
  const middle = wall(south.spot(a), south.spot(b))
  loggia(k, middle, 0, middle.length, 6)
  for (const each of top.filter((_, i) => i % 2 === 0)) awning(k, south, each.s, 1.5, each.y1 + 0.16)

  const north = wall([WEST, NORTH], [EAST, NORTH])
  const n = [4, 9, 14.5, 22, 29, 36, 43.5, 48.5, 54]
  front(k, north, { tall: n.filter((_, i) => i % 2 === 0), top: n, awnings: [1, 4, 7], ground: n.map((each, i) => (i === 4 ? door(each) : low(each))), grilles: true })
  front(k, wall([WEST, SOUTH], [WEST, NORTH]), { tall: [30, 36, 47], top: [30, 36, 41.5, 47], ground: [low(33), low(44)] })
}

/** The great court: a walk behind round arches on slim stone columns, and the walls of the house over it. */
function greatCourt({ k, detail }: Work) {
  k.group = 'own court'
  const { u: [u0, u1], v: [v0, v1], walk } = COURT
  const [SPRING, CROWN] = [2.55, 4.55]
  const ring = rect(u0, v0, u1, v1)
  const inner = rect(u0 + walk, v0 + walk, u1 - walk, v1 - walk)
  for (let i = 0; i < 4; i++) {
    // the outside of these walls is the court, so they run the other way round
    const W = wall(ring[(i + 1) % 4], ring[i])
    const n = i % 2 ? 4 : 3
    const bays = Array.from({ length: n }, (_, j) => (j + 0.5) * (W.length - 4) / n + 2)
    pierced(k, W, TERRACE, EAVES, [...bays.map((s, j): Opening => (j === 1 ? door(s) : { ...door(s), w: 1.3 })), ...bays.map((s) => french(s, FIRST + 1.3, { y1: FIRST + 3.3 })), ...bays.filter((_, j) => j % 2 === 0).map((s) => small(s, SECOND + 1.05, { w: 0.9, y1: SECOND + 2.1, ny: 2 }))], WHITE)
    leanTo(k, W, 0, W.length, CROWN + walk * PITCH + 0.1, walk + 0.35, { mitre: walk + 0.35 })
    const A = wall(inner[(i + 1) % 4], inner[i])
    const step = (A.length - 0.3) / 5
    const at = Array.from({ length: 5 }, (_, j) => 0.15 + (j + 0.5) * step)
    arches(k, A, { at, wide: Math.min(step - 0.34, 2.9), foot: SPRING, spring: SPRING, y1: CROWN + 0.15, deep: 0.34, open: true })
    { // a square pier at the corner, and slim columns between
      const [u, v] = A.spot(0, 0)
      const [x, z] = [u + Math.sign(u) * 0.17, v + Math.sign(v) * 0.17]
      k.box(LIME, [x - 0.26, TERRACE, z - 0.26], [x + 0.26, CROWN + 0.15, z + 0.26], WHITE)
      k.box('stucco', [x - 0.33, SPRING - 0.18, z - 0.33], [x + 0.33, SPRING, z + 0.33], '#d5c8ae', '')
    }
    for (let j = 1; j < 5; j++) {
      const [u, v] = A.spot(0.15 + j * step, -0.17)
      if (k.fine) column(k, 'stucco', [u, v], TERRACE + 0.04, SPRING - 0.2, 0.13, '#d2c5ab', 12)
      else k.lathe('stucco', u, v, [[0.2, TERRACE], [0.14, 0.2], [0.12, SPRING - 0.2]], '#d2c5ab', 6)
      k.box('stucco', [u - 0.22, SPRING - 0.2, v - 0.22], [u + 0.22, SPRING, v + 0.22], '#d5c8ae', '')
    }
  }
  // without shadows the low sun would glare on stone, so small screens get a floor with no shine
  k.cap(detail.shadows ? 'slabs' : 'sand', rect(u0 - 0.4, v0 - 0.4, u1 + 0.4, v1 + 0.4), TERRACE + 0.02, detail.shadows ? '#d3b68c' : '#a8957a')
}

function narrowCourt({ k }: Work) {
  k.group = 'own court'
  const { u: [u0, u1], v: [v0, v1] } = NARROW
  const ring = rect(u0, v0, u1, v1)
  for (let i = 0; i < 4; i++) {
    const W = wall(ring[(i + 1) % 4], ring[i])
    const bays = i % 2 ? [3, 7.7, 12.3, 17] : []
    pierced(k, W, TERRACE, EAVES, [...bays.map((s, j) => (j % 2 ? door(s) : { ...door(s), w: 1.2 })), ...bays.map((s) => french(s, FIRST))], WHITE)
    for (const s of bays) k.quad('railing', W.at(s + 0.7, FIRST, 0.1), W.at(s - 0.7, FIRST, 0.1), W.at(s - 0.7, FIRST + 1, 0.1), W.at(s + 0.7, FIRST + 1, 0.1), BLACK, [[1.4, 0], [0, 0], [0, 1], [1.4, 1]])
  }
  k.cap('slabs', ring, TERRACE + 0.02, '#c7b08f')
}

/** The lookout of the board: an open arched room under its own small roof, over the range between the two courts. */
function tower(k: Kit) {
  const { at: [u, v], half, floor, eaves: top } = TOWER
  const ring = rect(u - half, v - half, u + half, v + half)
  ring.forEach((a, i) => {
    const W = wall(a, ring[(i + 1) % 4])
    pierced(k, W, EAVES - 1, floor - 0.3, [small(half, floor - 2.6, { w: 0.8, y1: floor - 1.4, ny: 2, dark: true })], WHITE)
    arches(k, W, { at: [1.72, 4.28], wide: 1.9, foot: floor + 0.95, spring: floor + 2.05, y0: floor - 0.3, y1: top, deep: 0.4 })
    k.block(LIME, W, -0.14, W.length + 0.14, floor - 0.3, floor - 0.06, 0, 0.14, WHITE)
  })
  k.cap('paving', ring, floor, PAVING)
  soffit(k, 'boards', rect(u - half + 0.4, v - half + 0.4, u + half - 0.4, v + half - 0.4), top - 0.1, '#8a7456')
  eaves(k, ring, top)
  const peak = hipped(k, [u - half, v - half, u + half, v + half], top, { pitch: 0.42 })
  k.lathe('ashlar', u, v, [[0.2, peak - 0.1], [0.24, peak + 0.15], [0.1, peak + 0.3], [0.19, peak + 0.5], [0, peak + 0.72]], '#cdb894', 8)
  k.lathe('iron', u, v, [[0.025, peak + 0.6], [0.02, peak + 1.7]], BLACK, 4)
}

/** Four ranges round the great court and a fifth before the narrow one, each under a hipped roof; where they meet, the tiles make valleys. */
function roofs(k: Kit) {
  const { u: [cu0, cu1], v: [cv0, cv1] } = COURT
  const ranges: Plot[] = [
    [WEST, NORTH, EAST, SET_BACK.from], [WEST, cv1, SET_BACK.u, SOUTH], [WEST, NORTH, cu0, SOUTH], [cu1, NORTH, NARROW.u[0], SOUTH], [NARROW.u[1], NORTH, SET_BACK.u, SOUTH], [NARROW.u[1] + 2, SET_BACK.to, EAST, SOUTH],
  ]
  for (const each of ranges) hipped(k, each, EAVES)
  // the eaves of the courts hang over them, so their mouldings stand on the inside
  for (const ring of [rect(cu0, cv0, cu1, cv1), rect(NARROW.u[0], NARROW.v[0], NARROW.u[1], NARROW.v[1])]) eaves(k, [...ring].reverse(), EAVES)
  const { u, from, to } = SET_BACK
  eaves(k, [[WEST, NORTH], [EAST, NORTH], [EAST, from], [u, from], [u, to], [EAST, to], [EAST, SOUTH], [WEST, SOUTH]], EAVES)
  const high = (cu: number, cv: number) => Math.max(...ranges.map(([a, b, c, d]) => (cu < a || cu > c || cv < b || cv > d ? 0 : EAVES + Math.min(cu - a, c - cu, cv - b, d - cv) * PITCH)))
  for (const [cu, cv, turned] of [[33, -16.6, true], [30.9, 6.6], [30.5, 15.6], [37.4, 20.4, true], [14.8, 8.4], [10, -21, true], [-6, -17.4, true], [15.6, -14], [4, 21.5, true], [-9, 17.4, true]] as [number, number, boolean?][]) chimney(k, [cu, cv], high(cu, cv) - 0.6, high(cu, cv) + 2, turned)
}

/** The house joined on in the south-west, round a court of its own. */
function secondHouse({ k }: Work) {
  k.group = 'own second house'
  const { west, east, north, south, court: [a, b, c, d] } = SECOND_HOUSE
  const fronts: [Spot, Spot][] = [[[west, north], [east, north]], [[east, SOUTH], [east, south]], [[east, south], [west, south]], [[west, south], [west, north]]]
  for (const [from, to] of fronts) {
    const W = wall(from, to)
    const n = Math.max(2, Math.floor(W.length / 5.4))
    const bays = Array.from({ length: n }, (_, i) => (i + 0.5) * W.length / n)
    front(k, W, { foot: -4, tall: bays.filter((_, i) => i % 3 !== 1), top: bays.filter((_, i) => i % 2 === 0), awnings: [1, 3], ground: bays.filter((_, i) => i % 2).map(low) })
  }
  const ring = rect(a, b, c, d)
  for (let i = 0; i < 4; i++) {
    const W = wall(ring[(i + 1) % 4], ring[i])
    const bays = [2.5, 7.5, 12.5]
    front(k, W, { foot: TERRACE, ground: bays.map(door), tall: bays, top: [] })
  }
  k.cap('slabs', ring, TERRACE + 0.02, '#c7b08f')
  eaves(k, rect(west, north, east, south), EAVES)
  eaves(k, [...ring].reverse(), EAVES)
  for (const each of [[west, north, east, b], [west, d, east, south], [west, north, a, south], [c, north, east, south]] as Plot[]) hipped(k, each, EAVES)
  for (const spot of [[-50, 9], [-36, 37.5], [-24, 24], [-51.5, 30]] as Spot[]) chimney(k, spot, EAVES, EAVES + 3.6)
}

export function house(work: Work) {
  const { k } = work
  k.trim = { finish: LIME, colour: WHITE, reveal: '#bdb9b6' }
  k.group = 'own main house'
  eastFront(k)
  otherFronts(k)
  k.group = 'own roofs'
  roofs(k)
  k.group = 'own tower'
  tower(k)
  greatCourt(work)
  narrowCourt(work)
  secondHouse(work)
}
