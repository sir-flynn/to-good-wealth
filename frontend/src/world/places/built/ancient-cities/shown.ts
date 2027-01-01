import type { Shown } from '../kind'
import { finishes } from './finishes'
import { from, MOUND, onLook, POND, TURN } from './measures'

const spot = (metres: number, bearing: number, y: number) => {
  const [u, v] = from(metres, bearing)
  return [u, y, v] as const
}

/** From the top of the mound, a little behind those who stand there. */
const watching = (behind: number, ahead: number, up = 0.035, eye = 1.75) => {
  const [[u, v], [p, q]] = [onLook(0, -behind), onLook(0, ahead)]
  return { from: [u, MOUND.high + eye, v], to: [p, MOUND.high + eye + ahead * up, q] } as const
}

export const shown: Shown = {
  turn: TURN,
  // half past six on a morning in December
  air: {
    hour: 'golden', day: 349, morning: true, up: 6, haze: 4,
    change: { top: '#6784b6', mid: '#c4a4aa', low: '#f2b67c', cloud: '#f6c8a4', cloudy: 0.6, sun: '#ffb070', power: 4.2, sky: 0.86, ground: '#6b5444', fog: '#e0b692', lit: 0.4, exposure: 1.2, window: '#c9a6a6', pale: 0.75, grey: 0.62 },
  },
  views: {
    door: { from: spot(146, 140, 16), to: [0, 23, 0], lens: 34 },
    west: { from: spot(62, 264, 1.7), to: [0, 24, 0], lens: 56 },
    porch: { from: spot(64, 158, 2.2), to: spot(20, 170, 13), lens: 50 },
    plain: { from: spot(110, 60, 40), to: spot(300, 246, 8), lens: 46 },
    guide: { ...watching(4.9, 250), lens: 33 },
    sunrise: { from: spot(290, 270, 10), to: spot(64, 186, 26), lens: 32 },
    above: { from: spot(190, 170, 95), to: [0, 10, 0], lens: 42 },
  },
  upright: {
    door: { from: spot(168, 141, 15), to: [2, 23, 0], lens: 31 },
    west: { from: spot(64, 264, 1.7), to: [0, 20, 0], lens: 40 },
    guide: { ...watching(5.4, 26, 0.25, 1.9), lens: 31 },
    sunrise: { from: spot(258, 268, 10), to: spot(60, 190, 31), lens: 38 },
  },
  hand: { round: 175, up: [1, 70], away: [34, 700] },
  mirror: [POND.middle[0], 0.24, POND.middle[1]],
  shadows: { middle: [0, 0], reach: 130 },
  finishes,
}
