import { Matrix3, Matrix4 } from 'three'
import { under } from '../../kit/finishes/patch'
import type { Spot } from '../../kit/building/Faces'
import type { Shown } from '../kind'
import { boulder, canopy, ember, fieldstone, flame, lane, leaded, massif, sparks, stream, track, vapour, winter } from './finishes'
import { AIM, CHURCH, COURT, EYE, FIRE, GATE, PAD, SPUR, TURN, way } from './measures'

const turn = { value: new Matrix3().setFromMatrix4(new Matrix4().makeRotationY(TURN * Math.PI / 180)) }

const along = (from: Spot, bearing: number, far: number, y: number): [number, number, number] => {
  const [u, v] = way(bearing, far, from)
  return [u, y, v]
}

export const shown: Shown = {
  turn: TURN,
  // ten to eight on a clear morning early in February: the first sun is on the summit, and all the rest lies in blue shade
  air: {
    hour: 'dusk', day: 36, morning: true, up: 9, haze: 0.3,
    change: { top: '#3b62ae', mid: '#86a2d8', low: '#efc3b8', cloud: '#f6d2c6', cloudy: 0.66, sun: '#e8c4cc', power: 1.3, sky: 0.95, ground: '#8fa3cc', fog: '#a9b6dc', exposure: 1.2, window: '#8fa4d0', grey: 0.15, pale: 0.25 },
  },
  views: {
    door: { from: [EYE[0], 7, EYE[1]], to: [AIM[0], 21, AIM[1]], lens: 41 },
    court: { from: [-11.5, 1.9, -8.6], to: [3.4, 5.2, 4], lens: 58 },
    landing: { from: along(PAD, 42, 15.5, 2.1 + SPUR), to: along(PAD, 212, 16, 4.5), lens: 46 },
    over: { from: along([0, 0], 122, 92, 15), to: [0, 9, 0], lens: 50 },
    village: { from: along(CHURCH, 68, 165, 60), to: along(CHURCH, 232, 260, 78), lens: 36 },
    above: { from: along([0, 0], 8, 190, 105), to: [-4, 6, -10], lens: 42 },
  },
  upright: {
    door: { from: along([0, 0], 48, 109, 8), to: along([0, 0], 314, 11, 16), lens: 33 },
    court: { from: [-11.5, 1.9, -8.6], to: [1, 6, 3.4], lens: 40 },
    landing: { from: along(PAD, 53, 17, 2.2 + SPUR), to: along(PAD, 232, 14, 6), lens: 34 },
    village: { from: along(CHURCH, 66, 158, 58), to: along(CHURCH, 234, 260, 76), lens: 32 },
  },
  town: { shutters: { colour: '#4a3526', share: 0.5 }, trim: '#cdbfa6' },
  hand: { above: 4, away: [66, 900] },
  pools: [
    { at: [FIRE[0], 1.6, FIRE[1]], power: 14, reach: 26 }, { at: [GATE.u, 3.4, GATE.v - 3.4], power: 9, reach: 22 }, { at: [PAD[0] + 4, 3, PAD[1] - 4], power: 5, reach: 20 }, { at: [20, 5, 2], power: 5, reach: 18 },
  ],
  // torches and the fire throw their light up the walls
  washes: [
    { low: [-20, COURT - 4, -17], high: [20, COURT + 15, -9], way: [0, 0.35, 1], colour: '#ffb26a', strength: 0.15, fades: 7 },
    { low: [-13.5, COURT, 1], high: [7, COURT + 12, 3.4], way: [0, 0.4, 1], colour: '#ffa860', strength: 0.26, fades: 7 },
    { low: [5, COURT, -2], high: [18, COURT + 27, 2.6], way: [0, 0.35, 1], colour: '#ffb26a', strength: 0.14, fades: 12 },
  ],
  shadows: { middle: [0, -20], reach: 120 },
  finishes: {
    winter: ({ uLit }) => under(winter(uLit, turn)), massif: ({ uLit }) => massif(uLit, turn), leaded: ({ uLit }) => leaded(uLit), ember: ({ uLit }) => ember(uLit), flame: ({ uTime, uLit }) => flame(uTime, uLit),
    vapour: ({ uTime, uLit }) => vapour(uTime, uLit), sparks: ({ uLit }) => sparks(uLit), track, lane, fieldstone, boulder, stream: ({ uTime }) => stream(uTime), canopy: ({ uLit }) => canopy(uLit),
  },
}
