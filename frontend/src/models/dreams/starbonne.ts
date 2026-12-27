import { Matrix4, Vector3 } from 'three'
import { box } from '../sculpt/box'
import type { BoxOptions, Span } from '../sculpt/box'
import { finish, PATTERN } from '../sculpt/finish'
import type { Finish } from '../sculpt/finish'
import type { ModelBuilder } from '../sculpt/model'
import * as P from '../sculpt/palette'
import { FRAME_FIRE } from '../fire/fireLines'
import { trough } from '../fire/trough'
import { olive } from '../kit/plants/garden'
import { seeded } from '../sculpt/random'
import type { Sculptor } from '../sculpt/Sculptor'
import { glazing } from '../sculpt/wall'

const lawn = finish('#6f7a62', 0.95, { pattern: PATTERN.grass })
const TERRACE = 0.36
const FLOORS = [TERRACE + 0.02, 0.7, 1.01] as const
const ROOF = 1.32
const BACK = -1.05
/** How far one face hangs below another that it would otherwise share a place with, and flicker against. */
const CLEAR = 0.005

interface Storey {
  x: Span
  y: Span
  front: number
  bays: number
  wall: Finish
  /** The lamplight on the back wall, at its foot and at its top. */
  wash: readonly [number, number]
}

/** The middle floor is panelled in dark timber and dimly lit, so that the fire in front of it is the brightest thing on the house. */
const STOREYS: Storey[] = [
  { x: [-0.95, 0.92], y: [FLOORS[0], FLOORS[1] - 0.04], front: -0.42, bays: 7, wall: P.warmWall, wash: P.WALL_WASH },
  { x: [-1.12, 1.05], y: [FLOORS[1], FLOORS[2] - 0.04], front: -0.4, bays: 8, wall: P.timberDeck, wash: [0.05, 0.32] },
  { x: [-1.12, 1.12], y: [FLOORS[2], ROOF - CLEAR], front: -0.45, bays: 8, wall: P.warmWall, wash: P.WALL_WASH },
]

function storey(solid: Sculptor, glass: Sculptor, { x, y, front, bays, wall, wash }: Storey): void {
  box(solid, x, y, [BACK, BACK + 0.04], wall, { glow: wash })
  box(solid, x, [y[1] - 0.012, y[1]], [BACK, front], P.warmCeiling)
  box(solid, x, [y[0], y[0] + 0.008], [BACK, front], P.warmFloor)
  glazing(solid, glass, [x[0], front], [x[1], front], y, bays)
  glazing(solid, glass, [x[0], front], [x[0], BACK], y, 2)
  glazing(solid, glass, [x[1], front], [x[1], BACK], y, 2)
}

/** A Bel Air hillside house: three open floors, one great illuminated picture frame, and a pool that ends in the view. */
export const buildStarbonne: ModelBuilder = (solid, glass, detail) => {
  const high = detail === 'high'
  const random = seeded(23)
  const put = (x: Span, y: Span, z: Span, material: Finish, options?: BoxOptions) =>
    box(solid, x, y, z, material, { bevel: high ? 0.006 : 0, ...options })

  // the hillside: a stepped base with the slope rising behind
  put([-1.48, 1.48], [0, 0.07], [-1.48, 1.48], P.darkStone, { bevel: 0.012 })
  put([-1.42, 1.42], [0.05, TERRACE - 0.02], [-1.42, 0.98], P.sandstone)
  put([-1.42, 1.42], [TERRACE - 0.02, TERRACE], [-1.42, 0.2], P.paleStone)
  put([-1.0, 1.25], [TERRACE - 0.01, TERRACE + 0.012], [-1.1, 0.12], P.litPaving)
  put([-1.42, 1.42], [0.05, 0.74], [-1.42, -1.2], P.sandstone)
  put([-1.38, 1.38], [0.74, 0.76], [-1.4, -1.22], lawn, { bevel: 0 })
  put([-1.42, -0.98], [TERRACE - 0.02, TERRACE + 0.008], [0.12, 0.98], lawn, { bevel: 0 })

  for (const each of STOREYS) storey(solid, glass, each)

  // floor planes reach past the glass; the roof reaches furthest
  put([-1.0, 1.25], [FLOORS[1] - 0.04, FLOORS[1]], [-1.1, -0.18], P.plaster)
  put([-1.22, 1.34], [FLOORS[2] - 0.04, FLOORS[2]], [-1.1, -0.16], P.plaster)
  put([-1.36, 1.44], [ROOF, ROOF + 0.045], [-1.18, -0.1], P.plaster)
  put([-1.34, 1.42], [ROOF - 0.012, ROOF + 0.002], [-1.16, -0.12], P.timberDeck)
  put([0.42, 1.4], [ROOF - 0.014, ROOF - 0.006], [-0.135, -0.125], P.lampStrip, { bevel: 0 })
  put([-1.28, 1.36], [ROOF + 0.04, ROOF + 0.052], [-1.1, -0.18], lawn, { bevel: 0 })
  for (const x of [0.5, 0.86, 1.2]) put([x, x + 0.045], [TERRACE, ROOF], [-0.24, -0.2], P.timberDeck)
  for (const y of [FLOORS[1], FLOORS[2]]) box(glass, [0.42, 1.24], [y, y + 0.1], [-0.19, -0.186], P.plaster)

  // the picture frame, edged in light
  const frame = { x: [-0.62, 0.38], y: [0.66, 1.46], z: [-0.45, 0.06] } as const
  const t = 0.045
  put([frame.x[0], frame.x[1]], [frame.y[1] - t, frame.y[1]], frame.z, P.timberDeck)
  put([frame.x[0], frame.x[1]], [frame.y[0] - CLEAR, frame.y[0] + t], frame.z, P.timberDeck)
  put([frame.x[0], frame.x[0] + t], frame.y, frame.z, P.timberDeck)
  put([frame.x[1] - t, frame.x[1]], frame.y, frame.z, P.timberDeck)
  const face: Span = [frame.z[1] - 0.002, frame.z[1] + 0.006]
  const e = 0.014
  put(frame.x, [frame.y[1] - e, frame.y[1]], face, P.lampStrip, { bevel: 0 })
  put(frame.x, [frame.y[0], frame.y[0] + e], face, P.lampStrip, { bevel: 0 })
  put([frame.x[0], frame.x[0] + e], frame.y, face, P.lampStrip, { bevel: 0 })
  put([frame.x[1] - e, frame.x[1]], frame.y, face, P.lampStrip, { bevel: 0 })
  for (let i = 1; i < 4; i++) {
    const x = frame.x[0] + i * 0.25
    put([x - 0.012, x + 0.012], [frame.y[1] - t - 0.03, frame.y[1] - t], frame.z, P.timberDark, { bevel: 0 })
  }
  // a line of fire along its sill in front of a slim railing, and a curved balcony above
  trough(solid, FRAME_FIRE, frame.y[0] + t, high)
  const rail = frame.y[0] + t + 0.085
  const inside: Span = [frame.x[0] + t, frame.x[1] - t]
  put(inside, [rail, rail + 0.007], [-0.05, -0.043], P.bronze, { bevel: 0 })
  for (let i = 0; i < 7; i++) {
    const x = inside[0] + ((inside[1] - inside[0] - 0.006) * i) / 6
    put([x, x + 0.006], [frame.y[0] + t, rail], [-0.05, -0.044], P.bronze, { bevel: 0 })
  }
  put([-0.56, -0.2], [1.0, 1.08], [-0.32, -0.28], P.timberDark)

  put([-0.3, 0.05], [0.4, 0.47], [-0.8, -0.62], P.upholstery)
  put([0.55, 0.85], [0.72, 0.79], [-0.8, -0.6], P.upholstery)
  put([0.6, 0.95], [1.03, 1.09], [-0.85, -0.6], P.linen)
  put([-0.95, -0.7], [0.72, 0.79], [-0.8, -0.6], P.linen)

  // infinity pool: still water to the very edge, then a sheet falling to the basin below
  put([-0.96, 1.4], [TERRACE - 0.02, TERRACE + 0.004], [0.14, 0.985], P.poolWater, { bevel: 0 })
  put([-0.96, 1.4], [0.1, TERRACE + 0.003], [0.975, 0.992], P.poolSpill, { bevel: 0 })
  put([-1.06, 1.42], [0.05, 0.1], [0.98, 1.2], P.darkStone)
  put([-1.03, 1.39], [0.09, 0.106], [0.99, 1.17], P.poolWater, { bevel: 0 })
  put([-0.98, -0.96], [TERRACE - 0.02, TERRACE + 0.01], [0.12, 0.98], P.paleStone, { bevel: 0 })
  for (let i = 0; i < 4; i++) {
    const x = -0.52 + i * 0.2
    put([x, x + 0.09], [TERRACE + 0.012, TERRACE + 0.03], [-0.06, 0.1], P.linen)
    const back = new Matrix4().makeRotationX(0.6).setPosition(x + 0.045, TERRACE + 0.026, -0.05)
    put([-0.045, 0.045], [-0.006, 0.008], [-0.08, 0], P.linen, { matrix: back })
  }

  // garden steps down the slope, and the olive that frames the house
  for (let i = 0; i < 4; i++) put([-1.42, -1.1], [0.05, 0.3 - i * 0.065], [0.98, 1.04 + i * 0.07], P.paleStone)
  const leaves = high ? 520 : 200
  olive(solid, new Vector3(-1.12, TERRACE, 0.42), 0.68, leaves, random)
  olive(solid, new Vector3(0.9, ROOF + 0.04, -0.75), 0.32, leaves / 3, random)
  olive(solid, new Vector3(-0.9, 0.74, -1.24), 0.5, leaves / 3, random)
  olive(solid, new Vector3(1.22, 0.05, 1.32), 0.34, leaves / 3, random)
}
