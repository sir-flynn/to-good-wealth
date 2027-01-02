import { type Kit, offset } from '../../kit/building/Kit'
import type { Point, Spot } from '../../kit/building/Faces'
import type { Wall } from '../../kit/building/Walls'
import { DECK, LEAD, SLATE, WHITE } from './measures'

const CHEEK = '#cfcfc9'
const TOP = '#c6c7c3'
const FLASHING = '#a9aaa8'
const HIP = '#5f6168'

/** Slates that kick out at the foot, and then rise steeply to a flat deck of lead. */
export function mansard(k: Kit, outline: readonly Spot[], eave: number, deck: number, inset: number) {
  k.group = 'roof'
  const rings = ([[0.16, eave + 0.2], [-0.3, eave + 1.05], [-inset, deck]] as const).map(([out, y]) => ({ at: offset(outline, out), y }))
  const n = outline.length
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const across = Math.abs(outline[j][0] - outline[i][0]) > Math.abs(outline[j][1] - outline[i][1])
    const along = ([u, v]: Spot) => (across ? u : v)
    for (const r of [1, 2]) {
      const [{ at: A, y: y0 }, { at: B, y: y1 }] = [rings[r - 1], rings[r]]
      const h = Math.hypot(y1 - y0, inset)
      const corner = ([u, v]: Spot, y: number): Point => [u, y, v]
      k.quad('slate', corner(A[j], y0), corner(A[i], y0), corner(B[i], y1), corner(B[j], y1), SLATE,
        [[along(A[j]), y0], [along(A[i]), y0], [along(B[i]), y0 + h], [along(B[j]), y0 + h]])
    }
    // lead over the hips and valleys, seen from both sides
    const [{ at: A, y: y0 }, { at: B, y: y1 }] = [rings[1], rings[2]]
    const beside = ([u, v]: Spot, y: number, d: number): Point => [u + d, y + 0.05, v + d]
    for (const e of [0.08, -0.08]) k.quad('lead', beside(A[j], y0, -e), beside(A[j], y0, e), beside(B[j], y1, e), beside(B[j], y1, -e), HIP)
  }
  k.sweep('lead', offset(outline, -inset + 0.06), [[-0.02, deck - 0.12], [0.08, deck - 0.08], [0.08, deck + 0.1], [-0.12, deck + 0.14], [-0.2, deck + 0.02]], LEAD)
  k.cap('lead', offset(outline, -inset), deck, '#74777c')
}

type Head = 'flat' | 'arch' | 'point'
/** Dormers at the eaves: where each stands, the shape of its head, its width, and how many lights it has. */
export type Below = readonly [place: number, head?: Head, w?: number, lights?: number]
/** The smaller ones above them. */
export type Above = readonly [place: number, w?: number, lights?: number]

interface Dormer { level?: 0 | 1; w?: number; lights?: number; head?: Head; deck?: number; floor?: number }

export function dormer(k: Kit, W: Wall, s: number, eave: number, { level = 0, w = level ? 1.98 : 2.42, lights = 2, head = 'flat', deck = DECK, floor = 3 }: Dormer = {}) {
  k.group = 'dormers'
  const y0 = level ? eave + 3.42 : eave + 0.62
  const y1 = level ? eave + 5.28 : eave + 2.92
  /** How far back the slates have gone at a height. */
  const deep = (y: number) => 0.3 + Math.max(0, y - eave - 1) * 0.6
  const foot = (y: number) => -deep(y)
  const out = level ? foot(y0) + 0.12 : -0.12
  const back = -Math.min(deep(y1 + 0.2), deep(deck)) - 0.1
  const [a, b] = [s - w / 2, s + w / 2]
  const [gap, edge] = [0.13, 0.15]
  const each = (w - edge * 2 - gap * (lights - 1)) / lights
  k.face('white', W, a, b, y0, y0 + 0.2, out, WHITE)
  k.face('white', W, a, b, y1 - 0.2, y1, out, WHITE)
  let x = a
  for (let i = 0; i <= lights; i++) {
    const post = i === 0 || i === lights ? edge : gap
    k.block('white', W, x, x + post, y0 + 0.2, y1 - 0.2, out - 0.1, out, WHITE, 'tb')
    if (i < lights) k.pane(W, x + post, x + post + each, y0 + 0.2, y1 - 0.2, out - 0.09, { nx: each > 0.62 ? 3 : 2, ny: 4, floor: floor + level })
    x += post + each
  }
  k.block('white', W, a - 0.1, b + 0.1, y0 - 0.08, y0 + 0.03, out - 0.1, out + 0.12, WHITE)
  for (const [c, f] of [[a, 1], [b, -1]]) { // the cheeks run back into the slates, and lead fans out at the foot
    const [p0, p1, p2, p3] = [W.at(c, y0, out), W.at(c, y0, foot(y0) - 0.1), W.at(c, y1, foot(y1) - 0.1), W.at(c, y1, out)]
    if (f > 0) k.quad('white', p0, p1, p2, p3, CHEEK)
    else k.quad('white', p1, p0, p3, p2, CHEEK)
    const [q, z, t] = [W.at(c - f * 0.36, y0, foot(y0) + 0.05), W.at(c, y0, foot(y0) + 0.05), W.at(c, y1, foot(y1) + 0.05)]
    if (f > 0) k.tri('lead', z, q, t, FLASHING)
    else k.tri('lead', q, z, t, FLASHING)
  }
  k.block('white', W, a - 0.06, b + 0.06, y1, y1 + 0.07, back, out + 0.06, WHITE)
  k.block('white', W, a - 0.13, b + 0.13, y1 + 0.07, y1 + 0.17, back, out + 0.15, WHITE)
  if (head === 'arch') archedHead(k, W, s, w, y1, out, back)
  if (head === 'point') pointedHead(k, W, a, b, y1, out, back)
}

function archedHead(k: Kit, W: Wall, s: number, w: number, y1: number, out: number, back: number) {
  const [r, steps] = [w * 0.31, 8]
  const at = (t: number, o: number, size = 1) => W.at(s - Math.cos(t) * r * size, y1 + 0.17 + Math.sin(t) * r * 0.62 * size, o)
  for (let i = 0; i < steps; i++) {
    const [t0, t1] = [Math.PI * i / steps, Math.PI * (i + 1) / steps]
    k.tri('white', W.at(s, y1 + 0.17, out + 0.05), at(t0, out + 0.05), at(t1, out + 0.05), WHITE)
    k.quad('white', at(t1, out + 0.2, 1.12), at(t0, out + 0.2, 1.12), at(t0, back, 1.12), at(t1, back, 1.12), TOP)
    k.quad('white', at(t1, out + 0.2, 0.94), at(t0, out + 0.2, 0.94), at(t0, out + 0.2, 1.12), at(t1, out + 0.2, 1.12), WHITE)
  }
}

function pointedHead(k: Kit, W: Wall, a: number, b: number, y1: number, out: number, back: number) {
  const [foot, top, front] = [y1 + 0.2, y1 + 0.2 + 0.62, out + 0.16]
  const s = (a + b) / 2
  const [A, B, T] = [W.at(a, foot, front), W.at(b, foot, front), W.at(s, top, front)]
  const [A2, B2, T2] = [W.at(a, foot, back), W.at(b, foot, back), W.at(s, top, back)]
  k.tri('white', B, A, T, WHITE)
  k.quad('white', B, T, T2, B2, TOP)
  k.quad('white', T, A, A2, T2, TOP)
}

/** Both rows of dormers along a wall. */
export function dormers(k: Kit, W: Wall, eave: number, below: readonly Below[], above: readonly Above[], deck = DECK, floor = 3) {
  for (const [place, head, w, lights] of below) dormer(k, W, W.along(place), eave, { head, w, lights, deck, floor })
  for (const [place, w, lights] of above) dormer(k, W, W.along(place), eave, { level: 1, w, lights, deck, floor })
}
