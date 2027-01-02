import { Matrix4, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import { limb as rod } from '../../../models/sculpt/organic'
import { type Finish, finish } from '../../../models/sculpt/finish'
import { Sculptor } from '../../../models/sculpt/Sculptor'
import { paleBrass, WEAVE } from '../light/solid'
import type { DinnerLevel } from '../levels'
import type { Guest } from './people'
import { blend, drawSkin, egg, limb, type Point, type Shape, without } from './skin'

const SHIRT = finish('#f4eeea', 0.8, { pattern: WEAVE.linen })
const INK = finish('#1c1420', 0.4)
const LIPS = finish('#8a3f42', 0.6, { pattern: WEAVE.skin })
const TROUSERS = finish('#1b1822', 0.9, { pattern: WEAVE.wool })
const WINE = finish('#f0c06a', 0.06, { glow: 0.12 })

/** Where the joints of somebody are as they sit, in metres: x to their left, y up from the floor, z ahead. */
export interface Joints { neck: Point; elbow: Point; head: Point }

export function jointsOf({ lean, aside = 0, tall = 1, broad = 1, hands: [, right] }: Guest): Joints {
  const up = (y: number) => 0.5 + (y - 0.5) * tall
  return {
    neck: [aside, up(1.13), lean + 0.01], head: [aside * 1.15, up(1.292), lean + 0.055],
    elbow: elbowOf([aside - 0.185 * broad, up(1.02), lean * 0.9], right, -1),
  }
}

/** Arms bend outwards and down. */
function elbowOf([sx, sy, sz]: Point, [hx, hy, hz]: Point, side: number): Point {
  return [(sx + hx) / 2 + side * 0.1, Math.max(0.8, Math.min(sy, hy) - 0.03), (sz + hz) / 2 - 0.07]
}

const grown = (shape: Shape, by: number): Shape => (x, y, z) => shape(x, y, z) - by

/** The clothes: a body, two arms, and the opening at the front through which the shirt is seen. */
function* dress(s: Sculptor, guest: Guest, { neck }: Joints, cell: number) {
  const { lean, aside = 0, tall = 1, broad = 1, hands, wears, cloth, trim, skin } = guest
  const up = (y: number) => 0.5 + (y - 0.5) * tall
  const lady = wears === 'dress' || guest.hair === 'bob'
  const at = (y: number): [number, number] => { const t = Math.max(0, (y - 0.5) / 0.6); return [aside * t * t * 1.05 + aside * 0.05 * t, lean * t ** 1.4] }
  const ring = (y: number, rx: number, rz: number) => { const [x, z] = at(y); return { y: up(y), x, z, rx: rx * broad, rz } }
  const rings = lady
    ? [ring(0.44, 0.185, 0.15), ring(0.56, 0.17, 0.13), ring(0.72, 0.128, 0.098), ring(0.9, 0.152, 0.125), ring(1.03, 0.155, 0.09)]
    : [ring(0.44, 0.19, 0.155), ring(0.56, 0.182, 0.145), ring(0.72, 0.168, 0.125), ring(0.9, 0.19, 0.13), ring(1.03, 0.18, 0.098)]
  const trunk: Shape = (x, y, z) => {
    let i = 0
    while (i < rings.length - 2 && y > rings[i + 1].y) i++
    const [a, b] = [rings[i], rings[i + 1]]
    const k = Math.min(1, Math.max(0, (y - a.y) / (b.y - a.y)))
    const e = k * k * (3 - 2 * k)
    const mix = (p: number, q: number) => p + (q - p) * e
    const [rx, rz] = [mix(a.rx, b.rx), mix(a.rz, b.rz)]
    const [dx, dz] = [x - a.x - (b.x - a.x) * k, z - a.z - (b.z - a.z) * k]
    const far = Math.hypot(dx / rx, dz / rz)
    const over = Math.max(rings[0].y - y, y - rings.at(-1)!.y, 0)
    return Math.hypot(Math.max(0, (far - 1) * Math.min(rx, rz)), over) + Math.min(0, (far - 1) * Math.min(rx, rz))
  }
  const shoulders = [1, -1].map((side): Point => [aside + side * 0.185 * broad, up(1.02), lean * 0.9])
  const yoke = shoulders.map((to) => limb([aside, up(1.075), lean * 0.97], to, 0.06, lady ? 0.05 : 0.07))
  const body: Shape = (x, y, z) => blend(trunk(x, y, z), blend(yoke[0](x, y, z), yoke[1](x, y, z), 0.05), 0.07)
  const arms = [1, -1].map((side, i) => {
    const elbow = elbowOf(shoulders[i], hands[i], side)
    const hand = hands[i]
    const wrist = elbow.map((value, k) => value + (hand[k] - value) * 0.8) as unknown as Point
    return { elbow, wrist, hand, shoulder: shoulders[i] }
  })
  const thick = lady ? 0.84 : 1
  const sleeve = ({ shoulder, elbow, wrist }: (typeof arms)[number], more = 0): Shape => {
    const [upper, lower] = [limb(shoulder, elbow, 0.068 * thick + more, 0.052 * thick + more), limb(elbow, wrist, 0.051 * thick + more, 0.037 * thick + more)]
    return (x, y, z) => blend(upper(x, y, z), lower(x, y, z), 0.03)
  }
  const bare = wears === 'dress'
  const sleeves = arms.map((arm) => sleeve(arm))
  const creased: Shape = (x, y, z) => 0.0035 * Math.sin(y * 62 + x * 21 + Math.sin(z * 40) * 1.6) * Math.sin(x * 17 + z * 23 + y * 9)
  const jacket: Shape = (x, y, z) => {
    const shape = bare ? body(x, y, z) : blend(body(x, y, z), Math.min(sleeves[0](x, y, z), sleeves[1](x, y, z)), 0.028)
    return shape - 0.012 + creased(x, y, z)
  }
  // the opening runs from the collar down to one button
  const button = up(wears === 'dress' ? 0.99 : 0.79)
  const gape = (x: number, y: number) => Math.abs(x - at((y - 0.5) / tall + 0.5)[0]) - Math.max(0, y - button) * (bare ? 0.9 : 0.2)
  const front = (y: number, z: number) => z - at((y - 0.5) / tall + 0.5)[1] - 0.035
  const opened: Shape = (x, y, z) => without(jacket(x, y, z), Math.max(gape(x, y), -front(y, z), button - y), 0.008)
  const collar = up(bare ? 1.03 : 1.1)
  const cut: Shape = (x, y, z) => Math.max(wears === 'shirt' ? jacket(x, y, z) : opened(x, y, z), y - collar - (z < lean ? 0.03 : 0))
  const bounds = [-0.48, 0.42, -0.24, 0.48, up(1.2), 0.6] as const
  const inTrim = (x: number, y: number, z: number) => trim && front(y, z) > -0.01 && y > button - 0.02 && gape(x, y) < 0.045
  yield* drawSkin(s, cut, bounds, cell, (x, y, z) => (inTrim(x, y, z) ? trim! : cloth))

  const under = bare ? skin : SHIRT
  if (wears !== 'shirt') yield* drawSkin(s, (x, y, z) => Math.max(body(x, y, z) + 0.002, button - 0.05 - y, y - neck[1] + 0.005), [-0.24, button - 0.06, -0.12, 0.24, up(1.2), 0.36], cell, under)
  const lower = arms.map(({ elbow, wrist }) => [elbow, wrist] as const)
  if (bare) for (const arm of arms) yield* drawSkin(s, grown(sleeve(arm), -0.006), [Math.min(arm.shoulder[0], arm.elbow[0], arm.hand[0]) - 0.09, 0.7, -0.16, Math.max(arm.shoulder[0], arm.elbow[0], arm.hand[0]) + 0.09, up(1.13), 0.56], cell, skin)
  else for (const [elbow, wrist] of lower) { // cuffs
    const [a, b] = [new Vector3(...elbow), new Vector3(...wrist)]
    const along = b.clone().sub(a).normalize()
    rod(s, b.clone().addScaledVector(along, 0.018), b.clone().addScaledVector(along, 0.052), 0.036 * thick, 0.034 * thick, 10, SHIRT)
  }
  if (!bare) { // the collar of the shirt stands round the neck
    const ringAt = new Matrix4().makeRotationX(Math.PI / 2 - 0.18).setPosition(neck[0], neck[1] - 0.022, neck[2] - 0.004)
    s.add(new TorusGeometry(0.056, 0.015, 5, 14).scale(1, 1, 1.7), lady ? cloth : SHIRT, ringAt)
  }
  // laps go in under the cloth
  for (const side of [1, -1]) rod(s, new Vector3(side * 0.09, 0.53, 0.02), new Vector3(side * 0.13, 0.53, 0.42), 0.085, 0.07, 9, bare ? cloth : TROUSERS)
  return { arms, chest: (y: number) => { const [x, z] = at(y); return new Vector3(x, up(y), z + (y > 1 ? 0.098 : 0.128) + 0.012) } }
}

function neckwear(s: Sculptor, { tie, tall = 1 }: Guest, chest: (y: number) => Vector3, { neck }: Joints) {
  if (!tie) return
  const knot = new Vector3(neck[0], neck[1] - 0.045, neck[2] + 0.064)
  if (tie === 'bow') {
    for (const side of [1, -1]) s.add(new SphereGeometry(1, 7, 5), INK, new Matrix4().makeScale(0.032, 0.02, 0.012).setPosition(knot.x + side * 0.03, knot.y, knot.z))
    return
  }
  s.add(new SphereGeometry(1, 8, 6), tie, new Matrix4().makeScale(0.019, 0.021, 0.016).setPosition(knot))
  const fall = [knot, chest(0.99 + (tall - 1) * 0.3), chest(0.9), chest(0.8)]
  const wide = [0.011, 0.021, 0.028, 0.033]
  for (let i = 0; i < 3; i++) {
    const [a, b] = [fall[i], fall[i + 1]]
    const n = new Vector3(0, b.z - a.z, a.y - b.y).normalize()
    const corner = (p: Vector3, x: number, out: number) => s.vertex(new Vector3(p.x + x, p.y, p.z + out), n.clone().add(new Vector3(x * 14, 0, 0)).normalize(), tie)
    const [la, ma, ra] = [corner(a, -wide[i], 0.001), corner(a, 0, 0.009), corner(a, wide[i], 0.001)]
    const [lb, mb, rb] = [corner(b, -wide[i + 1], 0.001), corner(b, 0, 0.009), corner(b, wide[i + 1], 0.001)]
    s.quad(lb, mb, ma, la)
    s.quad(mb, rb, ra, ma)
  }
}

function* hand(s: Sculptor, [x, y, z]: Point, from: Point, side: number, skin: Finish, cell: number, holds = false) {
  const along = new Vector3(x - from[0], (y - from[1]) * 0.5, z - from[2]).normalize()
  const aside = new Vector3(along.z, 0, -along.x).normalize()
  const at = (ahead: number, across: number, up: number): Point => [x + along.x * ahead + aside.x * across * side, y + along.y * ahead + up, z + along.z * ahead + aside.z * across * side]
  const palm = limb(at(-0.07, 0, 0), at(0.012, 0, 0.004), 0.023, 0.029)
  const fingers = [-0.021, -0.007, 0.007, 0.021].map((across, i) => limb(at(0.02, across, 0.006), at(holds ? 0.055 : 0.082 - Math.abs(i - 1.4) * 0.006, across * 1.15, holds ? -0.01 : -0.008), 0.0112, 0.008))
  const thumb = limb(at(-0.01, -0.024, 0), at(0.042, -0.045, holds ? 0.014 : -0.004), 0.0125, 0.009)
  yield* drawSkin(s, (a, b, c) => blend(blend(palm(a, b, c), Math.min(...fingers.map((finger) => finger(a, b, c))), 0.012), thumb(a, b, c), 0.014), [x - 0.14, y - 0.07, z - 0.14, x + 0.14, y + 0.08, z + 0.14], Math.max(0.0095, cell * 0.72), skin)
}

/** A plain and friendly head, and nobody's likeness: what there is of a face is a brow, a nose, closed lips and two dark eyes. */
function* face(s: Sculptor, { skin, hair, hairs, beard, glasses, wears }: Guest, { head: [hx, hy, hz], neck }: Joints, cell: number) {
  const at = (x: number, y: number, z: number): Point => [hx + x, hy + y, hz + z]
  const slim = wears === 'dress' || hair === 'bob' ? 0.95 : 1
  const skull = egg(at(0, 0.032, -0.014), [0.0765 * slim, 0.095, 0.097])
  const jaw = egg(at(0, -0.044, 0.02), [0.055 * slim, 0.066, 0.066])
  const nose = limb(at(0, 0.008, 0.084), at(0, -0.019, 0.1), 0.0075, 0.0115)
  const brow = limb(at(-0.03, 0.031, 0.073), at(0.03, 0.031, 0.073), 0.011, 0.011)
  const throat = limb([neck[0], neck[1] - 0.05, neck[2] - 0.01], at(0, -0.04, -0.018), (slim < 1 ? 0.05 : 0.058), (slim < 1 ? 0.047 : 0.054))
  const ears = [1, -1].map((side) => egg(at(side * 0.076 * slim, 0.0, -0.008), [0.011, 0.028, 0.018]))
  const sockets = [1, -1].map((side) => egg(at(side * 0.03, 0.012, 0.094), [0.018, 0.012, 0.016]))
  const whole: Shape = (x, y, z) => {
    let d = blend(blend(skull(x, y, z), jaw(x, y, z), 0.045), throat(x, y, z), 0.03)
    d = blend(blend(d, brow(x, y, z), 0.022), nose(x, y, z), 0.014)
    d = without(d, Math.min(sockets[0](x, y, z), sockets[1](x, y, z)), 0.012)
    return blend(d, Math.min(ears[0](x, y, z), ears[1](x, y, z)), 0.008)
  }
  const bearded = (x: number, y: number, z: number) => y < hy - 0.026 - Math.max(0, 0.03 - Math.abs(x - hx)) * (y > hy - 0.062 ? 0.6 : 0) && z > hz - 0.02 && y > hy - 0.12
  yield* drawSkin(s, beard ? (x, y, z) => whole(x, y, z) - (bearded(x, y, z) ? 0.005 : 0) : whole, [hx - 0.11, neck[1] - 0.06, hz - 0.14, hx + 0.11, hy + 0.15, hz + 0.14], cell, beard ? (x, y, z) => (bearded(x, y, z) ? hairs : skin) : skin)
  for (const side of [1, -1]) {
    s.add(new SphereGeometry(1, 8, 6), INK, new Matrix4().makeScale(0.0095, 0.0062, 0.006).setPosition(...at(side * 0.0295, 0.0105, 0.0815)))
    const [from, to] = [at(side * 0.016, 0.0305, 0.0855), at(side * 0.045, 0.031, 0.0745)]
    rod(s, new Vector3(...from), new Vector3(...to), 0.0042, 0.0026, 5, hairs)
    if (glasses) s.add(new TorusGeometry(0.0215, 0.002, 4, 16), paleBrass, new Matrix4().makeRotationY(side * 0.18).setPosition(...at(side * 0.029, 0.01, 0.0965)))
  }
  s.add(new SphereGeometry(1, 8, 5), LIPS, new Matrix4().makeScale(0.0195, 0.0048, 0.008).setPosition(...at(0, -0.0505, 0.0825)))
  yield* hairdo(s, hair, hairs, whole, at, cell)
}

function* hairdo(s: Sculptor, kind: Guest['hair'], hairs: Finish, head: Shape, at: (x: number, y: number, z: number) => Point, cell: number) {
  const [hx, hy, hz] = at(0, 0, 0)
  const wave = (x: number, y: number, z: number) => 0.0028 * Math.sin((x - hx) * 190 + Math.sin((z - hz) * 40) * 2 + (y - hy) * 30)
  /** Above this line there is hair: high over the brow, and down behind the ears. */
  const line = (front: number, back: number): Shape => (x, y, z) => {
    const t = Math.min(1, Math.max(0, (hz + 0.075 - z) / 0.11))
    return hy + front + (back - front) * t * t * (3 - 2 * t) - y + Math.abs(x - hx) * 0.1
  }
  const long = (deep: number, top: number): Shape => {
    const cap = egg(at(0, 0.035, -0.02), [0.089, 0.107 + top, 0.108])
    const fall = egg(at(0, -0.05, -0.042), [0.092, deep, 0.07])
    return (x, y, z) => blend(cap(x, y, z), fall(x, y, z), 0.05)
  }
  const shapes: Record<Guest['hair'], Shape> = {
    short: (x, y, z) => Math.max(head(x, y, z) - 0.011, line(0.072, -0.05)(x, y, z)),
    parted: (x, y, z) => Math.max(head(x, y, z) - 0.013 - 0.012 * Math.max(0, 1 - Math.abs(x - hx - 0.02) / 0.06) * Math.max(0, Math.min(1, (y - hy - 0.06) / 0.04)) + (Math.abs(x - hx + 0.036) < 0.004 ? 0.006 : 0), line(0.07, -0.055)(x, y, z)),
    swept: (x, y, z) => Math.max(head(x, y, z) - 0.014 - 0.014 * Math.max(0, Math.min(1, (y - hy - 0.05) / 0.05)), line(0.08, -0.07)(x, y, z)),
    bald: (x, y, z) => Math.max(head(x, y, z) - 0.006, line(0.2, -0.05)(x, y, z), y - hy - 0.03),
    curls: (x, y, z) => Math.max(blend(head(x, y, z) - 0.012, egg(at(0, 0.055, -0.035), [0.118, 0.115, 0.115])(x, y, z), 0.03) - 0.005 * Math.sin(x * 260) * Math.sin(y * 260) * Math.sin(z * 260), line(0.066, -0.1)(x, y, z)),
    bob: (x, y, z) => Math.max(long(0.085, 0.004)(x, y, z), line(0.062, -0.14)(x, y, z), hy - 0.085 - y),
    bun: (x, y, z) => blend(Math.max(head(x, y, z) - 0.012, line(0.07, -0.07)(x, y, z)), egg(at(0, 0.075, -0.125), [0.042, 0.04, 0.038])(x, y, z), 0.02),
    long: (x, y, z) => Math.max(long(0.16, 0.004)(x, y, z), line(0.064, -0.3)(x, y, z)),
  }
  const shape = shapes[kind]
  yield* drawSkin(s, (x, y, z) => shape(x, y, z) + wave(x, y, z), [hx - 0.15, hy - 0.22, hz - 0.2, hx + 0.15, hy + 0.2, hz + 0.13], cell, hairs)
}

/** Somebody at the table, in the order in which they move: the clothes and hands, the arm with a glass, and the head. */
export function* figure(guest: Guest, { cloth, skin }: DinnerLevel): Generator<void, { body: Sculptor; head: Sculptor; joints: Joints }> {
  const joints = jointsOf(guest)
  const [body, head] = [new Sculptor(), new Sculptor()]
  const { arms, chest } = yield* dress(body, guest, joints, cloth)
  yield
  neckwear(body, guest, chest, joints)
  for (const [i, { hand: to, wrist }] of arms.entries()) yield* hand(body, to, wrist, i ? -1 : 1, guest.skin, skin, guest.toast && i === 1)
  if (guest.toast) {
    const [x, y, z] = guest.hands[1]
    const from = new Vector3(x + 0.012, y + 0.02, z + 0.05)
    rod(body, from.clone().add(new Vector3(0, -0.075, 0)), from, 0.003, 0.003, 5, WINE)
    rod(body, from, from.clone().add(new Vector3(0, 0.1, 0)), 0.014, 0.025, 10, WINE)
  }
  yield
  yield* face(head, guest, joints, skin)
  return { body, head, joints }
}
