import type { Made } from '../kind'
import { air } from './air'
import { growing, shades } from './growing'
import { grounds, paintGrounds, plain } from './grounds'
import { life } from './life'
import { TURN } from './measures'
import { others } from './others'
import { temple } from './temple'

/** The Sulamani temple at Bagan, at sunrise. */
export const made: Made = {
  turn: TURN,
  clears: [{ at: [0, 0], within: 470 }, { at: [0, 0], within: 6000, of: ['houses'] }],
  ground: plain,
  look: { land: { base: ['#a5905c', 0.35] }, trees: [{ kind: 'broad', share: 0.8, tint: [1.25, 1.12, 0.75] }, { kind: 'olive', share: 0.2, tint: [1.2, 1.1, 0.8] }] },
  near: { x: -106, z: -106, span: 212 },
  build(work) {
    temple(work)
    grounds(work)
    others(work)
    growing(work)
    life(work)
    air(work)
  },
  paint: (pen) => paintGrounds(pen, shades()),
}
