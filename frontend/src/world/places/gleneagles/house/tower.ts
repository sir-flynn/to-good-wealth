import { type Kit, offset } from '../../kit/building/Kit'
import { BLOCKS, BUFF, CHIMNEY, FOOT, HARL, LEAD, type Row, side, SLATE, TOWER, WHITE, windowAt } from './measures'
import { bay } from './walls'

const TOP = 20.55
/** Where the flag flies. */
export const FLAGPOLE = [12, 67.8] as const

/** The entrance tower, with its flagpole. */
export function tower(k: Kit) {
  const W = side(TOWER, 3)
  const middle = 67.8
  const high = { y0: 19.15, y1: 20.42, w: 1.02, floor: 5, head: true }
  const pair = (row: Omit<Row, 'w'>) => [66.45, 69.15].map((place) => windowAt(W, { ...row, w: 0.96 }, place, { head: true }))
  k.group = 'stone'
  k.front('harl', W, 5.4, TOP, [windowAt(W, high, middle), ...pair({ y0: 13.35, y1: 15.25, floor: 3 }), ...pair({ y0: 10.55, y1: 11.95, floor: 2 })], HARL)
  k.block('stone', W, W.along(68.4), W.along(67.2), 17.3, 18.4, 0, 0.12, BUFF)
  k.block('stone', W, W.along(70.5), W.along(65.1), 12.35, 12.6, 0, 0.1, BUFF)
  bay(k, W, middle, [2.8, 1.6, 1.25], 5.4, 9.5, [{ y0: 6.55, y1: 8.8, floor: 1, w: 1.9, sw: 0.98 }], { parapet: 0.9 })
  k.front('harl', side(TOWER, 2), FOOT, TOP, [windowAt(side(TOWER, 2), high, 11.9)], HARL)
  k.front('harl', side(TOWER, 0), FOOT, TOP, [{ ...high, s: 4.1 }], HARL)
  k.front('harl', side(TOWER, 1), 12, TOP, [{ ...high, s: 3.9 }], HARL)
  TOWER.forEach((_, i) => { for (const end of ['near', 'far'] as const) k.quoin(side(TOWER, i), end, i === 1 ? 14 : 0.6, TOP) })
  k.sweep('stone', TOWER, [[0, 18.62], [0.12, 18.68], [0.12, 18.9], [0, 18.96]], BUFF)
  k.sweep('stone', TOWER, [[0.02, TOP - 0.02], [0.02, 20.9], [0.16, 20.95], [0.2, 21.2], [0.5, 21.4], [0.86, 21.52], [0.92, 21.78], [0.3, 21.95]], '#a08e72')
  TOWER.forEach((_, i) => {
    const Q = side(TOWER, i)
    const n = Math.floor(Q.length / 0.5)
    for (let q = 0; q <= n; q++) k.block('stone', Q, q * Q.length / n - 0.12, q * Q.length / n + 0.12, 21.2, 21.42, 0.2, 0.58, BLOCKS, 't')
  })
  k.parapet(offset(TOWER, 0.02), 21.9, { closed: true, style: 'baluster', h: 1.35 })
  k.cap('lead', TOWER, 21.95, '#74777c')
  for (const [u, v] of offset(TOWER, -0.2)) k.box('stone', [u - 0.55, 21.9, v - 0.55], [u + 0.55, 23.42, v + 0.55], '#a08e72')
  k.group = 'flag'
  k.lathe('white', ...FLAGPOLE, [[0.09, 21.9], [0.05, 32.4], [0, 32.5]], WHITE, 6)
}

/** The two stair towers behind the long wings. */
export function stairTowers(k: Kit) {
  for (const [u0, v0, u1, v1] of [[14.8, 21.2, 24.6, 31.2], [61.6, 20.4, 71.6, 30.8]]) {
    const outline = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const
    k.group = 'stone'
    outline.forEach((_, i) => {
      const W = side(outline, i)
      k.front('harl', W, 4, 20.2, [13.6, 17.4].flatMap((y) => [-2.2, 2.2].map((s) => ({ s: W.length / 2 + s, w: 1.05, y0: y, y1: y + 1.9, floor: 4 }))), HARL)
      k.quoin(W, 'near', 12, 20.2)
      k.quoin(W, 'far', 12, 20.2)
    })
    k.sweep('stone', outline, [[0, 20.0], [0.2, 20.2], [0.75, 20.45], [0.85, 20.7], [0, 20.8]], BUFF)
    k.group = 'roof'
    k.sweep('slate', outline, [[0.7, 20.72], [-2.9, 22.9]], SLATE)
    k.sweep('stone', offset(outline, -3), [[0, 22.7], [0, 23.4], [0.12, 23.45], [0.12, 23.6], [-0.2, 23.6]], CHIMNEY)
    k.cap('lead', offset(outline, -3), 23.5, LEAD)
  }
}
