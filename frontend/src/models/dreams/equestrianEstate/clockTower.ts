import { CylinderGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { arch, cutout } from '../../kit/shapes/cutout'
import { facet } from '../../kit/shapes/facet'
import { bay, horse, walking } from '../../kit/horses/horse'
import * as F from './finishes'
import { lantern, quoins, YARD } from './stables'

const X = (YARD.left + YARD.right) / 2
const HALF = 0.21
const Z = YARD.back - 0.17
const FOOT = 0.09
const TOP = 0.82
const GABLE = 0.13

function clock(s: Sculptor, high: boolean): void {
  const dial = new CylinderGeometry(0.075, 0.075, 0.012, high ? 28 : 12)
  if (high) s.add(new CylinderGeometry(0.09, 0.09, 0.008, high ? 28 : 12), F.dressedStone, at(0, 0, 0, 1, { pitch: Math.PI / 2 }))
  s.add(dial, F.clockFace, at(0, 0, 0.004, 1, { pitch: Math.PI / 2 }))
  const hand = (turn: number, length: number, width: number) =>
    box(s, [-width, width], [-0.008, length], [0.01, 0.013], P.bronze, { matrix: at(0, 0, 0, 1, { roll: -turn }) })
  hand(Math.PI * 1.17, 0.04, 0.005) // seven, breakfast
  hand(0, 0.06, 0.0035)
  for (let i = 0; high && i < 12; i++) {
    box(s, [-0.003, 0.003], [0.058, 0.07], [0.009, 0.012], P.bronze, { matrix: at(0, 0, 0, 1, { roll: (i * Math.PI) / 6 }) })
  }
}

/** Eight louvred sides under a swept lead dome, with a horse for a weather vane. */
function cupola(s: Sculptor, high: boolean): void {
  const sides = 8
  const drum = (r0: number, r1: number, y0: number, y1: number, finish: typeof F.lead) => limb(s, new Vector3(0, y0, 0), new Vector3(0, y1, 0), r0, r1, sides, finish)
  drum(0.14, 0.12, -0.02, 0.05, F.lead)
  drum(0.082, 0.082, 0.05, 0.19, P.warmCeiling)
  for (let i = 0; i < sides; i++) {
    const turn = ((i + 0.5) / sides) * Math.PI * 2
    placed(s, at(Math.sin(turn) * 0.092, 0, Math.cos(turn) * 0.092, 1, { yaw: turn }), (panel) => {
      for (const x of [-0.036, 0.036]) box(panel, [x - 0.008, x + 0.008], [0.05, 0.19], [-0.008, 0.008], F.whitePaint)
      const slats = high ? 5 : 2
      for (let k = 0; k < slats; k++) {
        const y = 0.07 + (k * 0.12) / slats
        box(panel, [-0.03, 0.03], [y, y + 0.007], [-0.008, 0.008], F.whitePaint)
      }
    })
  }
  const dome: [radius: number, y: number][] = [[0.125, 0.19], [0.12, 0.205], [0.105, 0.245], [0.07, 0.285], [0.035, 0.32], [0.016, 0.36], [0.008, 0.38]]
  for (let i = 1; i < dome.length; i++) drum(dome[i - 1][0], dome[i][0], dome[i - 1][1], dome[i][1], F.lead)
  drum(0.004, 0.004, 0.37, 0.53, P.bronze)
  limb(s, new Vector3(-0.05, 0.43, 0), new Vector3(0.05, 0.43, 0), 0.003, 0.003, 4, P.bronze)
  limb(s, new Vector3(0, 0.43, -0.05), new Vector3(0, 0.43, 0.05), 0.003, 0.003, 4, P.bronze)
  horse(s, at(0, 0.49, 0, 0.058, { yaw: 1.2 }), walking, { body: F.vane, points: F.vane, mane: F.vane }, false)
}

/** The gate tower: a carriage arch below, a clock on every side, and the cupola on top. */
export function clockTower(s: Sculptor, high: boolean): void {
  placed(s, at(X, 0, Z), (t) => {
    const steps = high ? 12 : 6
    const opening = arch(0, 0, 0.17, 0.11, steps)
    const front = [[-HALF, 0], ...[...opening].reverse(), [HALF, 0], [HALF, TOP - FOOT], [-HALF, TOP - FOOT]] as const
    for (const z of [-HALF + 0.02, HALF - 0.02]) cutout(t, front, [], 0.04, F.honeyStone, at(0, FOOT, z))
    for (const side of [-1, 1]) {
      box(t, [side * (HALF - 0.02) - 0.02, side * (HALF - 0.02) + 0.02], [FOOT, TOP], [-HALF + 0.04, HALF - 0.04], F.honeyStone)
      box(t, [side * 0.12 - 0.01, side * 0.12 + 0.01], [FOOT, 0.4], [-HALF + 0.03, HALF - 0.03], P.warmWall, { glow: [0.5, 1.2] })
    }
    box(t, [-HALF + 0.03, HALF - 0.03], [0.385, 0.4], [-HALF + 0.03, HALF - 0.03], P.warmCeiling)
    // dressed ring round the arch, with its keystone
    const ring = [...arch(0, 0, 0.17, 0.14, steps), ...[...opening].reverse()]
    cutout(t, ring, [], 0.014, F.dressedStone, at(0, FOOT, HALF + 0.005))
    box(t, [-0.018, 0.018], [FOOT + 0.27, FOOT + 0.325], [HALF, HALF + 0.022], F.dressedStone)
    for (const y of [0.46, TOP - 0.02]) box(t, [-HALF - 0.015, HALF + 0.015], [y, y + 0.022], [-HALF - 0.015, HALF + 0.015], F.dressedStone, { bevel: 0.005 })
    if (high) for (const x of [-HALF, HALF]) for (const z of [-HALF, HALF]) quoins(t, x, z, [0.485, TOP - 0.02])
    for (let i = 0; i < 4; i++) {
      placed(t, at(0, 0, 0, 1, { yaw: (i * Math.PI) / 2 }), (face) => {
        // each side ends in a gable, so the roof is a cross of two ridges
        const [a, b, c] = [new Vector3(-HALF, TOP, HALF), new Vector3(HALF, TOP, HALF), new Vector3(0, TOP + GABLE, HALF)]
        facet(face, [a, b, c], F.honeyStone)
        const middle = new Vector3(0, TOP + GABLE, 0)
        facet(face, [a.clone().add(new Vector3(-0.02, -0.012, 0.02)), c.clone().add(new Vector3(0, 0.012, 0.02)), middle], F.stoneSlate)
        facet(face, [b.clone().add(new Vector3(0.02, -0.012, 0.02)), middle, c.clone().add(new Vector3(0, 0.012, 0.02))], F.stoneSlate)
        for (const from of [a, b]) limb(face, from.clone().setZ(HALF + 0.012), c.clone().setZ(HALF + 0.012), 0.012, 0.012, 4, F.dressedStone)
        placed(face, at(0, 0.66, HALF + 0.004), (dial) => clock(dial, high))
      })
    }
    placed(t, at(0, TOP + GABLE - 0.06, 0), (top) => cupola(top, high))
    for (const x of [-0.17, 0.17]) lantern(t, x, 0.3, HALF + 0.016)
  })
  // the welcome party, on his way out to complain about breakfast
  horse(s, at(X + 0.02, FOOT, Z + 0.24, 0.1, { yaw: 0.35 }), walking, bay, high)
}
