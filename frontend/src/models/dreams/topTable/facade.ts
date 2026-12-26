import type { Matrix4 } from 'three'
import { finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sashWindow } from '../../kit/buildings/sashWindow'
import { placer } from '../../kit/placing/placer'
import { upright } from '../../kit/shapes/upright'

export const whitewash = finish('#e8dee5', 0.7)
/** The bow wall sits in the shade of the portico, which sets its columns off. */
export const porticoShade = finish('#b9a5b4', 0.8, { glow: 0.12 })
export const shadedWhite = finish('#cfc1cd', 0.75)

/** Heights of the south front above the plinth: the hill falls away here, so the ground floor stands clear. */
export const LEVEL = { grade: 0.1, state: 0.32, upper: 0.62, cornice: 0.88, parapet: 1.0 } as const
/** The plane of the south wall. */
export const WALL_Z = -0.66

const WIDTH = 0.092

/** One bay, three floors tall. On the state floor the hoods alternate between pointed and curved, as they do on the house. */
export function bay(s: Sculptor, face: Matrix4, x: number, pointed: boolean, high: boolean): void {
  sashWindow(s, face, { x, y: 0.155, width: WIDTH * 0.85, height: 0.105, frame: whitewash, plain: true, bars: [1, high ? 1 : 0] })
  sashWindow(s, face, { x, y: 0.375, width: WIDTH, height: 0.165, frame: whitewash, plain: true, bars: high ? [2, 3] : [1, 0] })
  sashWindow(s, face, { x, y: 0.665, width: WIDTH, height: 0.13, frame: whitewash, plain: true, bars: high ? [2, 3] : [1, 0] })
  const hood = 0.562
  placer(s, 0, face)([x - 0.075, x + 0.075], [hood, hood + 0.01], [0, 0.026], whitewash)
  if (!high) return
  const curve = 6
  const outline = pointed
    ? [[x - 0.075, hood + 0.01], [x + 0.075, hood + 0.01], [x, hood + 0.042]] as const
    : Array.from({ length: curve + 1 }, (_, i) => {
      const t = 1 - (2 * i) / curve
      return [x + t * 0.075, hood + 0.01 + (1 - t * t) * 0.03] as const
    })
  upright(s, outline, 0, 0.022, whitewash, face)
}
