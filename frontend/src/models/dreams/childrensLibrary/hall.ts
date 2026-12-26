import { CylinderGeometry, Matrix4 } from 'three'
import type { Detail } from '../../materials/solid'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import * as P from '../../sculpt/palette'
import { prism } from '../../sculpt/prism'
import type { PlanPoint } from '../../sculpt/prism'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { glazing } from '../../sculpt/wall'
import { CLOTHS, slate, steel } from '../../kit/finishes'
import { panel } from '../../kit/placing/panel'
import { placed, stand } from '../../kit/placing/placed'
import { drum, rod } from '../../kit/shapes/solids'
import type { Point } from '../../kit/shapes/solids'
import { facetedSlice } from './facets'

const solar = finish('#352a4d', 0.9)

export const DECK = 0.36
const CEILING = 0.8
const ROOF = 1.2
const HUB: PlanPoint = [-0.04, -0.6]

const FOOT: PlanPoint[] = [[-1.08, 0.02], [0.3, 0.16], [1.02, -0.18], [1.12, -0.92], [0.5, -1.3], [-0.72, -1.3], [-1.16, -0.72]]
const WAIST: PlanPoint[] = [[-1.3, 0.12], [0.36, 0.33], [1.26, -0.08], [1.38, -1.02], [0.56, -1.43], [-0.86, -1.42], [-1.4, -0.74]]
const BROW: PlanPoint[] = [[-1.16, 0.0], [0.42, 0.24], [1.16, -0.2], [1.24, -0.98], [0.62, -1.36], [-0.8, -1.32], [-1.3, -0.68]]
const toward = (outline: readonly PlanPoint[], k: number) => outline.map(([x, z]): PlanPoint => [HUB[0] + (x - HUB[0]) * k, HUB[1] + (z - HUB[1]) * k])

/** A bookcase facing +z, its shelves packed with spines. */
export function bookcase(s: Sculptor, at: Point, yaw: number, width: number, height: number, detail: Detail, seed: number): void {
  const random = seeded(seed)
  const shelves = Math.max(1, Math.round(height / 0.075))
  placed(s, stand(at, { yaw }), (p) => {
    box(p, [-width / 2, width / 2], [0, height], [-0.03, 0.03], P.timberDeck)
    for (let row = 0; row < shelves; row++) {
      const y = 0.012 + (row * (height - 0.012)) / shelves
      panel(p, [-width / 2 + 0.008, width / 2 - 0.008], [y, y + 0.064], 0.0308, P.timberDark)
      const books = Math.round(width / (detail === 'high' ? 0.02 : 0.06))
      for (let i = 0; i < books; i++) {
        const x = -width / 2 + 0.012 + (i * (width - 0.024)) / books
        const wide = ((width - 0.024) / books) * 0.86
        panel(p, [x, x + wide], [y, y + 0.042 + random() * 0.018], 0.032, CLOTHS[Math.floor(random() * 6)])
      }
    }
  })
}

/** The bronze tube that hangs over the great stair and sounds whenever a child is born in the city. */
function birthBell(s: Sculptor): void {
  s.add(new CylinderGeometry(0.026, 0.026, 0.26, 12), P.sandstone, new Matrix4().makeRotationZ(0.35).setPosition(-0.22, 0.65, 0.02))
  for (const x of [-0.27, -0.17]) rod(s, [x, 0.66, 0.02], [x, CEILING, 0.02], 0.003, P.bronze, 3)
}

function roofscape(s: Sculptor, detail: Detail): void {
  prism(s, BROW, ROOF - 0.03, ROOF, steel)
  prism(s, toward(BROW, 0.94), ROOF - 0.002, ROOF + 0.004, slate)
  // long rooflights over the reading halls, and rows of solar panels between them
  const lights: [Span, Span][] = [[[-0.55, 0.45], [-0.52, -0.38]], [[-0.55, 0.45], [-1.0, -0.86]]]
  for (const [x, z] of lights) {
    box(s, x, [ROOF, ROOF + 0.045], z, P.plaster)
    box(s, [x[0] + 0.02, x[1] - 0.02], [ROOF + 0.045, ROOF + 0.05], [z[0] + 0.02, z[1] - 0.02], P.warmCeiling)
  }
  const columns = detail === 'high' ? 12 : 5
  for (const z of [-1.18, -0.76, -0.66, -0.24]) {
    for (let i = 0; i < columns; i++) {
      const wide = 1.5 / columns
      const tilt = new Matrix4().makeRotationX(0.28).setPosition(-0.76 + (i + 0.5) * wide, ROOF + 0.02, z)
      box(s, [-wide * 0.45, wide * 0.45], [0, 0.006], [-0.036, 0.036], solar, { matrix: tilt })
    }
  }
}

/** The library itself: one tall glass room full of books under the floating metal slice. */
export function libraryHall(solid: Sculptor, glass: Sculptor, detail: Detail): void {
  const high = detail === 'high'
  const room = toward(FOOT, 0.86)
  prism(solid, room, DECK, DECK + 0.008, P.warmFloor)
  prism(solid, toward(FOOT, 0.9), CEILING - 0.012, CEILING, P.warmCeiling)
  room.forEach((point, i) => {
    const next = room[(i + 1) % room.length]
    const bays = Math.max(2, Math.round(Math.hypot(next[0] - point[0], next[1] - point[1]) / (high ? 0.11 : 0.24)))
    glazing(solid, glass, point, next, [DECK, CEILING], bays, 0.008)
  })
  box(solid, [-0.7, 0.72], [DECK, CEILING], [-0.86, -0.82], P.warmWall, { glow: P.WALL_WASH })
  bookcase(solid, [-0.42, DECK, -0.78], 0, 0.52, 0.36, detail, 7)
  bookcase(solid, [0.42, DECK, -0.78], 0, 0.52, 0.36, detail, 11)
  for (const [i, x] of [-0.72, -0.44, 0.24, 0.5].entries()) bookcase(solid, [x, DECK, -0.36 + (i % 2) * 0.12], 0.25 - i * 0.12, 0.22, 0.15, detail, 13 + i)
  bookcase(solid, [0, DECK, -1.12], Math.PI, 0.9, 0.3, detail, 31)
  for (const [x, z] of [[-0.8, -0.2], [0, -0.1], [0.72, -0.32], [-0.8, -1.05], [0.76, -1.0]]) drum(solid, [x, DECK, z], 0.02, 0.02, CEILING - DECK, 8, P.plaster)
  birthBell(solid)
  prism(solid, FOOT, CEILING, CEILING + 0.012, steel)
  facetedSlice(solid, detail, { foot: FOOT, waist: WAIST, brow: BROW, y: [CEILING + 0.01, 0.94, ROOF] })
  roofscape(solid, detail)
}
