import { PlaneGeometry } from 'three'
import { fromGeometry } from '../../kit/shape'
import type { Made } from '../kind'
import { cabin } from './cabin'
import { dock } from './dock'
import { daybreak, farShore, mists, mountains, sheet } from './far'
import { shaped } from './land'
import { TURN } from './measures'
import { plane } from './plane'
import { paintGround, shoreline } from './shore'
import { Solid } from './Solid'
import { plantWoods, woods } from './trees'

/** A log cabin among tall trees on the shore of a mountain lake, with its dock, a float plane, and somebody fishing. */
export const made: Made = {
  turn: TURN,
  // no house or street of the map's stands near, and the lake is our own, all of it
  clears: [{ at: [0, 0], within: 900, of: ['trees'] }, { at: [0, 0], within: 420 }, { at: [0, 0], within: 90_000, of: ['water'] }],
  behind: ['ground', 'trees'],
  finer: { step: 4.5, reach: 37 },
  ground: shaped,
  look: {
    land: { base: ['#5b5938', 0.85], kinds: { wood: ['#545234', 0.8] } },
    trees: [{ kind: 'fir', share: 0.6, tint: [1.25, 1.22, 1.02] }, { kind: 'spruce', share: 0.28 }, { kind: 'fir', share: 0.12, tint: [2.4, 2.3, 1.25] }],
  },
  near: { x: -66, z: -66, span: 132 },
  build(work) {
    const { to, whole, detail, lamps } = work
    const s = new Solid(whole ? 11 : detail.shadows ? 7 : 6)
    cabin(s, work)
    dock(s, work)
    plane(s, work)
    shoreline(s, work)
    mountains(s, work, 'forest')
    farShore(s)
    for (const { finish, shape } of s.raise()) to.add(shape, { name: `own ${finish}`, frame: 'building', finish, casts: !['forest', 'hearth', 'ember'].includes(finish), receives: !['hearth', 'ember'].includes(finish) })
    const trees = woods(work)
    plantWoods(work, trees)
    to.add(sheet(), { name: 'lake', frame: 'building', finish: whole ? 'lake' : 'lake small' })
    mists(work)
    daybreak(work)
    // the kit's globes are larger than these lanterns, so only their glow is taken from it
    to.crowd(to.shape('glow', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), lamps.splice(0).map(({ u, y, v }) => ({ at: [u, y, v] as const })), { name: 'lamp glow', frame: 'building', finish: 'lampGlow' })
  },
  paint: paintGround,
}
