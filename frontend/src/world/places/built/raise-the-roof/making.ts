import { PlaneGeometry } from 'three'
import { fromGeometry } from '../../kit/shape'
import type { Made } from '../kind'
import { around, paintAround } from './around'
import { church } from './church'
import { landAt } from './land'
import { candles, goods, life } from './life'
import { fineOf, FLOOR, TURN } from './measures'
import { bedrock, pool } from './rock'
import { Sheets } from './sheets'
import { newRoof } from './timber'

/** The church of Saint George at Lalibela, cut down into the rock, and the new roof over it. */
export const made: Made = {
  turn: TURN,
  clears: [{ at: [0, 0], within: 92 }, { at: [0, 0], within: 300, of: ['houses'] }],
  finer: { step: 1.8, reach: 36 },
  ground(u, v, given, was) {
    if (Math.hypot(u, v) > 80) return given
    const zero = was(0, 0)
    return zero + landAt(u, v, given - zero)
  },
  look: {
    land: { base: ['#77673f', 0.72], road: '#a07c64', pavement: '#a5866c' },
    trees: [{ kind: 'birch', share: 0.4, tint: [0.48, 0.64, 0.82], high: [11, 40] }, { kind: 'acacia', share: 0.3, high: [0, 11] }, { kind: 'olive', share: 0.25, high: [0, 9] }, { kind: 'cypress', share: 0.05 }],
    town: { walls: ['#a87a5a', '#96694e', '#b98d6a', '#8d5c4a'], roofs: ['#a9adad', '#b8bab8', '#97938d', '#9a7b66'], pitched: 1, tiles: 'seamed', storey: 2.6, most: 7 },
  },
  near: { x: -150, z: -150, span: 300 },
  build(work) {
    const { k, at, to, detail } = work
    const fine = fineOf(detail)
    const zero = at(0, 0) - FLOOR + 0.6
    const sheets = new Sheets()
    bedrock(sheets, zero, at, fine)
    church(sheets, zero, fine)
    const { middle: [pu, pv], side, water } = pool(sheets, zero, fine)
    to.add(fromGeometry(new PlaneGeometry(side, side).rotateX(-Math.PI / 2).translate(pu, water, pv), ['position', 'normal']), { name: 'own pool water', frame: 'building', finish: 'old water', receives: true })
    newRoof(k, to, zero, fine)
    goods(k, sheets, zero, fine)
    life(work, zero, fine)
    candles(work, sheets, zero)
    around(work, sheets, zero, fine)
    sheets.setDown(to)
  },
  paint: paintAround,
}
