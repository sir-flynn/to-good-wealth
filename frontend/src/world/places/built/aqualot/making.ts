import type { Made } from '../kind'
import { fromRock, ROCK, rockHalf, SEABED, TURN } from './measures'
import { sea } from './sea'
import { aboard } from './aboard'
import { slopes } from './land'
import { rock } from './rock'
import { KEPT, light, shore } from './shore'
import { streetLights, town } from './town'
import { yacht } from './yacht'

/** Aqualot at anchor off Monaco. */
export const made: Made = {
  turn: TURN,
  has: ['sea'],
  clears: [{ at: [0, 0], within: 2600, of: ['houses', 'streets', 'hedges'] }, { at: ROCK.middle, within: 430, of: ['trees'] }],
  ground(u, v, y) {
    // the floor of the sea lies level round her, and deep enough under everything that floats
    if (y < 0) return Math.hypot(u, v) < 700 ? SEABED : Math.min(y, SEABED)
    // the Rock has upright sides, which no survey has: the land round it is let down, and the Rock itself is built
    const [along, out] = fromRock(u, v)
    const beyond = Math.abs(out) - rockHalf(along)
    if (along > ROCK.long + 130 || along < -ROCK.long || beyond > 130) return y
    return beyond < 0 || out > 0 || along > ROCK.long * 0.7 ? SEABED : Math.min(y, 4)
  },
  look: { land: { base: ['#6c7650', 0.7] } },
  build(work) {
    sea(work)
    yacht(work)
    aboard(work)
    rock(work)
    // all that stands ashore stands on the slopes as they are drawn
    const ashore = { ...work, at: slopes(work) }
    const beads = streetLights(ashore)
    shore(ashore, beads)
    town(ashore, KEPT)
    light(work, beads)
  },
}
