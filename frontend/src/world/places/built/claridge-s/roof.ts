import { Faces, type Point, type Spot } from '../../kit/building/Faces'
import { soffit } from '../../kit/building/classical'
import { type Kit, offset } from '../../kit/building/Kit'
import { type Opening, type Wall, wall } from '../../kit/building/Walls'
import type { Stand } from '../../kit/parts'
import { rect } from '../curves'
import type { Work } from '../kind'
import { ATTIC, COLOURS, CORNICE, EAST, MIDDLE, NORTH, SLATES, SOUTH, TOP, TOWER, WEST, WHITE1, WHITE2, WING } from './measures'
import { casement, setDown } from './parts'

// Everything over the cornice of the old house: an attic behind the iron verandah, steep slates with white dormers between tall stacks, and
// the white storeys of our own day, each a step further back.

const { brick, slate, white, lead } = COLOURS
const sides = (ring: readonly Spot[]) => ring.map((a, i) => wall(a, ring[(i + 1) % ring.length]))

/** A white dormer with a small pediment, on the slope of a roof that leans back by `lean` for each metre of height. */
export function dormer(k: Kit, W: Wall, s: number, y: number, lean: number, { w = 1.25, h = 1.75, colour = white as string } = {}) {
  const [half, back] = [w / 2, -(h + 0.9) * lean - 0.15]
  const front = 0.06
  k.pane(W, s - half + 0.14, s + half - 0.14, y + 0.3, y + h, front - 0.05, { nx: 2, ny: 3, floor: 6 })
  for (const side of [-1, 1]) k.block('painted', W, s + side * (half - 0.07) - 0.07, s + side * (half - 0.07) + 0.07, y, y + h, back, front, colour, 'bt')
  if (k.fine) k.block('painted', W, s - half, s + half, y + 0.08, y + 0.3, front - 0.1, front + 0.06, colour)
  k.block('painted', W, s - half - 0.1, s + half + 0.1, y + h, y + h + 0.16, back, front + 0.12, colour)
  const at = (along: number, up: number, out: number) => W.at(s + along, y + h + 0.16 + up, out)
  const e = half + 0.14
  k.tri('painted', at(e, 0, front + 0.06), at(-e, 0, front + 0.06), at(0, 0.5, front + 0.06), colour)
  k.quad('lead', at(0, 0.56, front + 0.16), at(-e, 0, front + 0.16), at(-e, 0, back), at(0, 0.56, back), slate)
  k.quad('lead', at(e, 0, front + 0.16), at(0, 0.56, front + 0.16), at(0, 0.56, back), at(e, 0, back), slate)
  if (k.fine) for (const side of [-1, 1]) { // and the thin edge of its little roof
    const [a, b] = side < 0 ? [-e, 0] : [0, e]
    const up = (p: number) => 0.56 * (1 - Math.abs(p) / e)
    k.quad('painted', at(b, up(b) - 0.1, front + 0.16), at(a, up(a) - 0.1, front + 0.16), at(a, up(a) + 0.02, front + 0.16), at(b, up(b) + 0.02, front + 0.16), colour)
  }
}

/** A stack of brick with a moulded head. Its pots go on their own list. */
export function stack(k: Kit, pots: Stand[], [u, v]: Spot, foot: number, top: number, [wide, deep]: Spot, n: number, colour: string = brick) {
  const ring = rect(u - wide / 2, v - deep / 2, u + wide / 2, v + deep / 2)
  for (const W of sides(ring)) k.face('brick', W, 0, W.length, foot, top, 0, colour)
  k.sweep('brick', ring, [[0, top - 0.75], [0.1, top - 0.65], [0.1, top - 0.45], [0.02, top - 0.4], [0.02, top - 0.25], [0.16, top - 0.12], [0.16, top], [-0.1, top + 0.08]], colour)
  k.cap('lead', ring, top + 0.06, '#5a524c')
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5
    pots.push({ at: [u + (wide > deep ? t * (wide - 0.2) : 0), top + 0.05, v + (wide > deep ? 0 : t * (deep - 0.2))], size: [1, 0.85 + (i * 7 % 5) * 0.09, 1] })
  }
}

export const pot = (fine: boolean, far = false) => (k: Faces) => k.lathe('painted', 0, 0, far && !fine ? [[0.17, 0], [0.16, 0.84]] : fine ? [[0.17, 0], [0.15, 0.12], [0.13, 0.7], [0.18, 0.74], [0.18, 0.84], [0.11, 0.86], [0.1, 0.6]] : [[0.17, 0], [0.13, 0.7], [0.18, 0.84], [0.04, 0.84]], '#b98d5e', fine ? 8 : far ? 4 : 5)

function slates(k: Kit, pots: Stand[]) {
  const ring = rect(WEST + 1.5, NORTH + 1.75, WING, SOUTH - 1.5)
  k.cap('lead', rect(WEST, NORTH, WING, SOUTH), CORNICE + 0.18, lead)
  sides(ring).forEach((W, i) => {
    if (i === 1) return // the wing stands against it
    const n = Math.round(W.length / 3.6)
    const openings = Array.from({ length: n }, (_, j): Opening => casement((j + 0.5) * W.length / n, 1.3, CORNICE + 0.75, CORNICE + 2.75, { floor: 6 }))
    k.front('brick', W, CORNICE, ATTIC, openings, brick)
    k.sweep('lead', [W.spot(0), W.spot(W.length)], [[0, ATTIC - 0.25], [0.3, ATTIC - 0.12], [0.34, ATTIC + 0.06], [-0.1, ATTIC + 0.1]], '#d5d1c5', false)
  })
  const lean = 0.42
  const inner = offset(ring, -(SLATES - ATTIC) * lean)
  ring.forEach((a, i) => {
    const j = (i + 1) % 4
    const up = ([u, v]: Spot, y: number): Point => [u, y, v]
    const W = wall(a, ring[j])
    k.quad('slate', up(ring[j], ATTIC), up(a, ATTIC), up(inner[i], SLATES), up(inner[j], SLATES), slate, [[-W.length, 0], [0, 0], [0, 3.2], [-W.length, 3.2]])
    if (i === 1) return
    const n = Math.round(W.length / 3.6)
    for (let m = 0; m < n; m++) {
      const s = (m + 0.5) * W.length / n
      const [u, v] = W.spot(s)
      if (v < NORTH + 4 && (u < TOWER.middle[0] + 5 || Math.abs(u - (MIDDLE.from + MIDDLE.to) / 2) < 5.4)) continue // the tower and the gable are before it
      if (u < WEST + 3 && v < TOWER.middle[1] + 7) continue
      dormer(k, W, s, ATTIC + 0.12, lean)
    }
  })
  k.sweep('lead', inner, [[0.05, SLATES - 0.08], [0.1, SLATES + 0.06], [-0.1, SLATES + 0.14]], '#7d8084')
  k.cap('lead', inner, SLATES + 0.05, lead)
  const line = NORTH + 3.3
  for (const u of [-28.6, -23, -17.2, -3.8, 1.9, 7.7, 13.4]) stack(k, pots, [u, line], ATTIC - 0.5, ATTIC + 5, [2.3, 1.15], 5)
  for (const v of [-7.6, 1.2, 10, 18]) stack(k, pots, [WEST + 3.1, v], ATTIC - 0.5, ATTIC + 5, [1.15, 2.3], 5)
}

/** One of the white storeys: glass between slim posts under a thin roof that stands out, and a terrace before it with clipped hedges. */
function pale(k: Kit, box: readonly [number, number, number, number], y0: number, y1: number, out = 0.8, hedged = 0) {
  const ring = rect(...box)
  const Ws = sides(ring)
  Ws.forEach((W) => {
    const n = Math.max(1, Math.round(W.length / 3))
    const step = W.length / n
    k.front('painted', W, y0, y1 - 0.3, Array.from({ length: n }, (_, i) => ({ s: (i + 0.5) * step, w: step - 0.5, y0: y0 + 0.15, y1: y1 - 0.5, nx: 2, ny: 1, floor: 7, sill: false, recess: 0.16 })), white)
    if (k.fine) for (let i = 0; i <= n; i++) k.block('painted', W, Math.max(0, i * step - 0.06), Math.min(W.length, i * step + 0.06), y0, y1 - 0.3, out - 0.3, out - 0.18, white, 'bt')
  })
  k.sweep('painted', ring, [[0, y1 - 0.3], [out, y1 - 0.3], [out + 0.03, y1 - 0.06], [out - 0.02, y1]], white)
  const roof = offset(ring, out - 0.02)
  k.cap('lead', roof, y1, '#8d8f90')
  if (!hedged) return
  const edge = offset(ring, hedged)
  for (const W of sides(edge)) {
    const n = Math.max(1, Math.round(W.length / 4.4))
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i + 0.1) * W.length / n, (i + 0.9) * W.length / n]
      k.block('painted', W, a, b, y0, y0 + 0.45, -0.55, 0, white)
      k.block('hedge', W, a + 0.05, b - 0.05, y0 + 0.4, y0 + 1.05, -0.5, -0.05, '#3c5a2c')
    }
  }
}

function terraces(k: Kit) {
  pale(k, [WEST + 6, NORTH + 6.5, EAST - 5.5, SOUTH - 5.5], SLATES, WHITE1, 0.8, 1.9)
  pale(k, [WEST + 9.5, NORTH + 9.5, EAST - 8.5, SOUTH - 8.5], WHITE1, WHITE2, 0.8, 1.9)
  pale(k, [-20, NORTH + 13, EAST - 14, SOUTH - 11.5], WHITE2, WHITE2 + 3.4, 0.7, 2)
  pale(k, [-16, NORTH + 15.5, EAST - 18, SOUTH - 13.5], WHITE2 + 3.4, TOP - 0.8, 0.6)
  // a small house of glass at the west end, among the hedges
  const [u0, v0, u1, v1] = [WEST + 11, NORTH + 15, WEST + 17, SOUTH - 14]
  const ring = rect(u0, v0, u1, v1)
  for (const W of sides(ring)) k.face('curtain', W, 0, W.length, WHITE2, WHITE2 + 2.9, 0, '#9aa7a6')
  k.sweep('painted', ring, [[0, WHITE2 + 2.9], [0.5, WHITE2 + 2.95], [0.5, WHITE2 + 3.1], [-1, WHITE2 + 3.4]], white)
  soffit(k, 'painted', offset(ring, 0.5), WHITE2 + 2.94, '#cfcabd')
  k.cap('lead', offset(ring, -1), WHITE2 + 3.4, '#b9b8b2')
  // what a great hotel needs on top: a lift house and its cooling plant behind a screen
  k.box('painted', [-4, TOP - 0.8, NORTH + 20], [6, TOP + 1.3, SOUTH - 18], '#cfccc3')
  k.box('seamed', [9, TOP - 0.8, NORTH + 19], [16, TOP + 0.7, SOUTH - 18], '#a7a9a8')
}

export function roof(work: Work) {
  const { k, to, flowers, whole, random } = work
  const pots: Stand[] = []
  k.group = 'own roof'
  slates(k, pots)
  k.group = 'own terraces'
  terraces(k)
  setDown(to, 'pots', pot(k.fine, true), pots)
  // green hangs over the parapet of the tower
  const [u, v] = TOWER.middle
  const greens = ['#3e5f2c', '#4f7136', '#2f4c26', '#5c7f42']
  const spots = Array.from({ length: whole ? 620 : 130 }, () => {
    const a = random() * Math.PI * 2
    const r = TOWER.across / 2 / Math.cos(((a + Math.PI / 8) % (Math.PI / 4)) - Math.PI / 8)
    const hang = random() * (0.45 + 0.55 * Math.abs(Math.sin(a * 5) * Math.cos(a * 3 + 1))) // longer here and there
    return { at: [u + Math.sin(a) * (r + 0.05 + hang * 0.12), v + Math.cos(a) * (r + 0.05 + hang * 0.12)] as const, y: TOWER.high + 0.1 - hang * 1.3 + (hang < 0.15 ? 0.1 : 0), size: (whole ? 0.3 : 0.55) * (0.8 + random() * 0.6), colour: greens[Math.floor(random() * 4)] }
  })
  flowers(spots, 'hedge', true)
}
