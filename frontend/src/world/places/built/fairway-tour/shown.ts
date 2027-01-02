import { MeshStandardMaterial } from 'three'
import { under } from '../../kit/finishes/patch'
import type { Shown } from '../kind'
import { dressed } from './cloth'
import { plainFlag, redFlag, saltire } from './flags'
import { burn, fieldstone, plate, worn } from './glass'
import { ARRIVAL, NEAR } from './measures'
import { blades, turf } from './turf'

const tinted = (roughness: number, envMapIntensity = 1) => () => new MeshStandardMaterial({ vertexColors: true, roughness, envMapIntensity })

export const shown: Shown = {
  // the last evening of a tournament in the middle of July: the sun is low over the links, behind whoever arrives and to their left
  air: { hour: 'golden', day: 196, up: 8, haze: 0.9, change: { top: '#2f62a6', mid: '#62a6d8', low: '#f8d08c', cloud: '#ffb184', cloudy: 0.45, sun: '#ffac60', power: 6.1, sky: 0.76, fog: '#c9bba6', lit: 0.8, exposure: 1.2, window: '#c3b8b0', ground: '#666344' } },
  // the spots that are looked at lie near, as nothing closer to one than 58 m lifts the camera over itself
  views: {
    door: { ...ARRIVAL, lens: 18.5 },
    front: { from: [-52, 2.6, 4], to: [-8, 7.6, 0], lens: 34 },
    bridge: { from: [-277.2, 4, 61.2], to: [-287.5, 3, 49.2], lens: 36 },
    near: { ...NEAR, lens: 34 },
    terrace: { from: [-15.7, 6.6, 3.5], to: [-62, 5.2, 0], lens: 31 },
    beach: { from: [-76, 17, -140], to: [-16, 6, 10], lens: 36 },
    corner: { from: [-62, 3.2, 20], to: [6, 13, 58], lens: 38 },
    above: { from: [-130, 60, 10], to: [-6, 2, 36], lens: 40 },
  },
  town: { trim: '#d8ccb0', shops: 0.15 },
  water: { colour: '#5c7a8c', metal: 0.75, waves: 1.2 },
  upright: {
    door: { from: [-311, 4.4, 55], to: [-285.4, 5.3, 51.2], lens: 23 },
    front: { from: [-46, 3.2, 10], to: [-12, 8.6, 1], lens: 27 },
    bridge: { from: [-277.2, 4, 61.8], to: [-287, 3.7, 49.9], lens: 31 },
    near: { from: [-296.6, 4.7, 60], to: [-286.5, 2, 51.2], lens: 28 },
    terrace: { from: [-16.6, 7.6, 14.5], to: [-30, 7.7, 16.3], lens: 15 },
    beach: { from: [-70, 15, -124], to: [-14, 9, -6], lens: 23 },
  },
  hand: { round: 175, up: [-6, 70], away: [11, 700], above: 3.2, reach: 330 },
  // the sun looks along a strip from the bridge to the house, which is narrow from where it stands
  shadows: { middle: [-140, 35], reach: 120 },
  finishes: {
    turf: ({ uTime }) => under(turf(uTime)), blades: ({ uTime }) => blades(uTime), redFlag: ({ uTime }) => redFlag(uTime), saltire: ({ uTime }) => saltire(uTime), plainFlag: ({ uTime }) => plainFlag(uTime), dressed,
    plate: ({ uLit }) => plate(uLit), fieldstone, moon: tinted(0.15, 1.2), worn, burn: ({ uTime, uSky }) => burn(uTime, uSky), dome: tinted(0.5), plain: () => new MeshStandardMaterial({ roughness: 0.6 }),
  },
}
