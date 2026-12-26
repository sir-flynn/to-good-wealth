import { Euler, TorusGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { silhouette } from '../../kit/people/silhouette'
import { place } from '../../kit/placing/place'
import { slab } from '../../kit/shapes/slab'
import { tube } from '../../kit/shapes/tube'
import { travertine } from './finishes'

/** A small airliner, nose towards +z, about 0.4 long. */
export function airliner(s: Sculptor, high: boolean): void {
  const sides = high ? 12 : 7
  tube(s, [[0, 0.012, -0.2, 0.004], [0, 0.006, -0.13, 0.013], [0, 0, -0.05, 0.019], [0, 0, 0.12, 0.019], [0, -0.003, 0.175, 0.012], [0, -0.007, 0.195, 0.004]], high ? 18 : 8, sides, P.hullWhite)
  const flat = (x: number, y: number, z: number) => place(x, y, z, new Euler(-Math.PI / 2, 0, 0))
  for (const side of [-1, 1]) {
    slab(s, [[0.01 * side, -0.05], [0.2 * side, 0.055], [0.2 * side, 0.075], [0.01 * side, 0.035]], [-0.003, 0.003], P.hullWhite, flat(0, -0.012, 0))
    slab(s, [[0.005 * side, 0.145], [0.075 * side, 0.185], [0.075 * side, 0.2], [0.005 * side, 0.185]], [-0.002, 0.002], P.hullWhite, flat(0, 0.016, 0))
    limb(s, new Vector3(0.075 * side, -0.026, 0.0), new Vector3(0.075 * side, -0.026, 0.045), 0.009, 0.011, sides, P.plaster)
    box(s, [0.0172 * side - 0.0025, 0.0172 * side + 0.0025], [0.004, 0.009], [-0.09, 0.13], P.lampStrip)
  }
  slab(s, [[0.115, 0.01], [0.185, 0.01], [0.205, 0.085], [0.18, 0.085]], [-0.0025, 0.0025], P.upholstery, place(0, 0, 0, Math.PI / 2))
}

/** A felucca under a lateen sail, afloat at y = 0, bow towards +z. */
export function felucca(s: Sculptor, high: boolean): void {
  tube(s, [[0, 0.026, -0.13, 0.016, 0.012], [0, 0.012, -0.08, 0.038, 0.02], [0, 0.01, 0.02, 0.042, 0.022], [0, 0.026, 0.12, 0.02, 0.016], [0, 0.046, 0.16, 0.003, 0.006]], high ? 14 : 8, 8, P.timberDark)
  box(s, [-0.026, 0.026], [0.028, 0.036], [-0.09, 0.07], P.timberDeck)
  limb(s, new Vector3(0, 0.02, 0.03), new Vector3(0, 0.21, 0.03), 0.004, 0.003, 5, P.timberDark)
  limb(s, new Vector3(0, 0.07, 0.135), new Vector3(0, 0.34, -0.07), 0.003, 0.002, 5, P.timberDark)
  slab(s, [[-0.13, 0.078], [0.068, 0.335], [0.085, 0.06]], [-0.0015, 0.0015], P.linen, place(0, 0, 0, Math.PI / 2))
  silhouette(s, new Vector3(0, 0.034, -0.075), 0.085, P.upholstery, true)
}

/** A one-humped camel with a saddle rug, facing +z, about 0.2 tall. */
export function camel(s: Sculptor, high: boolean): void {
  const sides = high ? 9 : 6
  const hide = travertine
  tube(s, [[0, 0.115, -0.065, 0.014], [0, 0.12, -0.045, 0.026, 0.028], [0, 0.128, 0, 0.03, 0.034], [0, 0.122, 0.045, 0.024, 0.029], [0, 0.122, 0.068, 0.012, 0.016]], high ? 12 : 7, sides, hide)
  tube(s, [[0, 0.135, -0.03, 0.015], [0, 0.168, -0.003, 0.012], [0, 0.135, 0.026, 0.014]], high ? 6 : 4, sides, hide)
  tube(s, [[0, 0.12, 0.055, 0.015, 0.018], [0, 0.112, 0.09, 0.011, 0.013], [0, 0.15, 0.112, 0.009], [0, 0.188, 0.118, 0.009]], high ? 10 : 6, sides, hide)
  tube(s, [[0, 0.192, 0.108, 0.009], [0, 0.192, 0.125, 0.011], [0, 0.183, 0.15, 0.006]], high ? 5 : 3, sides, hide)
  for (const x of [-0.016, 0.016]) {
    for (const z of [-0.048, 0.048]) tube(s, [[x, 0.115, z, 0.011], [x, 0.062, z + 0.003, 0.006], [x, 0.004, z, 0.006]], high ? 5 : 3, 5, hide)
    limb(s, new Vector3(x * 0.4, 0.2, 0.108), new Vector3(x * 0.7, 0.211, 0.104), 0.003, 0.001, 4, hide)
  }
  box(s, [-0.033, 0.033], [0.118, 0.142], [-0.02, 0.022], P.upholstery, { bevel: 0.004 })
  limb(s, new Vector3(0, 0.12, -0.072), new Vector3(0, 0.075, -0.08), 0.003, 0.002, 4, hide)
}

/** The regrettable bicycle, lying on its side where it was given up on. */
export function bicycle(s: Sculptor, high: boolean): void {
  const wheel = new TorusGeometry(0.036, 0.0032, high ? 5 : 3, high ? 18 : 10)
  const flat = new Euler(-Math.PI / 2, 0, 0)
  const y = 0.008
  for (const x of [-0.055, 0.055]) {
    s.add(wheel, P.bronze, place(x, y, 0, flat))
    for (let i = 0; i < (high ? 3 : 1); i++) box(s, [-0.034, 0.034], [-0.0008, 0.0008], [-0.0008, 0.0008], P.plaster, { matrix: place(x, y, 0, (i * Math.PI) / 3) })
  }
  const points = { back: [-0.055, 0], pedals: [-0.008, 0.006], seat: [-0.022, -0.05], head: [0.036, -0.048], front: [0.055, 0] } as const
  const at = ([x, z]: readonly [number, number]) => new Vector3(x, y + 0.005, z)
  const bars = [['back', 'pedals'], ['back', 'seat'], ['pedals', 'seat'], ['pedals', 'head'], ['seat', 'head'], ['head', 'front']] as const
  for (const [a, b] of bars) limb(s, at(points[a]), at(points[b]), 0.0032, 0.0032, 5, P.sandstone)
  box(s, [-0.036, -0.012], [y, y + 0.012], [-0.06, -0.052], P.timberDark)
  limb(s, new Vector3(0.033, 0.004, -0.06), new Vector3(0.033, 0.034, -0.06), 0.003, 0.003, 5, P.bronze)
}
