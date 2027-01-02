import type { Shown } from '../kind'
import { DAY, FLOOR, SUN_UP, TO_SUN, TURN } from './measures'
import { bareRock, bedrock, drystone, hewn, ironSheets, oldWater, rubbleStones, rain, soft, timber } from './stone'

/** From a height counted from the roof of the church to one above the floor of the pit. */
const over = (y: number) => y - FLOOR + 0.6

export const shown: Shown = {
  turn: TURN,
  air: {
    hour: 'golden', day: DAY, up: SUN_UP, haze: 3.2,
    change: { top: '#33456c', mid: '#6c7a94', low: '#cdbda8', cloud: '#e8cfb2', cloudy: 0.42, sun: '#ffcc92', power: 5.6, sky: 0.8, ground: '#a06c50', fog: '#7488b4', lit: 0.85, exposure: 1.12, window: '#8d9aa8', grey: 0.5, pale: 0.7 },
  },
  views: {
    door: { from: [-16.5, 18.6, 16.5], to: [0, over(0.5), 0], lens: 62 },
    pit: { from: [-9.7, over(-10.2), 8.8], to: [-2.6, over(-5), 0], lens: 64 },
    above: { from: [-9, over(25), 13], to: [-1, over(0), 1], lens: 44 },
    trench: { from: [-15.9, 2.95, 11.4], to: [-4.4, over(-7.6), 2.9], lens: 54 },
    chairs: { from: [11.4, over(3.9), -5], to: [11.45, over(1.9), 1.2], lens: 54 },
    valley: { from: [20, 11, -33], to: [-2, over(4), 4], lens: 46 },
  },
  upright: {
    door: { from: [-17.6, 19, 19.2], to: [0, over(0.6), 0], lens: 44 },
    pit: { from: [-9.6, over(-10.1), 9.2], to: [-5.9, over(-6.2), 1], lens: 50 },
    chairs: { from: [11.45, over(4.1), -4.9], to: [12.1, over(2), 0.4], lens: 46 },
    trench: { from: [-15.9, 2.95, 11.4], to: [-4.4, over(-6.6), 2.9], lens: 46 },
    valley: { from: [15.5, 10, -25.5], to: [-1, over(1), 2], lens: 38 },
  },
  hand: { round: 175, up: [4, 72], away: [24, 62] },
  pools: [{ at: [-8.6, over(-9.2), 0], power: 1.6, reach: 9 }, { at: [-12.8, 3.4, 8.4], power: 1.5, reach: 8 }, { at: [12.6, 4.2, 0], power: 2, reach: 11 }, { at: [0, 3.3, -12.6], power: 2, reach: 11 }, { at: [-13.4, 7, 0], power: 1.5, reach: 10 }, { at: [0, 7, 13.4], power: 1.5, reach: 10 }],
  shadows: { middle: [0, 0], reach: 62 },
  finishes: { hewn, bedrock, 'bare rock': bareRock, timber, soft, drystone, 'iron sheets': ironSheets, 'rubble stones': rubbleStones, 'old water': oldWater, jet: ({ uTime }) => rain(uTime, TO_SUN) },
}
