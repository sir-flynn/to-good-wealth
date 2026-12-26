import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { brickPale, iron, litWindow, paper, slate, steel } from '../../kit/finishes'
import { panel } from '../../kit/placing/panel'
import { placed, stand } from '../../kit/placing/placed'
import { extrude } from '../../kit/shapes/extrude'
import { rod } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

const DEEP = 0.36
const HALF = DEEP / 2
const WALL = 0.225
const VERANDA = HALF + 0.13
const EAVES = 0.24
const CREST: PlanPoint = [-0.05, 0.352]

/** A brick wall laid with gaps, so the room behind it breathes by day and glows at night. */
function openBrickwork(s: Sculptor, x: number, y: number, z: number, width: number, height: number, detail: Detail): void {
  panel(s, [x, x + width], [y, y + height], z, litWindow)
  const rows = detail === 'high' ? 9 : 5
  const pitch = height / rows
  const columns = Math.round(width / (pitch * 3))
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < columns; i++) {
      const start = x + ((i + (row % 2) * 0.5) * width) / columns
      const end = Math.min(x + width, start + (width / columns) * 0.68)
      panel(s, [start, end], [y + row * pitch + 0.0008, y + (row + 1) * pitch - 0.0008], z + 0.005, brickPale)
    }
  }
}

/** One classroom block: brick walls, a deep veranda on painted posts, and a steel roof lifted for light and air. */
export function pavilion(s: Sculptor, detail: Detail, at: Point, yaw: number, width: number, paint: Finish): void {
  const high = detail === 'high'
  const w = width / 2
  placed(s, stand(at, { yaw }), (p) => {
    box(p, [-w - 0.03, w + 0.03], [-0.03, 0.02], [-HALF - 0.02, VERANDA + 0.01], P.paleStone)
    const section: PlanPoint[] = [[-HALF, 0.02], [HALF, 0.02], [HALF, WALL + 0.055], [CREST[0], CREST[1]], [CREST[0], CREST[1] + 0.035], [-HALF, WALL + 0.09]]
    extrude(p, section, 'x', [-w, w], brickPale)
    for (const y of [WALL - 0.014]) box(p, [-w - 0.004, w + 0.004], [y, y + 0.014], [-HALF - 0.004, HALF + 0.004], P.plaster)

    // two roofs: the long one shades the veranda, the short one rises over it and lets light in between
    extrude(p, [[VERANDA, EAVES], [CREST[0], CREST[1]], [CREST[0], CREST[1] + 0.012], [VERANDA, EAVES + 0.012]], 'x', [-w - 0.06, w + 0.06], slate)
    extrude(p, [[CREST[0] + 0.035, 0.425], [-HALF - 0.06, 0.32], [-HALF - 0.06, 0.332], [CREST[0] + 0.035, 0.437]], 'x', [-w - 0.06, w + 0.06], slate)
    panel(p, [-w, w], [CREST[1] + 0.012, 0.41], CREST[0] + 0.004, litWindow)
    const ribs = high ? Math.round(width / 0.035) : 7
    for (let i = 0; i <= ribs; i++) {
      const x = -w - 0.055 + (i * (width + 0.11)) / ribs
      rod(p, [x, EAVES + 0.013, VERANDA], [x, CREST[1] + 0.013, CREST[0]], 0.004, steel, 3)
      rod(p, [x, 0.333, -HALF - 0.06], [x, 0.438, CREST[0] + 0.035], 0.004, steel, 3)
    }
    box(p, [-w - 0.065, w + 0.065], [EAVES - 0.012, EAVES + 0.016], [VERANDA, VERANDA + 0.008], paint)
    box(p, [-w - 0.065, w + 0.065], [0.422, 0.441], [CREST[0] + 0.034, CREST[0] + 0.042], paint)
    const posts = Math.round(width / 0.26)
    for (let i = 0; i <= posts; i++) {
      const x = -w + (i * width) / posts
      box(p, [x - 0.008, x + 0.008], [0.02, EAVES + 0.004], [VERANDA - 0.03, VERANDA - 0.014], paint)
      if (high) rod(p, [x, EAVES, VERANDA - 0.022], [x, WALL + 0.05, HALF], 0.004, steel, 3)
    }

    // the front wall: a painted door in the middle, windows, and a panel of open brickwork at each end
    const front = HALF + 0.003
    openBrickwork(p, -w + 0.03, 0.055, front, 0.17, 0.14, detail)
    openBrickwork(p, w - 0.2, 0.055, front, 0.17, 0.14, detail)
    panel(p, [-0.045, 0.045], [0.02, 0.175], front, paint)
    box(p, [-0.052, 0.052], [0.175, 0.183], [HALF, HALF + 0.01], P.plaster)
    for (let x = 0.1; x + 0.075 < w - 0.22; x += 0.105) {
      for (const from of [x, -x - 0.075]) {
        panel(p, [from, from + 0.075], [0.075, 0.175], front, litWindow)
        box(p, [from - 0.005, from + 0.08], [0.065, 0.075], [HALF, HALF + 0.012], P.plaster)
        for (const bar of [0, 0.036, 0.072]) panel(p, [from + bar, from + bar + 0.004], [0.075, 0.175], front + 0.004, paper)
      }
    }
    placed(p, stand([0, 0, 0], { yaw: Math.PI }), (back) => {
      for (let x = -w + 0.06; x + 0.1 < w; x += 0.15) {
        panel(back, [x, x + 0.1], [0.13, 0.19], front, litWindow)
        panel(back, [x + 0.048, x + 0.052], [0.13, 0.19], front + 0.004, iron)
      }
    })
  })
}

/** Imigongo: the raised zigzags painted on walls in the east of Rwanda. Stands on y = 0, facing +z. */
export function imigongo(s: Sculptor, width: number, height: number, colours: readonly Finish[]): void {
  box(s, [-width / 2 - 0.008, width / 2 + 0.008], [-0.008, height + 0.008], [0, 0.006], iron)
  const teeth = 3
  const step = width / teeth
  const bands = 6
  const tall = height / (bands + 1)
  for (let band = 0; band < bands; band++) {
    const zigzag = (lift: number) => Array.from({ length: teeth * 2 + 1 }, (_, i): PlanPoint => [-width / 2 + (i * step) / 2, band * tall + (i % 2) * tall + lift])
    extrude(s, [...zigzag(tall * 0.12), ...zigzag(tall * 0.9).reverse()], 'z', [0.004, 0.011], colours[band % colours.length])
  }
}
