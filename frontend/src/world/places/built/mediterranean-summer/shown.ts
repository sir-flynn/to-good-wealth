import type { Shown } from '../kind'
import * as looks from './looks'
import { HEADING, SEABED, towards } from './measures'

/** From a height over the water to one over its floor, which is what the heights of cameras are counted from. */
const wet = (y: number) => y - SEABED
/** East, up and south to the sun: half past ten on a morning in July. */
const SUN = [0.6556, 0.7314, 0.188] as const

/** A spot on the yacht, from her own axes: along her from the stern, over the water, and to starboard. */
const aboard = (x: number, y: number, z: number): [number, number, number] => {
  const [[a, b], [c, d]] = [towards(HEADING), towards(HEADING + 90)]
  return [a * (x - 12.5) + c * z, wet(y), b * (x - 12.5) + d * z]
}

export const shown: Shown = {
  air: {
    hour: 'golden', day: 196, morning: true, up: 47, haze: 1.2,
    change: { top: '#3d7ec2', mid: '#7fb2dc', low: '#cfe0ea', cloud: '#ffffff', cloudy: 0.62, sun: '#fff0d6', power: 5, from: SUN, sky: 0.74, ground: '#6f7f6a', fog: '#bcd2e2', lit: 0, exposure: 1.1, window: '#8db6d6', grey: 0.6, pale: 0.72 },
  },
  views: {
    door: { from: [27, wet(5), 23], to: [0, wet(6.8), -1.3], lens: 44 },
    headland: { from: [70, 18, 127], to: [20, wet(27), 40.4], lens: 40 },
    square: { from: [-117, 2.4, -45.5], to: [-83, wet(3.5), -27.5], lens: 45 },
    table: { from: aboard(-1.7, 4.55, -2.3), to: aboard(3.7, 3, 0.45), lens: 46 },
    row: { from: [-47, wet(3), -26], to: [-58, wet(8.2), -66], lens: 54 },
    church: { from: [-112, 27, -64], to: [-153, 7.5, -108], lens: 42 },
  },
  upright: {
    door: { from: [34, wet(8), 28.5], to: [1.2, wet(9.4), -0.6], lens: 32 },
    headland: { from: [58, 27, 112], to: [6, wet(20), 28], lens: 33 },
    square: { from: [-117, 2.4, -44], to: [-84, wet(3.9), -30.5], lens: 29 },
    table: { from: aboard(-1.9, 4.9, -1.9), to: aboard(3.5, 3, 0.25), lens: 33 },
    row: { from: [-45, wet(3.4), -22], to: [-62, wet(8.5), -64], lens: 32 },
    church: { from: [-92, wet(4.5), -32], to: [-124, wet(15), -66], lens: 30 },
  },
  hand: { round: 110, up: [2, 60], away: [16, 420], above: 2.2 },
  shadows: { middle: [-45, -35], reach: 135 },
  town: { shutters: { colour: '#2f5140', share: 1 }, trim: '#eee3cf' },
  finishes: {
    plaster: looks.plaster, plain: looks.plain, shutter: looks.shutter, blind: looks.blind, pebbles: looks.pebbles, quayside: looks.quayside, varnish: looks.varnish, teak: looks.teak, enamel: looks.enamel, linen: looks.linen, shoreRock: looks.shoreRock, farCoast: looks.farCoast, leafage: looks.leafage,
    shop: ({ uLit }) => looks.shop(uLit), cabin: ({ uSky }) => looks.cabin(uSky), water: ({ uTime, uSky }) => looks.harbour(uTime, uSky, SUN), upside: ({ uTime }) => looks.upside(uTime),
  },
}
