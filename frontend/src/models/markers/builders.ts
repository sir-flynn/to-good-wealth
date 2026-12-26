import { BufferGeometry, CircleGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4, SphereGeometry, TorusGeometry } from 'three'
import type { PlaceCategory } from '../../net/protocol'
import { box } from '../sculpt/box'
import type { Span } from '../sculpt/box'
import { finish } from '../sculpt/finish'
import type { Finish } from '../sculpt/finish'
import * as P from '../sculpt/palette'
import { prism } from '../sculpt/prism'
import type { PlanPoint } from '../sculpt/prism'
import { Sculptor } from '../sculpt/Sculptor'

const timber = finish('#b98a78', 0.55)
const pale = finish('#eee2e9', 0.5)
const dark = finish('#3a2549', 0.6)
const brass = finish('#e2b98a', 0.35, { metalness: 0.55 })
const plate = finish('#eee2e9', 0.3)
const well = finish('#e6c4ae', 0.4, { glow: 0.35 })
const light = finish('#ffdcb0', 0.6, { glow: 1.1 })
const facet = finish('#efe8f6', 0.25, { metalness: 0.45 })

const BASE = 0.03
const at = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z)
const drum = (s: Sculptor, r0: number, r1: number, y0: number, y1: number, sides: number, material: Finish, x = 0) =>
  s.add(new CylinderGeometry(r1, r0, y1 - y0, sides), material, at(x, (y0 + y1) / 2, 0))
const put = (s: Sculptor, x: Span, y: Span, z: Span, material: Finish, matrix?: Matrix4) => box(s, x, y, z, material, { matrix })

/** Stands a flat outline upright, facing +z. */
function upright(s: Sculptor, outline: PlanPoint[], depth: number, material: Finish, place = new Matrix4()): void {
  const flat = new Sculptor()
  prism(flat, outline, -depth / 2, depth / 2, material)
  s.append(flat, place.multiply(new Matrix4().makeRotationX(Math.PI / 2)))
}

/** A disc or a tapered tube lying along z. */
const along = (s: Sculptor, r0: number, r1: number, z0: number, z1: number, sides: number, material: Finish, x = 0, y = 0) =>
  s.add(new CylinderGeometry(r1, r0, z1 - z0, sides), material, at(x, y, (z0 + z1) / 2).multiply(new Matrix4().makeRotationX(Math.PI / 2)))

/** A place setting on show: a plate between a fork and a knife. */
const restaurant = (s: Sculptor) => {
  put(s, [-0.03, 0.03], [BASE, 0.1], [-0.03, -0.02], brass)
  along(s, 0.086, 0.086, -0.026, -0.014, 14, dark, 0, 0.165)
  s.add(new CircleGeometry(0.075, 14), plate, at(0, 0.165, -0.012))
  s.add(new CircleGeometry(0.05, 12), well, at(0, 0.165, -0.01))
  put(s, [-0.114, -0.094], [BASE, 0.2], [-0.008, 0.01], brass)
  put(s, [-0.132, -0.076], [0.19, 0.216], [-0.008, 0.01], brass)
  for (const x of [-0.132, -0.111, -0.09]) put(s, [x, x + 0.014], [0.214, 0.292], [-0.008, 0.01], brass)
  put(s, [0.092, 0.113], [BASE, 0.17], [-0.008, 0.01], brass)
  upright(s, [[0.084, -0.165], [0.124, -0.165], [0.13, -0.24], [0.11, -0.295], [0.084, -0.306]], 0.018, brass)
}

/** A slim tower with lit floors, a lower wing, an awning over the door and an H on the roof. */
const hotel = (s: Sculptor) => {
  put(s, [-0.075, 0.025], [BASE, 0.25], [-0.045, 0.045], pale)
  put(s, [0.025, 0.09], [BASE, 0.15], [-0.045, 0.045], timber)
  put(s, [-0.083, 0.033], [0.25, 0.26], [-0.053, 0.053], dark)
  for (let i = 0; i < 3; i++) put(s, [-0.062, 0.012], [0.1 + i * 0.048, 0.124 + i * 0.048], [0.04, 0.048], light)
  put(s, [0.034, 0.081], [0.09, 0.114], [0.04, 0.048], light)
  put(s, [-0.066, 0.016], [0.068, 0.078], [0.04, 0.1], dark)
  for (const x of [-0.052, -0.012]) put(s, [x, x + 0.014], [0.26, 0.325], [-0.006, 0.008], light)
  put(s, [-0.038, -0.012], [0.286, 0.299], [-0.006, 0.008], light)
}

/** A high counter with a stool drawn up to it and a lamp hanging over. */
const bar = (s: Sculptor) => {
  put(s, [0.0, 0.085], [BASE, 0.17], [-0.05, 0.05], dark)
  put(s, [-0.018, 0.1], [0.17, 0.186], [-0.062, 0.062], timber)
  put(s, [0.074, 0.084], [0.186, 0.325], [-0.005, 0.005], brass)
  put(s, [0.026, 0.074], [0.315, 0.325], [-0.005, 0.005], brass)
  drum(s, 0.034, 0.008, 0.262, 0.3, 10, light, 0.031)
  drum(s, 0.03, 0.026, BASE, 0.036, 8, brass, -0.068)
  drum(s, 0.007, 0.007, 0.036, 0.125, 5, brass, -0.068)
  drum(s, 0.032, 0.036, 0.125, 0.145, 10, timber, -0.068)
}

/** A mirror ball hanging over the floor. */
const club = (s: Sculptor) => {
  put(s, [-0.1, -0.086], [BASE, 0.33], [-0.01, 0.01], dark)
  put(s, [-0.1, 0.01], [0.317, 0.33], [-0.01, 0.01], dark)
  put(s, [-0.002, 0.002], [0.26, 0.317], [-0.002, 0.002], brass)
  const ball = new SphereGeometry(0.076, 10, 7).toNonIndexed().getAttribute('position').array
  // each tile flat, and a scatter of them catching the lamps: the ends of the ball have one triangle to a tile, the rest two
  const tiles: Record<'lit' | 'plain', number[]> = { lit: [], plain: [] }
  for (let i = 0; i < ball.length / 9; i++) {
    const tile = i < 10 ? i : 10 + Math.floor((i - 10) / 2)
    tiles[tile % 7 === 2 ? 'lit' : 'plain'].push(...ball.slice(i * 9, i * 9 + 9))
  }
  for (const [kind, material] of [['lit', light], ['plain', facet]] as const) {
    const part = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(tiles[kind], 3))
    part.computeVertexNormals()
    s.add(part, material, at(0, 0.186, 0))
  }
}

/** A striped lighthouse with its lamp lit. */
const harbour = (s: Sculptor) => {
  drum(s, 0.055, 0.046, BASE, 0.1, 8, pale)
  drum(s, 0.046, 0.038, 0.1, 0.16, 8, timber)
  drum(s, 0.038, 0.032, 0.16, 0.22, 8, pale)
  drum(s, 0.05, 0.05, 0.22, 0.23, 8, dark)
  drum(s, 0.024, 0.024, 0.23, 0.275, 6, light)
  drum(s, 0.04, 0.002, 0.275, 0.315, 8, dark)
}

/** An aeroplane climbing off its stand, banked so its wings show from the front. */
const airfield = (s: Sculptor) => {
  put(s, [-0.005, 0.005], [BASE, 0.175], [-0.005, 0.005], brass)
  const climb = at(0, 0.2, 0).multiply(new Matrix4().makeRotationZ(0.5)).multiply(new Matrix4().makeRotationX(0.62)).multiply(new Matrix4().makeRotationY(-2.2))
  const flat = new Sculptor()
  const mirrored = (half: PlanPoint[]): PlanPoint[] => [...half, ...half.map(([x, z]): PlanPoint => [-x, z]).reverse()]
  along(flat, 0.019, 0.019, -0.06, 0.08, 8, pale)
  along(flat, 0.019, 0.004, 0.08, 0.125, 8, pale)
  along(flat, 0.006, 0.019, -0.13, -0.06, 8, pale)
  prism(flat, mirrored([[0.012, 0.045], [0.135, -0.03], [0.135, -0.052], [0.012, -0.018]]), -0.008, 0, timber)
  prism(flat, mirrored([[0.004, -0.09], [0.055, -0.118], [0.055, -0.132], [0.004, -0.122]]), 0.004, 0.01, timber)
  put(flat, [-0.004, 0.004], [0.01, 0.068], [-0.132, -0.098], timber)
  s.append(flat, climb)
}

/** A shopping bag with a band round it. */
const store = (s: Sculptor) => {
  put(s, [-0.075, 0.075], [BASE, 0.2], [-0.042, 0.042], pale)
  put(s, [-0.076, 0.076], [0.07, 0.1], [-0.043, 0.043], timber)
  for (const z of [-0.03, 0.03]) {
    s.add(new TorusGeometry(0.036, 0.006, 4, 8, Math.PI), dark, at(0, 0.198, z).multiply(new Matrix4().makeScale(1, 1.8, 1)))
  }
}

/** A small temple front: two steps, four columns and a pediment. */
const landmark = (s: Sculptor) => {
  put(s, [-0.108, 0.108], [BASE, 0.045], [-0.055, 0.055], P.paleStone)
  put(s, [-0.098, 0.098], [0.045, 0.06], [-0.045, 0.045], P.paleStone)
  put(s, [-0.06, 0.06], [0.06, 0.2], [-0.036, -0.022], light)
  for (const x of [-0.078, -0.026, 0.026, 0.078]) drum(s, 0.013, 0.011, 0.06, 0.2, 6, pale, x)
  put(s, [-0.1, 0.1], [0.2, 0.222], [-0.045, 0.045], P.paleStone)
  upright(s, [[-0.108, -0.222], [0.108, -0.222], [0, -0.29]], 0.1, P.paleStone)
}

const SHAPES: Record<PlaceCategory, (s: Sculptor) => void> = { restaurant, hotel, bar, club, harbour, airfield, store, landmark }

export function buildMarker(s: Sculptor, category: PlaceCategory): void {
  drum(s, 0.13, 0.124, 0, BASE, 14, P.darkStone)
  SHAPES[category](s)
}
