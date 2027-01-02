import type { Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { type Opening, wall } from '../../kit/building/Walls'
import type { Work } from '../kind'
import { COLOURS, CORNICE, EAST, floor, NORTH, SOUTH, SUNK, WING } from './measures'
import { band } from './parts'

// The ballroom wing of 1931, in the taste of its own time: flat, buff and red, over a tall base of polished pale stone.

const { ballroom, buff, stone } = COLOURS
const PALE = '#d8d0bf'
const RED = '#9c5a42'

function front(k: Kit) {
  const W = wall([WING, NORTH], [EAST, NORTH])
  const BASE = 6.9
  const step = W.length / 5
  const bays = [0, 1, 2, 3, 4].map((i) => (i + 0.5) * step)
  const was = k.trim
  k.trim = { finish: 'ashlar', colour: stone, reveal: '#a79d8b' }
  const low: Opening[] = bays.map((s, i) => (i === 2 ? { s, w: 2.6, y0: 0.05, y1: 3.4, nx: 4, ny: 3, floor: 0, recess: 0.5, sill: false } : { s, w: 2.5, y0: 1, y1: 4.9, nx: 4, ny: 5, floor: 0, recess: 0.3 }))
  k.front('ashlar', W, -SUNK, BASE, low, PALE)
  k.block('gloss', W, 0, W.length, -0.1, 0.5, 0, 0.05, COLOURS.granite)
  k.sweep('ashlar', [W.spot(0), W.spot(W.length)], [[0, BASE - 0.5], [0.1, BASE - 0.45], [0.1, BASE - 0.2], [0.22, BASE - 0.1], [0.22, BASE + 0.05], [0, BASE + 0.1]], stone, false)
  const openings: Opening[] = []
  const floors = [0, 1, 2, 3].map((f) => BASE + 0.75 + f * 3.55)
  for (const s of bays) for (const [f, y] of floors.entries()) for (const side of [-1, 1]) openings.push({ s: s + side * 0.95, w: 1.5, y0: y, y1: y + 2.05, nx: 3, ny: 4, floor: f + 2, recess: 0.16 })
  k.front('brick', W, BASE, CORNICE + 0.2, openings, ballroom)
  for (const s of bays) { // red brick between the two windows and under them, so that every bay is one tall stripe
    k.block('brick', W, s - 0.16, s + 0.16, BASE + 0.1, CORNICE - 0.9, 0, 0.07, RED)
    for (const y of floors.slice(1)) for (const side of [-1, 1]) k.face('brick', W, s + side * 0.95 - 0.75, s + side * 0.95 + 0.75, y - 1.3, y - 0.18, 0.02, RED)
    for (const side of [-1, 1]) k.block('ashlar', W, s + side * 1.84 - 0.12, s + side * 1.84 + 0.12, BASE + 0.1, CORNICE - 0.9, 0, 0.09, buff)
  }
  k.trim = was
  const line: Spot[] = [W.spot(0), W.spot(W.length)]
  k.sweep('ashlar', line, [[0, CORNICE - 0.9], [0.12, CORNICE - 0.8], [0.12, CORNICE - 0.5], [0.34, CORNICE - 0.3], [0.34, CORNICE], [0, CORNICE + 0.05]], stone, false)
  k.sweep('brick', line, [[0, CORNICE], [0, CORNICE + 1], [0.06, CORNICE + 1.02], [0.06, CORNICE + 1.14], [-0.35, CORNICE + 1.16], [-0.35, CORNICE + 0.2]], buff, false)
  // the door to the ballroom: a flat canopy of bronze and glass, lit from below
  const s = bays[2]
  k.block('gloss', W, s - 1.9, s + 1.9, 3.55, 3.95, 0, 1.7, '#4b3a26')
  k.block('gilt', W, s - 1.92, s + 1.92, 3.68, 3.76, 1.68, 1.73, COLOURS.gilt)
  k.quad('lit', W.at(s + 1.8, 3.54, 0), W.at(s - 1.8, 3.54, 0), W.at(s - 1.8, 3.54, 1.62), W.at(s + 1.8, 3.54, 1.62), '#ffdca4')
  // three storeys over it, each a step back
  for (let i = 0; i < 3; i++) {
    const back = 2.5 * (i + 1)
    const S = wall([WING, NORTH + back], [EAST, NORTH + back])
    const y = CORNICE + 0.1 + i * 3.1
    k.cap('lead', [S.spot(0, 2.5), S.spot(S.length, 2.5), S.spot(S.length, 0), S.spot(0, 0)], y + 0.05, '#8a8782')
    k.front('brick', S, y, y + 3.1, bays.flatMap((at) => [-1, 1].map((side): Opening => ({ s: at + side * 0.95, w: 1.5, y0: y + 0.7, y1: y + 2.5, nx: 3, ny: 3, floor: 6 }))), ballroom)
    k.sweep('ashlar', [S.spot(0), S.spot(S.length)], [[0, y + 2.95], [0.16, y + 3], [0.16, y + 3.3], [-0.3, y + 3.32], [-0.3, y + 3.05]], stone, false)
  }
  const last = CORNICE + 0.1 + 9.3
  k.cap('lead', [[WING, NORTH + 7.5], [EAST, NORTH + 7.5], [EAST, SOUTH], [WING, SOUTH]], last, '#7d7f82')
  for (let i = 0; i < 3; i++) { // its flanks over the slates of the old house and over the neighbour, in the same steps
    const [v, y] = [NORTH + 2.5 * (i + 1), CORNICE + 0.1 + i * 3.1]
    k.front('brick', wall([WING, SOUTH], [WING, v]), y, y + 3.1, [], ballroom)
    k.front('brick', wall([EAST, v], [EAST, SOUTH]), y, y + 3.1, [], ballroom)
  }
}

/** The party wall in the east and the long back on the mews, which nobody comes to see: plain brick with the windows that it has. */
function backs(k: Kit) {
  const side = wall([EAST, NORTH], [EAST, SOUTH])
  k.front('brick', side, -SUNK, CORNICE + 0.2, [], '#8d6a54')
  const top = CORNICE + 9.4
  const back = wall([EAST, SOUTH], [WEST_END, SOUTH])
  const openings: Opening[] = []
  for (let i = 0; i < 20; i++) for (let f = 0; f < 6; f++) if (f || i % 4) openings.push({ s: 2 + i * 3.85, w: 1.2, y0: floor(f) + 1, y1: floor(f) + 2.8, nx: 2, ny: 4, floor: f })
  k.front('brick', back, -SUNK, CORNICE - 1, openings, '#8f6450')
  band(k, [back.spot(0), back.spot(back.length)], CORNICE - 1.1, { colour: '#77503e', out: 0.2 })
  k.front('brick', wall([EAST, SOUTH], [WING, SOUTH]), CORNICE - 1, top, [], '#8d6a54')
}
const WEST_END = -39

export function wing({ k }: Work) {
  k.group = 'own ballroom wing'
  front(k)
  k.group = 'own backs'
  backs(k)
}
