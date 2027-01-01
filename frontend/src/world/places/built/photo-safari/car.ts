import { Vector3 } from 'three'
import type { Work } from '../kind'
import { Clay, mixed, stand, type Three } from './Clay'
import { friend, FRIENDS } from './friends'
import { CAR, heading, LAIR, THORN, TREE } from './measures'
import { boughAt } from './thorn'

const [OLIVE, DUSTY, CLOTH, TYRE, BLACK, SEAT] = ['#7d7756', '#a5946e', '#cdbb96', '#2c2926', '#262421', '#5b4636']
const [WHEEL, HALF, SILL, RAIL, ROOF] = [0.425, 0.975, 0.56, 1.24, 2.62]
/** The middles of its wheels along it, the rows of seats, and the posts of its roof. */
const [FRONT, BACK] = [1.72, -1.5]
const ROWS = [0.02, -0.88, -1.78]
const POSTS = [0.72, -0.94, -2.56]
/** Olive above, and the dust of four hours below. */
const body = (_: number, __: number, { y }: Vector3) => mixed(DUSTY, OLIVE, (y - 0.5) / 0.62)

function wheel(clay: Clay, at: Three, side: number) {
  clay.within(stand(at, 0, 1, 0, -side * Math.PI / 2), () => {
    clay.turned('plain', [0, 0], [[0.25, -0.115], [WHEEL - 0.03, -0.125], [WHEEL, -0.085], [WHEEL, 0.085], [WHEEL - 0.03, 0.125], [0.27, 0.11]], TYRE, 22)
    clay.turned('plain', [0, 0], [[0.27, 0.11], [0.25, 0.06], [0.15, 0.035], [0.13, 0.085], [0.05, 0.1], [0, 0.1]], '#9c9076', 18)
    for (let i = 0; i < 22 * clay.fine; i++) { // the blocks of its tread
      const a = i / Math.round(22 * clay.fine) * 6.283
      clay.within(stand([Math.sin(a) * WHEEL, 0, Math.cos(a) * WHEEL], a), () => clay.box('plain', [-0.032, -0.1, -0.02], [0.032, 0.1, 0.014], '#35312d', 'n'))
    }
    for (let i = 0; i < 6; i++) clay.ball('plain', [Math.sin(i * 1.047) * 0.09, 0.095, Math.cos(i * 1.047) * 0.09], [0.014, 0.012, 0.014], BLACK, 5)
  })
}

/** An open car of no make, looking to +z: three rows of seats, each higher than the last, under a roof of canvas on six thin posts. */
function car(clay: Clay) {
  const arch = (z: number) => [FRONT, BACK].reduce((low, middle) => Math.max(low, Math.abs(z - middle) < 0.55 ? 0.4 + Math.sqrt(0.55 ** 2 - (z - middle) ** 2) : 0), SILL)
  for (const side of [-1, 1]) {
    const out = (y: number) => side * (HALF - 0.05 * Math.max(0, y - 0.9) - 0.03 * Math.max(0, 0.75 - y))
    // the side of the tub, cut out over the hind wheel, and its inner face
    clay.skin('plain', 22, 5, (p, q, to) => {
      const z = -2.6 + 3.3 * (side > 0 ? 1 - p : p)
      const y = arch(z) + (RAIL - arch(z)) * q
      return to.set(out(y), y, z)
    }, body, [3.3, 0.7])
    clay.face('plain', side > 0 ? [[HALF - 0.06, 0.7, -2.58], [HALF - 0.06, 0.7, 0.68], [HALF - 0.06, RAIL, 0.68], [HALF - 0.06, RAIL, -2.58]] : [[-HALF + 0.06, 0.7, 0.68], [-HALF + 0.06, 0.7, -2.58], [-HALF + 0.06, RAIL, -2.58], [-HALF + 0.06, RAIL, 0.68]], '#6b6549')
    clay.tube('plain', [[side * (HALF - 0.035), RAIL + 0.005, 0.7, 0.032], [side * (HALF - 0.035), RAIL + 0.005, -1, 0.032], [side * (HALF - 0.035), RAIL + 0.005, -2.6, 0.032]], OLIVE, 8, 4)
    for (const z of [0.16, -0.78]) clay.box('plain', [side > 0 ? HALF - 0.01 : -HALF - 0.004, 0.66, z - 0.008], [side > 0 ? HALF + 0.004 : -HALF + 0.01, RAIL - 0.05, z + 0.008], '#4a4636') // the edges of its door
    clay.box('plain', [side > 0 ? HALF - 0.01 : -HALF - 0.035, 1, -0.62], [side > 0 ? HALF + 0.035 : -HALF + 0.01, 1.03, -0.48], BLACK)
    // wings that arch over the wheels, and the step between them
    for (const middle of [FRONT, BACK]) clay.skin('plain', 2, 12, (p, q, to) => {
      const a = (q - 0.5) * 2.75 * side
      return to.set(side * (HALF + 0.07 - (1 - p) * (middle === FRONT ? 0.42 : 0.14)), 0.4 + Math.cos(a) * 0.575, middle - Math.sin(a) * 0.6)
    }, body, [0.3, 1.6])
    for (const middle of [FRONT, BACK]) clay.tube('plain', Array.from({ length: 7 }, (_, i): readonly [number, number, number, number] => { const a = (i / 6 - 0.5) * 2.75; return [side * (HALF + 0.075), 0.4 + Math.cos(a) * 0.57, middle + Math.sin(a) * 0.595, 0.022] }), DUSTY, 6, 12)
    clay.box('plain', [side > 0 ? HALF - 0.14 : -HALF - 0.08, 0.46, -0.86], [side > 0 ? HALF + 0.08 : -HALF + 0.14, 0.5, 1.06], '#57503f')
    clay.skin('plain', 1, 8, (r, q, to) => { const p = side > 0 ? r : 1 - r; return to.set(side * (HALF + 0.06), 0.56 + p * 0.5 - Math.max(0, q - 0.6) * p * 0.3, 0.7 + q * 0.55) }, body) // the wing behind the front wheel
    wheel(clay, [side * (HALF - 0.1), WHEEL, FRONT], side)
    wheel(clay, [side * (HALF - 0.1), WHEEL, BACK], side)
    // lamps on the wings, unlit
    clay.within(stand([side * 0.62, 0.94, 2.58], 0, 1, Math.PI / 2), () => {
      clay.turned('steel', [0, 0], [[0.11, -0.1], [0.12, 0.03], [0.1, 0.035]], '#b5aa92', 14)
      clay.turned('gloss', [0, 0], [[0.1, 0.03], [0.07, 0.055], [0, 0.065]], '#d9d6cb', 14)
    })
    clay.tube('plain', [[side * 0.88, RAIL, 0.72, 0.012], [side * 1.1, RAIL + 0.28, 0.78, 0.012]], BLACK, 5, 2)
    clay.box('plain', [side * 1.12 - 0.07, RAIL + 0.22, 0.765], [side * 1.12 + 0.07, RAIL + 0.44, 0.795], BLACK)
  }
  // bonnet and scuttle, one soft curve, and the face with its bars
  clay.skin('plain', 12, 8, (p, q, to) => {
    const a = (0.5 - p) * 2
    return to.set(a * (0.68 - 0.05 * q), 1.3 - 0.11 * q - 0.13 * Math.abs(a) ** 5 - 0.05 * a * a - Math.max(0, q - 0.9) * 0.9, 2.6 - 1.9 * (1 - q) + 0)
  }, () => mixed(OLIVE, DUSTY, 0.22), [1.3, 1.9])
  for (const side of [-1, 1]) clay.skin('plain', 8, 2, (p, q, to) => to.set(side * (0.68 - 0.05 * (side > 0 ? 1 - p : p)), 0.62 + q * (0.5 - 0.11 * (side > 0 ? 1 - p : p)), 0.7 + (side > 0 ? 1 - p : p) * 1.9), body, [1.9, 0.6])
  clay.box('plain', [-0.63, 0.66, 2.52], [0.63, 1.1, 2.6], OLIVE)
  for (let i = -5; i <= 5; i++) clay.box('plain', [i * 0.075 - 0.02, 0.74, 2.6], [i * 0.075 + 0.02, 1.02, 2.615], BLACK)
  clay.box('plain', [-0.92, 0.5, 2.68], [0.92, 0.66, 2.78], '#45413a')
  for (const x of [-0.4, 0.4]) clay.tube('plain', [[x, 0.62, 2.76, 0.026], [x, 0.98, 2.84, 0.026], [x, 1.08, 2.76, 0.026]], BLACK, 6, 4)
  clay.tube('plain', [[-0.5, 0.94, 2.84, 0.024], [0.5, 0.94, 2.84, 0.024]], BLACK, 6, 1)
  // floor, back, the spare wheel on it, and a can beside it
  clay.box('plain', [-HALF + 0.05, 0.56, -2.6], [HALF - 0.05, 0.7, 2.5], '#3a352d')
  clay.box('plain', [-HALF + 0.03, 0.56, -2.64], [HALF - 0.03, RAIL, -2.58], mixed(DUSTY, OLIVE, 0.5).getStyle())
  clay.within(stand([0.25, 1.08, -2.76], 0, 0.96, -Math.PI / 2), () => wheel(clay, [0, 0, 0], 0))
  clay.box('plain', [-0.78, 0.8, -2.8], [-0.4, 1.28, -2.64], '#8a5a3a')
  clay.box('plain', [-HALF + 0.06, RAIL, 0.62], [HALF - 0.06, RAIL + 0.07, 0.74], OLIVE)
  // the frame of the windscreen stands, and its glass is folded away
  for (const [a, b] of [[[-0.84, 1.3, 0.7], [-0.8, 1.86, 0.6]], [[0.84, 1.3, 0.7], [0.8, 1.86, 0.6]], [[-0.8, 1.86, 0.6], [0.8, 1.86, 0.6]], [[0, 1.3, 0.7], [0, 1.86, 0.6]]] as [Three, Three][]) clay.bar('plain', a, b, 0.02, BLACK, 6)
  clay.within(stand([0.42, 1.44, 0.34], 0, 1, -1.05), () => clay.tube('plain', Array.from({ length: 13 }, (_, i): readonly [number, number, number, number] => [Math.sin(i * 0.5236) * 0.19, 0, Math.cos(i * 0.5236) * 0.19, 0.014]), BLACK, 6, 18))
  // the roof: canvas drawn over bent ribs, hanging a hand's breadth all round
  for (const z of POSTS) {
    for (const side of [-1, 1]) clay.bar('plain', [side * 0.93, RAIL, z], [side * 0.9, ROOF - 0.05, z], 0.021, BLACK, 6)
    clay.tube('plain', [[-0.9, ROOF - 0.05, z, 0.018], [0, ROOF + 0.03, z, 0.018], [0.9, ROOF - 0.05, z, 0.018]], BLACK, 5, 4)
  }
  const top = (x: number, z: number) => { const t = (0.95 - z) / 3.7; return ROOF + 0.06 - 0.085 * x * x - 0.035 * Math.sin(t * Math.PI * 2) ** 2 * (1 - x * x * 0.5) }
  for (const face of [1, -1]) clay.skin('tent', 12, 18, (p, q, to) => { const x = (p - 0.5) * 2 * face; const z = -2.75 + 3.7 * (1 - q); return to.set(x * 1.03, top(x, z) - (face < 0 ? 0.012 : 0), z) }, face > 0 ? CLOTH : '#8d7f63', [2, 3.7])
  for (const side of [-1, 1]) clay.skin('canvas', 1, 26, (p, q, to) => to.set(side * (1.03 + p * 0.012), top(1, 0.95 - 3.7 * q) - p * (0.12 + 0.03 * Math.abs(Math.sin(q * 41))), 0.95 - 3.7 * q), CLOTH, [0.1, 3.7])
  for (const z of [0.95, -2.75]) clay.skin('canvas', 12, 1, (p, q, to) => { const x = (p - 0.5) * 2; return to.set(x * 1.03, top(x, z) - q * (0.12 + 0.03 * Math.abs(Math.sin(p * 20))), z) }, CLOTH, [2, 0.1])
  // benches in three rows, with a rail before each
  ROWS.forEach((z, row) => {
    const y = 1.02 + row * 0.25
    clay.box('plain', [-0.82, 0.7, z - 0.28], [0.82, y - 0.1, z + 0.22], '#4b4636')
    for (const side of [-1, 1]) {
      clay.box('canvas', [side * 0.43 - 0.37, y - 0.1, z - 0.28], [side * 0.43 + 0.37, y, z + 0.27], SEAT)
      clay.within(stand([side * 0.43, y, z - 0.3], 0, 1, -0.16), () => clay.box('canvas', [-0.36, -0.03, -0.05], [0.36, 0.5, 0.04], SEAT))
    }
    if (row) clay.tube('plain', [[-0.86, y + 0.3, z + 0.5, 0.017], [0.86, y + 0.3, z + 0.5, 0.017]], BLACK, 6, 1)
  })
}

/** The long lens, pale grey, on its beanbag. It looks to +z from the eye at nought. */
function lens(clay: Clay) {
  clay.box('plain', [-0.075, -0.07, 0.02], [0.075, 0.05, 0.1], BLACK)
  clay.box('plain', [-0.035, 0.05, 0.03], [0.035, 0.085, 0.09], BLACK)
  clay.within(stand([0, 0, 0.1], 0, 1, Math.PI / 2), () => {
    clay.turned('plain', [0, 0], [[0.045, 0], [0.045, 0.06], [0.052, 0.07], [0.054, 0.26], [0.072, 0.34], [0.075, 0.46]], '#d3cdc0', 16)
    clay.turned('plain', [0, 0], [[0.056, 0.14], [0.058, 0.145], [0.058, 0.19], [0.056, 0.195]], '#3a3632', 16)
    clay.turned('plain', [0, 0], [[0.075, 0.46], [0.084, 0.47], [0.088, 0.6], [0.08, 0.6], [0.07, 0.48]], BLACK, 16)
    clay.turned('gloss', [0, 0], [[0.07, 0.49], [0.045, 0.505], [0, 0.51]], '#39405a', 14)
  })
}

/** The car in the grass, and six friends in it who look up at the leopard; all but one. */
export function safari({ to, at, whole, detail }: Work) {
  const clay = new Clay(whole ? 1 : detail.shadows ? 0.55 : 0.4)
  const way = heading(CAR.towards)
  const frame = stand([CAR.at[0], at(...CAR.at), CAR.at[1]], way)
  const [x, y, z] = boughAt(LAIR / THORN.bough.long)
  const leopard = new Vector3(TREE[0] + x, at(...TREE) + y + 0.45, TREE[1] + z).applyMatrix4(frame.clone().invert())
  clay.within(frame, () => {
    car(clay)
    FRIENDS.forEach((who, i) => {
      const row = Math.floor(i / 2)
      const side = i % 2 ? -1 : 1
      const seat = new Vector3(side * 0.43, 1.04 + row * 0.25, ROWS[row] - 0.04)
      const sees = leopard.clone().sub(seat).sub(new Vector3(0, 0.7, 0))
      let look = Math.atan2(sees.x, sees.z)
      const lift = Math.atan2(sees.y, Math.hypot(sees.x, sees.z))
      if (who.arms === 'lens') {
        // turned whole to the rail, with the camera at the eye
        clay.within(stand(seat.toArray(), look * 0.82), () => friend(clay, { ...who, look: look * 0.18, lift: 0.1 }))
        const eye = seat.clone().add(new Vector3(Math.sin(look) * 0.13, 0.7, Math.cos(look) * 0.13))
        clay.within(stand(eye.toArray(), look, 1, -lift), () => lens(clay))
        return
      }
      if (i === 5) look = Math.sign(look || 1) * -1.25 // somebody always looks the wrong way
      clay.within(stand(seat.toArray(), 0), () => friend(clay, { ...who, look: Math.max(-1.5, Math.min(1.5, look)), lift: i === 5 ? 0.02 : lift * 0.9, side: look > 0 ? 1 : -1 }))
    })
  })
  clay.raise(to, 'own safari car')
}
