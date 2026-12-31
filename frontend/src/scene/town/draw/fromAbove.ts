import type { Bag } from '../kit/bag'
import { clamp, inside, mix, type Spot } from '../kit/sums'
import type { Plan } from '../plans/plan'

/** The side in metres of the square that these pictures cover, and the height that full brightness stands for. */
export const SPAN = 136
export const TALL = 56

/** A picture of the town from above, in four channels. */
export interface Sheet { size: number; data: Uint8Array<ArrayBuffer> }
/** What these pictures take from a bag. */
export type Traces = Pick<Bag, 'shades' | 'glows' | 'paints'>

/** Which dots are to be drawn, both ends included. */
export interface Part { x0: number; x1: number; z0: number; z1: number }
interface Drawing extends Sheet { part: Part }

/** A picture that is still empty, or the last one with nothing left in the part that is to be drawn again. */
function begin(size: number, last?: { sheet: Sheet; part: Part }): Drawing {
  if (!last) return { size, data: new Uint8Array(size * size * 4), part: { x0: 0, x1: size - 1, z0: 0, z1: size - 1 } }
  const { sheet, part } = last
  const data = sheet.data.slice()
  if (part.x0 <= part.x1) for (let z = part.z0; z <= part.z1; z++) data.fill(0, (z * size + part.x0) * 4, (z * size + part.x1 + 1) * 4)
  return { size, data, part }
}
export type Again = Parameters<typeof begin>[1]
const NOTHING: Part = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }

/** The part of each picture that these bags reach. */
export function partOf(size: number, bags: readonly Traces[], of: 'heights' | 'paints'): Part {
  const cell = SPAN / size
  let { x0, x1, z0, z1 } = NOTHING
  const reach = ([x, z]: Spot, by: number) => { [x0, x1, z0, z1] = [Math.min(x0, x - by), Math.max(x1, x + by), Math.min(z0, z - by), Math.max(z1, z + by)] }
  for (const { shades, glows, paints } of bags) {
    if (of === 'paints') for (const { edge } of paints) for (const spot of edge) reach(spot, SOFT)
    else {
      for (const shade of shades) 'edge' in shade ? shade.edge.forEach((spot) => reach(spot, 0)) : reach(shade.at, shade.reach)
      for (const glow of glows) reach(glow.at, glow.reach)
    }
  }
  if (x0 > x1) return NOTHING
  const dot = (v: number) => Math.max(0, Math.min(size - 1, Math.floor((v + SPAN / 2) / cell)))
  return { x0: dot(x0 - cell), x1: dot(x1 + cell), z0: dot(z0 - cell), z1: dot(z1 + cell) }
}

/** Calls back for each dot within `reach` of these points. */
function over({ size, part }: Drawing, points: readonly Spot[], reach: number, each: (x: number, z: number, at: number) => void) {
  const cell = SPAN / size
  const dot = (v: number) => Math.floor((v + SPAN / 2) / cell)
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const [x, z] of points) [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)]
  const [i0, i1, j0, j1] = [Math.max(part.x0, dot(x0 - reach)), Math.min(part.x1, dot(x1 + reach)), Math.max(part.z0, dot(z0 - reach)), Math.min(part.z1, dot(z1 + reach))]
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) each((i + 0.5) * cell - SPAN / 2, (j + 0.5) * cell - SPAN / 2, (j * size + i) * 4)
}
/** Calls back for each dot inside a shape, a row at a time. */
function fill({ size, part }: Drawing, edge: readonly Spot[], each: (x: number, z: number, at: number) => void) {
  const cell = SPAN / size
  const middle = (i: number) => (i + 0.5) * cell - SPAN / 2
  const firstAfter = (v: number) => Math.min(size, Math.max(0, Math.ceil((v + SPAN / 2) / cell - 0.5)))
  let [z0, z1] = [Infinity, -Infinity]
  for (const [, z] of edge) [z0, z1] = [Math.min(z0, z), Math.max(z1, z)]
  const last = Math.min(part.z1 + 1, firstAfter(z1))
  for (let j = Math.max(part.z0, firstAfter(z0)); j < last; j++) {
    const z = middle(j)
    const cuts: number[] = []
    for (let i = 0, k = edge.length - 1; i < edge.length; k = i++) {
      const [[ax, az], [bx, bz]] = [edge[i], edge[k]]
      if (az > z !== bz > z) cuts.push(((bx - ax) * (z - az)) / (bz - az) + ax)
    }
    cuts.sort((a, b) => a - b)
    for (let c = 0; c + 1 < cuts.length; c += 2) for (let i = Math.max(part.x0, firstAfter(cuts[c])), end = Math.min(part.x1 + 1, firstAfter(cuts[c + 1])); i < end; i++) each(middle(i), z, (j * size + i) * 4)
  }
}
const toSegment = ([ax, az]: Spot, [bx, bz]: Spot, x: number, z: number) => {
  const [dx, dz] = [bx - ax, bz - az]
  const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))
  return Math.hypot(x - ax - dx * t, z - az - dz * t)
}

/**
 * Red: how high everything stands, for shade. Green: lamplight on the ground. Blue: how high the land lies. With `again` only a
 * part of the last picture is drawn, and it comes to the same as drawing all of it.
 */
export function drawHeights(size: number, plan: Plan, bags: readonly Traces[], again?: Again): Sheet {
  const made = begin(size, again)
  const { data } = made
  const level = (high: number) => Math.round(clamp(high / TALL) * 255)
  for (const { line } of plan.shores) fill(made, line, (x, z, at) => { data[at] = data[at + 2] = level(plan.ground(x, z)) })
  const cell = SPAN / size
  for (const bag of bags) {
    for (const shade of bag.shades) {
      if ('edge' in shade) fill(made, shade.edge, (_x, _z, at) => { data[at] = Math.max(data[at], level(shade.high)) })
      else over(made, [shade.at], shade.reach, (x, z, at) => {
        const far = Math.hypot(x - shade.at[0], z - shade.at[1]) / Math.max(shade.reach, cell)
        if (far < 1) data[at] = Math.max(data[at], level(shade.high * (1 - 0.35 * far * far)))
      })
    }
    for (const { at: [gx, gz], reach, power } of bag.glows) over(made, [[gx, gz]], reach, (x, z, at) => {
      const t = Math.hypot(x - gx, z - gz) / reach
      if (t < 1) data[at + 1] = Math.min(255, data[at + 1] + 170 * power * (t < 0.25 ? mix(1, 0.6, t * 4) : t < 0.55 ? mix(0.6, 0.2, (t - 0.25) / 0.3) : mix(0.2, 0, (t - 0.55) / 0.45)))
    })
  }
  return { size, data }
}

const [SETTS, FLAGS, LAWN, EARTH] = [0, 1, 2, 3]
const CHANNEL = { setts: SETTS, flags: FLAGS, lawn: LAWN, earth: EARTH }
/** Metres either side of an edge over which a channel goes from nothing to full. The edge itself is at a half, so it stays sharp close to. */
const SOFT = 1.3

/** How the ground is laid: red setts, green flagstones, blue lawn, alpha bare earth, each as how far within it a dot lies. */
export function drawPaints(size: number, plan: Plan, bags: readonly Traces[], built: (from: Plan['streets'][number]['from']) => boolean, again?: Again): Sheet {
  const made = begin(size, again)
  const { data } = made
  const put = (at: number, channel: number, within: number) => { data[at + channel] = Math.max(data[at + channel], Math.round(clamp(0.5 + within / (2 * SOFT)) * 255)) }
  const area = (edge: readonly Spot[], channel: number) => over(made, edge, SOFT, (x, z, at) => {
    let least = Infinity
    for (let i = 0; i < edge.length; i++) least = Math.min(least, toSegment(edge[i], edge[(i + 1) % edge.length], x, z))
    put(at, channel, inside(edge, x, z) ? least : -least)
  })
  const line = (points: readonly Spot[], half: number, channel: number) => points.slice(1).forEach((to, i) => over(made, [points[i], to], half + SOFT, (x, z, at) => put(at, channel, half - toSegment(points[i], to, x, z))))
  for (const lawn of plan.lawns) area(lawn, LAWN)
  for (const { edge, from } of plan.squares) if (built(from)) area(edge, FLAGS)
  const paved = built('town')
  for (const { line: way, wide, kind, from } of plan.streets) {
    if (kind === 'steps') continue
    if (kind === 'path') line(way, wide / 2, EARTH)
    else if (paved && built(from)) {
      line(way, wide / 2 + 1.1, FLAGS)
      line(way, wide / 2 - 0.35, SETTS)
    } else line(way, wide / 2 - 0.7, EARTH)
  }
  for (const { line: shore, stone } of plan.shores) shore.forEach((a, i) => {
    const b = shore[(i + 1) % shore.length]
    if (stone[i] && stone[(i + 1) % shore.length]) over(made, [a, b], 3.4 + SOFT, (x, z, at) => put(at, FLAGS, 3.4 - toSegment(a, b, x, z)))
  })
  for (const bag of bags) for (const { kind, edge } of bag.paints) area(edge, CHANNEL[kind])
  return { size, data }
}
