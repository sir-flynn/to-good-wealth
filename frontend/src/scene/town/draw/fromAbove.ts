import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RGBAFormat } from 'three'
import type { Bag } from '../kit/bag'
import { clamp, inside, mix, type Spot } from '../kit/sums'
import type { Plan } from '../plans/plan'
import { SPAN, TALL } from './surface'

/** A picture of the town from above, in four channels. */
export interface Sheet { size: number; data: Uint8Array }

const sheet = (size: number): Sheet => ({ size, data: new Uint8Array(size * size * 4) })

/** Calls back for each dot within `reach` of these points. */
function over({ size }: Sheet, points: readonly Spot[], reach: number, each: (x: number, z: number, at: number) => void) {
  const cell = SPAN / size
  const first = (v: number) => Math.max(0, Math.floor((v + SPAN / 2) / cell))
  const last = (v: number) => Math.min(size - 1, Math.floor((v + SPAN / 2) / cell))
  let [x0, x1, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity]
  for (const [x, z] of points) [x0, x1, z0, z1] = [Math.min(x0, x), Math.max(x1, x), Math.min(z0, z), Math.max(z1, z)]
  for (let j = first(z0 - reach); j <= last(z1 + reach); j++) for (let i = first(x0 - reach); i <= last(x1 + reach); i++) each((i + 0.5) * cell - SPAN / 2, (j + 0.5) * cell - SPAN / 2, (j * size + i) * 4)
}
const toSegment = ([ax, az]: Spot, [bx, bz]: Spot, x: number, z: number) => {
  const [dx, dz] = [bx - ax, bz - az]
  const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))
  return Math.hypot(x - ax - dx * t, z - az - dz * t)
}

/** Red: how high everything stands, for shade. Green: lamplight on the ground. Blue: how high the land lies. */
export function drawHeights(size: number, plan: Plan, bags: readonly Bag[]): Sheet {
  const made = sheet(size)
  const { data } = made
  const level = (high: number) => Math.round(clamp(high / TALL) * 255)
  for (const { line } of plan.shores) over(made, line, 0, (x, z, at) => { if (inside(line, x, z)) data[at] = data[at + 2] = level(plan.ground(x, z)) })
  const cell = SPAN / size
  for (const bag of bags) {
    for (const shade of bag.shades) {
      if ('edge' in shade) over(made, shade.edge, 0, (x, z, at) => { if (inside(shade.edge, x, z)) data[at] = Math.max(data[at], level(shade.high)) })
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
  return made
}

const [SETTS, FLAGS, LAWN, EARTH] = [0, 1, 2, 3]
const CHANNEL = { setts: SETTS, flags: FLAGS, lawn: LAWN, earth: EARTH }
/** Metres either side of an edge over which a channel goes from nothing to full. The edge itself is at a half, so it stays sharp close to. */
const SOFT = 1.3

/** How the ground is laid: red setts, green flagstones, blue lawn, alpha bare earth, each as how far within it a dot lies. */
export function drawPaints(size: number, plan: Plan, bags: readonly Bag[], built: (from: Plan['streets'][number]['from']) => boolean): Sheet {
  const made = sheet(size)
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
  return made
}

export function textureOf({ size, data }: Sheet) {
  const texture = new DataTexture(data, size, size, RGBAFormat)
  Object.assign(texture, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy: 8, needsUpdate: true })
  return texture
}
