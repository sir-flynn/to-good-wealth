import { Color } from 'three'
import type { Point } from '../../kit/building/Faces'
import { Kit } from '../../kit/building/Kit'
import type { Collector } from '../../kit/parts'
import { rod, tube } from './parts'

export interface Parked { at: Point; turn: number; colour: number }

const FRAMES = ['#2f4f6b', '#7a2f2c', '#3d3f42', '#4f6b4a', '#b08a3c', '#8d9194', '#5d3a5c', '#1f2a33']

/** A town bicycle 1.75 m long, its front wheel towards v: the frame, which is painted, and the rest. */
function draw(part: 'frame' | 'rest', fine: boolean) {
  const k = new Kit(() => 0.5)
  const [back, front, r]: [number, number, number] = [-0.52, 0.52, 0.34]
  const [crank, saddle, head]: Point[] = [[0, 0.3, -0.06], [0, 0.86, -0.22], [0, 0.84, 0.34]]
  const sides = fine ? 5 : 3
  if (part === 'frame') {
    for (const [a, b] of [[crank, saddle], [crank, head], [[0, 0.7, -0.17], [0, 0.74, 0.37]], [[0, 0.72, -0.18], [0, r, back]], [crank, [0, r, back]], [head, [0, r, front]]] as [Point, Point][]) rod(k, 'paint', a, b, 0.022, '#ffffff', sides)
    if (fine) for (const z of [back, front]) tube(k, 'paint', Array.from({ length: 8 }, (_, i): Point => [0, r + Math.sin(0.25 + i / 7 * 2.5) * 0.375, z - Math.cos(0.25 + i / 7 * 2.5) * 0.375]), 0.02, '#ffffff', 3)
    return k.raise()[0].shape
  }
  const around = fine ? 12 : 8
  for (const z of [back, front]) {
    const ring = Array.from({ length: around + 1 }, (_, i): Point => [0, r + Math.sin(i / around * Math.PI * 2) * (r - 0.02), z + Math.cos(i / around * Math.PI * 2) * (r - 0.02)])
    tube(k, 'paint', ring, 0.02, '#17181a', 3)
    if (fine) for (let i = 0; i < 3; i++) rod(k, 'paint', ring[i * 2], ring[i * 2 + 6], 0.005, '#85888a', 3)
  }
  rod(k, 'paint', [-0.26, 1.02, 0.28], [0.26, 1.02, 0.28], 0.016, '#2a2b2d', sides)
  rod(k, 'paint', head, [0, 1.03, 0.31], 0.018, '#85888a', sides)
  k.box('paint', [-0.075, 0.9, -0.38], [0.075, 0.96, -0.1], '#2b211b', '')
  if (fine) {
    k.box('paint', [-0.18, 0.78, 0.42], [0.18, 1.0, 0.7], '#7d6042') // a basket
    k.box('paint', [-0.06, 0.7, -0.78], [0.06, 0.73, -0.3], '#2a2b2d', '')
  }
  return k.raise()[0].shape
}

/** Sets bicycles down where they are asked for, each with a frame of its own colour. */
export function bicycles(to: Collector, parked: readonly Parked[], fine: boolean) {
  const of = (part: 'frame' | 'rest') => to.shape(`bicycle ${part} ${fine}`, () => draw(part, fine))
  const about = { frame: 'building', finish: 'paint', receives: true, spare: 'detail' } as const
  to.crowd(of('frame'), parked.map(({ at, turn, colour }) => ({ at, turn, colour: new Color(FRAMES[colour % FRAMES.length]) })), { ...about, name: 'bicycles', casts: fine })
  to.crowd(of('rest'), parked.map(({ at, turn }) => ({ at, turn })), { ...about, name: 'bicycles, their wheels', casts: fine })
}
