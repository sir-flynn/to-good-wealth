// Stone causeways: paved decks with kerbs on low arches, each one continuous build from the board's paving to a dream's gate.
import { BoxGeometry, BufferAttribute, BufferGeometry, Matrix4, PlaneGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box } from '../../models/sculpt/box'
import { limb } from '../../models/sculpt/organic'
import * as P from '../../models/sculpt/palette'
import { Sculptor } from '../../models/sculpt/Sculptor'
import { CAUSEWAY, DREAM_PLOTS, HOUSE_POSITION } from '../layout'
import type { Finish as Look } from '../../models/sculpt/finish'
import type { Finish } from './finishes'
import { bend, type Line, lineThrough } from './line'
import { type Fineness, Mason } from './mason'

const { width: WIDTH, top: TOP } = CAUSEWAY
const HALF = WIDTH / 2
const THICK = 0.075
const SLAB = 0.5
const JOINT = 0.014
const SEAM = 0.024
const KERB = { width: 0.06, rise: 0.026 }
/** The stone begins under the step round the board, and opens towards it. */
const FROM = -0.19
const FLARE = 1.5
const PIER = 0.24
const ARCH = 1.2
const LAMP_EVERY = 2.4
/** Half the way across the soft light under a lamp. */
const LIGHT = 0.65
const FOOT = -0.3

const STEPS = { from: 2.2, to: 4.2, columns: 4, top: TOP + 0.036 }
const HOUSE_FRONT = HOUSE_POSITION[2]
/** The plot whose causeway passes in front of the house. */
const PAST_HOUSE = 2

export interface Causeways {
  stone: [Finish, BufferGeometry][]
  /** The bronze line down the middle of the paving. */
  seam: BufferGeometry
  /** Lamps and gate piers, as a sculpture. */
  fittings: BufferGeometry
  /** The light that falls on the paving under each lamp. */
  light: BufferGeometry
}

type Stretch = [from: number, to: number]
interface Works { mason: Mason; fittings: Sculptor; seams: BufferGeometry[]; lights: BufferGeometry[]; high: boolean }

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const spread = (along: number) => 1 + (FLARE - 1) * (1 - smooth(FROM + 0.25, 1.35, along))

/** A wall seen from both sides, whose underside rises and falls: short upright strips, so that it bends cleanly. */
function arcade(from: number, to: number, half: number, top: number, step: number, under: (along: number) => number): BufferGeometry {
  const steps = Math.ceil((to - from) / step)
  const position: number[] = []
  const normal: number[] = []
  const quad = (points: number[][], facing: number[]) => {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      position.push(...points[k])
      normal.push(...facing)
    }
  }
  for (let i = 0; i < steps; i++) {
    const [a, b] = [from + ((to - from) * i) / steps, from + ((to - from) * (i + 1)) / steps]
    const [ya, yb] = [under(a), under(b)]
    quad([[half, ya, a], [half, top, a], [half, top, b], [half, yb, b]], [1, 0, 0])
    quad([[-half, yb, b], [-half, top, b], [-half, top, a], [-half, ya, a]], [-1, 0, 0])
    quad([[-half, top, a], [-half, top, b], [half, top, b], [half, top, a]], [0, 1, 0]) // seen only down the joints of the paving
    const steep = Math.hypot(b - a, yb - ya)
    quad([[-half, ya, a], [half, ya, a], [half, yb, b], [-half, yb, b]], [0, -(b - a) / steep, (yb - ya) / steep])
  }
  const wall = new BufferGeometry()
  wall.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  wall.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
  wall.setAttribute('uv', new BufferAttribute(new Float32Array((position.length / 3) * 2), 2))
  return wall
}

/** A knee-high bronze lamp. */
function lamp(s: Sculptor, x: number, y: number, z: number, high: boolean) {
  const [tall, sides] = [0.24, high ? 10 : 5]
  const at = (h: number) => new Vector3(x, y + h, z)
  limb(s, at(-0.01), at(0.016), 0.034, 0.03, sides, P.bronze)
  limb(s, at(0), at(tall), 0.013, 0.011, sides, P.bronze)
  limb(s, at(tall), at(tall + 0.062), 0.026, 0.03, sides, P.bulb)
  limb(s, at(tall + 0.06), at(tall + 0.082), 0.044, 0.012, sides, P.bronze)
}

/** Two stone piers with lit caps, either side of the way in. `yaw` turns +z to face whoever arrives. */
function gatePiers(s: Sculptor, x: number, z: number, yaw: number, high: boolean) {
  const apart = HALF + 0.09
  for (const side of [-1, 1]) {
    const matrix = new Matrix4().makeRotationY(yaw).scale(new Vector3(0.8, 0.8, 0.8)).setPosition(x + Math.cos(yaw) * side * apart, TOP, z - Math.sin(yaw) * side * apart)
    const put = (w: number, from: number, to: number, finish: Look) => box(s, [-w, w], [from, to], [-w, w], finish, { bevel: high ? 0.01 : 0, matrix })
    put(0.1, -0.6, 0.05, P.bladeStone)
    put(0.078, 0.05, 0.4, P.bladeStone)
    put(0.1, 0.4, 0.43, P.paleStone)
    put(0.05, 0.43, 0.52, P.bulb)
    put(0.066, 0.52, 0.54, P.bronze)
  }
}

/** One causeway along its line. `open` is where the kerb on the right of whoever leaves the board makes way for the steps of the house. */
function layCauseway({ mason, fittings, seams, lights, high }: Works, line: Line, open: Stretch | null) {
  const { length } = line
  const run = length - FROM
  const isOpen = (from: number, to: number, side: number) => side > 0 && open !== null && from < open[1] - 0.01 && to > open[0] + 0.01
  mason.shape = part => bend(part, line, spread)

  // pairs of slabs on either side of a bronze line
  const rows = Math.round(run / SLAB)
  const step = run / rows
  const wide = HALF - KERB.width - SEAM / 2 - JOINT
  for (let i = 0; i < rows; i++) for (const side of [-1, 1]) {
    mason.block('light', [wide, THICK, step - JOINT], [side * (SEAM / 2 + wide / 2), TOP, FROM + (i + 0.5) * step])
  }
  seams.push(bend(new BoxGeometry(0.02, 0.02, run, 1, 1, Math.round(run / 0.3)).translate(0, TOP - 0.007, FROM + run / 2), line, spread))

  // kerbs in lengths of two slabs, left out where the steps of the house join
  for (const side of [-1, 1]) {
    const cuts = side > 0 && open ? [FROM, ...open, length] : [FROM, length]
    for (let k = 1; k < cuts.length; k++) {
      const [from, to] = [cuts[k - 1], cuts[k]]
      if (isOpen(from, to, side)) continue
      const count = Math.max(1, Math.round((to - from) / (2 * step)))
      const long = (to - from) / count
      for (let i = 0; i < count; i++) {
        mason.block('light', [KERB.width, THICK + KERB.rise, long - 0.008], [side * (HALF - KERB.width / 2), TOP + KERB.rise, from + (i + 0.5) * long], { cuts: high ? 4 : 2 })
      }
    }
  }

  // one wall pierced by low arches, its piers standing a little proud
  const [first, last] = [0.75, length - 0.35]
  const arches = Math.max(1, Math.round((last - first) / ARCH))
  const pitch = (last - first) / arches
  mason.lay('honed', arcade(FROM, length, HALF - 0.035, TOP - THICK + 0.004, high ? 0.12 : 0.2, (along) => {
    if (along <= first || along >= last) return FOOT
    const within = (((along - first) % pitch) - PIER / 2) / (pitch - PIER)
    return within <= 0 || within >= 1 ? FOOT : -0.035 + Math.sqrt(1 - (2 * within - 1) ** 2) * 0.125
  }), [100, 100])
  for (let i = 0; i <= arches; i++) {
    const along = first + i * pitch
    mason.block('honed', [WIDTH + 0.05, 0.36, PIER - 0.03], [0, 0.055, along])
    mason.block('base', [WIDTH + 0.09, 0.3, PIER + 0.02], [0, 0.012, along])
  }

  // lamps stand on the piers, first on one side and then on the other; the last pier is left to the gate
  const lamps = Math.max(1, Math.round((last - first) / LAMP_EVERY))
  for (let i = 0; i < lamps; i++) {
    const along = first + Math.round((i * arches) / lamps) * pitch
    const side = i % 2 ? 1 : -1
    if (isOpen(along - 0.1, along + 0.1, side)) continue
    const [x, z] = line.beside(along, side * (HALF - 0.025) * spread(along))
    lamp(fittings, x, TOP + KERB.rise, z, high)
    lights.push(bend(lightUnder(along, side), line, spread))
  }
  const { x, z, tx, tz } = line.at(length - 0.06)
  gatePiers(fittings, x, z, Math.atan2(-tx, -tz), high)
}

/** Only as much of the round light of a lamp as falls on the paving. */
function lightUnder(along: number, side: number): BufferGeometry {
  const light = new PlaneGeometry(1, 2 * LIGHT, 4, 6).rotateX(-Math.PI / 2)
  const { position, uv } = light.attributes
  for (let i = 0; i < position.count; i++) {
    const across = position.getX(i) * (WIDTH - 2 * KERB.width)
    uv.setX(i, 0.5 + (across - side * HALF) / (2 * LIGHT))
    position.setXYZ(i, across, TOP + 0.004, position.getZ(i) + along)
  }
  return light
}

/** Where along the line its near side to the house passes an x. */
function passing(line: Line, x: number): number {
  let [low, high] = [0, line.length]
  while (high - low > 0.001) {
    const middle = (low + high) / 2
    if (line.beside(middle, HALF)[0] < x) low = middle
    else high = middle
  }
  return low
}

/** Broad paving between the causeway that passes the house and its terrace, cut to the curve, and one step up. */
function laySteps({ mason, fittings, high }: Works, line: Line, [from, to]: Stretch) {
  mason.shape = part => part
  const { columns, top } = STEPS
  const wide = (STEPS.to - STEPS.from) / columns
  for (let i = 0; i < columns; i++) mason.block('light', [wide - JOINT, top - 0.1, 0.31], [STEPS.from + (i + 0.5) * wide, top, HOUSE_FRONT + 0.145])
  mason.block('honed', [STEPS.to - STEPS.from - 0.04, top + 0.27, 0.29], [(STEPS.from + STEPS.to) / 2, top - 0.03, HOUSE_FRONT + 0.135])
  for (const x of [STEPS.from - 0.09, STEPS.to + 0.09]) {
    mason.block('light', [0.18, top - 0.07, 0.33], [x, top + 0.03, HOUSE_FRONT + 0.155])
    mason.block('honed', [0.15, 0.42, 0.31], [x, 0.12, HOUSE_FRONT + 0.145])
    lamp(fittings, x, top + 0.03, HOUSE_FRONT + 0.2, high)
  }

  const back = HOUSE_FRONT + 0.3
  const edge = (a: number, b: number, across: number, count: number) => Array.from({ length: count + 1 }, (_, k) => line.beside(a + ((b - a) * k) / count, across))
  for (let i = 0; i < columns; i++) {
    const [a, b] = [i, i + 1].map(k => from + ((to - from) * k) / columns)
    const front = edge(a, b, HALF + 0.002, 8)
    front[0][0] += JOINT / 2
    front[front.length - 1][0] -= JOINT / 2
    // two courses, with the joint half way back
    const half = front.map(([x, z]): [number, number] => [x, (z + back) / 2])
    mason.plate('light', [...front, ...half.map(([x, z]): [number, number] => [x, z + JOINT / 2]).reverse()], TOP - THICK, TOP)
    mason.plate('light', [...half.map(([x, z]): [number, number] => [x, z - JOINT / 2]), [front[front.length - 1][0], back + JOINT / 2], [front[0][0], back + JOINT / 2]], TOP - THICK, TOP)
  }
  const under = edge(from, to, HALF - 0.04, 24)
  const ends = [under[0], under[under.length - 1]]
  mason.plate('honed', [...under, [ends[1][0], back], [ends[0][0], back]], FOOT, TOP - 0.03)
  for (const [x, z] of ends) mason.block('light', [KERB.width, TOP + KERB.rise - 0.1, z - back + 0.02], [x, TOP + KERB.rise, (back + z + 0.02) / 2])
}

/** Takes long enough to drop frames, so have `causewaysFor` do it away from the page. */
export function buildCauseways(fineness: Fineness): Causeways {
  const works: Works = { mason: new Mason(fineness, 'fine'), fittings: new Sculptor(), seams: [], lights: [], high: fineness.detail === 'high' }
  DREAM_PLOTS.forEach(({ path }, plot) => {
    const line = lineThrough(path)
    const steps: Stretch | null = plot === PAST_HOUSE ? [passing(line, STEPS.from), passing(line, STEPS.to)] : null
    layCauseway(works, line, steps)
    if (steps) laySteps(works, line, steps)
  })
  const weld = (parts: BufferGeometry[]) => {
    const merged = mergeGeometries(parts)
    parts.forEach(part => part.dispose())
    return merged
  }
  return { stone: works.mason.build(), seam: weld(works.seams), fittings: works.fittings.build(), light: weld(works.lights) }
}
