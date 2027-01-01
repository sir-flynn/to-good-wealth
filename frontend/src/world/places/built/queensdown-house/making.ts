import type { Made } from '../kind'
import { House } from './casements'
import { downs } from './downs'
import { garden } from './garden'
import { gallop } from './gallop'
import { house } from './house'
import { ground } from './land'
import { TURN } from './measures'
import { paint } from './paint'
import { roofs } from './roof'
import { string } from './string'
import { rough } from './turf'

/** Queensdown House on its down, with the first lot going up the gallop. */
export const made: Made = {
  turn: TURN,
  clears: [{ at: [0, 0], within: 1500 }],
  finer: { step: 3, reach: 63 },
  ground: (u, v, y) => ground(u, v, y),
  look: { land: { base: ['#66853a', 0.9], tufts: ['120,122,66', '86,100,48', '150,142,84'] } },
  near: { x: -900, z: -900, span: 1800 },
  build(work) {
    const k = new House(work.random)
    k.fine = work.detail.mouldings
    house(k, work)
    k.group = 'own roof'
    roofs(k)
    garden(k, work)
    gallop(k, work)
    downs(k, work)
    for (const { group, finish, shape } of k.raise()) work.to.add(shape, { name: `${group} ${finish}`, frame: 'building', finish, casts: finish !== 'window', receives: group !== 'own rails' })
    string(work)
    rough(work)
  },
  paint,
}
