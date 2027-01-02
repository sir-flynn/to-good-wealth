import type { Kit } from '../../kit/building/Kit'
import { shapeOf, values } from '../../kit/shape'
import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import type { Baker } from './bake'
import { BACK, CEILING, EAVES, EDGE, FIRST, FRAME, POSTS, ROOF, SECOND, SLAB, STOREYS } from './measures'

// Three open glass floors, the far-reaching roof, and the great picture frame that stands out from them.

const [PLASTER, CEDAR, BRONZE, SOFFIT] = ['#e4dfd3', '#b2835a', '#2b2724', '#b4845a']
const LINE = '#ffe2bd'
type Span = readonly [from: number, to: number]
/** A box from its spans, closed on every side. */
export const put = (k: Kit, stuff: string, [u0, u1]: Span, [y0, y1]: Span, [v0, v1]: Span, colour: string, skip = '') => k.box(stuff, [u0, y0, v0], [u1, y1, v1], colour, skip)

/** Flat sheets of glass, which have a finish of their own. */
export class Panes {
  private readonly position: number[] = []
  private readonly normal: number[] = []

  upright([u0, v0]: readonly [number, number], [u1, v1]: readonly [number, number], [y0, y1]: Span) {
    const long = Math.hypot(u1 - u0, v1 - v0)
    const n = [-(v1 - v0) / long, 0, (u1 - u0) / long]
    for (const [u, y, v] of [[u0, y0, v0], [u1, y0, v1], [u1, y1, v1], [u0, y0, v0], [u1, y1, v1], [u0, y1, v0]]) {
      this.position.push(u, y, v)
      this.normal.push(...n)
    }
  }

  raise({ to }: Work) {
    to.add(shapeOf({ position: values(this.position, 3), normal: values(this.normal, 3) }), { name: 'own glass', frame: 'building', finish: 'clear' })
  }
}

/** One storey's glass walls in their thin dark frames. The middle three on the ground floor are slid open. */
function glazing(k: Kit, panes: Panes, { u: [u0, u1], y, front, bays }: (typeof STOREYS)[number], ground: boolean) {
  const T = 0.06
  const wide = (u1 - u0) / bays
  const bar = (u: number, v: number) => put(k, 'bronze', [u - T / 2, u + T / 2], y, [v - T, v + T], BRONZE)
  const rail = (a: Span, v: Span) => { for (const at of [y[0], y[1] - 0.09]) put(k, 'bronze', a, [at, at + 0.09], v, BRONZE) }
  for (let i = 0; i <= bays; i++) if (!ground || i < 2 || i > 4) bar(u0 + wide * i, front)
  rail([u0, u1], [front - T, front + T])
  for (let i = 0; i < bays; i++) {
    const open = ground && i > 1 && i < 5
    if (!open) panes.upright([u0 + wide * i, front], [u0 + wide * (i + 1), front], y)
  }
  if (ground) for (const [u, v] of [[u0 + wide * 1.86, front - 0.14], [u0 + wide * 1.74, front - 0.26], [u0 + wide * 5.14, front - 0.14]]) { // the leaves that have slid aside
    bar(u, v)
    panes.upright([Math.min(u, u0 + wide * (u < 0 ? 1 : 6)), v], [Math.max(u, u0 + wide * (u < 0 ? 1 : 6)), v], y)
  }
  for (const u of [u0, u1]) {
    for (const v of [BACK + 0.1, (BACK + front) / 2, front]) bar(u, v)
    rail([u - T, u + T], [BACK, front])
    panes.upright(u > 0 ? [u, front] : [u, BACK], u > 0 ? [u, BACK] : [u, front], y)
  }
}

/** The floors and the roof, which reach past the glass. */
function floors(k: Kit, work: Work) {
  const fascia = (u: Span, y: number, front: number) => {
    put(k, 'plaster', u, [y - SLAB, y], [BACK - 0.35, front], PLASTER)
    if (work.detail.mouldings) put(k, 'plaster', [u[0] - 0.03, u[1] + 0.03], [y - 0.1, y + 0.012], [BACK - 0.38, front + 0.03], '#dcd6c9') // a drip along the edge
  }
  fascia([-11, 13.8], FIRST, EDGE)
  fascia([-13.4, 14.7], SECOND, EDGE)
  const [l, r, b] = [-15, 15.8, BACK - 1.5]
  put(k, 'plaster', [l, r], [CEILING + 0.02, ROOF], [b, EAVES], PLASTER, 'b')
  k.quad('boards', [l, CEILING + 0.02, b], [r, CEILING + 0.02, b], [r, CEILING + 0.02, EAVES], [l, CEILING + 0.02, EAVES], SOFFIT)
  put(k, 'lamp', [4.9, r - 0.3], [CEILING - 0.02, CEILING + 0.02], [EAVES - 0.28, EAVES - 0.2], LINE)
  // the roof is a garden: low herbs in a shallow tray, behind a rim of pale stone
  k.cap('sedum', [[l + 0.3, b + 0.3], [r - 0.3, b + 0.3], [r - 0.3, EAVES - 0.3], [l + 0.3, EAVES - 0.3]], ROOF + 0.1, '#7c855a')
  for (const [u, v] of [[[l, r], [EAVES - 0.3, EAVES]], [[l, r], [b, b + 0.3]], [[l, l + 0.3], [b, EAVES]], [[r - 0.3, r], [b, EAVES]]] as const) put(k, 'plaster', u, [ROOF, ROOF + 0.14], v, PLASTER)
  // three posts of timber from the terrace to the roof, and the glass rails between them
  for (const u of POSTS) put(k, 'battens', [u, u + 0.5], [0, CEILING + 0.02], [-2.5, -2.05], CEDAR)
}

function rails(k: Kit, panes: Panes) {
  for (const [y, left, right] of [[FIRST, -10.9, 13.7], [SECOND, -13.3, 14.6]] as const) {
    for (const [u0, u1] of [[left, FRAME.u[0]], [FRAME.u[1], right]] as const) {
      panes.upright([u0, EDGE - 0.1], [u1, EDGE - 0.1], [y, y + 1.05])
      put(k, 'bronze', [u0, u1], [y, y + 0.07], [EDGE - 0.14, EDGE - 0.06], BRONZE)
      put(k, 'bronze', [u0, u1], [y + 1.04, y + 1.07], [EDGE - 0.12, EDGE - 0.08], '#4b443d')
    }
    for (const u of [left, right]) {
      panes.upright([u, BACK + 1], [u, EDGE - 0.1], [y, y + 1.05])
      put(k, 'bronze', [u - 0.04, u + 0.04], [y, y + 0.07], [BACK + 1, EDGE - 0.1], BRONZE)
    }
  }
}

/** The picture frame: cedar battens on every side, a line of light round its front, and within it the balcony with its fire. */
function frame(k: Kit, work: Work) {
  const { u: [l, r], y: [low, high], v: [back, front], thick: t } = FRAME
  put(k, 'battens', [l, l + t], [low, high], [back, front], CEDAR)
  put(k, 'battens', [r - t, r], [low, high], [back, front], CEDAR)
  put(k, 'battens', [l + t, r - t], [high - t, high], [back, front], CEDAR)
  put(k, 'battens', [l + t, r - t], [low, low + t], [back, front], CEDAR)
  const [w, out] = [0.12, 0.05]
  for (const [u, y] of [[[l, r], [high - w, high]], [[l, r], [low, low + w]], [[l, l + w], [low, high]], [[r - w, r], [low, high]]] as const) put(k, 'lamp', u, y, [front - 0.02, front + out], LINE)
  for (const u of [-4.2, -1.3, 1.6]) put(k, 'boards', [u - 0.09, u + 0.09], [high - t - 0.34, high - t], [back + 0.1, front - 0.25], '#4a3526')
  // the floor of the balcony, its trough of stone with a bed of dark glass, and the thin rail behind the flames
  const sill = low + t
  put(k, 'boards', [l + t, r - t], [sill, sill + 0.04], [back, -0.35], '#8d6748', 'b')
  const [a, b] = [-5.8, 3.2]
  for (const [u, v] of [[[a - 0.14, b + 0.14], [-0.12, -0.02]], [[a - 0.14, b + 0.14], [0.42, 0.52]], [[a - 0.14, a], [-0.02, 0.42]], [[b, b + 0.14], [-0.02, 0.42]]] as const) put(k, 'plaster', u, [sill, sill + 0.24], v, '#4b4540')
  k.quad('gravel', [a, sill + 0.17, 0.42], [b, sill + 0.17, 0.42], [b, sill + 0.17, -0.02], [a, sill + 0.17, -0.02], '#2a2422')
  const posts = work.detail.mouldings ? 10 : 6
  for (let i = 0; i <= posts; i++) {
    const u = l + t + 0.05 + (r - l - 2 * t - 0.14) * i / posts
    put(k, 'bronze', [u, u + 0.04], [sill, sill + 0.92], [-0.44, -0.4], '#5c4a38')
  }
  put(k, 'bronze', [l + t, r - t], [sill + 0.9, sill + 0.95], [-0.45, -0.39], '#5c4a38')
  if (work.detail.mouldings) for (const y of [0.3, 0.6]) put(k, 'bronze', [l + t, r - t], [sill + y, sill + y + 0.015], [-0.43, -0.41], '#5c4a38')
  // at the second floor a slim dark parapet
  put(k, 'boards', [l + t, r - t], [SECOND - 0.02, SECOND + 0.86], [EDGE - 0.1, EDGE], '#3a2c23')
  put(k, 'bronze', [l + t, r - t], [SECOND + 0.86, SECOND + 0.9], [EDGE - 0.14, EDGE + 0.04], BRONZE)
}

/** Sheets of flame, one behind another, and small ones across them for whoever looks along the trough. */
function fire({ to, detail }: Work) {
  const [position, across]: number[][] = [[], []]
  const y = FRAME.y[0] + FRAME.thick + 0.17
  const sheet = (from: Point, [du, dv]: readonly [number, number], high: number, layer: number) => {
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      position.push(from[0] + du * s, y + t * high, from[2] + dv * s)
      across.push(s * Math.hypot(du, dv) + from[0], t, layer)
    }
  }
  const layers = detail.garden === 'whole' ? 5 : 4
  for (let i = 0; i < layers; i++) sheet([-5.8, 0, 0.04 + i * 0.32 / (layers - 1)], [9, 0], 0.9 - i * 0.27 / (layers - 1), i * 3 / (layers - 1))
  for (let i = 0; i < 30; i++) sheet([-5.65 + i * 0.3, 0, -0.02], [0, 0.44], 0.8, 5 + i * 1.7)
  to.add(shapeOf({ position: values(position, 3), across: values(across, 3) }), { name: 'own fire', frame: 'building', finish: 'flame' })
}

/** Soft light in the air: round the frame, over the fire, and under the eaves. */
export function glows({ to }: Work, more: readonly { at: Point; wide: number; high: number; colour: readonly [number, number, number]; strength: number; flat?: boolean }[]) {
  const [position, across, tint]: number[][] = [[], [], []]
  const corner = (p: Point, s: number, t: number, strength: number, colour: readonly number[]) => {
    position.push(...p)
    across.push(s, t, strength)
    tint.push(...colour)
  }
  for (const { at: [u, y, v], wide, high, colour, strength, flat } of more) {
    for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) corner(flat ? [u + s * wide, y, v - t * high] : [u + s * wide, y + t * high, v], s, t, strength, colour)
  }
  // along each side of the frame, strongest on the line itself
  const { u: [l, r], y: [low, high], v: [, front] } = FRAME
  const [R, V] = [0.85, front + 0.08]
  const ring: [number, number][] = [[l + 0.06, low + 0.06], [r - 0.06, low + 0.06], [r - 0.06, high - 0.06], [l + 0.06, high - 0.06]]
  ring.forEach(([u0, y0], i) => {
    const [u1, y1] = ring[(i + 1) % 4]
    const long = Math.hypot(u1 - u0, y1 - y0)
    const [nu, ny] = [(y1 - y0) / long, -(u1 - u0) / long]
    for (const side of [1, -1]) {
      const p = (u: number, y: number, out: number): Point => [u + nu * out * side, y + ny * out * side, V]
      for (const [which, out] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) corner(p(which ? u1 : u0, which ? y1 : y0, out * R), 0, out, 0.34, [1, 0.7, 0.4])
    }
  })
  to.add(shapeOf({ position: values(position, 3), across: values(across, 3), tint: values(tint, 3) }), { name: 'own glows', frame: 'building', finish: 'haze' })
}

export function house(work: Work, { k }: Baker) {
  const panes = new Panes()
  k.group = 'own house'
  k.fine = work.detail.mouldings
  STOREYS.forEach((each, i) => glazing(k, panes, each, !i))
  floors(k, work)
  rails(k, panes)
  k.group = 'own frame'
  frame(k, work)
  panes.raise(work)
  fire(work)
}
