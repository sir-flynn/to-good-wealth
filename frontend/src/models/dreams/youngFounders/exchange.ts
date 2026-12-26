import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { CLOTHS, iron, paper } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { panel } from '../../kit/placing/panel'
import { placed, stand } from '../../kit/placing/placed'
import { ball, drum } from '../../kit/shapes/solids'

const slab = finish('#2f2140', 0.7)
const figure = finish('#ffdcae', 0.6, { glow: 1.6 })
const rising = finish('#a9bd95', 0.6, { glow: 1.1 })
const falling = finish('#c98a76', 0.6, { glow: 1.1 })
const flap = finish('#43305a', 0.7)

/** The price board, after the one that still shows the last day's trading in the Royal Exchange. Origin: middle of its foot, on the wall. */
export function priceBoard(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const random = seeded(1968)
  const [w, h] = [0.42, 0.44]
  box(s, [-w - 0.03, w + 0.03], [-0.03, h + 0.03], [0, 0.035], P.timberDeck, { bevel: high ? 0.006 : 0 })
  box(s, [-w, w], [0, h], [0.03, 0.04], slab)
  box(s, [-w - 0.05, w + 0.05], [h + 0.03, h + 0.055], [0, 0.11], P.timberDark)
  box(s, [-w, w], [h + 0.022, h + 0.031], [0.075, 0.09], P.lampStrip)
  const rows = high ? 7 : 4
  const pitch = (h - 0.06) / rows
  box(s, [-w + 0.02, w - 0.02], [h - 0.045, h - 0.018], [0.038, 0.043], P.plaster)
  for (let row = 0; row < rows; row++) {
    const y = h - 0.075 - row * pitch
    const size = pitch * 0.34
    const mark = (x: number, width: number, material: typeof figure) => panel(s, [x, x + width], [y - size, y + size], 0.0415, material)
    mark(-w + 0.03, 0.12 + random() * 0.09, paper)
    for (let column = 0; column < 4; column++) {
      const x = -0.12 + column * 0.115
      mark(x, 0.092, flap)
      const digits = high ? 3 : 1
      for (let i = 0; i < digits; i++) {
        const wide = high ? 0.018 : 0.07
        panel(s, [x + 0.012 + i * 0.026, x + 0.012 + i * 0.026 + wide], [y - size * 0.65, y + size * 0.65], 0.045, figure)
      }
    }
    mark(w - 0.075, 0.04, random() > 0.35 ? rising : falling)
  }
}

/** The trading ring: two round steps, a caller at the rostrum and the day's traders. */
export function tradingRing(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const sides = high ? 32 : 14
  drum(s, [0, 0, 0], 0.46, 0.46, 0.03, sides, P.paleStone)
  drum(s, [0, 0.03, 0], 0.38, 0.38, 0.03, sides, P.terraceStone)
  drum(s, [0, 0.055, 0], 0.27, 0.27, 0.008, sides, P.timberDeck)
  drum(s, [0, 0.06, 0], 0.085, 0.085, 0.006, sides, P.plaster)
  const crowd = high ? 9 : 6
  for (let i = 0; i < crowd; i++) {
    const angle = 0.45 + (i / (crowd - 1)) * (Math.PI * 2 - 0.9) + Math.PI
    const [x, z] = [Math.sin(angle) * 0.32, Math.cos(angle) * 0.32]
    person(s, detail, { at: [x, 0.06, z], height: 0.15 + (i % 3) * 0.008, yaw: angle + Math.PI, top: CLOTHS[i % 6], kind: i, reaching: i % 2 === 0 })
    if (i % 2 === 0) placed(s, stand([x * 0.888, 0.1, z * 0.888], { yaw: angle }), (p) => box(p, [-0.018, 0.018], [0, 0.026], [-0.002, 0.002], paper))
  }
  // the rostrum stands under the board, with its bell
  box(s, [-0.07, 0.07], [0.06, 0.15], [-0.36, -0.3], P.timberDark, { bevel: high ? 0.005 : 0 })
  box(s, [-0.08, 0.08], [0.15, 0.158], [-0.37, -0.285], P.timberDeck)
  drum(s, [0.045, 0.158, -0.33], 0.014, 0.006, 0.018, 8, P.lampStrip)
  ball(s, [0.045, 0.18, -0.33], 0.005, 0, iron)
  person(s, detail, { at: [0, 0.09, -0.42], height: 0.17, top: P.linen, kind: 2, reaching: true })
}
