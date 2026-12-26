import type { Detail } from '../materials/solid'
import * as P from '../sculpt/palette'
import type { Sculptor } from '../sculpt/Sculptor'
import { slitWindow } from './finishes'
import { boxes } from './kit'

/** The arrival side, which faces the hills: stone below, timber above, and only slivers of light. */
export function houseEntrance(solid: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const put = boxes(solid, high ? 0.008 : 0)

  put([-2.6, 2.34], [0.34, 1.4], [-4.68, -4.6], P.darkStone)
  put([2.72, 5.72], [0.34, 1.4], [-4.68, -4.6], P.darkStone)
  put([-5.32, 2.34], [1.62, 2.54], [-4.48, -4.4], P.timberDark)

  // a tall pivot door with a lit reveal
  put([1.16, 1.84], [0.34, 1.32], [-4.7, -4.67], P.lampStrip, { bevel: 0 })
  put([1.2, 1.8], [0.34, 1.29], [-4.73, -4.69], P.timberDeck)
  put([1.26, 1.28], [0.6, 1.0], [-4.75, -4.73], P.bronze, { bevel: 0 })

  for (const x of [-2.1, -1.8, -1.5, 3.4, 4.9]) put([x, x + 0.09], [0.5, 1.28], [-4.69, -4.67], slitWindow, { bevel: 0 })
  for (const x of [-4.6, -3.1, -1.2, 0.6]) put([x, x + 0.7], [2.2, 2.34], [-4.49, -4.47], slitWindow, { bevel: 0 })
  if (!high) return
  for (let i = 0; i < 26; i++) {
    const x = -5.2 + i * 0.29
    put([x, x + 0.03], [1.64, 2.53], [-4.51, -4.48], P.timberDark, { bevel: 0 })
  }
}
