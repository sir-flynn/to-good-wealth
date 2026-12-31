import type { Kit } from '../../kit/building/Kit'
import type { Wall } from '../../kit/building/Walls'
import { BAY, BLOCKS, BUFF, EAVE, FIRST, FOOT, GROUND, HARL, HIGH, MIDDLE, SECOND, SHADED, side, under, windowAt } from './measures'
import { dormers } from './roofs'
import { bay, dress, pipe, plain } from './walls'

/** How far the pedimented middle stands out. */
const OUT = 0.55

/** The long front towards the lawn: a pedimented middle with seven windows on either hand, and a pavilion at each end. */
export function gardenFront(k: Kit) {
  centre(k)
  pavilion(k, 14, 18.95)
  pavilion(k, 10, 64.75)
  { // the recess at its west end
    const W = side(HIGH, 16)
    plain(k, W, [GROUND, FIRST, SECOND].map((row) => windowAt(W, row, 11.7)))
    dormers(k, W, EAVE, [[11.75]], [])
    pipe(k, W, 14.1)
  }
  { // and at its east end, with a bow at the corner
    const W = side(HIGH, 8)
    const wide = { w: 1.75, sw: 0.95 }
    plain(k, W, [GROUND, FIRST, SECOND].map((row) => windowAt(W, row, 70.75)))
    bay(k, W, 74.5, [2.6, 1.35, 1.75], FOOT, under(EAVE), [GROUND, FIRST, SECOND].map((row) => ({ ...row, ...wide })), { cornice: EAVE, round: true })
    dormers(k, W, EAVE, [[74.5], [70.9]], [[71.6, 1.3, 1]])
  }
}

function centre(k: Kit) {
  const W = side(HIGH, 12)
  const s = W.along(MIDDLE)
  plain(k, W, [4.0, 6.33, 8.66, 11.0, 13.3, 15.6, 17.95].flatMap((c) => [-1, 1].flatMap((g) => [windowAt(W, SECOND, MIDDLE + g * c), windowAt(W, FIRST, MIDDLE + g * c)])),
    { from: 5.2, plinth: false, quoins: [false, false] })
  const narrow = { w: 0.62, y0: 10.35, y1: 11.95, nx: 2, floor: 2, sill: false }
  k.front('stone', W, 5.2, EAVE - 0.3, [{ s, w: 1.12, y0: 9.95, y1: 12.0, floor: 2, sill: false }, { ...narrow, s: s - 1.45 }, { ...narrow, s: s + 1.45 }], BAY, OUT, s - 3.45, s + 3.45)
  for (const g of [-1, 1]) {
    const p = s + g * 2.95
    k.block('stone', W, p - 0.5, p + 0.5, 5.2, 11.2, 0, OUT + 0.2, BAY)
    k.block('stone', W, p - 0.6, p + 0.6, 11.2, 11.55, 0, OUT + 0.34, BUFF)
    k.block('stone', W, p - 0.46, p + 0.46, 11.55, 12.3, 0, OUT + 0.16, BAY)
    k.block('stone', W, s + g * 0.86 - 0.12, s + g * 0.86 + 0.12, 9.95, 12.2, 0, OUT + 0.1, BUFF)
  }
  pediment(k, W, s)
  carving(k, W, s)
  bay(k, W, MIDDLE, [2.45, 1.45, 0.95], 5.2, 9.35, [{ y0: 6.4, y1: 8.6, floor: 1, w: 1.7, sw: 0.72 }], { parapet: 0.9, base: OUT })
  dormers(k, W, EAVE, [[59.7], [55.3, 'arch'], [50.6], [45.8, 'arch'], [37.9, 'arch'], [33.1], [28.4, 'arch'], [24.2]],
    [[59.5], [55.0], [50.5], [45.7, 1.45], [41.85], [38.0, 1.45], [33.2], [28.7], [24.5]])
  for (const c of [23.65, 60.05]) pipe(k, W, c, 6.4)
}

function pediment(k: Kit, W: Wall, s: number) {
  k.block('stone', W, s - 3.75, s + 3.75, 12.3, 12.62, 0, OUT + 0.42, BUFF)
  k.block('stone', W, s - 3.95, s + 3.95, 12.62, 13.0, 0, OUT + 0.62, BUFF)
  for (let i = 0; i < 17; i++) {
    const q = s - 3.52 + i * 0.44
    k.block('stone', W, q - 0.1, q + 0.1, 12.36, 12.56, OUT + 0.42, OUT + 0.56, BLOCKS, 't')
  }
  const [half, rise, foot, steps] = [3.95, 2.35, 13, 18]
  const R = (half * half + rise * rise) / (2 * rise)
  const middle = foot + rise - R
  const turn = Math.asin(half / R)
  const at = (t: number, r: number, out: number) => W.at(s + Math.sin(t) * r, Math.max(foot, middle + Math.cos(t) * r), out)
  const [r1, r2] = [R - 0.62, R - 0.2]
  for (let i = 0; i < steps; i++) {
    const a = -turn + 2 * turn * i / steps
    const b = -turn + 2 * turn * (i + 1) / steps
    const band = (from: number, outA: number, to: number, outB: number, colour: string) => k.quad('stone', at(b, from, outA), at(a, from, outA), at(a, to, outB), at(b, to, outB), colour)
    band(r1, OUT + 0.5, r2, OUT + 0.6, BUFF)
    band(r2, OUT + 0.78, R, OUT + 0.78, '#a08f74')
    band(R, OUT + 0.78, R, -1.9, '#7e7a72')
    band(r2, OUT + 0.6, r2, OUT + 0.78, SHADED)
    band(r1, OUT, r1, OUT + 0.5, SHADED)
    const below = (t: number) => W.at(s + Math.sin(t) * r1, foot, OUT + 0.04)
    k.quad('stone', below(b), below(a), at(a, r1, OUT + 0.04), at(b, r1, OUT + 0.04), BAY)
  }
}

/** A plain shield between scrolls, standing in for the arms that are really carved there. */
function carving(k: Kit, W: Wall, s: number) {
  const SIDES = 10
  const lump = (x: number, y: number, rx: number, ry: number, h: number) => {
    const at = (t: number, size: number, out: number) => W.at(s + x + Math.cos(t) * rx * size, y + Math.sin(t) * ry * size, OUT + 0.04 + out * 0.6)
    for (let i = 0; i < SIDES; i++) {
      const [a, b] = [i / SIDES * Math.PI * 2, (i + 1) / SIDES * Math.PI * 2]
      k.quad('stone', at(b, 1, 0), at(a, 1, 0), at(a, 0.7, h), at(b, 0.7, h), '#8f7d5b')
      k.tri('stone', at(b, 0.7, h), at(a, 0.7, h), at(0, 0, h * 1.15), '#a08c67')
    }
  }
  lump(0, 13.95, 0.5, 0.62, 0.3)
  for (const g of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const f = i / 8
      const x = 0.55 + f * 1.95
      lump(g * x, 13.42 + Math.sin(f * 7) * 0.13 + (1 - f) * 0.45, 0.24 - f * 0.1, 0.2 - f * 0.08, 0.22 - f * 0.1)
    }
    lump(g * 0.4, 14.5, 0.2, 0.17, 0.2)
  }
}

/** The pavilion on one side of the high part's outline. The two short walls beside it are blank. */
function pavilion(k: Kit, i: number, middle: number) {
  const W = side(HIGH, i)
  const s = W.along(middle)
  const beside = [-1, 1].flatMap((g) => [FIRST, SECOND].map((row) => windowAt(W, row, middle + g * 2.3)))
  plain(k, W, [windowAt(W, SECOND, middle), windowAt(W, FIRST, middle, { y0: 5.95, y1: 8.62, w: 1.1, sill: false }), ...beside])
  for (const g of [-1, 1]) k.block('stone', W, s + g * 0.65 - 0.1, s + g * 0.65 + 0.1, 6.1, 8.75, 0, 0.09, BUFF)
  k.block('stone', W, s - 0.8, s + 0.8, 8.75, 9.05, 0, 0.12, BUFF)
  k.block('stone', W, s - 1.05, s + 1.05, 9.05, 9.25, 0, 0.3, BUFF)
  bay(k, W, middle, [3.1, 2.0, 1.55], FOOT, 5.4, [{ y0: 1.25, y1: 4.45, floor: 0, front: 2, w: 1.55, sw: 1.05 }], { parapet: 0.9 })
  dormers(k, W, EAVE, [[middle, 'arch', 2.75, 3]], [])
  k.group = 'stone'
  for (const j of [i - 1, i + 1]) {
    const B = side(HIGH, j)
    k.front('harl', B, FOOT, under(EAVE), [], HARL)
    dress(k, B, EAVE, { quoins: [false, false] })
  }
}
