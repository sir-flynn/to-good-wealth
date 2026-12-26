import { TorusGeometry, Matrix4 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { CLOTHS, grass, iron, paper, plumCloth, steel } from '../../kit/finishes'
import { person } from '../../kit/people/person'
import { placed, stand } from '../../kit/placing/placed'
import { tree } from '../../kit/plants/loose'
import { ball, drum, rod } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'

const blossomDark = finish('#b288a0', 0.9)
const blossom = finish('#d9b7c4', 0.85)

function bicycle(s: Sculptor, at: Point, yaw: number, detail: Detail, frame: number): void {
  const wheel = new TorusGeometry(0.03, 0.0028, 3, detail === 'high' ? 10 : 6).rotateY(Math.PI / 2)
  placed(s, stand(at, { yaw }), (p) => {
    for (const z of [-0.045, 0.045]) p.add(wheel, iron, new Matrix4().setPosition(0, 0.032, z))
    const tubes: [Point, Point][] = [
      [[0, 0.032, -0.045], [0, 0.072, -0.016]], [[0, 0.034, -0.004], [0, 0.08, -0.018]], [[0, 0.034, -0.004], [0, 0.075, 0.03]],
      [[0, 0.07, -0.016], [0, 0.075, 0.03]], [[0, 0.032, 0.045], [0, 0.088, 0.028]],
    ]
    for (const [from, to] of tubes) rod(p, from, to, 0.0035, CLOTHS[frame % 6], 3)
    box(p, [-0.018, 0.018], [0.086, 0.09], [0.024, 0.03], iron)
    box(p, [-0.006, 0.006], [0.08, 0.085], [-0.03, -0.008], iron)
  })
}

/** This is Cambridge, so the racks are full. */
export function bicycleRack(s: Sculptor, detail: Detail, at: Point): void {
  const count = detail === 'high' ? 7 : 3
  for (let i = 0; i < count; i++) {
    const z = at[2] + i * 0.062
    rod(s, [at[0], at[1], z + 0.012], [at[0], at[1] + 0.06, z + 0.012], 0.004, steel, 4)
    if (i !== 3) bicycle(s, [at[0], at[1], z], Math.PI / 2 + 0.08, detail, i * 2 + 1)
  }
}

/** A quiet garden for the people who were taken too soon: a blossom tree, a bench, and one light for each. */
export function rememberingGarden(s: Sculptor, detail: Detail): void {
  const random = seeded(71)
  drum(s, [0, 0, 0], 0.36, 0.36, 0.014, detail === 'high' ? 30 : 14, grass)
  tree(s, [-0.06, 0.01, -0.06], 0.6, detail, random, { dark: blossomDark, light: blossom })
  for (let i = 0; i < (detail === 'high' ? 14 : 5); i++) {
    const a = random() * Math.PI * 2
    const r = 0.06 + random() * 0.26
    ball(s, [Math.cos(a) * r, 0.0145, Math.sin(a) * r], [0.008, 0.002, 0.006], 0, blossom)
  }
  const lights = detail === 'high' ? 11 : 6
  for (let i = 0; i < lights; i++) {
    const a = -0.5 + (i / (lights - 1)) * (Math.PI + 0.6)
    const [x, z] = [Math.cos(a) * 0.31, Math.sin(a) * 0.31]
    drum(s, [x, 0.012, z], 0.016, 0.014, 0.02 + (i % 3) * 0.008, 6, P.paleStone)
    ball(s, [x, 0.043 + (i % 3) * 0.008, z], 0.009, 0, P.bulb)
  }
  placed(s, stand([0.1, 0.014, 0.12], { yaw: 0.5 }), (p) => {
    box(p, [-0.1, 0.1], [0.05, 0.06], [-0.03, 0.03], P.timberDeck)
    box(p, [-0.1, 0.1], [0.075, 0.11], [-0.036, -0.028], P.timberDeck)
    for (const x of [-0.08, 0.08]) box(p, [x - 0.006, x + 0.006], [0, 0.11], [-0.034, 0.026], P.bronze)
    person(p, detail, { at: [-0.035, 0.061, -0.004], height: 0.14, top: plumCloth, kind: 3, sitting: true })
  })
}

/** Colleagues who have taken an argument outside, where there is a table to draw on. */
export function outdoorTable(s: Sculptor, detail: Detail): void {
  drum(s, [0, 0, 0], 0.012, 0.012, 0.07, 6, P.bronze)
  drum(s, [0, 0.07, 0], 0.09, 0.09, 0.008, detail === 'high' ? 18 : 7, P.linen)
  box(s, [-0.04, 0.02], [0.078, 0.08], [-0.03, 0.02], paper)
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + i * 2.1
    const [x, z] = [Math.sin(a) * 0.15, Math.cos(a) * 0.15]
    person(s, detail, { at: [x, 0, z], height: 0.145, yaw: a + Math.PI, top: i === 1 ? CLOTHS[2] : paper, kind: i + 2, reaching: i > 0 })
  }
}
