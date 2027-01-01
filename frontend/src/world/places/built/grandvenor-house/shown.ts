import type { Shown } from '../kind'
import { bank, beam, bricks, coach, dusk, farWood, gateLeaf, glow, halo, mist, sashes, smoke, sunburst } from './glow'
import { READER } from './measures'

const RAD = Math.PI / 180
/** The evening sun stands low behind the house and to its left, between the stems; given as it is, for nothing here says where the house would be. */
const sun = (bearing: number, up: number) => [Math.sin(bearing * RAD) * Math.cos(up * RAD), Math.sin(up * RAD), -Math.cos(bearing * RAD) * Math.cos(up * RAD)] as const
const LOW = sun(293.5, 10.6)

export const shown: Shown = {
  turn: 45,
  air: { hour: 'dusk', day: 120, haze: 1.6, change: { from: LOW, relief: [LOW[0], -LOW[2], 0.42] } },
  views: {
    door: { from: [9.86, 2.9, 58.2], to: [0.2, 6.9, 5.5], lens: 31 },
    porch: { from: [6.5, 1.8, 19], to: [-0.3, 4.6, 5.5], lens: 44 },
    pines: { from: [READER[0] - 6.2, 1.7, READER[1] + 3.1], to: [1, 4, 7], lens: 42 },
    garden: { from: [-7, 2.5, -45], to: [0.5, 5.4, -5], lens: 36 },
    above: { from: [25, 45, 106], to: [-2, 5, 0], lens: 41 },
  },
  upright: {
    door: { from: [9.9, 2.3, 58.4], to: [0.3, 9.4, 5.5], lens: 21 },
    porch: { from: [3.4, 1.8, 17.5], to: [-0.2, 4.6, 5.5], lens: 30 },
    pines: { from: [READER[0] - 3.5, 1.6, READER[1] + 3.3], to: [-6.5, 4.4, 8], lens: 27 },
    garden: { from: [-5, 2.2, -38], to: [0, 5.6, -5], lens: 26 },
    above: { from: [17, 52, 84], to: [0, 3, 2], lens: 24 },
  },
  hand: { round: 180, up: [2, 70], away: [27, 260], above: 1.7 },
  pools: [
    { at: [0, 2.6, 8.4], power: 5, reach: 16 }, { at: [8, 2.3, 50.4], power: 3.4, reach: 15 }, { at: [READER[0] + 0.3, 1.5, READER[1] + 0.9], power: 1.6, reach: 9 },
    { at: [0, 2.8, -11], power: 4.5, reach: 18 }, { at: [0, 3, 2.6], power: 1.6, reach: 7 }, { at: [8, 2.3, 45.4], power: 3, reach: 14 },
  ],
  washes: [
    { low: [-6.3, -0.4, 5], high: [6.3, 14, 9.6], way: [0, 0.35, -1], colour: '#ffdfb0', strength: 0.2, fades: 13 },
    { low: [-16, -0.4, 1.6], high: [16, 11.5, 5.6], way: [0, 0.35, -1], colour: '#ffd9a8', strength: 0.1, fades: 8 },
    { low: [-16, 0, -10], high: [16, 12.4, -5], way: [0, 0.35, 1], colour: '#ffdcae', strength: 0.12, fades: 9 },
  ],
  shadows: { middle: [0, 14], reach: 92 },
  finishes: {
    bricks, farWood, beam: ({ uLit }) => beam(uLit, LOW), dusk: ({ uLit }) => dusk(uLit), smoke: ({ uTime, uLit }) => smoke(uTime, uLit), mist: ({ uLit }) => mist(uLit), sunburst: ({ uLit }) => sunburst(uLit, LOW), glow: ({ uLit }) => glow(uLit), window: ({ uLit, uSky }) => sashes(uLit, uSky), gateLeaf,
    bank: ({ uLit }) => bank(uLit), coach: ({ uLit }) => coach(uLit), halo: ({ uLit }) => halo(uLit),
  },
}
