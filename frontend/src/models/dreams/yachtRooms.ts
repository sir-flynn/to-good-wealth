import { Vector3 } from 'three'
import type { Half } from '../../world/places/built/aqualot/lines'
import { box } from '../sculpt/box'
import { finish } from '../sculpt/finish'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { cap, type Fine, moved, paced, pane } from './yachtSkin'

// Her rooms behind glass that runs from deck to ceiling. By day the glass is dark, and once the lamps burn somebody is at home, though not in every room.

/** Glass with a room behind it that is too far off, or too plain, to be looked into. */
export const panes = finish('#35233f', 0.1, { glow: 1 })
const wall = finish('#5b3f4b', 0.8, { glow: 1 })
const ceiling = finish('#7a5b58', 0.9, { glow: 1.3 })
const floor = finish('#6d5148', 0.55, { glow: 0.5 })
const divider = finish('#4a3446', 0.8, { glow: 0.55 })
const frame = finish('#2b1c38', 0.4)
const sofa = finish('#8a7488', 0.9, { glow: 0.25 })

const hash = (a: number, b: number) => {
  const t = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return t - Math.floor(t)
}
/** How brightly a room is lit at its floor and under its ceiling. `share` is how many of them are. */
export function glowOf(room: number, side: number, share: number): readonly [number, number] {
  const lit = hash(room + 3, side)
  const level = lit < share ? 0.75 + 0.55 * hash(room, side + 1) : lit < share + 0.25 ? 0.22 : 0.05
  return [level * 0.62, level * 1.25]
}

export interface Storey {
  /** Where the glass stands. */
  line: readonly Half[]
  from: number
  to: number
  /** How many of its rooms are lit, and aft of which station all of them are. */
  lit: number
  open: number
  /** How far in the wall behind the rooms is. */
  deep?: number
}

/** One storey of glass all round, with what is to be seen in it. */
export function storey(s: Sculptor, glass: Sculptor, fine: Fine, { line, from, to, lit, open, deep = 2.7 }: Storey): void {
  const high = fine === 'high'
  const own = paced(line, high ? 1.5 : fine === 'low' ? 2.6 : 3.6)
  const back = moved(own, -deep)
  const ROOM = high ? 4 : 2
  for (const side of [-1, 1]) own.slice(1).forEach(([x1, w1], i) => {
    const [x0, w0] = own[i]
    const room = Math.floor(i / ROOM)
    const bright = x0 < open ? [0.8, 1.45] as const : glowOf(room, side + from, lit)
    const turned = <T,>(four: readonly [T, T, T, T]) => (side > 0 ? four : [four[1], four[0], four[3], four[2]])
    const sheet = ([a, aw]: Half, [b, bw]: Half) => turned([[a, from, side * aw], [b, from, side * bw], [b, to, side * bw], [a, to, side * aw]] as const)
    if (!high) return pane(s, sheet(own[i], own[i + 1]), panes, bright)
    pane(glass, sheet(own[i], own[i + 1]), panes)
    pane(s, sheet(back[i], back[i + 1]), wall, bright)
    const level = (y: number, skin: typeof floor, share: number) => pane(s, turned(y === from
      ? [[x0, y, side * w0], [x1, y, side * w1], [back[i + 1][0], y, side * back[i + 1][1]], [back[i][0], y, side * back[i][1]]]
      : [[back[i][0], y, side * back[i][1]], [back[i + 1][0], y, side * back[i + 1][1]], [x1, y, side * w1], [x0, y, side * w0]] as const), skin, [share, share])
    level(from, floor, bright[0] * 0.55)
    level(to, ceiling, bright[1] * 1.1)
    if (i > 0 && i % ROOM === 0 && x0 >= open) pane(s, [[x0, from, side * (w0 - 0.25)], [back[i][0], from, side * back[i][1]], [back[i][0], to, side * back[i][1]], [x0, to, side * (w0 - 0.25)]], divider)
    // something to sit on along the wall, with a lamp beside it
    const [mx, mw] = [(back[i][0] + back[i + 1][0]) / 2, (back[i][1] + back[i + 1][1]) / 2]
    if (i % ROOM === 1 && w0 > 2 && bright[1] > 0.5) {
      box(s, [mx - 1, mx + 1], [from, from + 0.75], [side * (mw + 0.75) - 0.45, side * (mw + 0.75) + 0.45], sofa)
      box(s, [mx + 1.3, mx + 1.55], [from + 1.15, from + 1.5], [side * (mw + 0.6) - 0.13, side * (mw + 0.6) + 0.13], P.bulb)
    }
  })
  if (fine === 'far') return
  // a slender bar between the panes
  own.forEach(([x, w], i) => {
    if (w < 0.05 || (high && i % 2)) return
    const t = high ? 0.055 : 0.08
    for (const side of [-1, 1]) for (const [a, b] of [[t, 0], [0, t]]) {
      const [p, q] = [new Vector3(x - a, from, side * w - b * side), new Vector3(x + a, from, side * w + b * side)]
      pane(s, [p.toArray(), q.toArray(), [q.x, to, q.z], [p.x, to, p.z]], frame)
    }
  })
  if (high) cap(s, back, to - 0.01, ceiling, { glow: 0.3 })
}
