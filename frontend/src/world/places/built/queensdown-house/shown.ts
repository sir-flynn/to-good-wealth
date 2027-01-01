import { loose, under } from '../../kit/finishes/patch'
import type { Shown } from '../kind'
import { blades, clayTiles, flags, gallopSand, gravel, mist, mown, render, rooms, softBricks, stains, turf } from './finishes'
import { FORE, HIND, NECK, SHADE } from './joints'
import { TURN } from './measures'
import { STILL } from './path'
import { runner, shade, thrown } from './running'

const RAD = Math.PI / 180
/** Seven on a May morning, as the card has it: the sun stands low at the right hand of whoever looks at the house, and a little behind them. Given as a direction, for nothing here says where that would be. */
const [BEARING, UP] = [52 * RAD, 14 * RAD]
const SUN = [Math.sin(BEARING) * Math.cos(UP), Math.sin(UP), -Math.cos(BEARING) * Math.cos(UP)] as const
const [joints, still] = [{ hind: HIND, fore: FORE, neck: NECK }, { value: STILL }]

export const shown: Shown = {
  turn: TURN,
  air: {
    hour: 'golden', day: 135, morning: true, haze: 9,
    change: {
      from: SUN, relief: [SUN[0], -SUN[2], 0.55], top: '#3f6fb4', mid: '#86aedb', low: '#f6dcae', cloud: '#ffe3bd', cloudy: 0.6, sun: '#ffb765', power: 6.2, sky: 0.62, ground: '#4d5a44',
      fog: '#d3cdc0', lit: 0.45, exposure: 1.12, window: '#b6c8dc', grey: 0.3, pale: 0.12,
    },
  },
  views: {
    door: { from: [-14, 5.6, 64.5], to: [0.2, 4.6, 6], lens: 36 },
    lawn: { from: [25, 8, 33], to: [0, 4, 4], lens: 40 },
    glass: { from: [7.64, 1.68, 0.9], to: [-6.6, 0.2, 42], lens: 15.5 },
    rail: { from: [21.5, 1.9, 47.2], to: [2, 1.3, 42], lens: 40 },
    drive: { from: [19, 2.5, -27.5], to: [-7, 4.1, -2], lens: 41 },
    above: { from: [-80, 80, 139], to: [4, 0, 8], lens: 38 },
  },
  upright: {
    door: { from: [-7.2, 1.95, 49.2], to: [0.4, 4.4, 4], lens: 34 },
    lawn: { from: [21, 6, 34], to: [0.6, 5.4, 4], lens: 32 },
    glass: { from: [6.85, 1.62, 3.5], to: [-6.6, 1.2, 42], lens: 20 },
    rail: { from: [17, 1.9, 47], to: [1, 1.5, 42], lens: 30 },
    drive: { from: [0.3, 2.1, -24.5], to: [-1.2, 4, -4], lens: 34 },
    above: { from: [-46, 62, 104], to: [4, 0, 14], lens: 36 },
  },
  hand: { round: 180, up: [2, 70], away: [22, 600], above: 1.7 },
  shadows: { middle: [8, -12], reach: 104 },
  pools: [{ at: [6.1, 2.7, 1.6], power: 5, reach: 8 }, { at: [-0.9, 2.2, -2.9], power: 14, reach: 11 }],
  finishes: {
    tiles: clayTiles, bricks: () => softBricks(), render, stains, oldBrick: () => softBricks(true), lawn: () => under(mown()), turf, sand: gallopSand, flags, gravel,
    window: ({ uLit, uSky }) => rooms(uLit, uSky), blades: ({ uTime }) => loose(blades(uTime)), jet: ({ uTime, uLit }) => mist(uTime, uLit),
    halo: ({ uTime }) => runner(uTime, joints), runner: () => runner(still, joints), lamplight: ({ uTime }) => shade(uTime, joints, SHADE), stillShade: () => shade(still, joints, SHADE), lampglass: ({ uTime }) => thrown(uTime),
  },
}
