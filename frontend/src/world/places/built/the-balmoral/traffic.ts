import { Color } from 'three'
import { Faces, type Point } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { figure } from '../../kit/people/figure'
import { gather, type Group } from '../../kit/people/gather'
import { cab, pressed } from './cab'
import { MARKET } from './measures'
import { limb } from './parts'
import type { Site } from './rise'
import { UP } from './street'

/** A box of glass and paint with its corners cut, so that it is no crate: along u, from nought at the road. */
function body(k: Faces, [long, wide]: readonly [number, number], y0: number, y1: number, colour: string, finish = 'gloss', cut = 0.35, lean = 0) {
  const [L, W] = [long / 2, wide / 2]
  const ring = (y: number, inward: number): Point[] => [[-L + cut, W], [L - cut, W], [L, W - cut], [L, -W + cut], [L - cut, -W], [-L + cut, -W], [-L, -W + cut], [-L, W - cut]].map(([u, v]) => [u * (1 - inward / L), y, v * (1 - inward / W)])
  const [low, high] = [ring(y0, 0), ring(y1, lean)]
  low.forEach((a, i) => k.quad(finish, a, low[(i + 1) % 8], high[(i + 1) % 8], high[i], colour))
  for (let i = 1; i < 7; i++) k.tri(finish, high[0], high[i], high[i + 1], colour)
}

/** A wheel in an arch, seen from either side. */
function wheel(k: Faces, u: number, wide: number, r: number) {
  const N = 12
  for (const way of [1, -1]) for (let i = 0; i < N; i++) {
    const at = (n: number, by: number, d: number): Point => [u + Math.sin(n / N * 6.2832) * by, r + Math.cos(n / N * 6.2832) * by, way * (wide / 2 + d)]
    const tri = (by: number, d: number, finish: string, colour: string) => (way > 0 ? k.tri(finish, [u, r, way * (wide / 2 + d)], at(i + 1, by, d), at(i, by, d), colour) : k.tri(finish, [u, r, way * (wide / 2 + d)], at(i, by, d), at(i + 1, by, d), colour))
    tri(r, 0.012, 'lead', '#131315')
    tri(r * 0.52, 0.03, 'steel', '#8f9294')
  }
}

const [MADDER, CREAM] = ['#5c1420', '#d8d2c4']
/** A double decker 11 long, dark red below and cream above, which goes towards u. */
export function bus(k: Faces) {
  const size = [11, 2.5] as const
  body(k, size, 0.32, 1.35, MADDER)
  body(k, size, 1.35, 2.2, '#4a5358', 'cabin', 0.35)
  body(k, size, 2.2, 2.75, CREAM)
  body(k, size, 2.75, 3.6, '#4a5358', 'cabin', 0.35, 0.05)
  body(k, size, 3.6, 4.25, CREAM, 'gloss', 0.45, 0.3)
  for (const way of [1, -1]) { // posts between the windows, and doors
    for (let u = -4.6; u < 5; u += 1.45) for (const [a, b] of [[1.3, 2.25], [2.7, 3.65]]) k.box('gloss', [u - 0.07, a, way * 1.25 - 0.03], [u + 0.07, b, way * 1.25 + 0.03], '#1a1a1d', '')
    for (const u of [-3.1, 3]) wheel(k, u, 2.5, 0.5)
  }
  for (const v of [-0.85, 0.85]) {
    k.box('shine', [5.47, 0.7, v - 0.18], [5.53, 0.9, v + 0.18], '#fff6da', '')
    k.box('shine', [-5.53, 0.8, v - 0.14], [-5.47, 1.1, v + 0.14], '#c01510', '')
  }
  k.box('lead', [-5.52, 2.9, -0.8], [-5.46, 3.5, 0.8], '#17191c', '')
  k.box('lead', [-5.52, 1.4, -0.8], [-5.48, 2.1, 0.5], '#17191c', '')
  k.box('lead', [5.46, 2.25, -0.95], [5.52, 2.68, 0.95], '#141416', '')
  k.box('shine', [5.51, 2.36, -0.8], [5.54, 2.57, 0.8], '#e8a33c', '')
  k.box('gloss', [5.45, 1.32, -0.05], [5.55, 3.6, 0.05], '#1a1a1d', '')
}

/** A tram of five cars, each 8.4 long, cream with a dark red foot. */
export function tram(k: Faces) {
  for (let i = -2; i <= 2; i++) {
    const u = i * 8.5
    const moved: Faces['quad'] = (finish, a, b, c, d, colour) => k.quad(finish, [a[0] + u, a[1], a[2]], [b[0] + u, b[1], b[2]], [c[0] + u, c[1], c[2]], [d[0] + u, d[1], d[2]], colour)
    const at = { quad: moved, tri: (finish: string, a: Point, b: Point, c: Point, colour: string) => k.tri(finish, [a[0] + u, a[1], a[2]], [b[0] + u, b[1], b[2]], [c[0] + u, c[1], c[2]], colour) } as Faces
    const size = [8.3, 2.65] as const
    body(at, size, 0.25, 1.15, MADDER)
    body(at, size, 1.15, 2.55, '#4a5358', 'cabin')
    body(at, size, 2.55, 3.35, CREAM, 'gloss', 0.35, 0.35)
  }
}

/** A bicycle left against a rail: two wheels and a frame. */
function bicycle(k: Faces) {
  const N = 12
  for (const v of [-0.52, 0.52]) for (let i = 0; i < N; i++) {
    const at = (n: number, r: number): Point => [0, 0.34 + Math.cos(n / N * 6.2832) * r, v + Math.sin(n / N * 6.2832) * r]
    k.quad('iron', at(i, 0.31), at(i, 0.345), at(i + 1, 0.345), at(i + 1, 0.31), '#16171a')
  }
  const bar = ([y0, v0]: readonly [number, number], [y1, v1]: readonly [number, number]) => k.quad('gloss', [0, y0 - 0.02, v0], [0, y0 + 0.02, v0], [0, y1 + 0.02, v1], [0, y1 - 0.02, v1], '#2f5a6b')
  for (const [a, b] of [[[0.34, -0.52], [0.86, -0.3]], [[0.34, -0.52], [0.3, -0.02]], [[0.3, -0.02], [0.92, -0.2]], [[0.8, -0.22], [0.82, 0.36]], [[0.3, -0.02], [0.8, 0.36]], [[0.34, 0.52], [1, 0.34]]] as const) bar(a, b)
}

/** A shelter of glass at a stop, 5 long, open towards v. */
function shelter(k: Faces) {
  k.box('steel', [-2.5, 2.35, -0.75], [2.5, 2.47, 0.85], '#5c6266', '')
  for (const u of [-2.4, 2.4]) for (const v of [-0.7, 0.3]) k.box('steel', [u - 0.05, 0, v - 0.05], [u + 0.05, 2.35, v + 0.05], '#5c6266')
  k.quad('glassroof', [-2.4, 0.2, -0.7], [2.4, 0.2, -0.7], [2.4, 2.3, -0.7], [-2.4, 2.3, -0.7], '#9fb0b3')
  k.box('shine', [2.28, 0.4, -0.65], [2.38, 2.1, 0.25], '#e9e4d4', '')
  k.box('painted', [-1.9, 0.42, -0.6], [1.6, 0.5, -0.25], '#8a6f52', '')
}

/** A man in a kilt, looking towards v: one at the door in a long coat, or one who plays the pipes by the wall. */
function highlander(k: Faces, piper: boolean) {
  const [coat, kilt, skin] = [piper ? '#1d222b' : '#26362f', '#3a4a35', '#c99a7c']
  for (const s of [-0.1, 0.1]) {
    limb(k, 'painted', [s, 0.52, 0], [s, 0.42, 0], 0.062, 0.06, skin, 6)
    limb(k, 'painted', [s, 0.4, 0], [s, 0.08, 0], 0.064, 0.045, '#b9b3a2', 6)
    limb(k, 'painted', [s, 0.05, -0.04], [s * 1.15, 0.04, 0.16], 0.05, 0.045, '#151516', 6)
  }
  k.lathe('painted', 0, 0, [[0.235, 0.5], [0.17, 0.98]], kilt, 10)
  k.box('painted', [-0.07, 0.62, 0.19], [0.07, 0.8, 0.24], '#d8d2c6', '')
  limb(k, 'painted', [0, 0.98, 0], [0, 1.36, 0], 0.17, 0.19, coat, 8)
  limb(k, 'painted', [0, 1.5, 0.01], [0, 1.66, 0.015], 0.075, 0.098, skin, 8)
  limb(k, 'painted', [-0.04, 1.74, 0], [0.06, 1.76, 0], 0.09, 0.08, '#16181d', 7)
  for (const s of [-1, 1]) {
    const elbow: Point = piper ? [s * 0.27, 1.14, 0.13] : [s * 0.25, 1.14, -0.04]
    const hand: Point = piper ? [s * 0.05, s > 0 ? 1.12 : 1.02, 0.3] : [s * 0.08, 0.98, -0.18]
    limb(k, 'painted', [s * 0.19, 1.38, 0], elbow, 0.062, 0.052, coat, 6)
    limb(k, 'painted', elbow, hand, 0.05, 0.04, coat, 6)
  }
  if (!piper) return
  limb(k, 'painted', [0.2, 1.18, 0.02], [0.17, 1.26, 0.24], 0.1, 0.09, '#5c1420', 7)
  limb(k, 'painted', [0.03, 1.22, 0.3], [-0.01, 0.9, 0.36], 0.014, 0.016, '#17130f', 5)
  for (const [x, y, z] of [[0.3, 1.98, -0.2], [0.2, 1.84, -0.24], [0.11, 1.8, -0.24]] as const) limb(k, 'painted', [0.2, 1.28, 0.04], [x, y, z], 0.014, 0.02, '#17130f', 5)
}

/** Those who walk home, wait, or sit late over a glass, in the coats of a cool evening. */
function folk({ to, base, random }: Site, groups: Group[], floor: number) {
  const pick = (list: readonly string[]) => new Color(list[Math.floor(random() * list.length)])
  const all = gather(groups, random)
  for (const pose of ['stand', 'walk', 'glass'] as const) {
    const shapes = figure(pose)
    const stands = all.filter((each) => each.pose === pose).map(({ u, v, turn }): Stand => ({ at: [u, base + floor, v], turn, size: 0.94 + random() * 0.1 }))
    for (const [part, tones] of [['coats', ['#26304a', '#2b2b30', '#8a7c68', '#5a2a30', '#39443e', '#6d5f52', '#4b4f66']], ['legs', ['#20222a', '#33302c', '#2c3446']], ['heads', ['#d0a184', '#a8765a', '#7c5038', '#d8b496']]] as const)
      to.crowd(to.shape(`${pose} ${part}`, () => shapes[part]), stands.map((each) => ({ ...each, colour: pick(tones) })), { name: `own people ${floor > 1 ? 'above' : 'below'} ${pose} ${part}`, frame: 'building', finish: part === 'heads' ? 'skin' : 'cloth', casts: true, receives: true, spare: 'detail' })
  }
}

/** What is about on the first evening of May. */
export function traffic(site: Site) {
  const { many, whole, k } = site
  const gone = { spare: 'detail' } as const
  const buses: Stand[] = [{ at: [47, 0, -36.9], turn: Math.PI }, { at: [-21, 0, -49.2] }, { at: [44, 0, 44], turn: Math.PI / 2 }, { at: [120, 0, -36.9], turn: Math.PI }]
  many('bus', bus, whole ? buses : buses.slice(0, 2))
  many('tram', tram, [{ at: [-160, 0.03, -40.8], turn: Math.PI }])
  const black = new Color('#1c1e23')
  const cabs: Stand[] = ([[5.2, -35.3, -1], [-2.6, -35.3, -1], [-14, -35.4, -1], [-44, -49, 1], [70, -49, 1], [31, -47.6, 1]] as const).map(([u, v, way]) => ({ at: [u, 0, v], turn: way * Math.PI / 2 }))
  cabs.push({ at: [36.7, 0, 30] }, { at: [36.7, 0, 58] }, { at: [44, 0, 82], turn: Math.PI })
  if (!whole) cabs.splice(3)
  const drawn = new Faces(() => 0.5)
  cab(k.fine)(drawn)
  for (const { finish, shape } of drawn.raise()) {
    const paint = finish === 'paint'
    site.to.crowd(site.to.shape(`cab ${finish}`, () => (paint ? pressed(shape) : shape)), cabs.map(({ at: [u, , v], turn }) => ({ at: [u, site.base + 0.02, v], turn, ...(paint && { colour: black }) })), { name: `own cabs ${finish}`, frame: 'building', finish, casts: finish !== 'shine', receives: true })
  }
  if (!whole) return
  many('bicycle', bicycle, [[-24.4, -29.5], [-23.5, -29.5], [-22.6, -29.4], [-20.9, -29.5]].map(([u, v], i) => ({ at: [u, UP, v], turn: 0.1 * (i % 3) })), gone)
  many('shelter', shelter, [{ at: [-46, UP, -30.4], turn: Math.PI }, { at: [-70, UP, -56] }], gone)
  many('doorman', (f) => highlander(f, false), [{ at: [-2.4, UP, -30.6], turn: Math.PI - 0.3 }], gone)
  many('piper', (f) => highlander(f, true), [{ at: [-39.5, UP, -30], turn: -2.2 }], gone)
  folk(site, [
    { u: -46.5, v: -31.6, n: 2 }, { u: -43.4, v: -31.8, n: 2 }, { u: 3.6, v: -31, n: 2 }, { u: -12, v: -32, n: 2, pose: 'walk', turn: 1.5 }, { u: -33, v: -31.2, n: 2, pose: 'walk', turn: -1.5 },
    { u: 20, v: -31.6, n: 2, pose: 'walk', turn: -1.6 }, { u: -40, v: -54.8, n: 2, pose: 'walk', turn: 1.5 }, { u: -16, v: -55.5, n: 2 }, { u: 8, v: -54.6, n: 2, pose: 'walk', turn: -1.6 }, { u: 30.6, v: 12, n: 2, pose: 'walk', turn: 0.1 }, { u: 32, v: 66, n: 2, pose: 'walk', turn: 3.1 }, { u: 48.8, v: 74, n: 2, pose: 'walk', turn: 0.1 }, 
    // going home along the pavement before whoever arrives
    { u: -61, v: -32.2, n: 2, pose: 'walk', turn: 1.45 }, { u: -55.5, v: -30.2, n: 1, pose: 'walk', turn: -1.6 }, { u: -51, v: -32.6, n: 1, pose: 'walk', turn: 1.6 }, { u: -38.6, v: -32.4, n: 2, pose: 'walk', turn: 1.55 }, { u: -28, v: -30.6, n: 2, pose: 'walk', turn: -1.5 }, { u: -64, v: -55.2, n: 2, pose: 'walk', turn: 1.5 }, 
  ], UP)
  folk(site, [{ u: -69, v: -13.4, n: 2, pose: 'glass' }, { u: -61, v: -12.6, n: 3, pose: 'glass' }, { u: -56.4, v: -13.4, n: 2, pose: 'glass' }, { u: -52.2, v: -14.4, n: 2, pose: 'glass' }, { u: -60, v: 0.6, n: 2, pose: 'walk', turn: 0.3 }, { u: -90, v: -12, n: 1, turn: 1.7 }, { u: -43, v: 2, n: 2, turn: 1 }, { u: -60, v: 15.4, n: 2 }, { u: -64, v: 27, n: 2, pose: 'walk', turn: 0.9 }], MARKET.top)
}
