import type { Spot } from '../../kit/building/Faces'
import { column, entablature, surround } from '../../kit/building/classical'
import { arc, type Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, wall } from '../../kit/building/Walls'
import { rect } from '../curves'
import type { Work } from '../kind'
import { SHADE, WHITE } from './measures'

const PAINT = 'painted'

/** A low covered walk with columns towards the garden and a terrace on its roof. */
function walk(k: Kit, u0: number, u1: number, [v0, v1]: readonly [number, number], floor: number, top: number, fine: boolean) {
  k.box('paving', [u0, floor - 2, v0], [u1, floor + 0.08, v1 + 0.4], '#c9bfae')
  const back = wall([u1, v0 + 3.4], [u0, v0 + 3.4])
  const n = Math.round((u1 - u0) / 3.6)
  const step = (u1 - u0) / n
  k.front(PAINT, back, floor, top - 0.5, Array.from({ length: n }, (_, i): Opening => ({ s: (i + 0.5) * step, w: 1.5, y0: floor + 0.2, y1: floor + 2.75, nx: 3, ny: 4, type: GLAZING.sashes, sill: false })), WHITE)
  k.front(PAINT, wall([u0, v0], [u1, v0]), floor - 1.5, top, Array.from({ length: n }, (_, i): Opening => ({ s: (i + 0.5) * step, w: 1.2, y0: floor + 1.3, y1: floor + 2.9, nx: 3, ny: 3 })), WHITE)
  for (let i = 0; i <= n; i++) column(k, PAINT, [Math.min(u1 - 0.35, Math.max(u0 + 0.35, u0 + i * step)), v1 - 0.3], floor, top - 0.72, 0.24, WHITE, fine ? 12 : 8)
  k.box(PAINT, [u0, top - 0.72, v0], [u1, top - 0.05, v1], WHITE, '')
  k.box(PAINT, [u0, top - 0.24, v0 - 0.25], [u1, top, v1 + 0.28], WHITE, '')
  k.cap('paving', rect(u0, v0 - 0.2, u1, v1 + 0.2), top + 0.01, '#b98d78')
  for (const line of [[[u1, v1], [u0, v1]], [[u0, v0], [u1, v0]]] as Spot[][]) k.parapet(line, top, { style: 'turned', h: 0.95, colour: WHITE, finish: PAINT })
}

/** A white office of one storey or two, with a cornice, a balustrade and a low roof behind it. */
function office(k: Kit, outline: Spot[], floor: number, top: number, storeys: number, bay: number) {
  outline.forEach((a, i) => {
    const W = wall(a, outline[(i + 1) % outline.length])
    const n = Math.floor(W.length / bay) || (W.length > 1.9 ? 1 : 0)
    const high = (top - 0.9 - floor) / storeys
    const openings = Array.from({ length: n * storeys }, (_, j): Opening => {
      const [f, s] = [Math.floor(j / n), (j % n + 0.5) * W.length / n]
      return { s, w: Math.min(1.3, W.length / n * 0.55), y0: floor + f * high + high * 0.2, y1: floor + f * high + high * 0.84, nx: 3, ny: 4, floor: f }
    })
    k.front(PAINT, W, floor - 2.5, top - 0.6, openings, WHITE)
    if (k.fine) for (const each of openings) surround(k, W, each, each.floor ? 'plain' : 'hood')
  })
  entablature(k, outline, top - 1.1, 1.1, { closed: true, blocks: 0 })
  k.parapet(outline, top, { closed: true, style: 'turned', h: 0.95, colour: WHITE, finish: PAINT })
  k.cap('seamed', outline, top + 0.05, '#a7a7a3')
}

/** The West Wing with its rounded office, the East Wing as it stood for most of a century, and the walks that lead to both. */
export function wings({ k, detail }: Work) {
  k.group = 'own wings'
  const fine = detail.mouldings
  walk(k, -64.4, -26.2, [-5.9, 4.7], -1.5, 2.3, fine)
  walk(k, 26.2, 62, [-6.6, 4.2], -1.7, 2.3, fine)
  const bow = arc([-74.7, 31.4], 4.6, 0.95, -0.95, 7)
  office(k, [[-110, -6], [-64.6, -6], [-64.6, 33.6], ...bow, [-110, 33.6]], -1.8, 4.6, 1, 4)
  k.group = 'own west roof'
  const [a, b, c, d]: Spot[] = rect(-105, -1, -70, 27)
  const [low, high] = [4.7, 7]
  const ridge: [Spot, Spot] = [[-94, 13], [-81, 13]]
  const up = ([u, v]: Spot, y: number) => [u, y, v] as const
  k.quad('seamed', up(d, low), up(c, low), up(ridge[1], high), up(ridge[0], high), '#8f9092')
  k.quad('seamed', up(b, low), up(a, low), up(ridge[0], high), up(ridge[1], high), '#8f9092')
  k.tri('seamed', up(c, low), up(b, low), up(ridge[1], high), '#8f9092')
  k.tri('seamed', up(a, low), up(d, low), up(ridge[0], high), '#8f9092')
  k.group = 'own wings'
  office(k, rect(62, -21, 86, 16), -2, 7.6, 2, 3.7)
  k.box(PAINT, [66, 7.6, -14], [82, 9.4, 8], SHADE)
}
