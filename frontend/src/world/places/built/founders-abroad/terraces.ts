import type { Spot } from '../../kit/building/Faces'
import { rail } from '../../kit/building/classical'
import { wall } from '../../kit/building/Walls'
import { lampLight } from '../../kit/lamps'
import type { Lamp } from '../../kit/lamps'
import { alongLine } from '../../kit/land/rows'
import { ShapeUtils, Vector2 } from 'three'
import { shapeOf, values } from '../../kit/shape'
import { axesOf } from '../ground'
import type { Work } from '../kind'
import { rect } from '../curves'
import { BAKERY, BAY, BOUNDARY, EDGES, HALF, HALLS, LEVELS, NORTH, SEAT, SOUTH, STAIR, STREET, terrace, TURN, VERANDA } from './measures'

const [NOSING, TREAD, IRON] = ['#c9bda9', '#a89a88', '#3b3a3c']
/** From one terrace down to the next: where its edge runs, its height, the height below, and where one may sit on its steps. Behind a hall it is a plain wall. */
const DROPS: readonly { v: number; top: number; foot: number; seats: readonly Spot[] }[] = [
  { v: EDGES.ab, top: LEVELS.a, foot: LEVELS.b, seats: [[STAIR, SOUTH]] },
  { v: EDGES.bc, top: LEVELS.b, foot: LEVELS.c, seats: [[NORTH, -STAIR]] },
  { v: EDGES.cd, top: LEVELS.c, foot: LEVELS.d, seats: [[NORTH, -STAIR], [STAIR, SOUTH]] },
]
const RISERS = 12
const GOING = 0.31

/** The ground of the school, its floors level and its edges sharp, where the grid of the land would only have a slope. They are painted as the land is. */
function floors({ to }: Work) {
  const { toMap } = axesOf(TURN)
  const position: number[] = []
  for (const [v0, v1, y] of [[EDGES.back, EDGES.ab, LEVELS.a], [EDGES.ab, EDGES.bc, LEVELS.b], [EDGES.bc, EDGES.cd, LEVELS.c]]) {
    const ring = rect(NORTH, v0, SOUTH, v1).map(([u, v]) => toMap(u, v))
    for (const face of ShapeUtils.triangulateShape(ring.map(([x, z]) => new Vector2(x, z)), [])) {
      const [a, b, c] = face.map((i) => ring[i])
      const up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0
      for (const [x, z] of up ? [a, b, c] : [a, c, b]) position.push(x, y, z)
    }
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3) }), { name: 'terrace floors', frame: 'map', finish: 'earth', receives: true })
}

function drops({ k, whole }: Work) {
  for (const { v, top, foot, seats } of DROPS) {
    k.face('fieldstone', wall([SOUTH, v], [NORTH, v]), 0, SOUTH - NORTH, foot - 0.4, top, 0, BOUNDARY)
    // a pale course of stone along every edge
    for (const [u0, u1] of [[NORTH, -STAIR], [STAIR, SOUTH]]) k.box('concrete', [u0, top - 0.1, v - 0.45], [u1, top + 0.05, v + 0.06], NOSING)
    for (const [u0, u1] of seats) for (let i = 1; i <= SEAT.many; i++) {
      const y = top - i * SEAT.high
      k.box('fieldstone', [u0, foot - 0.3, v + (i - 1) * SEAT.deep], [u1, y - 0.07, v + i * SEAT.deep], BOUNDARY, 'bt')
      k.box('concrete', [u0, y - 0.07, v + (i - 1) * SEAT.deep - 0.02], [u1, y, v + i * SEAT.deep + 0.05], TREAD)
    }
    // the stair in the middle, each riser of brick under a pale nosing
    const rise = (top - foot) / RISERS
    for (let i = 1; i < RISERS; i++) {
      const [y, from] = [top - i * rise, v + (i - 1) * GOING]
      k.box('handmade', [-STAIR, foot - 0.2, from], [STAIR, y - 0.05, from + GOING], '#a9694b', 'bt')
      k.box('concrete', [-STAIR, y - 0.05, from - 0.01], [STAIR, y, from + GOING + 0.03], NOSING)
    }
    const end = v + (RISERS - 1) * GOING
    for (const u of [-STAIR - 0.12, STAIR + 0.12]) {
      // a cheek of field stones beside it, and an iron rail
      k.quad('fieldstone', ...(u > 0 ? [[u + 0.12, foot - 0.3, end], [u + 0.12, foot - 0.3, v], [u + 0.12, top + 0.06, v], [u + 0.12, foot + 0.16, end]] as const : [[u - 0.12, foot - 0.3, v], [u - 0.12, foot - 0.3, end], [u - 0.12, foot + 0.16, end], [u - 0.12, top + 0.06, v]] as const), BOUNDARY)
      k.quad('concrete', [u - 0.14, foot + 0.18, end + 0.05], [u + 0.14, foot + 0.18, end + 0.05], [u + 0.14, top + 0.08, v], [u - 0.14, top + 0.08, v], NOSING)
      k.quad('concrete', [u - 0.14, foot - 0.3, end + 0.05], [u + 0.14, foot - 0.3, end + 0.05], [u + 0.14, foot + 0.18, end + 0.05], [u - 0.14, foot + 0.18, end + 0.05], NOSING)
      k.group = 'own rails'
      rail(k, [[u, v], [u, end]], (i) => (i ? foot + 0.16 : top + 0.06), 0.95, IRON)
      k.group = 'own terraces'
    }
    if (whole) for (const [u0, u1] of [[NORTH, -STAIR - 0.3], [STAIR + 0.3, SOUTH]]) if (!seats.some(([a]) => a === u0 || a === STAIR && u0 > 0)) { // where there is a drop behind a hall, a rail
      k.group = 'own rails'
      rail(k, [[u1, v - 0.2], [u0, v - 0.2]], top + 0.05, 0.95, IRON)
      k.group = 'own terraces'
    }
  }
}

/** Low walls of field stones along the sides of the school and below the yard. */
function bounds({ k, at }: Work) {
  const stone = (line: Spot[], floor: (u: number, v: number) => number, high: number, thick = 0.42) => {
    alongLine(k, 'fieldstone', line.flat(), floor, { high, thick, colour: BOUNDARY, step: 4, foot: 2.6 })
    alongLine(k, 'concrete', line.flat(), (u, v) => floor(u, v) + high, { high: 0.08, thick: thick + 0.1, colour: NOSING, step: 4, foot: 0 })
  }
  for (const u of [NORTH, SOUTH]) for (const [v0, v1, y] of [[EDGES.back, EDGES.ab, LEVELS.a], [EDGES.ab, EDGES.bc, LEVELS.b], [EDGES.bc, EDGES.cd, LEVELS.c]] as const) stone([[u, v0], [u, v1]], () => y, 0.55)
  const yard = (u: number, v: number) => Math.max(LEVELS.d, at(u, v))
  stone([[NORTH - 1, EDGES.yard], [-4, EDGES.yard]], yard, 0.5)
  stone([[1, EDGES.yard], [SOUTH + 1, EDGES.yard]], yard, 0.5)
  // towards the street: brick, with a hedge behind it and an opening for the gate
  for (const [u0, u1] of [[-46, -2.4], [2.4, 50]]) {
    const foot = (u: number, v: number) => Math.min(at(u, v), LEVELS.a)
    const line = [[u0, STREET.wall], [u1, STREET.wall]] as Spot[]
    alongLine(k, 'handmade', line.flat(), () => LEVELS.a, { high: 0.9, thick: 0.3, colour: '#a9755a', step: 4, foot: LEVELS.a - Math.min(...line.map(([u, v]) => foot(u, v))) + 0.8 })
    alongLine(k, 'concrete', line.flat(), () => LEVELS.a + 0.9, { high: 0.08, thick: 0.42, colour: NOSING, step: 8, foot: 0 })
    alongLine(k, 'hedge', [Math.max(u0, NORTH), STREET.wall + 0.9, Math.min(u1, SOUTH), STREET.wall + 0.9], () => LEVELS.a, { high: 1.3, thick: 0.9, colour: '#3f6a2b', step: 4 })
  }
  // the gate: two posts, a roof of steel over them, and steps down to the pavement
  const street = at(0, STREET.wall - 2)
  for (const u of [-2.2, 2.2]) k.box('handmade', [u - 0.28, street - 0.5, STREET.wall - 0.28], [u + 0.28, LEVELS.a + 2.7, STREET.wall + 0.28], '#a9755a')
  k.box('ribbed', [-3, LEVELS.a + 2.7, STREET.wall - 1.1], [3, LEVELS.a + 2.8, STREET.wall + 1.1], '#6e7787', '')
  const steps = Math.max(1, Math.round((LEVELS.a - street) / 0.16))
  for (let i = 0; i < steps; i++) k.box('concrete', [-1.9, street - 0.5, STREET.wall - 0.3 - (i + 1) * 0.34], [1.9, LEVELS.a - (i + 1) * (LEVELS.a - street) / (steps + 1), STREET.wall - 0.3 - i * 0.34], NOSING)
}

/** Lanterns on posts along the stairs and at the foot of the yard, lit on the floors they stand on. */
function lanterns({ k, to, at }: Work) {
  const floor = (u: number, v: number) => terrace(u, v) ?? at(u, v)
  const lamps: Lamp[] = []
  const spots: Spot[] = [[-2.5, 21], [2.5, 21], [-2.5, 7], [2.5, 7], [-2.5, -7], [2.5, -7], [-3.2, 36.6], [12.5, 36.9], [30.4, 37], [-16, 36.6], [-24, 24.8], [33, 26]]
  k.group = 'own lanterns'
  for (const [u, v] of spots) {
    const y = floor(u, v)
    k.lathe('iron', u, v, [[0.11, y - 0.2], [0.1, y + 0.16], [0.045, y + 0.24], [0.04, y + 2.5], [0.1, y + 2.56]], IRON, 6)
    k.lathe('iron', u, v, [[0.24, y + 3.0], [0.2, y + 3.05], [0.03, y + 3.16], [0, y + 3.18]], IRON, 6)
    lamps.push({ u, v, y: y + 2.78, round: false })
  }
  lampLight(to, floor, lamps)
}

/** Brick and pale stone underfoot, built so that its edges stay sharp for whoever stands on it. The bricks run from side to side. */
function paths({ k }: Work) {
  k.group = 'terrace paths'
  const lay = (finish: string, u0: number, v0: number, u1: number, v1: number, y: number, colour: string) => {
    k.quad(finish, [u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0], colour, [[u0, v1], [u1, v1], [u1, v0], [u0, v0]])
    k.quad('concrete', [u0, y - 0.05, v1], [u1, y - 0.05, v1], [u1, y, v1], [u0, y, v1], NOSING)
  }
  const red = '#a5745c'
  for (const { u, v, level } of HALLS) lay('handmade', u - HALF - 0.6, v + VERANDA, u + HALF + 0.6, v + VERANDA + (level === LEVELS.c ? 1.45 : 1.3), level + 0.022, red)
  const runs = [[EDGES.back, EDGES.ab - 0.45, LEVELS.a], [EDGES.ab + 3.5, EDGES.bc - 0.45, LEVELS.b], [EDGES.bc + 3.5, EDGES.cd - 0.45, LEVELS.c], [EDGES.cd + 3.5, EDGES.yard, LEVELS.d]] as const
  for (const [v0, v1, y] of runs) {
    lay('handmade', -STAIR - 0.5, v0, STAIR + 0.5, v1, y + 0.024, red)
    for (const u of [-STAIR - 0.68, STAIR + 0.5]) lay('concrete', u, v0, u + 0.18, v1, y + 0.03, NOSING)
  }
  lay('handmade', BAKERY.u0, BAKERY.v1 + 1.34, SOUTH - 0.3, EDGES.cd - 0.45, LEVELS.c + 0.02, red)
  const foot = EDGES.cd + SEAT.many * SEAT.deep
  for (const [u0, u1] of [[NORTH + 0.3, -STAIR - 0.7], [STAIR + 0.7, SOUTH - 0.3]]) lay('handmade', u0, foot + 0.05, u1, foot + 1.7, LEVELS.d + 0.02, red)
  for (let u = 6.4; u < SOUTH; u += BAY) lay('concrete', u - 0.15, foot + 1.7, u + 0.15, EDGES.yard, LEVELS.d + 0.022, '#b5a48f')
  for (const v of [30.3, 34]) lay('concrete', STAIR + 0.7, v - 0.15, SOUTH, v + 0.15, LEVELS.d + 0.018, '#b5a48f')
}

export function terraces(work: Work) {
  const { k } = work
  floors(work)
  k.group = 'own terraces'
  drops(work)
  bounds(work)
  lanterns(work)
  paths(work)
}
