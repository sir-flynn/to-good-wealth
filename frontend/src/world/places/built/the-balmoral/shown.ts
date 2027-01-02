import type { Shown } from '../kind'
import { finishes, TOWN } from './finishes'
import { STATION, TURN, UNDER } from './measures'

/** From a height over the street to one over the ground itself: under the street, and under the hotel, the market and the bridge, which stand on the floor of the valley. */
const street = (y: number) => y + UNDER
const over = (y: number) => y - STATION + 0.6

export const shown: Shown = {
  turn: TURN,
  // the first evening of May: the sun goes down behind whoever looks along the street, and rakes the west front and the tower
  air: { hour: 'dusk', day: 121, up: 5, haze: 7.5, change: { top: '#24356f', mid: '#6f7cb4', low: '#f2a768', cloud: '#f0a890', sun: '#ffac62', power: 4.6, sky: 0.95, ground: '#333a4c', fog: '#8f8fb4', lit: 1, exposure: 1.34, window: '#8f9cc8', grey: 0.16, pale: 0.08 } },
  views: {
    door: { from: [-83, street(5.2), -31.4], to: [-16, over(18.3), -9], lens: 49 },
    hill: { from: [352, 46, -84], to: [-14, over(34), -2], lens: 17.5 },
    bridge: { from: [43, over(6), 112], to: [-4, over(18), 0], lens: 45 },
    entrance: { from: [-9, street(1.8), -53.4], to: [2, over(24), -12], lens: 76 },
    market: { from: [-95, over(3.7), 31], to: [-20, over(19.5), -6.5], lens: 43 },
    square: { from: [-7, street(2.6), -36.2], to: [22, street(6.4), -72], lens: 46 },
    west: { from: [-35, over(9), -19], to: [-239, 24, 20], lens: 40 },
    above: { from: [-120, street(92), -120], to: [0, over(6), 6], lens: 40 },
  },
  upright: {
    door: { from: [-72.5, street(5.9), -24.2], to: [-13, over(20.5), -17.5], lens: 35 },
    entrance: { from: [-5, street(1.8), -55], to: [0, over(27), -20], lens: 42 },
    square: { from: [-4.6, street(2.4), -40.6], to: [20, street(7.6), -72], lens: 30 },
    west: { from: [-33, over(7), -24], to: [-239, 38, 12], lens: 27 },
    above: { from: [-92, street(80), -92], to: [0, over(18), -2], lens: 31 },
    bridge: { from: [36, over(4), 98], to: [6, over(20), 0], lens: 27 },
    market: { from: [-93, over(3.6), 2], to: [-12, over(21), -15], lens: 30 },
    hill: { from: [300, 50, -88], to: [-10, over(42), -2], lens: 16 },
  },
  hand: { round: 180, up: [0, 70], away: [58, 700] },
  pools: [
    { at: [0, street(3.6), -31.6], power: 5, reach: 15 }, { at: [-31.4, over(0.9), -4], power: 8, reach: 24 }, { at: [-31.4, over(0.9), 17], power: 7, reach: 22 }, { at: [-22, street(3), -32.4], power: 6, reach: 18 },
    { at: [22, street(3), -32.4], power: 6, reach: 18 }, { at: [34, over(3), 4], power: 6, reach: 22 },
  ],
  shadows: { middle: [-45, -10], reach: 126 },
  town: TOWN,
  finishes,
}
