import { box } from '../sculpt/box'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { seeded } from '../sculpt/random'
import { lantern } from '../kit/dressing/lights'
import { clayCloth, CLOTHS, earth, grass, iron, ochreCloth, paper, plumCloth, sageCloth, slateBlue } from '../kit/finishes'
import { person } from '../kit/people/person'
import { placed, stand } from '../kit/placing/placed'
import { tree } from '../kit/plants/loose'
import { banana, hills } from './foundersAbroad/hills'
import { imigongo, pavilion } from './foundersAbroad/pavilion'
import { basketStand, coffeeBeds, loadedBicycle } from './foundersAbroad/trade'
import { lesson, mentorTable, signpostAndGlobe } from './foundersAbroad/workshop'

const YARD = 0.1
/** The hillside, cut into terraces: where each one ends towards the front, and how high it stands. */
const TERRACES = [{ front: 0.4, y: 0.28 }, { front: -0.22, y: 0.46 }, { front: -0.82, y: 0.64 }]
const [FIRST, SECOND, THIRD] = TERRACES.map(({ y }) => y)

/** Business without borders: a brick school stepping up a hillside in Kigali, with the lessons mostly outdoors. */
export const buildFoundersAbroad: ModelBuilder = (solid, _glass, detail) => {
  const high = detail === 'high'
  const random = seeded(29)
  box(solid, [-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  box(solid, [-1.43, 1.43], [0.06, YARD], [-1.43, 1.43], earth)
  box(solid, [-1.43, 1.43], [YARD - 0.01, YARD + 0.003], [1.27, 1.43], grass)

  // stone terraces, stepped so that a whole school can sit on them
  TERRACES.forEach(({ front, y }, level) => {
    const below = level ? TERRACES[level - 1].y : YARD
    box(solid, [-1.43, 1.43], [0.06, y - 0.004], [-1.43, front], P.sandstone)
    box(solid, [-1.43, 1.43], [y - 0.006, y], [-1.43, front - 0.03], earth)
    for (let step = 1; step < 3; step++) {
      const top = y - ((y - below) * step) / 3
      box(solid, [-1.43, 1.43], [below - 0.01, top], [front - 0.01, front + step * 0.055], step % 2 ? P.sandstone : P.granite)
    }
    // the stair that climbs through them
    const x = [0.0, -0.02, 0.04][level]
    for (let step = 0; step < 6; step++) box(solid, [x - 0.1, x + 0.1], [below, y - (step * (y - below)) / 6], [front - 0.02, front + 0.02 + step * 0.026], P.paleStone)
  })
  for (const [x, z, y] of [[0.8, 0.12, FIRST], [-0.78, -0.42, SECOND]]) box(solid, [x - 0.62, x + 0.62], [y - 0.01, y + 0.003], [z - 0.17, z + 0.17], grass)

  // buttresses hold the cut hillside at the back and sides
  for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) box(solid, [x - 0.04, x + 0.04], [0.07, THIRD - 0.05], [-1.465, -1.4], P.granite)
  for (const side of [-1, 1]) {
    for (const [z, y] of [[-1.15, THIRD], [-0.5, SECOND], [0.1, FIRST]]) box(solid, [side * 1.435 - 0.025, side * 1.435 + 0.025], [0.07, y - 0.05], [z - 0.04, z + 0.04], P.granite)
  }

  hills(solid, detail, random, THIRD)
  pavilion(solid, detail, [-0.78, FIRST, -0.02], 0, 1.08, slateBlue)
  pavilion(solid, detail, [0.76, SECOND, -0.62], 0, 1.04, ochreCloth)
  pavilion(solid, detail, [-0.82, THIRD, -1.18], 0, 1.0, clayCloth)
  placed(solid, stand([-0.237, FIRST + 0.035, -0.04], { yaw: Math.PI / 2 }), (p) => imigongo(p, 0.24, 0.19, [paper, clayCloth, iron]))

  placed(solid, stand([0.02, YARD, 0.96], { yaw: 0.08 }), (p) => mentorTable(p, detail))
  placed(solid, stand([0.98, YARD, 0.74], { yaw: -0.3 }), (p) => basketStand(p, detail))
  placed(solid, stand([-0.98, YARD, 0.92], { yaw: 0.25 }), (p) => coffeeBeds(p, detail))
  placed(solid, stand([0.62, YARD, 1.28], { yaw: 1.9 }), (p) => loadedBicycle(p, detail))
  placed(solid, stand([1.12, YARD, 1.22]), (p) => signpostAndGlobe(p, detail))
  placed(solid, stand([0.62, FIRST, 0.08], { yaw: 0.12 }), (p) => lesson(p, detail))

  // a class on the stone steps, listening
  const listeners = high ? 8 : 4
  for (let i = 0; i < listeners; i++) {
    const x = 0.3 + (i * 0.8) / listeners + (i % 2) * 0.03
    const step = i % 2
    const y = FIRST - ((FIRST - YARD) * (step + 1)) / 3
    person(solid, detail, { at: [x, y, 0.42 + step * 0.055], height: 0.145, yaw: (random() - 0.5) * 0.7, top: CLOTHS[(i * 5) % 6], kind: [4, 2, 0, 4, 1][i % 5], sitting: true, reaching: i % 3 === 0 })
  }
  const about: [number, number, number, number, typeof paper][] = [
    [-0.62, YARD, 0.62, 0.9, paper], [-0.53, YARD, 0.68, -2.2, plumCloth], [-0.5, FIRST, 0.3, 0.3, sageCloth], [0.02, SECOND, -0.36, 0.1, ochreCloth], [0.42, SECOND, -0.32, -1.2, paper],
  ]
  about.slice(0, high ? 5 : 2).forEach(([x, y, z, yaw, top], i) => person(solid, detail, { at: [x, y, z], height: 0.16, yaw, top, kind: [4, 1, 2, 0, 4][i] }))

  tree(solid, [-0.42, SECOND, -0.5], 0.46, detail, random, { flat: 0.55 })
  tree(solid, [1.2, FIRST, 0.12], 0.44, detail, random, { flat: 0.55 })
  tree(solid, [-1.24, YARD, 1.26], 0.4, detail, random, { flat: 0.6 })
  for (const [x, y, z, size] of [[-1.26, SECOND, -0.4, 0.3], [-1.12, SECOND, -0.46, 0.24], [1.34, SECOND, -0.32, 0.22], [-1.34, YARD, 0.62, 0.22], [0.3, FIRST, -0.06, 0.24]]) {
    banana(solid, [x, y, z], size, detail, random)
  }
  for (const [x, y, z] of [[-0.2, YARD, 0.62], [0.2, YARD, 0.62], [-0.16, FIRST, 0.02], [0.18, SECOND, -0.6], [0.4, YARD, 1.34], [-0.5, YARD, 1.34]]) lantern(solid, [x, y, z], 0.14)
}
