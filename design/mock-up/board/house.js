// The main house, set back across four units of water, and the ways to its terrace.
import { Group, PointLight } from 'three'
import { buildAqualotAtSea } from '@game/models/dreams/aqualotAtSea'
import { buildHouse } from '@game/models/house/build'
import { HOUSE_SCALE } from '@game/scene/layout'
import { lamp, layCauseway } from './causeway'
import { lineThrough } from './line'
import { geometryOf, sculpted } from './model'
import { AQUALOT, DECK, HOUSE_FRONT, HOUSE_STEPS } from './plan'

const SPILL = [[[-0.6, 1.15, -1.7], 7, 8], [[4.7, 0.9, -0.83], 1.8, 7], [[-3.4, 1.25, -1.9], 4.5, 9]]
const RISE = DECK + 0.036

export function buildHouseAndYacht() {
  const house = sculpted(geometryOf('house', buildHouse), { grain: 1 })
  house.name = 'house'
  house.position.set(-0.5, 0, HOUSE_FRONT)
  house.scale.setScalar(HOUSE_SCALE)
  for (const [at, power, distance] of SPILL) {
    const light = new PointLight('#ffa552', power, distance, 1.8)
    light.position.set(...at)
    house.add(light)
  }
  const yacht = sculpted(geometryOf('aqualot-at-sea', buildAqualotAtSea), { grain: 1 })
  const berth = new Group()
  berth.name = 'aqualot'
  berth.position.set(...AQUALOT.position)
  berth.rotation.y = AQUALOT.rotation
  berth.scale.setScalar(AQUALOT.scale)
  berth.add(yacht)
  return {
    house, yacht: berth,
    ride(t) {
      yacht.rotation.set(Math.sin(t * 0.55) * 0.008, Math.sin(t * 0.13) * 0.03, 0)
      yacht.position.y = Math.sin(t * 0.4) * 0.015
    },
  }
}

const { from, to } = HOUSE_STEPS

/** The last step up to the terrace, as wide as the way in, with a lamp at each end. */
function topStep(yard, fittings) {
  for (let i = 0; i < 4; i++) {
    const wide = (to - from) / 4
    yard.block('light', [from + i * wide + 0.007, from + (i + 1) * wide - 0.007], [0.1, RISE], [HOUSE_FRONT - 0.01, HOUSE_FRONT + 0.3])
  }
  yard.block('honed', [from + 0.02, to - 0.02], [-0.3, RISE - 0.03], [HOUSE_FRONT - 0.01, HOUSE_FRONT + 0.28], 0)
  for (const x of [from - 0.09, to + 0.09]) {
    yard.block('light', [x - 0.09, x + 0.09], [0.1, RISE + 0.03], [HOUSE_FRONT - 0.01, HOUSE_FRONT + 0.32])
    yard.block('honed', [x - 0.075, x + 0.075], [-0.3, 0.12], [HOUSE_FRONT - 0.01, HOUSE_FRONT + 0.3], 0)
    lamp(fittings, x, RISE + 0.03, HOUSE_FRONT + 0.2)
  }
}

/** Version A: broad paving between the path behind the board and the terrace, cut to the curve of the path. */
export function stepsFromPath(yard, fittings, line, [s0, s1]) {
  topStep(yard, fittings)
  const back = HOUSE_FRONT + 0.3
  const columns = 4
  const along = (k) => s0 + ((s1 - s0) * k) / columns
  for (let i = 0; i < columns; i++) {
    const [a, b] = [along(i), along(i + 1)]
    const curve = Array.from({ length: 9 }, (_, k) => line.beside(a + ((b - a) * k) / 8, 0.402))
    const inset = (points, by) => points.map(([x, z], k) => [x + (k === 0 ? by : k === points.length - 1 ? -by : 0), z])
    const front = inset(curve, 0.007)
    const [left, right] = [front[0][0], front.at(-1)[0]]
    // two courses, the joint half way back
    const half = front.map(([x, z]) => [x, (z + back) / 2])
    yard.plate('light', [...front, ...half.map(([x, z]) => [x, z + 0.007]).reverse()], [DECK - 0.075, DECK])
    yard.plate('light', [...half.map(([x, z]) => [x, z - 0.007]), [right, back + 0.007], [left, back + 0.007]], [DECK - 0.075, DECK])
  }
  const edge = Array.from({ length: 25 }, (_, k) => line.beside(s0 + ((s1 - s0) * k) / 24, 0.36))
  yard.plate('honed', [...edge, [edge.at(-1)[0], back], [edge[0][0], back]], [-0.3, DECK - 0.03])
  // a kerb down each open side
  for (const [x, z] of [edge[0], edge.at(-1)]) yard.block('light', [x - 0.03, x + 0.03], [0.1, DECK + 0.026], [back, z + 0.02], 0.006)
}

/** Version B: one straight pier from the board and a landing across the foot of the steps. */
export function pierToHouse(yard, fittings, pools) {
  const line = lineThrough([[0.6, -5.06], [0.6, -7.2]])
  layCauseway(yard, fittings, pools, line, { ashore: 0.1 })
  const [x0, x1, z0, z1] = [0.2, to, -8, -7.2]
  const kerb = 0.06
  const columns = 8
  const wide = (x1 - x0 - 2 * kerb) / columns
  for (let i = 0; i < columns; i++) for (const [a, b] of [[z0 + kerb, (z0 + z1) / 2], [(z0 + z1) / 2, z1 - kerb]]) {
    yard.block('light', [x0 + kerb + i * wide + 0.007, x0 + kerb + (i + 1) * wide - 0.007], [DECK - 0.075, DECK], [a + 0.007, b - 0.007], 0.008)
  }
  yard.block('honed', [x0 + 0.035, x1 - 0.035], [-0.3, DECK - 0.07], [z0 + 0.035, z1 - 0.035], 0)
  const edge = (x, z) => yard.block('light', x, [DECK - 0.075, DECK + 0.026], z, 0.006)
  edge([x0, x0 + kerb], [z0, z1])
  edge([x1 - kerb, x1], [z0, z1])
  edge([x0 + kerb, from], [z0, z0 + kerb])
  edge([0.6 + 0.4, x1 - kerb], [z1 - kerb, z1])
  edge([x0 + kerb, 0.2 + kerb + 0.004], [z1 - kerb, z1])
  // the walk from the landing to the steps
  topStep(yard, fittings)
  const back = HOUSE_FRONT + 0.3
  const across = (to - from - 2 * kerb) / 4
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) {
    const deep = (z0 + kerb - back) / 2
    yard.block('light', [from + kerb + i * across + 0.007, from + kerb + (i + 1) * across - 0.007], [DECK - 0.075, DECK], [back + k * deep + 0.007, back + (k + 1) * deep - 0.007], 0.008)
  }
  yard.block('honed', [from + 0.03, to - 0.03], [-0.3, DECK - 0.07], [back - 0.02, z0 + 0.06], 0)
  for (const x of [from, to - kerb]) edge([x, x + kerb], [back, z0 + (x === from ? kerb : 0)])
  for (const [x, z] of [[x0 + 0.03, z0 + 0.03], [x1 - 0.03, z1 - 0.03]]) lamp(fittings, x, DECK + 0.026, z)
  return line
}
