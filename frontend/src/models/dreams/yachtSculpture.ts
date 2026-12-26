import { CylinderGeometry, Matrix4, SphereGeometry } from 'three'
import type { Detail } from '../materials/solid'
import { box } from '../sculpt/box'
import { finish } from '../sculpt/finish'
import * as P from '../sculpt/palette'
import { prism } from '../sculpt/prism'
import { Sculptor } from '../sculpt/Sculptor'
import { deckPlan, halfBeam, LENGTH, raked, sheer, yachtHull } from './yachtHull'

const nightGlass = finish('#241634', 0.08, { glow: 0.012 })
const litGlass = finish('#8d6a62', 0.15, { glow: 1.2 })
const porthole = finish('#4a3246', 0.2, { glow: 1.5 })
const stepLight = finish('#f4dcc6', 0.6, { glow: 1.8 })
const bootStripe = finish('#2a1a3a', 0.5)

const MAIN = 6.4

/** Broad curved steps falling from the pool deck to the sea, each lit from beneath. */
function sternCascade(s: Sculptor, points: number): void {
  prism(s, deckPlan(-1, 24, 7, 0.5, points, 2.5), 0.6, 1.3, P.hullWhite)
  prism(s, deckPlan(-0.8, 24, 6.8, 0.6, points, 2.5), 1.3, 1.45, P.teak)
  const steps = 5
  for (let i = 0; i < steps; i++) {
    const aft = 6 + i * 2.5
    const top = 1.45 + ((i + 1) * (MAIN - 1.45)) / steps
    const width = 6.3 + i * 0.08
    prism(s, deckPlan(aft + 0.3, 34, width - 0.2, 0.9, points, 7), top - 1, top - 0.72, stepLight)
    prism(s, deckPlan(aft, 34, width, 0.75, points, 7), top - 0.74, top, P.teak)
    box(s, [aft - 0.25, aft + 3], [top - 0.5, top + 0.08], [-1.9, 1.9], P.poolWater)
  }
}

/** Glass band, white roof and teak for one level of the superstructure. */
function level(s: Sculptor, points: number, y: number, aft: number, fore: number, width: number): void {
  const roof = y + 2.7
  prism(s, deckPlan(aft + 7, fore - 1.5, width - 1.3, 1.5, points, 5, y), y, roof, nightGlass)
  prism(s, deckPlan(aft + 6.8, aft + 17, width - 1.5, 1.7, points, 5, y), y + 0.1, roof - 0.1, litGlass)
  prism(s, deckPlan(aft + 0.8, fore - 0.8, width - 0.5, 0.7, points, 8, roof), roof - 0.12, roof, P.warmCeiling)
  prism(s, deckPlan(aft, fore, width, 0.25, points, 8, roof), roof, roof + 0.6, P.hullWhite)
  prism(s, deckPlan(aft + 0.7, fore - 6, width - 0.8, 1.0, points, 8, roof), roof + 0.6, roof + 0.68, P.teak)
}

/** Sculpts the yacht in metres. */
export function sculptYacht(s: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const points = high ? 11 : 8
  yachtHull(s, high ? 32 : 16, high ? 5 : 3, P.hullWhite)
  prism(s, deckPlan(1, LENGTH - 0.6, 9, 0.9, points, 2, 0), -1, 0.55, bootStripe)
  sternCascade(s, high ? 8 : 6)

  // decks inside the hull: pool deck aft, then the raised fore deck
  prism(s, deckPlan(19, 60, 7.4, 0.35, points, 7), MAIN - 0.6, MAIN, P.teak)
  prism(s, deckPlan(50, 111, 9, 0.12, points, 3, 10), 9.6, 9.9, P.hullWhite)
  box(s, [19, 33], [MAIN - 0.3, MAIN + 0.18], [-2.3, 2.3], P.paleStone)
  box(s, [19.4, 32.6], [MAIN, MAIN + 0.24], [-1.9, 1.9], P.poolWater)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) box(s, [22 + i * 3.4, 24.2 + i * 3.4], [MAIN, MAIN + 0.6], [side * 4.4 - 0.5, side * 4.4 + 0.5], P.linen)
  }

  // the main saloon opens on to the pool; the long glass band above ends in the bow observatory
  prism(s, deckPlan(40, 62, 6, 1.6, points, 5), MAIN, 9.5, litGlass)
  prism(s, deckPlan(34, 64, 7, 0.4, points, 9), 9.3, 9.85, P.hullWhite)
  prism(s, deckPlan(44, 109.5, 6.9, 0.45, points, 5, 10), 9.85, 12.7, nightGlass)
  prism(s, deckPlan(93, 110, 6.9, 0.4, points, 0.5, 10), 9.95, 12.5, litGlass)
  prism(s, deckPlan(35, 111.8, 7.6, 0, points, 9, 10.5), 12.7, 13.4, P.hullWhite)
  prism(s, deckPlan(36, 60, 6.6, 0.9, points, 8, 12.7), 13.4, 13.48, P.teak)

  level(s, points, 13.4, 41, 82, 6.2)
  level(s, points, 16.7, 50, 74, 4.8)
  s.add(new SphereGeometry(1, high ? 12 : 8, high ? 5 : 3, 0, Math.PI * 2, 0, Math.PI / 2), P.hullWhite, new Matrix4().makeScale(5, 1.5, 2.6).setPosition(63, 20, 0))
  s.add(new CylinderGeometry(0.16, 0.4, 4, 6), P.hullWhite, new Matrix4().makeTranslation(62, 22.6, 0))
  box(s, [61.4, 62.6], [23.6, 23.9], [-2, 2], P.hullWhite)

  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = 34 + i * 4.8
      const y = 3.4
      const z = side * halfBeam(x) * 0.965
      box(s, [raked(x, y) - 0.8, raked(x, y) + 0.8], [y, y + 0.7], [z - 0.12, z + 0.12], porthole)
    }
    // a fine shadow line under the sheer gives the long hull its waist
    for (let i = 0; i < (high ? 8 : 5); i++) {
      const step = 60 / (high ? 8 : 5)
      const x = 34 + i * step
      const y = sheer(x) - 1.5
      const z = side * (halfBeam(x + step / 2) + 0.02)
      box(s, [raked(x, y), raked(x + step * 0.92, y)], [y, y + 0.16], [z - 0.1, z + 0.04], bootStripe)
    }
  }
}
