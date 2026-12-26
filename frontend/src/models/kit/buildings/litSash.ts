import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { paleStone } from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { dimWindow, litWindow, paper } from '../finishes'
import { panel } from '../placing/panel'
import { placed, stand } from '../placing/placed'
import type { Point } from '../shapes/solids'

interface Sash {
  at: Point
  yaw?: number
  width: number
  height: number
  /** Panes side by side. */
  lights?: number
  stone?: Finish
  dim?: boolean
}

/** A tall sash window with stone head and sill, set on the face of a wall. `at` is the middle of its sill. */
export function sash(s: Sculptor, detail: Detail, { at, yaw = 0, width, height, lights = 3, stone = paleStone, dim = false }: Sash): void {
  const w = width / 2
  placed(s, stand(at, { yaw }), (p) => {
    panel(p, [-w, w], [0, height], 0.004, dim ? dimWindow : litWindow)
    if (detail === 'low') {
      panel(p, [-w - 0.012, w + 0.012], [height, height + 0.026], 0.006, stone)
      panel(p, [-w - 0.016, w + 0.016], [-0.02, 0], 0.006, stone)
      return
    }
    box(p, [-w - 0.012, w + 0.012], [height, height + 0.026], [-0.01, 0.011], stone)
    box(p, [-w - 0.016, w + 0.016], [-0.02, 0], [-0.01, 0.017], stone)
    for (let i = 0; i <= lights; i++) {
      const x = -w + (i * width) / lights
      panel(p, [x - 0.004, x + 0.004], [0, height], 0.008, paper)
    }
    for (const y of [height * 0.36, height * 0.7]) panel(p, [-w, w], [y - 0.003, y + 0.003], 0.007, paper)
  })
}
