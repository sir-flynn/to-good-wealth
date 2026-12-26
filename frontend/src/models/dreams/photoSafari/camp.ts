import { Euler, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { BoxOptions, Span } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { boulder, limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { place } from '../../kit/placing/place'
import { placed } from '../../kit/placing/placed'
import { slab } from '../../kit/shapes/slab'
import { turned } from '../../kit/turned/crisp'
import { canvas, canvasShade, embers, litCanvas } from './finishes'

const DECK = 0.05
const HALF = 0.25
const EAVES = 0.25
const RIDGE = 0.43

/** A storm lantern standing at a point. */
export function lantern(s: Sculptor, x: number, y: number, z: number): void {
  turned(s, [[0.009, 0], [0.009, 0.006], [0.0085, 0.006], [0.0085, 0.024]], 6, P.bulb, { matrix: place(x, y, z) })
  turned(s, [[0.011, 0.024], [0.004, 0.032], [0, 0.034]], 6, P.bronze, { matrix: place(x, y, z) })
}

/** A sagging fly sheet, thickness `t`, seen end on. */
const sheet = (half: number, eaves: number, ridge: number, t: number) => {
  const side = [[half, eaves], [half * 0.66, eaves + (ridge - eaves) * 0.29], [half * 0.32, eaves + (ridge - eaves) * 0.62], [0, ridge]] as const
  return [...side, ...side.slice(0, 3).reverse().map(([x, y]) => [-x, y] as const), ...side.map(([x, y]) => [-x, y + t] as const), ...side.slice(0, 3).reverse().map(([x, y]) => [x, y + t] as const)]
}

/** The tent with better sheets than home: canvas on a timber deck, open to +z, a made bed and lamplight inside. */
export function tent(s: Sculptor, high: boolean): void {
  const put = (x: Span, y: Span, z: Span, material: Finish, options?: BoxOptions) => box(s, x, y, z, material, { bevel: high ? 0.004 : 0, ...options })
  put([-0.38, 0.38], [0.012, DECK], [-0.32, 0.42], P.timberDeck)
  put([-0.12, 0.12], [0, 0.026], [0.42, 0.48], P.timberDeck)

  // canvas walls, lit from within
  put([-HALF, HALF], [DECK, EAVES + 0.02], [-0.26, -0.25], canvasShade)
  put([-HALF + 0.01, HALF - 0.01], [DECK, EAVES + 0.02], [-0.25, -0.246], P.warmWall, { bevel: 0, glow: [1.2, 0.7] })
  slab(s, [[-HALF, EAVES], [HALF, EAVES], [0, RIDGE - 0.02]], [-0.26, -0.25], canvasShade)
  slab(s, [[-HALF + 0.02, EAVES], [HALF - 0.02, EAVES], [0, RIDGE - 0.035]], [-0.25, -0.246], P.warmWall)
  for (const side of [-1, 1]) {
    const x: Span = side < 0 ? [-HALF, -HALF + 0.01] : [HALF - 0.01, HALF]
    put(x, [DECK, EAVES + 0.02], [-0.25, 0.14], litCanvas)
    put(side < 0 ? [-HALF + 0.01, -HALF + 0.013] : [HALF - 0.013, HALF - 0.01], [DECK, EAVES], [-0.25, 0.13], P.warmWall, { bevel: 0, glow: [0.9, 0.5] })
    // the front flaps, tied back
    slab(s, [[HALF * side, DECK], [HALF * side, EAVES + 0.02], [0.05 * side, RIDGE - 0.05], [0.13 * side, 0.27], [0.185 * side, 0.15], [0.17 * side, DECK]], [0.13, 0.142], litCanvas)
    put([0.18 * side - 0.007, 0.18 * side + 0.007], [0.145, 0.155], [0.126, 0.148], P.timberDark, { bevel: 0 })
  }
  slab(s, sheet(HALF + 0.015, EAVES, RIDGE - 0.02, 0.006), [-0.262, 0.15], canvasShade)
  slab(s, sheet(0.37, EAVES - 0.012, RIDGE + 0.02, 0.008), [-0.31, 0.36], litCanvas)
  for (const x of [-0.355, 0, 0.355]) {
    for (const z of x === 0 ? [0.34] : [-0.29, 0.03, 0.34]) limb(s, new Vector3(x, x === 0 ? RIDGE - 0.01 : DECK, z), new Vector3(x, x === 0 ? RIDGE + 0.02 : EAVES - 0.005, z), 0.006, 0.006, 5, P.timberDark)
  }
  for (const x of [-1, 1]) {
    for (const z of [-0.29, 0.34]) limb(s, new Vector3(0.37 * x, EAVES - 0.01, z), new Vector3(0.45 * x, 0, z + 0.03 * Math.sign(z)), 0.0018, 0.0018, 3, P.linen)
  }

  // bed, pillows, rug, chest and bedside lamps
  put([-0.2, 0.2], [DECK, DECK + 0.004], [-0.18, 0.2], P.upholstery, { bevel: 0 })
  put([-0.105, 0.105], [DECK, DECK + 0.03], [-0.235, 0.02], P.timberDark)
  put([-0.1, 0.1], [DECK + 0.03, DECK + 0.058], [-0.23, 0.015], P.linen, { bevel: 0.01 })
  put([-0.103, 0.103], [DECK + 0.05, DECK + 0.063], [-0.06, 0.005], P.upholstery, { bevel: 0.005 })
  put([-0.105, 0.105], [DECK, DECK + 0.11], [-0.245, -0.236], P.timberDark)
  for (const x of [-0.05, 0.05]) put([x - 0.038, x + 0.038], [DECK + 0.055, DECK + 0.078], [-0.225, -0.175], P.linen, { bevel: 0.01 })
  for (const x of [-0.15, 0.15]) {
    put([x - 0.024, x + 0.024], [DECK, DECK + 0.05], [-0.235, -0.19], P.timberDark)
    lantern(s, x, DECK + 0.05, -0.212)
  }
  for (const x of [-0.24, 0.24]) lantern(s, x, DECK, 0.33)
}

/** A canvas chair facing +z. */
function chair(s: Sculptor): void {
  box(s, [-0.035, 0.035], [0.042, 0.047], [-0.03, 0.035], canvas)
  box(s, [-0.035, 0.035], [0, 0.055], [-0.002, 0.002], canvas, { matrix: place(0, 0.05, -0.03, new Euler(-0.25, 0, 0)) })
  for (const x of [-0.037, 0.037]) {
    limb(s, new Vector3(x, 0, 0.034), new Vector3(x, 0.105, -0.045), 0.003, 0.003, 4, P.timberDark)
    limb(s, new Vector3(x, 0, -0.034), new Vector3(x, 0.066, 0.03), 0.003, 0.003, 4, P.timberDark)
    box(s, [x - 0.005, x + 0.005], [0.066, 0.071], [-0.03, 0.035], P.timberDark)
  }
}

/** Camp chairs round a ring of stones and a low fire. */
export function campfire(s: Sculptor, high: boolean, random: Random): void {
  const stones = high ? 9 : 5
  for (let i = 0; i < stones; i++) {
    const a = (i / stones) * Math.PI * 2
    boulder(s, new Vector3(Math.sin(a) * 0.055, 0.008, Math.cos(a) * 0.055), new Vector3(0.018, 0.016, 0.016), 0, P.granite, random)
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1
    limb(s, new Vector3(Math.sin(a) * 0.042, 0.004, Math.cos(a) * 0.042), new Vector3(-Math.sin(a) * 0.008, 0.034, -Math.cos(a) * 0.008), 0.006, 0.005, 5, P.timberDark)
    turned(s, [[0.012, 0.004], [0.013, 0.014], [0.005, 0.034], [0, 0.05 - i * 0.008]], 5, embers, { matrix: place(Math.sin(a + 1) * 0.011, 0, Math.cos(a + 1) * 0.011) })
  }
  for (const a of high ? [2.5, 3.5, 4.4] : [2.6, 3.9]) placed(s, place(Math.sin(a) * 0.165, 0, Math.cos(a) * 0.165, a + Math.PI), chair)
}
