import { Color, CylinderGeometry } from 'three'
import type { Collector, Stand } from '../../kit/parts'
import { goldenCone, mopMaple, tuft, yewDrum } from '../../kit/plants/clipped'
import { chance } from '../../kit/random'
import { fromGeometry, type Shape } from '../../kit/shape'
import type { Plan } from '../plan'
import { FOUNTAIN } from './fountain'
import type { Flower, Tuft } from './hedges'

/** Where one stands, how wide and high it is, its tint, and its foot where that is not the ground. */
interface Planted { u: number; v: number; w: number; h: number; colour?: string; y?: number }

const AVENUE = Array.from({ length: 8 }, (_, i) => ({ i, u: -103.6 + i * 9.4 }))
const LAWN = [[-25, 132], [22, 133], [62, 132], [-9, 132], [86, 131], [98, 131]]
const YEWS: Planted[] = [61.5, 75.6].map((v) => ({ u: -30.5, v, w: 1.45, h: 4.3 }))
const DOMES = [[-2.6, 47.6, 2.7, 3.3], [-13, 19.5, 1.8, 2.5], [-30, 20, 2.3, 3.1]]
const SHRUBS = [
  [8.4, 86.5, 1, 1.2], [11.4, 89.6, 1.1, 1.3], [25.5, 93.6, 1.4, 1.7], [28, 97, 1.3, 1.4], [57, 97, 1.3, 1.5], [70.6, 90, 1.2, 1.4], [79.4, 88, 0.9, 1.1], [86, 82, 0.8, 0.9],
  [5.6, 74.6, 0.7, 1.7], [4.6, 47.6, 1, 1.2], [2.5, 47.4, 1, 1.2], [-9, 18.8, 1, 1.3], [-20, 18.6, 1.2, 1.5], [91, 80, 0.8, 0.7], [91, 76, 0.8, 0.7], [91, 72, 0.8, 0.7],
]
const CONES = [[5.6, 117.4], [5.5, 119.2], [7.5, 120.2], [14.2, 104.6], [15.4, 103.2], [16.6, 101.6]]
const PETALS = ['#d8202e', '#f0c234', '#f4ead8', '#e0702c', '#b02448', '#d8202e', '#5b8030']

const planted = ([u, v, w, h]: number[]): Planted => ({ u, v, w, h })
const stem = (): Shape => fromGeometry(new CylinderGeometry(0.09, 0.13, 1, 6).translate(0, 0.5, 0), ['position', 'normal'])

/** Clipped maples along the avenue, yews, shrubs, golden cones round the fountain, and flowers. */
export function planting(to: Collector, at: Plan, bush: string, fine: boolean, tufts: Tuft[], flowers: Flower[]) {
  const random = chance(21)
  const mops: Planted[] = [
    ...AVENUE.flatMap(({ i, u }) => [60.2, 77.2].map((v) => ({ u, v, w: 1.72 + (i * 7 % 5) * 0.06, h: 2.55, colour: i % 3 ? undefined : '#ffe8c0', y: at(u, v) + 2 }))),
    ...LAWN.map(([u, v]) => ({ u, v, w: 1.6, h: 2.3, colour: '#b8d0a0', y: at(u, v) + 1.95 })),
  ]
  const cones = [-1, 1].flatMap((side) => CONES.map(([out, v]): Planted => ({ u: FOUNTAIN[0] + side * out, v, w: 0.44, h: 1.2 })))
  const set = (name: string, shape: string, list: Planted[], detail = false) => to.crowd(shape, list.map(({ u, v, w, h, colour = '#ffffff', y = at(u, v) }): Stand => ({
    at: [u, y, v], turn: random() * 6, size: [w, h, w], colour: new Color(colour),
  })), { name, frame: 'building', finish: 'leaves', casts: true, receives: true, ...(detail && { spare: 'detail' }) })

  set('mop maples', to.shape('mop maple', () => mopMaple(fine)), mops)
  set('yews', to.shape('yew', () => yewDrum(fine)), YEWS)
  set('shrubs', bush, [...SHRUBS, ...DOMES].map(planted))
  set('clipped yews', to.shape('golden cone', () => goldenCone(fine)), cones)
  set('hedge tops', to.shape('hedge tuft', () => tuft('hedge')), tufts.map(({ u, v, y, r }) => ({ u, v, w: 0.2 + r * 0.16, h: 0.3, colour: r > 0.5 ? '#8c9a3a' : '#66782c', y })), true)

  const trunks = [...AVENUE.flatMap(({ u }) => [60.2, 77.2].map((v) => [u, v, 2.7])), ...LAWN.map(([u, v]) => [u, v, 2.4])]
  to.crowd(to.shape('stem', stem), trunks.map(([u, v, h]): Stand => ({ at: [u, at(u, v) - 0.1, v], size: [1, h, 1] })), { name: 'trunks', frame: 'building', finish: 'trunk', casts: true })
  to.crowd(to.shape('flower tuft', () => tuft('flower')), flowers.map(({ u, v, r }): Stand => ({
    at: [u, at(u, v) + r * 0.06, v], turn: r * 40, size: 0.42 + (r * 17 % 1) * 0.3, colour: new Color(PETALS[Math.floor((r * 53 % 1) * 6.99)]),
  })), { name: 'flowers', frame: 'building', finish: 'leaves', spare: 'detail' })
}
