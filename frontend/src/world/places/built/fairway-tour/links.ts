import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { BRIDGE, BURN, DIP, GREEN, NEXT, PRACTICE, TEE, TERRACE } from './measures'
import { mix, smooth } from '../../kit/noise'

// The course is a sheet of ground of our own, finer than any survey and folded all over as links are. The land of the map lies just below it.

type Lie = (u: number, v: number) => number


const [FAR, NORTH] = [-420, -108]
/** How far south it goes: to the lane, and beyond the last house to the open. */
const south = (u: number) => mix(76.6, 112, smooth(-192, -225, u))

const spot = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}
/** Soft chance over the ground, from -1 to 1. */
function soft(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [p, q] = [smooth(0, 1, x - i), smooth(0, 1, y - j)]
  return mix(mix(spot(i, j), spot(i + 1, j), p), mix(spot(i, j + 1), spot(i + 1, j + 1), p), q) * 2 - 1
}

/** 1 at the edge of the green, less within. */
export const onGreen = (u: number, v: number) => {
  const [a, b] = [(u - GREEN.middle[0]) / GREEN.wide, (v - GREEN.middle[1]) / GREEN.deep]
  return Math.hypot(a * (1 - b * 0.13), b)
}
const onNext = (u: number, v: number) => Math.hypot((u - NEXT.middle[0]) / NEXT.wide, (v - NEXT.middle[1]) / NEXT.deep)
const onPractice = (u: number, v: number) => Math.hypot((u - PRACTICE.middle[0]) / PRACTICE.wide, (v - PRACTICE.middle[1]) / PRACTICE.deep)
const fromTee = (u: number, v: number) => Math.hypot(Math.max(TEE[0] - u, 0, u - TEE[2]), Math.max(TEE[1] - v, 0, v - TEE[3]))

/** The middle of the burn at a v: straight across under the bridge, and bending away on either side. */
const LEAN = Math.tan((BRIDGE.way - 90) * Math.PI / 180)
const swing = (v: number) => -LEAN * 34 * Math.tanh((v - BRIDGE.at[1]) / 34)
export const burnAt = (v: number) => BRIDGE.at[0] + swing(v)

/** Where the turf ends on either side of it: an edge that wanders. */
export const bankAt = (v: number, side: number) => burnAt(v) + side * (BURN + 0.14 * Math.sin(v * 0.83 + side * 1.7) + 0.09 * Math.sin(v * 1.9 - side))

/**
 * The land towards the sea without the steps that a survey from the air leaves there, where roofs, walls and rocks stand as high banks with cliffs: it falls
 * from the terrace to the beach and into the water, with low round dunes along the sand. `was` is that land. West of the course it stays as it is.
 */
export function eased(was: Lie): Lie {
  return (u, v) => {
    const north = -21 - v
    const given = was(u, v)
    if (north < 0) return v < 12 && u < 60 ? Math.min(given, 0.4) : given
    const [west, east] = [smooth(-110, -260, u), smooth(125, 175, u) * smooth(55, 90, north)]
    const corner = smooth(16, -26, u) * smooth(4, 44, north)
    const most = mix(0.4, -4.6, Math.max(corner, smooth(0, 92, north))) - Math.max(east, smooth(-120, -215, v) * smooth(-138, -96, u)) * 5 + west * 9
    const dunes = smooth(-84, -104, v) * smooth(-158, -128, v) * (1 - west * 0.6) * (1 - east) * Math.max(0, 0.75 + soft(u / 24, v / 13 + 7) * 1.3)
    const spit = smooth(134, 150, u) * smooth(-74, -84, v) * smooth(-112, -100, v) // one line of stones, which the survey's grid makes a flat green tongue of
    return Math.min(given, most) + dunes - 4 * spit
  }
}

/** The land as `eased` has it, before `shaped` laid it lower. It is set while the ground is made ready, which comes before anything is built. */
let land: Lie = () => 0

/** How the ground heaves: crests above nought and hollows below, and low dunes towards the beach. */
export function fold(u: number, v: number) {
  const dunes = smooth(-60, -78, v)
  return (0.66 + dunes * 0.9) * soft(u / 21, v / 15) + 0.46 * soft(u / 9 + 40, v / 8) + 0.09 * soft(u / 3.1, v / 3.3 + 9) + dunes * 0.5
}

/** The turf itself. */
export function turf(u: number, v: number): number {
  const east = TERRACE - u
  const given = land(u, v)
  const beside = smooth(34, 23, Math.abs(v))
  const low = Math.min(given, -1.8)
  let y = mix(given, mix(0, low, 1 - Math.max(0, 1 - Math.max(0, east) / 7) ** 2), beside * smooth(46, 24, east))
  const [green, practice, tee, next] = [onGreen(u, v), onPractice(u, v), fromTee(u, v), onNext(u, v)]
  const calm = smooth(3.5, 13, Math.hypot(u - BRIDGE.at[0], v - BRIDGE.at[1])) * (1 - 0.75 * smooth(9, 2, Math.abs(u - burnAt(v)))) * smooth(0.8, 1.5, next) * smooth(0.8, 1.5, green) * smooth(0.8, 1.5, practice) * smooth(0, 9, tee) * smooth(5, 20, east) * smooth(0, 8, south(u) - v) * smooth(0, 14, v - NORTH) * smooth(0, 30, u - FAR)
  y += calm * fold(u, v)
  const lift = smooth(1.42, 0.92, green)
  y += lift * (0.34 + 0.011 * (u - GREEN.middle[0]) + 0.014 * (v - GREEN.middle[1]) + 0.07 * soft(u / 9, v / 9 + 4))
  y += 0.4 * smooth(1.4, 0.9, next) + 0.3 * smooth(1.3, 0.95, practice) + 0.28 * smooth(3, 0, tee)
  y -= DIP.deep * Math.exp(-((Math.hypot((u - DIP.at[0]) * 1.05, (v - DIP.at[1]) * 0.9) / DIP.wide) ** 2))
  return y
}

const within = (u: number, v: number, by: number) => u > FAR + by * 4 && u < TERRACE && v > NORTH + by && v < south(u) - (u < -190 ? by * 0.6 : 1)

/** Lays the land of the map below the turf, deeper where the burn is cut into it, as far on either side as its coarse grid asks, and keeps how it was. */
export function shaped(u: number, v: number, y: number, was: Lie): number {
  land = was
  if (!within(u, v, 3)) return y
  // its grid is far coarser than the folds, so it keeps below the lowest of them round about
  const low = Math.min(...[-9, 0, 9].flatMap((a) => [-9, 0, 9].map((b) => turf(Math.min(u + a, TERRACE - 0.1), v + b))))
  return mix(low, turf(u, v), smooth(-34, -22, u)) - mix(0.3, 1.9, smooth(30, 17, Math.abs(u - burnAt(v))) * smooth(112, 88, v)) - 1.3 * smooth(-36, -30, u) * smooth(36, 28, Math.abs(v))
}

/** Numbers from one to another, so far apart. */
const run = (...parts: [from: number, to: number, step: number][]) => parts.flatMap(([from, to, step]) => {
  const n = Math.max(1, Math.round((to - from) / step))
  return Array.from({ length: n }, (_, i) => from + (to - from) * i / n)
})

/** The sheet of turf, closest where people look from and where they look, with a cut for the burn. */
export function links({ to, detail }: Work) {
  const grain = detail.mouldings ? 1 : detail.shadows ? 1.7 : 2.3
  const [near, far] = [1.3 * grain, 4.4 * grain]
  const cut = BRIDGE.at[0]
  const fine = detail.corners ? 0.9 : 1.4 * grain
  const us = [...run([FAR, -335, 7 * grain], [-335, -312, 3 * grain], [-312, cut - BURN, fine]), cut - BURN, ...run([cut + BURN, -262, fine], [-262, -215, 2.2 * grain], [-215, -112, far], [-112, TERRACE, near]), TERRACE]
  const vs = [...run([NORTH, -58, 4 * grain], [-58, 14, 2.6 * grain], [14, 70, near], [70, 76.6, 2.2]), 76.6]
  const position: number[] = []
  const normal: number[] = []
  const rim: number[] = []
  const E = 0.6
  for (const b of vs) for (const a of us) {
    const bent = smooth(-405, -322, a) * smooth(-175, -258, a)
    const end = south(a)
    const v = b < 60 ? b : 60 + (b - 60) * (end - 60) / 16.6
    const side = Math.sign(a - cut)
    const u = Math.abs(a - cut) <= BURN ? bankAt(v, side) : a + swing(v) * bent
    const edge = Math.min(u - FAR, v - NORTH, u < -196 ? end - v : 99, 99)
    position.push(u, turf(u, v) + 0.03, v)
    const [x, z] = [turf(u - E, v) - turf(u + E, v), turf(u, v - E) - turf(u, v + E)]
    const long = Math.hypot(x, 2 * E, z)
    normal.push(x / long, 2 * E / long, z / long)
    rim.push(edge, fold(u, v) / 0.9)
  }
  const index: number[] = []
  const gap = us.indexOf(cut - BURN)
  for (let j = 0; j + 1 < vs.length; j++) for (let i = 0; i + 1 < us.length; i++) {
    if (i === gap) continue
    const n = j * us.length + i
    index.push(n, n + us.length, n + 1, n + 1, n + us.length, n + us.length + 1)
  }
  // whatever is called 'own' lifts a camera over itself, and this is the ground
  to.add(shapeOf({ position: values(position, 3), normal: values(normal, 3), rim: values(rim, 2) }, index), { name: 'links', frame: 'building', finish: 'turf', receives: true })
}
