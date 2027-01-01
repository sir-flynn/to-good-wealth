import type { Spot } from '../../kit/building/Faces'
import type { Eye, Shown } from '../kind'
import { cloud, crag, frond, indoors, plaited, sandy, setting, shade, straw, swimmer } from './finishes'
import { ARRIVAL, beach, FLOOR, go, HUTS, jetty } from './measures'
import { shoal } from './water'

/** From a height over the lagoon to one over its floor, as a camera's are counted. */
const wet = (y: number) => y - FLOOR
const last = HUTS[3]
/** By its terrace: metres out from the middle of the hut, and to the left. */
const deck = (out: number, left: number) => go(go([last.u, last.v], last.looks, out), last.looks - 90, left)
const stand = beach(...ARRIVAL)
const low = beach(-7, 26.6)
const [over, steps] = [deck(3.1, 0.6), deck(3.1, 0.35)]
const [out, side] = [go([0, 0], 281, 120), go([0, 0], 240, 60)]
/** A camera at one spot and height that looks at another. */
const eye = ([u, v]: Spot, y: number, [a, b]: Spot, high: number, lens: number): Eye => ({ from: [u, y, v], to: [a, high, b], lens })

export const shown: Shown = {
  // a July evening: the sun goes down over the lagoon, just to the right of the mountain
  air: { hour: 'golden', day: 190, up: 7, haze: 2 },
  views: {
    door: eye(stand, 1.7, go(stand, 284.5, 62), wet(6), 45),
    hammock: eye(beach(-0.6, 23), 1.5, beach(6, 25.5), 0.9, 46),
    crab: eye(beach(2.4, 23.5), 1.1, beach(4.4, 24.3), 0.1, 17),
    terrace: eye(over, wet(4.3), go(over, 283, 9), wet(2.7), 54),
    jetty: eye(jetty(6), wet(4), jetty(46), wet(3.4), 46),
    water: eye(side, wet(1.5), go([0, 0], 300, 18), wet(4), 44),
    above: eye(go([0, 0], 122, 150), 74, out, wet(14), 48),
  },
  upright: {
    door: eye(low, 1.6, go(low, 285.5, 46), wet(7.6), 42),
    terrace: eye(steps, wet(4.3), go(steps, 284, 9), wet(3.1), 50),
    above: eye(go([0, 0], 128, 62), 46, go([0, 0], 281, 70), wet(8), 38),
  },
  hand: { round: 180, up: [1, 70], away: [22, 700] },
  pools: [{ at: [HUTS[0].u, wet(4.6), HUTS[0].v], power: 5, reach: 14 }, { at: [beach(2, 15)[0], 1, beach(2, 15)[1]], power: 1.6, reach: 9 }],
  shadows: { middle: [-32, 4], reach: 92 },
  mirror: [HUTS[1].u, wet(0), HUTS[1].v],
  water: { colour: '#9fb0cc', metal: 0.94, rough: 0.07, waves: 0.7 },
  finishes: {
    shoal: ({ uTime, uLit, uSky }) => shoal(uTime, uLit, uSky, false), shoalMirrored: ({ uTime, uLit, uSky }) => shoal(uTime, uLit, uSky, true),
    crag, straw, sandy: ({ uTime }) => sandy(uTime), shade: ({ uLit }) => shade(uLit), frond: ({ uTime, uLit }) => frond(uTime, uLit), plaited: ({ uLit }) => plaited(uLit), indoors: ({ uLit }) => indoors(uLit),
    cloud: ({ uTime, uLit, uSky }) => cloud(uTime, uLit, uSky), setting: ({ uLit }) => setting(uLit), swimmer: ({ uTime }) => swimmer(uTime),
  },
}
