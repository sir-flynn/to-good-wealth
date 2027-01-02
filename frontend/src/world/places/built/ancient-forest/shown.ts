import type { Eye, Shown, Three } from '../kind'
import { finishes } from './finishes'
import { ARCH, beyond, CREEK, ELK, GATE, GIANT, LIFT, NURSE, REST, spot, SUN } from './measures'

/** A camera so many metres over the floor at a spot, which looks at a height over another. */
const eye = (at: readonly [number, number], y: number, to: readonly [number, number], high: number, lens: number): Eye => ({ from: [at[0], y + LIFT, at[1]] satisfies Three, to: [to[0], high + LIFT, to[1]], lens })

export const shown: Shown = {
  // ten on a morning in May. No sky is blue in here: what comes down is white, and green by the time that it arrives
  air: {
    hour: 'golden', day: 135, morning: true, up: SUN.up, haze: 1.6,
    change: { top: '#f6f8ee', mid: '#f2f6e2', low: '#e6edcb', cloud: '#eef0e4', cloudy: 0.9, sun: '#ffefc4', power: 4.2, sky: 0.5, ground: '#4a4a2a', fog: '#bcc6a2', lit: 0, exposure: 1.5, window: '#c6cfae', grey: 0.2, pale: 0.1 },
  },
  views: {
    door: eye(spot(14, 280), 1.6, REST.at, 3.1, 58),
    hand: eye(beyond(GIANT.at, 6.4, 245), 1.4, beyond(GIANT.at, 1, 190), 1.9, 50),
    up: eye(beyond(GIANT.at, 5, 330), 1.2, beyond(GIANT.at, 1.6, 330), 13, 68),
    nurse: eye(beyond(NURSE.at, 4.2, 222), 1.5, beyond(NURSE.at, 11, NURSE.way), 1.1, 46),
    arch: eye(beyond(ARCH.at, 7.5, 274), 1.5, ARCH.at, 3.2, 52),
    creek: eye(beyond(CREEK.at, 4.6, 318), 1.9, beyond(CREEK.at, 9, 124), 0.5, 50),
    gate: eye(beyond(GATE, 6, 285), 1.6, beyond(GATE, 4, 112), 1.5, 50),
    elk: eye(beyond(ELK.at, 15, 225), 1.5, ELK.at, 1.6, 34),
  },
  upright: {
    door: eye(spot(9, 262), 1.5, beyond(spot(9, 262), 10, 74), 4.4, 50),
    nurse: eye(beyond(NURSE.at, 4.2, 222), 1.4, beyond(NURSE.at, 7, NURSE.way), 1.3, 38),
  },
  hand: { round: 180, up: [-22, 28], away: [4, 15], above: LIFT + 1.05, reach: 30 },
  shadows: { middle: spot(4, 100), reach: 46 },
  finishes,
}
