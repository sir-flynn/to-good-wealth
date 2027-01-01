import { Color } from 'three'
import type { Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Work } from '../kind'
import { rect } from '../curves'
import { glaze } from './arms'
import { anybody, type Somebody, setPeople } from './figures'
import { BENDS, COPPER, ENDS, FLOOR, floorOf, innerAt, ROOF, STONE, TIMBER, WHITE } from './measures'
import { apart, clockwise, rod, solid, under } from './parts'

// The bright street between the two arms: a floor of stone, a stair, bridges, trees in tubs, and glass over all of it and at both ends.

const RIDGE = ROOF + 1.5
const BRIDGES = [9.2, -4.5, -18]
const HALF_BRIDGE = 1.5
const STAIR = { half: 2, from: 20.4, to: BRIDGES[0] + HALF_BRIDGE }
const DOORS = { half: 4.5, high: 3.1, deep: 2.6 }

function inside(work: Work, k: Kit) {
  const fine = work.detail.mouldings
  const places = [-ENDS, ...BENDS.slice(1, -1), ENDS]
  const floor = clockwise([...places.map((v): Spot => [-innerAt(v), v]), ...places.toReversed().map((v): Spot => [innerAt(v), v])])
  k.cap('streetfloor', floor, FLOOR, STONE)
  for (const v of BRIDGES) for (const up of [1, 2]) {
    const y = floorOf(up)
    const [a, b] = [-innerAt(v), innerAt(v)]
    k.box('hall', [a, y - 0.45, v - HALF_BRIDGE], [b, y, v + HALF_BRIDGE], TIMBER, '')
    for (const z of [v - 0.7, v + 0.7]) k.quad('glowing', [a + 0.5, y - 0.46, z - 0.06], [b - 0.5, y - 0.46, z - 0.06], [b - 0.5, y - 0.46, z + 0.06], [a + 0.5, y - 0.46, z + 0.06], '#ffe0b8')
    if (fine) for (const z of [v - HALF_BRIDGE + 0.05, v + HALF_BRIDGE - 0.05]) rod(k, 'hall', [a, y + 1.08, z], [b, y + 1.08, z], 0.035, COPPER, 5)
  }
  // the stair: white steps between two strings, with copper along its rails
  const [rise, run] = [floorOf(1) - FLOOR, STAIR.from - STAIR.to]
  const steps = fine ? 34 : 17
  for (let i = 0; i < steps; i++) {
    const [z, y] = [STAIR.from - run * i / steps, FLOOR + rise * (i + 1) / steps]
    k.box('hall', [-STAIR.half, y - rise / steps - (i ? 0.12 : 0), z - run / steps - 0.03], [STAIR.half, y, z], '#dcd5c8', i ? '' : 'b')
  }
  for (const u of [-STAIR.half - 0.06, STAIR.half + 0.06]) {
    for (const out of [-0.05, 0.05]) {
      const [a, b] = [[u + out, STAIR.from, FLOOR], [u + out, STAIR.to, FLOOR + rise]]
      const corners = [[a[0], a[2] - 0.1, a[1]], [b[0], b[2] - 0.55, b[1]], [b[0], b[2] + 0.12, b[1]], [a[0], a[2] + 0.25, a[1]]] as [number, number, number][]
      if (out > 0) k.quad('hall', corners[0], corners[1], corners[2], corners[3], WHITE)
      else k.quad('hall', corners[1], corners[0], corners[3], corners[2], WHITE)
    }
    rod(k, 'hall', [u, FLOOR + 1.1, STAIR.from + 0.2], [u, FLOOR + rise + 1.1, STAIR.to], 0.045, COPPER, 6)
    for (let i = 0; fine && i <= 6; i++) rod(k, 'hall', [u, FLOOR + rise * i / 6, STAIR.from - run * i / 6], [u, FLOOR + rise * i / 6 + 1.1, STAIR.from - run * i / 6], 0.02, '#8d8f90', 4)
  }
  // white posts along both walls, and the ribs they carry
  for (let v = -ENDS + 1; v <= ENDS; v += fine ? 4 : 8) for (const side of [-1, 1]) {
    const u = side * (innerAt(v) - 0.35)
    rod(k, 'hall', [u, FLOOR, v], [u, ROOF, v], 0.11, WHITE, fine ? 7 : 4)
    rod(k, 'hall', [u, ROOF, v], [0, RIDGE - 0.1, v], 0.08, WHITE, 4)
  }
  for (const [u, v] of [[-6.6, 21], [5.4, 9], [-4.8, 1.5], [4.9, -9.5]]) { // tubs for the trees
    k.lathe('hall', u, v, [[0.75, FLOOR], [0.95, FLOOR + 0.75], [0.82, FLOOR + 0.75], [0.8, FLOOR + 0.62], [0, FLOOR + 0.62]], '#8d8272', fine ? 14 : 7)
  }
  for (const [u, v] of [[6.4, 15], [-5.8, 14.5], [5.2, 2], [-5.3, -11]]) k.box('hall', [u - 0.28, FLOOR + 0.1, v - 1.1], [u + 0.28, FLOOR + 0.48, v + 1.1], TIMBER) // benches
  // the desk, and behind it a wall of photographs: those whom all this is for
  k.box('hall', [-6.4, FLOOR, 8.4], [-3.4, FLOOR + 1.1, 9.2], '#d9c6a5')
  for (let i = 0; i < 4; i++) { // round lamps that hang at different heights
    const [u, v, y] = [[-3.4, 3.2, -2, 2.6][i], [17, 6, -1, -12][i], [12.4, 13.6, 11.8, 13][i]]
    k.lathe('glowing', u, v, [[0, y - 0.45], [0.42, y - 0.2], [0.45, y + 0.1], [0.2, y + 0.42], [0, y + 0.45]], '#ffdcae', fine ? 10 : 6)
    rod(k, 'hall', [u, y + 0.4, v], [u, ROOF + 0.6, v], 0.012, '#55585a', 3)
  }
}

/** The way in: four pairs of doors in a deep white frame, under a thin roof. */
function way({ k, lamps }: Work) {
  k.group = 'own way in'
  const { half, high, deep } = DOORS
  const v = ENDS + deep
  solid(k, 'painted', rect(-half - 0.5, ENDS, half + 0.5, v + 0.4), high, high + 0.28, WHITE, 't')
  under(k, 'eaves', rect(-half - 0.5, ENDS, half + 0.5, v + 0.4), high, WHITE)
  for (const u of [-half - 0.1, half + 0.1]) k.box('gilt', [u - 0.14, 0, ENDS], [u + 0.14, high, v], COPPER)
  for (let i = 0; i <= 8; i++) {
    const u = -half + 0.05 + (2 * half - 0.1) * i / 8
    k.box('painted', [u - (i % 2 ? 0.03 : 0.07), 0, ENDS + 0.02], [u + (i % 2 ? 0.03 : 0.07), high, ENDS + 0.16], '#6f7375')
    if (i % 2) for (const side of [-0.16, 0.16]) rod(k, 'gilt', [u + side, 0.75, ENDS + 0.24], [u + side, 1.65, ENDS + 0.24], 0.022, COPPER, 4)
  }
  k.box('slabs', [-half - 0.5, -0.3, ENDS], [half + 0.5, FLOOR, v + 1.2], STONE)
  lamps.push({ u: -half - 0.1, v: v + 0.25, y: 2.2, round: false }, { u: half + 0.1, v: v + 0.25, y: 2.2, round: false })
}

/** The steel in the glass of both ends and of the roof, which is seen from outside. */
function frames({ k, detail }: Work) {
  k.group = 'own street frames'
  for (const way of [1, -1]) {
    const v = way * ENDS
    const wide = innerAt(v)
    const head = (u: number) => ROOF + (RIDGE - ROOF) * (1 - Math.abs(u) / wide)
    for (let i = 1; i < 12; i++) {
      const u = -wide + 2 * wide * i / 12
      const foot = way > 0 && Math.abs(u) < DOORS.half ? DOORS.high : FLOOR
      k.box('painted', [u - 0.05, foot, v - 0.2], [u + 0.05, head(u), v + 0.06], WHITE)
    }
    for (const y of [floorOf(1) - 0.2, floorOf(2) - 0.2, ROOF - 0.2]) k.box('painted', [-wide, y - 0.07, v - 0.22], [wide, y + 0.07, v + 0.08], WHITE, '')
    for (const side of [-1, 1]) rod(k, 'painted', [side * (wide + 0.3), ROOF + 0.06, v + way * 0.5], [0, RIDGE + 0.08, v + way * 0.5], 0.14, WHITE, 6)
  }
  rod(k, 'painted', [0, RIDGE + 0.06, -ENDS - 0.5], [0, RIDGE + 0.06, ENDS + 0.5], 0.12, WHITE, 6)
  for (let v = -ENDS + 2; v < ENDS; v += detail.mouldings ? 2 : 4) for (const side of [-1, 1]) rod(k, 'painted', [side * (innerAt(v) + 0.2), ROOF + 0.07, v], [0, RIDGE + 0.07, v], 0.05, WHITE, 4)
}

/** Its panes: the roof first, as that is the furthest to whoever arrives. */
export function streetGlass(k: Kit, fine: boolean) {
  const places = [-ENDS - 0.5, ...BENDS.slice(1, -1), ENDS + 0.5]
  places.slice(1).forEach((v1, i) => {
    const v0 = places[i]
    const [a, b] = [innerAt(v0) + 0.3, innerAt(v1) + 0.3]
    for (const side of [-1, 1]) {
      const metres = [[v0 / 2, 0.5], [v1 / 2, 0.5], [v1 / 2, 8], [v0 / 2, 8]] as const
      const corners = [[side * a, ROOF, v0], [side * b, ROOF, v1], [0, RIDGE, v1], [0, RIDGE, v0]] as [number, number, number][]
      if (side > 0) k.quad('roofglass', corners[1], corners[0], corners[3], corners[2], WHITE, [metres[1], metres[0], metres[3], metres[2]])
      else k.quad('roofglass', corners[0], corners[1], corners[2], corners[3], WHITE, metres)
    }
  })
  for (const way of [-1, 1]) {
    const [v, wide] = [way * ENDS, innerAt(ENDS * way)]
    glaze(k, 'panes', way > 0 ? [[wide, v], [-wide, v]] : [[-wide, v], [wide, v]], FLOOR, ROOF, false)
    const gable = [[-wide * way, ROOF, v], [wide * way, ROOF, v], [0, RIDGE, v]] as [number, number, number][]
    k.tri('panes', gable[0], gable[1], gable[2], WHITE)
  }
  if (!fine) return
  for (const v of BRIDGES) for (const up of [1, 2]) for (const z of [v - HALF_BRIDGE + 0.05, v + HALF_BRIDGE - 0.05]) {
    const [y, a] = [floorOf(up), innerAt(v)]
    k.quad('panes', [-a, y, z], [a, y, z], [a, y + 1.05, z], [-a, y + 1.05, z], WHITE, [[0, 0], [8, 0], [8, 1.05], [0, 1.05]])
  }
}

export function street(work: Work) {
  apart(work, { casts: false, receives: false }, 'own street', (k) => inside(work, k))
  way(work)
  frames(work)
  const { whole } = work
  work.plant('broad', [[-6.6, 21, 6.4], [5.4, 9, 5.8], [-4.8, 1.5, 6.8], [4.9, -9.5, 6]].map(([u, v, high]) => ({ at: [u, v], high, wide: high * 0.27, y: FLOOR + 0.55, tint: new Color(3.4, 3.1, 2) })), whole ? 2 : 1)
  const people: Somebody[] = [
    { u: -2.9, v: 23.6, y: FLOOR, turn: 2.9, pose: 'walk', ...anybody(1) }, { u: 3.9, v: 17.4, y: FLOOR, turn: 0.2, pose: 'walk', ...anybody(5) }, { u: 1, v: BRIDGES[0] + 0.9, y: floorOf(1), turn: 0.1, pose: 'stand', ...anybody(4, true) },
    { u: -3.3, v: BRIDGES[0] + 0.9, y: floorOf(2), turn: 0.5, ...anybody(7) }, { u: -2.5, v: BRIDGES[0] + 1, y: floorOf(2), turn: -0.6, ...anybody(10, true) },
  ]
  if (whole) people.push({ u: 4.6, v: 16, y: FLOOR, turn: 1.9, ...anybody(11) }, { u: 5.4, v: 15.6, y: FLOOR, turn: -1, ...anybody(14, true) }, { u: -0.8, v: 15.4, y: FLOOR + 3, turn: Math.PI, pose: 'walk', ...anybody(17) }, { u: -4.9, v: 7.9, y: FLOOR, turn: 0, ...anybody(20) },
    { u: 2, v: -3.6, y: floorOf(1), turn: 1.5, pose: 'walk', ...anybody(22, true) }, { u: -2, v: -4.2, y: floorOf(2), turn: -1.5, pose: 'walk', ...anybody(25) }, { u: 2.4, v: -14, y: FLOOR, turn: 0.4, pose: 'walk', ...anybody(28) })
  setPeople(work, people, 'people in the street', 'hall')
}
