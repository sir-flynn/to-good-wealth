import { under } from '../../kit/finishes/patch'
import type { Shown } from '../kind'
import { arch, clear, cloth, crowd, glare, hall, lit, lounge, netting, pitch, shade, sheets, steam, throng, wet } from './finishes'
import { BOX, CU, CV } from './measures'

export const shown: Shown = {
  // kick-off on an evening in May: the sun has left the pitch, and stands low behind the west end
  air: { hour: 'dusk', day: 121, up: 4, haze: 1.2, change: { power: 1.2 } },
  views: {
    door: { from: [CU + 0.5, 19.75, BOX.glass - 0.5], to: [CU + 0.38, 20.25, BOX.front + 0.1], lens: 61 },
    twelve: { from: [CU + 0.2, 20.4, BOX.front - 7], to: [CU, 19.6, BOX.glass], lens: 50 },
    pies: { from: [CU + 1.9, 19.75, BOX.glass + 1.5], to: [CU - 0.5, 18.95, BOX.glass + 4.2], lens: 44 },
    honour: { from: [CU, 6, CV - 2], to: [CU, 21, BOX.front], lens: 32 },
    end: { from: [CU + 30, 12, CV + 20], to: [CU - 60, 25, CV - 8], lens: 60 },
    way: { from: [-2.5, 4.6, -392], to: [-1.3, 18.2, -300], lens: 31 },
    steps: { from: [-40, 2, -205], to: [6, 30, -110], lens: 56 },
    above: { from: [210, 190, -330], to: [0, 10, 0], lens: 42 },
  },
  upright: {
    // dad on the left, the two best chairs, the centre circle and the crown of the arch
    door: { from: [CU - 1.95, 19.75, BOX.glass - 0.6], to: [CU - 2.62, 20.25, BOX.front + 0.1], lens: 60 },
    twelve: { from: [CU, 20.6, BOX.front - 11], to: [CU, 20.2, BOX.glass], lens: 40 },
    way: { from: [-2, 4.6, -345], to: [-1.3, 16.5, -285], lens: 30 },
    steps: { from: [3, 2.2, -226], to: [1, 24, -166], lens: 40 },
  },
  hand: { round: 175, up: [-20, 40], away: [2.5, 9], above: 1.5 },
  pools: [{ at: [CU, 20.4, BOX.glass + 3], power: 5, reach: 8 }],
  washes: [
    // the floodlight, what the pitch throws back up under the roof, and the lamps of our box
    { low: [CU - 119, -30, CV - 97], high: [CU + 119, 70, CV + 97], way: [0, -1, 0], colour: '#f4f7ff', strength: 1.15, fades: 900 },
    { low: [CU - 140, 20, CV - 138], high: [CU + 140, 90, CV + 138], way: [0, 1, 0], colour: '#dfe6d6', strength: 0.5, fades: 60 },
    { low: [CU - 5, -30, BOX.front - 0.5], high: [CU + 5, 90, BOX.back + 0.5], way: [0, -1, 0.5], colour: '#ffcf94', strength: 0.2, fades: 900 },
  ],
  shadows: { middle: [CU, CV], reach: 170 },
  finishes: { lit: ({ uLit }) => lit(uLit), arch: ({ uLit }) => arch(uLit), steam: ({ uTime }) => steam(uTime), glare: ({ uLit }) => glare(uLit), shade, pitch: () => under(pitch()), netting, clear, hall: ({ uLit }) => hall(uLit), sheets, throng, wet: ({ uLit }) => wet(uLit), cloth: ({ uLit }) => cloth(uLit), crowd: ({ uTime, uLit }) => crowd(uTime, uLit), lounge: ({ uLit }) => lounge(uLit) },
}
