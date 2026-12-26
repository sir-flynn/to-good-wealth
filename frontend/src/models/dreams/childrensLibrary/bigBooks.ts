import { Matrix4 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'
import { clayCloth, grass, litWindow, mauveCloth, ochreCloth, paper, plumCloth, sageCloth, slateBlue } from '../../kit/finishes'
import { panel } from '../../kit/placing/panel'
import { placed, stand } from '../../kit/placing/placed'
import { extrude } from '../../kit/shapes/extrude'
import { drum } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

/** A closed book standing on its foot with its rounded spine towards +z. */
function standingBook(s: Sculptor, detail: Detail, thick: number, tall: number, deep: number, cloth: Finish, band: Finish): void {
  const steps = detail === 'high' ? 8 : 4
  const rounded = (grow: number): PlanPoint[] => [
    [thick * 0.49, -0.03], [-thick * 0.49, -0.03],
    ...Array.from({ length: steps + 1 }, (_, i): PlanPoint => {
      const a = (i / steps) * Math.PI
      return [(-Math.cos(a) * thick * grow) / 2, Math.sin(a) * thick * 0.2 * grow]
    }),
  ]
  prism(s, rounded(1), 0, tall, cloth)
  for (const [from, to] of [[0.09, 0.12], [0.74, 0.77], [0.84, 0.9]]) prism(s, rounded(1.04), tall * from, tall * to, band)
  for (const x of [-thick / 2, thick / 2 - 0.01]) box(s, [x, x + 0.01], [0, tall], [-deep, -0.01], cloth)
  box(s, [-thick / 2 + 0.01, thick / 2 - 0.01], [0.012, tall - 0.014], [-deep + 0.012, -0.012], paper)
}

const SHELF: [thick: number, tall: number, cloth: Finish, band: Finish][] = [
  [0.13, 0.56, plumCloth, ochreCloth], [0.1, 0.5, paper, clayCloth], [0.12, 0.6, slateBlue, paper], [0.15, 0, plumCloth, paper],
  [0.11, 0.52, clayCloth, paper], [0.09, 0.58, sageCloth, plumCloth], [0.13, 0.49, ochreCloth, plumCloth], [0.1, 0.55, mauveCloth, paper],
]
const WING_WIDTH = SHELF.reduce((sum, [thick]) => sum + thick, 0)
const WING_DEEP = 0.5

/** The new wing: a children's room whose front wall is a shelf of enormous books. Origin: its front left foot. */
export function bookWing(s: Sculptor, detail: Detail): void {
  box(s, [0.02, WING_WIDTH - 0.02], [0, 0.4], [-WING_DEEP, -0.12], P.plaster)
  box(s, [-0.01, WING_WIDTH + 0.01], [0.4, 0.425], [-WING_DEEP - 0.01, -0.1], P.timberDeck)
  box(s, [0.02, WING_WIDTH - 0.02], [0.42, 0.432], [-WING_DEEP + 0.02, -0.2], grass)
  let x = 0
  for (const [thick, tall, cloth, band] of SHELF) {
    const middle = x + thick / 2
    if (tall > 0) placed(s, stand([middle, 0, 0]), (p) => standingBook(p, detail, thick - 0.004, tall, 0.2, cloth, band))
    else {
      // the way in, through a gap in the shelf, under a book left lying across it
      panel(s, [x + 0.004, x + thick - 0.004], [0, 0.24], -0.05, litWindow)
      box(s, [middle - 0.003, middle + 0.003], [0, 0.24], [-0.05, -0.044], P.bronze)
      box(s, [x + 0.002, x + thick - 0.002], [0.24, 0.32], [-0.19, 0.03], paper)
      for (const y of [0.24, 0.312]) box(s, [x, x + thick], [y, y + 0.009], [-0.2, 0.04], clayCloth)
    }
    x += thick
  }
  // the last cover carries a picture: a house, and the sun going down beside it
  const cover = new Matrix4().makeRotationY(Math.PI / 2).setPosition(WING_WIDTH + 0.001, 0, -0.1)
  const picture = (px: [number, number], py: [number, number], proud: number, cloth: Finish) => box(s, px, py, [-0.002, proud], cloth, { matrix: cover })
  picture([-0.07, 0.07], [0.12, 0.46], 0.003, paper)
  picture([-0.05, 0.02], [0.16, 0.26], 0.006, plumCloth)
  picture([-0.06, 0.03], [0.26, 0.285], 0.008, clayCloth)
  picture([0.03, 0.055], [0.36, 0.385], 0.006, P.lampStrip)
}

/** An open book lying on the plaza, big enough to sit on, with a paper castle standing up out of the page. */
export function popUpBook(s: Sculptor, detail: Detail): void {
  const steps = detail === 'high' ? 8 : 4
  const page = (side: number): PlanPoint[] => [
    [side * 0.29, 0.012],
    ...Array.from({ length: steps + 1 }, (_, i): PlanPoint => {
      const t = 1 - i / steps
      return [side * 0.29 * t, 0.03 + 0.05 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.6)) * (t > 0 ? 1 : 0.3)]
    }),
    [0, 0.012],
  ]
  box(s, [-0.31, 0.31], [0, 0.012], [-0.21, 0.21], plumCloth)
  for (const side of [-1, 1]) extrude(s, page(side), 'z', [-0.195, 0.195], paper)
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) box(s, [side * 0.16 - 0.075, side * 0.16 + 0.075], [0.07, 0.0815], [0.05 + i * 0.032, 0.058 + i * 0.032], mauveCloth)

  const card = (x: [number, number], y: [number, number], z: number, cloth: Finish) => box(s, x, y, [z - 0.003, z + 0.003], cloth)
  card([-0.17, 0.17], [0.05, 0.2], -0.06, slateBlue)
  card([-0.045, 0.045], [0.05, 0.14], -0.054, P.lampStrip)
  for (let i = 0; i < 5; i++) card([-0.16 + i * 0.07, -0.12 + i * 0.07], [0.2, 0.225], -0.06, slateBlue)
  for (const [x, tall, cloth] of [[-0.18, 0.27, mauveCloth], [0.18, 0.27, mauveCloth], [0.06, 0.34, sageCloth]] as const) {
    drum(s, [x, 0.05, -0.1], 0.036, 0.036, tall, detail === 'high' ? 10 : 6, cloth)
    drum(s, [x, 0.05 + tall, -0.1], 0.052, 0.001, 0.1, detail === 'high' ? 10 : 6, clayCloth)
    card([x - 0.008, x + 0.008], [tall - 0.04, tall], -0.062, P.lampStrip)
  }
}

/** Books left in a pile, high enough for one small reader to sit on. */
export function bookPile(s: Sculptor, at: Point, yaw: number): void {
  placed(s, stand(at, { yaw }), (p) => {
    for (const [i, cloth] of [slateBlue, clayCloth, ochreCloth].entries()) {
      placed(p, stand([0, i * 0.032, 0], { yaw: i * 0.35 }), (book) => {
        box(book, [-0.07, 0.07], [0, 0.03], [-0.05, 0.05], cloth)
        box(book, [-0.064, 0.073], [0.005, 0.025], [-0.052, 0.052], paper)
      })
    }
  })
}
