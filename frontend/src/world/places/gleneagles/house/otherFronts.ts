import type { Kit } from '../../kit/building/Kit'
import { GLAZING, type Opening, type Wall } from '../../kit/building/Walls'
import { BAY, BUFF, EAVE, FIRST, FOOT, GROUND, HARL, HIGH, type Row, SECOND, SHADED, side, under, windowAt } from './measures'
import { dormer, dormers } from './roofs'
import { bay, pipe, plain } from './walls'

const ABOVE = [FIRST, SECOND]
const EACH = [GROUND, FIRST, SECOND]
/** The top row where the floors behind it lie a little higher. */
const RAISED = { y0: 10.3 }
const all = (W: Wall, rows: Row[], places: number[], more: Partial<Opening> = {}) => places.flatMap((place) => rows.map((row) => windowAt(W, row, place, more)))

/** The front with the door in it. The tower stands before it between v 63.9 and 71.7. */
export function entranceFront(k: Kit) {
  const W = side(HIGH, 17)
  plain(k, W, [
    windowAt(W, GROUND, 86.0), ...all(W, ABOVE, [72.95, 76.6, 82.6, 86.0, 49.7, 58.9, 61.6]), ...all(W, [GROUND], [46.0, 47.9, 49.9, 59.1, 61.4], { w: 0.86, nx: 2 }),
    ...all(W, ABOVE, [46.1 - 0.42, 46.1 + 0.42], { w: 0.6, nx: 2 }),
  ])
  bay(k, W, 78.9, [5.6, 4.0, 1.9], FOOT, 5.35, [{ y0: 1.2, y1: 4.35, floor: 0, front: 3, w: 1.75, sw: 1.1 }], { parapet: 0.92 })
  bay(k, W, 79.6, [2.05, 1.1, 1.0], 5.4, under(EAVE), ABOVE.map((row) => ({ ...row, w: 1.45, sw: 0.86 })), { cornice: EAVE })
  bay(k, W, 54.5, [2.6, 1.45, 1.15], FOOT, under(EAVE), [{ ...GROUND, w: 1.55, sw: 0.9 }, ...ABOVE.map((row) => ({ ...row, w: 1.7, sw: 0.95 }))], { cornice: EAVE })
  dormers(k, W, EAVE, [[86.0], [82.6], [79.5, 'arch', 2.6, 3], [75.9], [61.2], [58.3], [54.6, 'point', 2.6, 3], [50.6], [47.2]],
    [[85.0, 1.45], [82.1], [78.6], [75.4, 1.45], [60.9, 1.45], [57.8, 1.45], [54.0], [50.0], [47.0, 1.45]])
  for (const c of [74.5, 84.6, 63.0, 45.2]) pipe(k, W, c)
}

/** The block to the west: its end faces the lawn. */
export function westEnd(k: Kit) {
  const W = side(HIGH, 18)
  const door = { y0: 0.1, w: 1.15, nx: 2, type: GLAZING.door, sill: false }
  plain(k, W, [windowAt(W, GROUND, 5.25), windowAt(W, GROUND, 7.65, door), windowAt(W, GROUND, -4.4, door), ...all(W, ABOVE, [-2.9, 0.65, 4.1, 7.55])])
  bay(k, W, 0.85, [2.9, 1.95, 1.2], FOOT, 5.3, [{ y0: 1.1, y1: 4.05, floor: 0, front: 2, w: 1.5, sw: 0.85 }], { parapet: 0.88 })
  dormers(k, W, EAVE, [[-0.4], [3.6], [7.2]], [[1.6], [5.4]])
  pipe(k, W, -5.3)
  pipe(k, W, 8.9)
}

/** Its long side: narrow lights in twos and threes, two bays, and an arched door. */
export function westSide(k: Kit) {
  const W = side(HIGH, 19)
  const thin = { w: 0.86, nx: 2 }
  plain(k, W, [
    windowAt(W, GROUND, 35.2, { type: GLAZING.door, y0: 0.2, y1: 3.9, w: 1.2, nx: 2, sill: false }), ...all(W, ABOVE, [41.2, 39.4, 34.6, 32.3, 29.9, 24.4, 22.4, 20.4, 18.2], thin),
    ...all(W, [GROUND], [32.6, 30.6, 24.6], thin), ...all(W, [SECOND], [11.5, 7, 2.5], RAISED),
  ])
  for (const c of [39.9, 20.4]) bay(k, W, c, [2.7, 1.55, 1.3], FOOT, 5.3, [{ y0: 1.1, y1: 4.05, floor: 0, w: 1.7, sw: 0.95 }], { parapet: 0.88 })
  const s = W.along(35.2)
  const at = (t: number, r: number, out: number) => W.at(s - Math.cos(t) * r, 4.2 + Math.sin(t) * r * 0.62, out)
  for (const g of [-0.9, 0.9]) k.block('stone', W, s + g - 0.15, s + g + 0.15, 0, 4.2, 0, 0.35, BAY)
  for (let i = 0; i < 8; i++) {
    const [a, b] = [Math.PI * i / 8, Math.PI * (i + 1) / 8]
    k.quad('stone', at(b, 0.8, 0.8), at(a, 0.8, 0.8), at(a, 1.25, 0.8), at(b, 1.25, 0.8), BUFF)
    k.quad('stone', at(b, 1.25, 0.8), at(a, 1.25, 0.8), at(a, 1.25, 0), at(b, 1.25, 0), BUFF)
    k.quad('stone', at(b, 0.8, 0), at(a, 0.8, 0), at(a, 0.8, 0.8), at(b, 0.8, 0.8), SHADED)
  }
  dormers(k, W, EAVE, [[40.6, 'flat', 3.0, 3], [34.6], [31.6, 'point'], [28.4], [22.4, 'flat', 3.0, 3], [18.4]],
    [[39.2, 1.45], [35.8, 1.45], [32.6, 1.45], [29.6, 1.45], [23.4], [19.2]])
  for (const c of [36.8, 26.8]) pipe(k, W, c)
}

export function eastFront(k: Kit) {
  const W = side(HIGH, 7)
  const wide = { w: 1.8, sw: 0.95 }
  const openings = [85.3, 81.6, 75.3, 71.6, 67.9, 64.1, 60.4, 50.8, 47.2, 44.1].flatMap((c) => all(W, c < 61 ? [FIRST, SECOND, GROUND] : ABOVE, [c]))
  plain(k, W, [...openings, ...all(W, [SECOND], [39, 35, 32], RAISED)])
  bay(k, W, 78.3, [1.95, 1.05, 0.95], 5.5, under(EAVE), ABOVE.map((row) => ({ ...row, w: 1.5, sw: 0.85 })), { cornice: EAVE })
  bay(k, W, 55.4, [2.45, 1.4, 1.3], FOOT, under(EAVE), EACH.map((row) => ({ ...row, ...wide })), { cornice: EAVE })
  dormers(k, W, EAVE, [[82.6], [78.4, 'arch', 2.6, 3], [74.6], [67.6], [64.0], [60.5], [55.6, 'point', 2.6, 3], [52.0], [48.4], [45.0]],
    [[82.4], [77.4], [68.8, 1.45], [65.6, 1.45], [62.6], [55.8], [52.4, 1.45], [49.2]])
  for (const c of [84.0, 58.2, 42.9]) pipe(k, W, c)
}

/** The sides of the court and the back. No photograph shows them, so their windows are spaced evenly. */
export function courtyard(k: Kit) {
  const sides: [y0: number, roofed: boolean, floors: Row[]][] = [
    [FOOT, false, EACH], [4, true, [SECOND]], [5.5, false, [SECOND]], [5.5, true, ABOVE], [5.5, true, ABOVE], [5.5, true, ABOVE], [FOOT, false, []],
  ]
  sides.forEach(([y0, roofed, floors], i) => {
    const W = side(HIGH, i)
    const n = Math.max(1, Math.round(W.length / 3.6))
    const middles = Array.from({ length: n }, (_, q) => (q + 0.5) * W.length / n)
    k.group = 'stone'
    k.front('harl', W, y0, under(EAVE), middles.flatMap((s) => floors.map((row) => ({ ...row, s }))), HARL)
    if (roofed) middles.slice(1, -1).forEach((s, q) => {
      dormer(k, W, s, EAVE)
      if (q % 2 === 0) dormer(k, W, s, EAVE, { level: 1 })
    })
  })
}
