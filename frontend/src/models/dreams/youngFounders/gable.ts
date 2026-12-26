import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { paleStone } from '../../sculpt/palette'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { brick } from '../../kit/finishes'
import { placed, stand } from '../../kit/placing/placed'
import { extrude } from '../../kit/shapes/extrude'
import { ball, drum } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

/** Half of the shaped outline, from the eaves to the crown: a step, a hollow curve, a step and a round head. */
function outline(half: number, rise: number, detail: Detail): PlanPoint[] {
  const steps = detail === 'high' ? 6 : 3
  const side: PlanPoint[] = [[1, 0], [1, 0.14], [0.9, 0.14]]
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * (Math.PI / 2)
    side.push([0.9 - 0.42 * Math.sin(a), 0.6 - 0.4 * Math.cos(a)])
  }
  side.push([0.48, 0.68], [0.36, 0.68])
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * (Math.PI / 2)
    side.push([0.36 * Math.cos(a), 0.68 + 0.32 * Math.sin(a)])
  }
  const right = side.map(([x, y]): PlanPoint => [x * half, y * rise])
  return [...right, [0, rise], ...right.map(([x, y]): PlanPoint => [-x, y]).reverse()]
}

/** A Flemish gable in brick with a stone coping, as on the Manchester board schools. */
export function flemishGable(s: Sculptor, detail: Detail, at: Point, half: number, rise: number): void {
  placed(s, stand(at), (p) => {
    extrude(p, outline(half, rise, detail), 'z', [-0.03, 0.012], paleStone)
    extrude(p, outline(half - 0.022, rise - 0.024, detail), 'z', [-0.034, 0.018], brick)
    drum(p, [0, rise - 0.01, -0.01], 0.014, 0.008, 0.05, 6, paleStone)
    ball(p, [0, rise + 0.05, -0.01], 0.016, detail === 'high' ? 1 : 0, paleStone)
    for (const x of [-half, half]) {
      box(p, [x - 0.016, x + 0.016], [0, rise * 0.2], [-0.03, 0.014], paleStone)
      drum(p, [x, rise * 0.2, -0.008], 0.018, 0, 0.07, 4, paleStone)
    }
  })
}
