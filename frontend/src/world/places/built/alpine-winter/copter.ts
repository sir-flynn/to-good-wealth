import type { Point } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { hull, pillow, type Rib, SNOW, surface } from './build'
import { beam } from './castle'
import { PAD } from './measures'

const [RED, WHITE, DARK, GREY] = ['#a02a2e', '#dfe3ea', '#24262b', '#8b9099']
/** From its nose to its tail, as so many ribs the same share of the way apart. */
const BODY: Rib[] = [[2.76, 1.16, 0.03, 0.03], [2.5, 1.18, 0.46, 0.36], [1.9, 1.36, 0.78, 0.66], [1.1, 1.52, 0.92, 0.88], [0, 1.56, 0.93, 0.92], [-0.9, 1.62, 0.86, 0.85], [-1.9, 1.82, 0.5, 0.54], [-2.8, 1.98, 0.25, 0.28], [-4.5, 2.07, 0.17, 0.19], [-6.3, 2.12, 0.12, 0.14], [-7.2, 2.16, 0.08, 0.1]].map(([z, y, w, h]) => ({ z, y, w, h }))
const COWL: Rib[] = [[1.05, 2.4, 0.04, 0.03], [0.8, 2.46, 0.3, 0.16], [0.2, 2.56, 0.43, 0.26], [-0.7, 2.58, 0.43, 0.28], [-1.5, 2.5, 0.3, 0.24], [-2, 2.44, 0.06, 0.1]].map(([z, y, w, h]) => ({ z, y, w, h }))

/** A light mountain helicopter with one engine, its rotor still, standing on skids in the snow. `top` is the height of the snow. */
export function copter({ k }: Work, top: (u: number, v: number) => number) {
  k.group = 'own helicopter'
  const [u, v] = PAD
  const TURN = 2.05
  const [c, s] = [Math.cos(TURN), Math.sin(TURN)]
  const ground = top(u, v) + 0.02
  const at = ([x, y, z]: Point): Point => [u + x * c + z * s, ground + y, v - x * s + z * c]
  const skin = (ribs: Rib[], square: number, finish: string, [s0, s1]: readonly [number, number], [t0, t1]: readonly [number, number], across: number, along: number, colour: string, grow = 0) => {
    const of = hull(ribs, square)
    const share = (value: number) => value * (k.fine ? 1 : 0.55)
    surface(k, finish, (a, b) => {
      const [x, y, z] = of(s0 + (s1 - s0) * a, t0 + (t1 - t0) * b)
      return at([x * (1 + grow), y + grow * 0.4, z])
    }, Math.max(2, Math.round(share(across))), Math.max(1, Math.round(share(along))), colour)
  }
  // red below and behind, white above, with the glass let in flush
  const [GLASS, SIDE] = [[0.055, 0.335], [0.29, 0.71]] as const
  skin(BODY, 2.5, 'gloss', [-0.19, 0.19], [0, 1], 12, 30, RED)
  for (const [a, b] of [[0.19, SIDE[0]], [SIDE[1], 0.81]] as const) skin(BODY, 2.5, 'gloss', [a, b], [0, 0.6], 4, 22, WHITE)
  skin(BODY, 2.5, 'gloss', SIDE, [0, GLASS[0]], 12, 3, RED)
  skin(BODY, 2.5, 'canopy', SIDE, GLASS, 18, 12, '#ffffff')
  skin(BODY, 2.5, 'gloss', SIDE, [GLASS[1], 0.6], 16, 10, WHITE)
  skin(BODY, 2.5, 'gloss', [0.19, 0.81], [0.6, 1], 14, 12, RED)
  for (const [a, b] of [[0.495, 0.505], [0.335, 0.345], [0.655, 0.665]] as const) skin(BODY, 2.5, 'gloss', [a, b], GLASS, 2, 12, WHITE, 0.008) // the posts between the panes
  for (const [a, b] of [[0.3, 0.4], [0.6, 0.7]] as const) for (const t of [[0.352, 0.415], [0.432, 0.5]] as const) skin(BODY, 2.5, 'canopy', [a, b], t, 5, 4, '#ffffff', 0.008) // doors
  skin(COWL, 3, 'gloss', [0, 1], [0, 1], 18, 14, RED)
  const rod = (a: Point, b: Point, r: number, colour: string, finish = 'gloss') => beam(k, at(a), at(b), r, colour, finish)
  rod([0, 2.62, -1.5], [0, 2.74, -2.15], 0.16, GREY, 'steel')
  for (const side of [-1, 1]) { // skids on two bowed tubes, and steps
    const x = side * 1.1
    rod([x, 0.06, -1.6], [x, 0.06, 1.8], 0.055, DARK)
    rod([x, 0.06, 1.8], [x, 0.3, 2.14], 0.05, DARK)
    for (const z of [-0.85, 1.05]) {
      rod([side * 0.35, 0.8, z], [side * 0.86, 0.62, z], 0.05, DARK)
      rod([side * 0.86, 0.62, z], [x, 0.06, z], 0.05, DARK)
    }
  }
  /** A flat thing with an edge: four corners, pushed out both ways. */
  const plate = (a: Point, b: Point, d: Point, e: Point, [nx, ny, nz]: Point, colour: string) => {
    const move = ([x, y, z]: Point, by: number): Point => at([x + nx * by, y + ny * by, z + nz * by])
    const [front, back] = [0.5, -0.5].map((by) => [a, b, d, e].map((corner) => move(corner, by)) as [Point, Point, Point, Point])
    k.quad('gloss', front[0], front[1], front[2], front[3], colour)
    k.quad('gloss', back[1], back[0], back[3], back[2], colour)
    for (let i = 0; i < 4; i++) k.quad('gloss', front[(i + 1) % 4], front[i], back[i], back[(i + 1) % 4], colour)
  }
  plate([-1.25, 2.12, -5.5], [1.25, 2.12, -5.5], [1.25, 2.12, -5], [-1.25, 2.12, -5], [0, 0.06, 0], WHITE)
  plate([0, 2.1, -6.3], [0, 2.1, -6.95], [0, 3.5, -7.65], [0, 3.5, -7.2], [0.1, 0, 0], RED)
  plate([0, 3.16, -7.02], [0, 3.16, -7.5], [0, 3.52, -7.67], [0, 3.52, -7.2], [0.115, 0, 0], WHITE)
  plate([0, 2.16, -6.5], [0, 2.16, -7], [0, 1.25, -7.25], [0, 1.25, -6.95], [0.1, 0, 0], RED)
  plate([-0.24, 1.3, -6.3], [-0.24, 1.3, -6.5], [-0.24, 3.06, -6.9], [-0.24, 3.06, -6.7], [0.04, 0, 0], GREY) // the tail rotor
  rod([0, 2.18, -6.6], [-0.26, 2.18, -6.6], 0.06, DARK)
  rod([0, 2.75, 0.1], [0, 3.22, 0.1], 0.09, GREY, 'steel')
  rod([0, 3.18, 0.1], [0, 3.34, 0.1], 0.24, DARK)
  for (let i = 0; i < 3; i++) { // three blades, which sag under their own weight and a little snow
    const a = 0.5 + i * Math.PI * 2 / 3
    const [p, q] = [Math.sin(a), Math.cos(a)]
    const blade = (finish: string, colour: string, up: number, wide: number, lowest: number) => [1, -1].forEach((way) => surface(k, finish, (x, t) => {
      const [r, aside] = [0.3 + t * 5.05, (x - 0.5) * wide * way]
      return at([p * r + q * aside, 3.27 + (way > 0 ? up : lowest) - 0.016 * r * r, 0.1 + q * r - p * aside])
    }, 1, k.fine ? 9 : 4, colour))
    blade('gloss', '#3a3d45', 0.02, 0.32, -0.02)
    if (k.fine) blade('snow', SNOW, 0.07, 0.24, 0.02)
  }
  // bags and a box set down beside it
  const [bu, , bv] = at([2.3, 0, -0.4])
  k.box('boards', [bu - 0.4, ground - 0.1, bv - 0.3], [bu + 0.4, ground + 0.42, bv + 0.3], '#6d4a2e')
  pillow(k, bu - 0.4, bv - 0.3, bu + 0.4, bv + 0.3, ground + 0.42, 0.06, 0.01)
}
