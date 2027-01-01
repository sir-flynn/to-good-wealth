import { chance } from '../../kit/random'
import type { Made } from '../kind'
import { huts } from './hut'
import { CLEARS, ground, level } from './land'
import { mountain, village } from './mountain'
import { pier } from './pier'
import { canoe, company, drift, hammock, marks, paintShore, runners, shoes, sky, strand, trees, water } from './shore'

/** A beach on the lagoon: a hammock between two palms, four huts on a jetty, and the mountain across the water. */
export const made: Made = {
  clears: CLEARS,
  finer: { step: 4.5, reach: 40 },
  ground,
  look: {
    land: { base: ['#47602d', 0.85], pavement: '#c9bb9c', road: '#b5a683', kinds: { sand: ['#e6dac2', 0.95], reef: ['#8fb5a6', 0.5], scrub: ['#7a8148', 0.6] } },
    trees: [{ kind: 'palm', share: 0.55 }, { kind: 'magnolia', share: 0.2, tint: [1.3, 1.4, 1.1] }, { kind: 'birch', share: 0.15, tint: [0.5, 0.72, 0.62] }, { kind: 'broad', share: 0.1, tint: [0.85, 1.05, 0.75] }],
  },
  near: { x: -90, z: -110, span: 220 },
  build(work) {
    const sea = level(work.at)
    mountain(work, sea)
    village(work, sea)
    sky(work, sea)
    water(work, sea)
    strand(work)
    pier(work, sea)
    huts(work, sea)
    trees(work)
    hammock(work)
    shoes(work)
    canoe(work)
    drift(work)
    runners(work)
    marks(work)
    if (work.whole) company(work, sea, chance(5))
  },
  paint: paintShore,
}
