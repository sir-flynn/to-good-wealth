import { TorusGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import { finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { jointed } from '../../kit/people/jointed'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { loft } from '../../kit/shapes/loft'
import type { Ring } from '../../kit/shapes/loft'
import * as F from './finishes'
import { ground, WATER } from './shore'

const DECK = 0.165

function planks(s: Sculptor, x: Span, z: Span, run: 'x' | 'z', high: boolean): void {
  const [from, to] = run === 'z' ? z : x
  const count = Math.round((to - from) / (high ? 0.031 : 0.062))
  for (let i = 0; i < count; i++) {
    const strip: Span = [from + ((to - from) * i) / count + 0.0015, from + ((to - from) * (i + 1)) / count - 0.0015]
    const shade = i % 3 === 1 ? P.teak : P.timberDeck
    if (run === 'z') box(s, x, [DECK - 0.01, DECK], strip, shade)
    else box(s, strip, [DECK - 0.01, DECK], z, shade)
  }
}

function pile(s: Sculptor, x: number, z: number, high: boolean): void {
  limb(s, new Vector3(x, 0.06, z), new Vector3(x, DECK + 0.045, z), 0.013, 0.013, high ? 8 : 5, F.log)
  limb(s, new Vector3(x, DECK + 0.045, z), new Vector3(x, DECK + 0.046, z), 0.0135, 0, high ? 8 : 5, F.logEnd)
}

/** A slatted garden chair with wide arms, leaning well back. */
function deckChair(s: Sculptor, x: number, z: number, yaw: number): void {
  placed(s, at(x, DECK, z, 1, { yaw }), (c) => {
    box(c, [-0.028, 0.028], [-0.004, 0], [-0.034, 0.036], F.airframe, { matrix: at(0, 0.03, 0, 1, { pitch: -0.2 }) })
    box(c, [-0.028, 0.028], [0, 0.075], [-0.003, 0.002], F.airframe, { matrix: at(0, 0.024, -0.03, 1, { pitch: -0.45 }) })
    for (const side of [-0.033, 0.033]) {
      box(c, [side - 0.007, side + 0.007], [0.046, 0.051], [-0.045, 0.036], F.airframe)
      box(c, [side - 0.004, side + 0.004], [0, 0.046], [0.024, 0.031], F.airframe)
      box(c, [side - 0.004, side + 0.004], [0, 0.046], [-0.042, -0.035], F.airframe)
    }
  })
}

/** Someone with nowhere to be, legs over the edge and a line in the water. */
function angler(s: Sculptor, high: boolean): void {
  const cloth = finish('#5b6390', 0.85)
  placed(s, at(-0.02, DECK - 0.03, 1.15, 0.088), (a) => {
    jointed(a, { hips: [0, 0.45, -0.12], chest: [0, 0.86, -0.2], head: [0, 1.17, -0.18], knee: [0.13, 0.42, 0.34], foot: [0.13, 0.02, 0.4], elbow: [0.26, 0.62, 0], hand: [0.08, 0.62, 0.26] },
      { coat: F.canoe, legs: cloth, boots: P.bronze, hat: P.linen, skin: P.sandstone }, high)
    limb(a, new Vector3(0, 0.55, 0.15), new Vector3(0.25, 1.75, 1.75), 0.022, 0.008, 4, P.bronze)
    limb(a, new Vector3(0.25, 1.75, 1.75), new Vector3(0.3, -0.24, 1.98), 0.005, 0.005, 3, F.airframe)
  })
}

export function dock(s: Sculptor, high: boolean): void {
  const walk: Span = [-0.1, 0.08]
  planks(s, walk, [-0.1, 0.92], 'z', high)
  planks(s, [-0.36, 0.16], [0.92, 1.18], 'x', high)
  for (const x of [walk[0] + 0.02, walk[1] - 0.02]) box(s, [x - 0.008, x + 0.008], [DECK - 0.026, DECK - 0.01], [-0.1, 0.92], P.timberDark)
  for (const z of [0.94, 1.16]) box(s, [-0.36, 0.16], [DECK - 0.026, DECK - 0.01], [z - 0.008, z + 0.008], P.timberDark)
  for (const z of [0.12, 0.4, 0.68]) for (const x of [walk[0] - 0.012, walk[1] + 0.012]) pile(s, x, z, high)
  for (const x of [-0.37, 0.17]) for (const z of [0.93, 1.17]) pile(s, x, z, high)
  deckChair(s, -0.28, 1.04, 0.25)
  deckChair(s, -0.18, 1.02, -0.1)
  angler(s, high)
  for (const [x, z] of [[walk[0] - 0.012, 0.12], [walk[1] + 0.012, 0.68], [-0.37, 1.17]]) {
    box(s, [x - 0.01, x + 0.01], [DECK + 0.046, DECK + 0.07], [z - 0.01, z + 0.01], P.bulb)
    box(s, [x - 0.013, x + 0.013], [DECK + 0.07, DECK + 0.076], [z - 0.013, z + 0.013], P.bronze)
  }
  // mooring lines to the plane
  for (const [z, end] of [[0.4, 0.62], [0.68, 0.7]]) limb(s, new Vector3(walk[1] + 0.012, DECK + 0.03, z), new Vector3(0.62, WATER + 0.05, end), 0.0025, 0.0025, 3, P.linen)
}

/** A trout clear of the water, its rings spreading, and three more that could not care less. */
export function fish(s: Sculptor, high: boolean): void {
  const [x, z] = [-0.84, 0.78]
  placed(s, at(x, WATER + 0.075, z, 1, { yaw: 0.9, pitch: -0.75 }), (f) => {
    loft(f, [[0, 0, 0.075, 0.004, 0.006], [0, 0.002, 0.045, 0.013, 0.02], [0, 0.003, 0, 0.015, 0.024], [0, -0.002, -0.045, 0.008, 0.013], [0, -0.01, -0.07, 0.004, 0.008]], high ? 8 : 5, F.trout)
    for (const lift of [0.03, -0.035]) leaf(f, new Vector3(0, -0.008, -0.062), new Vector3(0, -0.012 + lift, -0.105), 0.018, F.trout)
    leaf(f, new Vector3(0, 0.02, 0.012), new Vector3(0, 0.044, -0.022), 0.02, F.trout)
  })
  for (const [i, radius] of [0.05, 0.1, 0.16].entries()) {
    s.add(new TorusGeometry(radius, 0.0035 - i * 0.0008, 3, high ? 28 : 14), F.ripple, at(x, WATER + 0.001, z, 1, { pitch: Math.PI / 2 }))
  }
  for (const [fx, fz, yaw] of [[-0.5, 1.2, 0.8], [-0.62, 1.32, 1.1], [-0.98, 1.2, 2.2]]) {
    placed(s, at(fx, WATER + 0.0015, fz, 1, { yaw }), (f) => {
      leaf(f, new Vector3(0, 0, 0.05), new Vector3(0, 0, -0.05), 0.03, F.shadowFish)
      leaf(f, new Vector3(0, 0, -0.035), new Vector3(0, 0, -0.07), 0.026, F.shadowFish)
    })
  }
}

/** A canoe tied beside the dock, and a fire with two log seats. */
export function beach(s: Sculptor, high: boolean): void {
  placed(s, at(-0.2, WATER + 0.018, 0.4, 1, { yaw: 0.08 }), (c) => {
    const sides = high ? 10 : 6
    loft(c, [[0, 0.026, 0.23, 0.002, 0.02], [0, 0.008, 0.16, 0.026, 0.026], [0, 0, 0, 0.042, 0.03], [0, 0.008, -0.16, 0.026, 0.026], [0, 0.026, -0.23, 0.002, 0.02]], sides, F.canoe)
    loft(c, [[0, 0.03, 0.2, 0.004, 0.006], [0, 0.026, 0, 0.034, 0.008], [0, 0.03, -0.2, 0.004, 0.006]], sides, P.timberDark)
    for (const z of [-0.09, 0.09]) box(c, [-0.036, 0.036], [0.03, 0.036], [z - 0.01, z + 0.01], P.teak)
  })
  const [x, z] = [0.36, -0.36]
  const y = ground(x, z)
  for (let i = 0; i < 7; i++) {
    const turn = (i / 7) * Math.PI * 2
    box(s, [x + Math.cos(turn) * 0.045 - 0.012, x + Math.cos(turn) * 0.045 + 0.012], [y - 0.01, y + 0.018], [z + Math.sin(turn) * 0.045 - 0.012, z + Math.sin(turn) * 0.045 + 0.012], P.granite, { bevel: high ? 0.005 : 0 })
  }
  for (const [dx, dz, tall] of [[0, 0, 0.09], [0.014, 0.008, 0.06], [-0.012, 0.01, 0.065]]) limb(s, new Vector3(x + dx, y, z + dz), new Vector3(x + dx * 0.4, y + tall, z + dz), 0.016, 0.001, 5, F.flame)
  for (const [ax, az, bx, bz] of [[-0.1, -0.09, -0.12, 0.06], [-0.02, 0.12, 0.12, 0.1]]) {
    const end = (dx: number, dz: number): Ring => [x + dx, ground(x + dx, z + dz) + 0.014, z + dz, 0.018, 0.018]
    loft(s, [end(ax, az), end(bx, bz)], high ? 8 : 5, F.log, { across: new Vector3(bz - az, 0, ax - bx) })
  }
}
