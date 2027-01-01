import { Color } from 'three'
import { Faces, type Point } from '../../kit/building/Faces'
import { figure } from '../../kit/people/figure'
import { gather, type Group } from '../../kit/people/gather'
import type { Collector, Stand } from '../../kit/parts'
import type { Random } from '../../kit/random'
import type { Shape } from '../../kit/shape'
import type { Work } from '../kind'
import { BROOK, COLOURS, DAVIES, DOOR, MIDDLE, NORTH, RANK, ROAD, SOUTH, WEST } from './measures'
import { setDown } from './parts'

// What waits and moves in the two streets: black cabs at the door, two saloons, hired bicycles, a red bus far off, and two doormen.

const [GLASS, DARK, CHROME] = ['#26323c', '#0b0b0c', '#9a9da1']

/** Shares the light of faces that meet at nearly the same slant, as pressed steel does. */
function pressed(shape: Shape): Shape {
  const { position: { array: at }, normal: { array: normal } } = shape.attributes
  const meet = new Map<string, number[]>()
  const key = (i: number) => [0, 1, 2].map((n) => Math.round(at[i * 3 + n] * 400)).join()
  for (let i = 0; i < at.length / 3; i++) meet.set(key(i), [...(meet.get(key(i)) ?? []), i])
  const was = normal.slice()
  for (const those of meet.values()) for (const i of those) {
    const sum = [0, 0, 0]
    for (const j of those) if (was[i * 3] * was[j * 3] + was[i * 3 + 1] * was[j * 3 + 1] + was[i * 3 + 2] * was[j * 3 + 2] > 0.66) for (const n of [0, 1, 2]) sum[n] += was[j * 3 + n]
    const long = Math.hypot(...sum) || 1
    for (const n of [0, 1, 2]) normal[i * 3 + n] = sum[n] / long
  }
  return shape
}

/** A skin over rings of as many points, the first at the tail: each runs from the right of the car over its top to the left. */
function skin(f: Faces, finish: string, rings: readonly (readonly Point[])[], colour: string, ends = true) {
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j + 1 < rings[i].length; j++) f.quad(finish, rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j], colour)
  if (!ends) return
  const [a, b] = [rings[0], rings[rings.length - 1]]
  for (let j = 1; j + 1 < a.length; j++) {
    f.tri(finish, a[0], a[j + 1], a[j], colour)
    f.tri(finish, b[0], b[j], b[j + 1], colour)
  }
}

/** A London cab of no make: a tall round-shouldered cabin, a short upright nose between round wings, and a lamp on its roof. Its nose is towards v. */
function cab(fine: boolean) {
  return (f: Faces) => {
    const W = 0.9
    /** From the tail to the nose: how far, how low, how high, and how far in from the widest. */
    const body: [number, number, number, number][] = fine
      ? [[-2.28, 0.5, 0.82, 0.2], [-2.24, 0.36, 1.0, 0.08], [-2.05, 0.28, 1.08, 0.02], [-1.5, 0.26, 1.1, 0], [0.9, 0.26, 1.1, 0], [1.1, 0.26, 1.08, 0.02], [1.7, 0.27, 1.02, 0.05], [2.05, 0.3, 0.97, 0.09], [2.22, 0.36, 0.9, 0.16], [2.28, 0.44, 0.8, 0.26]]
      : [[-2.28, 0.4, 0.95, 0.12], [-1.9, 0.28, 1.1, 0], [1, 0.26, 1.1, 0], [2.05, 0.3, 0.97, 0.09], [2.28, 0.4, 0.84, 0.22]]
    const ring = ([z, low, high, inset]: (typeof body)[number]): Point[] => {
      const w = W - inset
      return [[w - 0.08, low, z], [w, low + 0.16, z], [w, high - 0.24, z], [w - 0.05, high - 0.08, z], [w - 0.2, high, z], [0, high + 0.04, z], [-w + 0.2, high, z], [-w + 0.05, high - 0.08, z], [-w, high - 0.24, z], [-w, low + 0.16, z], [-w + 0.08, low, z]]
    }
    skin(f, 'paint', body.map(ring), '#ffffff')
    // the cabin: painted pillars and roof, with the glass a little within them
    const cabin = (by: number): Point[][] => {
      const all: [number, number, number, number][] = [[-2.12, 1.05, 1.2, 0.07], [-2.02, 1.05, 1.52, 0.12], [-1.78, 1.05, 1.72, 0.16], [-1.3, 1.05, 1.8, 0.17], [-0.3, 1.05, 1.83, 0.17], [0.35, 1.05, 1.8, 0.17], [0.62, 1.05, 1.72, 0.17], [0.95, 1.05, 1.36, 0.11], [1.18, 1.05, 1.1, 0.06]]
      return all.map(([z, low, high, inset]): Point[] => {
        const w = W - inset - by
        const top = Math.max(low + 0.02, high - by * 0.4)
        const foot = W - 0.05 - by
        return [[foot, low, z], [w + 0.02, Math.max(low, top - 0.2), z], [w - 0.06, top - 0.06, z], [w - 0.2, top, z], [0, top + 0.03, z], [-w + 0.2, top, z], [-w + 0.06, top - 0.06, z], [-w - 0.02, Math.max(low, top - 0.2), z], [-foot, low, z]]
      })
    }
    const glass = cabin(0.012)
    skin(f, 'fittings', glass, GLASS, false)
    const shell = cabin(0)
    skin(f, 'paint', shell.slice(1, 7).map((each) => each.slice(1, 8)), '#ffffff', false)
    for (const side of [0, 1]) for (const [z0, z1, lean] of [[-2.1, -1.55, 0.1], [-0.72, -0.6, 0], [0.34, 0.46, 0.14]] as const) { // the pillars between its windows
      const x = (y: number) => (side ? -1 : 1) * (W - 0.045 - (y - 1.05) * 0.14)
      const q: Point[] = [[x(1.05), 1.05, z1 + lean * 1.8], [x(1.05), 1.05, z0], [x(1.68), 1.66, z0 + (z0 < -2 ? 0.16 : 0)], [x(1.68), 1.66, z1 - lean * 0.4]]
      if (side) f.quad('paint', q[1], q[0], q[3], q[2], '#ffffff')
      else f.quad('paint', q[0], q[1], q[2], q[3], '#ffffff')
    }
    for (const z of [-1.38, 1.42]) for (const side of [-1, 1]) { // wheels in dark arches
      const N = fine ? 14 : 8
      const at = (i: number, r: number, x: number): Point => [side * x, 0.33 + Math.sin(i / N * Math.PI * 2) * r, z + Math.cos(i / N * Math.PI * 2) * r]
      for (let i = 0; i < N; i++) {
        const disc = (x: number, r0: number, r1: number, tone: string) => (side > 0 ? f.quad('fittings', at(i + 1, r1, x), at(i, r1, x), at(i, r0, x), at(i + 1, r0, x), tone) : f.quad('fittings', at(i, r1, x), at(i + 1, r1, x), at(i + 1, r0, x), at(i, r0, x), tone))
        if (at(i, 1, 0)[1] > 0.2 || at(i + 1, 1, 0)[1] > 0.2) disc(0.904, 0.3, 0.42, '#060607')
        disc(0.915, 0.2, 0.33, DARK)
        disc(0.925, 0.001, 0.2, '#84878b')
      }
    }
    for (const side of [-1, 1]) { // a bright line under the windows, the edges of its doors, and their handles
      const strip = (z0: number, z1: number, y0: number, y1: number, x: number, tone: string) => {
        const q: Point[] = [[side * x, y0, z1], [side * x, y0, z0], [side * x, y1, z0], [side * x, y1, z1]]
        if (side > 0) f.quad('fittings', q[0], q[1], q[2], q[3], tone)
        else f.quad('fittings', q[1], q[0], q[3], q[2], tone)
      }
      strip(-1.95, 1.05, 1.035, 1.055, W - 0.035, CHROME)
      if (fine) for (const z of [-0.66, 0.42, -1.5]) strip(z - 0.008, z + 0.008, 0.4, 0.86, W + 0.003, DARK)
      if (fine) for (const z of [-0.84, 0.24]) strip(z - 0.08, z + 0.08, 0.76, 0.79, W + 0.006, CHROME)
    }
    // an upright grille, round lamps, bumpers, tail lamps, and the lamp on its roof
    f.box('fittings', [-0.34, 0.5, 2.2], [0.34, 0.88, 2.31], CHROME, '')
    f.box('fittings', [-0.29, 0.54, 2.2], [0.29, 0.83, 2.322], DARK, '')
    if (fine) for (let i = -3; i <= 3; i++) f.box('fittings', [i * 0.08 - 0.008, 0.54, 2.2], [i * 0.08 + 0.008, 0.83, 2.33], CHROME, '')
    for (const side of [-1, 1]) {
      const N = fine ? 12 : 6
      for (let i = 0; i < N; i++) {
        const at = (n: number, r: number, z: number): Point => [side * 0.56 + Math.cos(n / N * Math.PI * 2) * r, 0.74 + Math.sin(n / N * Math.PI * 2) * r, z]
        f.tri('fittings', [side * 0.56, 0.74, 2.27], at(i, 0.1, 2.262), at(i + 1, 0.1, 2.262), '#fffaf0')
        f.quad('fittings', at(i, 0.1, 2.262), at(i, 0.125, 2.24), at(i + 1, 0.125, 2.24), at(i + 1, 0.1, 2.262), CHROME)
      }
      f.box('fittings', [side * 0.69 - 0.07, 0.68, -2.3], [side * 0.69 + 0.07, 0.96, -2.2], '#a01010', '')
      f.box('paint', [side * 0.98 - 0.07, 1.06, 0.72], [side * 0.98 + 0.07, 1.22, 0.84], '#ffffff', '')
    }
    f.box('fittings', [-0.8, 0.36, 2.2], [0.8, 0.47, 2.36], '#1a1b1d', '')
    f.box('fittings', [-0.8, 0.38, -2.36], [0.8, 0.5, -2.2], '#1a1b1d', '')
    f.box('fittings', [-0.26, 0.56, -2.31], [0.26, 0.67, -2.2], '#b9a23c', '')
    f.box('lit', [-0.24, 1.83, 0.24], [0.24, 1.97, 0.4], '#ffb048', '')
  }
}

/** A red bus of two decks, seen from far down the street. Its front is towards v. */
function bus(f: Faces) {
  const [w, red] = [1.25, '#a3161c']
  const ring = (z: number, by: number): Point[] => [[w - by, 0.35, z], [w - by, 4.1 - by, z], [w - 0.25 - by, 4.38 - by, z], [-w + 0.25 + by, 4.38 - by, z], [-w + by, 4.1 - by, z], [-w + by, 0.35, z]]
  skin(f, 'paint', [ring(-5.3, 0.14), ring(-5.15, 0), ring(5.05, 0), ring(5.3, 0.16)], red)
  for (const [y0, y1] of [[1.15, 2.05], [2.75, 3.6]]) {
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
      const [z0, z1, x] = [-4.8 + i * 1.38, -3.55 + i * 1.38, side * (w + 0.012)]
      if (side > 0) f.quad('lit', [x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], '#a99568')
      else f.quad('lit', [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], '#a99568')
    }
    f.quad('lit', [-1, y0, 5.32], [1, y0, 5.32], [0.98, y1, 5.32], [-0.98, y1, 5.32], '#a99568')
    f.quad('lit', [0.9, y0, -5.32], [-0.9, y0, -5.32], [-0.9, y1, -5.32], [0.9, y1, -5.32], '#8c7a55')
  }
  f.box('fittings', [-0.8, 2.2, 5.3], [0.8, 2.6, 5.33], '#16120a', '')
  for (const side of [-1, 1]) {
    f.box('fittings', [side * 0.92 - 0.14, 0.6, 5.28], [side * 0.92 + 0.14, 0.84, 5.34], '#fffaf0', '')
    f.box('fittings', [side * 1.02 - 0.1, 0.8, -5.34], [side * 1.02 + 0.1, 1.1, -5.28], '#a01010', '')
    for (const z of [-3.2, 3.4]) f.box('fittings', [side * 1.14 - 0.14, 0, z - 0.48], [side * 1.14 + 0.14, 0.96, z + 0.48], DARK, '')
  }
}

/** A hired bicycle on its stand, side on to u. */
function bicycle(f: Faces) {
  const [N, steel] = [14, '#26282c']
  const tube = (a: Point, b: Point, r: number, tone: string) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const side: Point = [-(b[1] - a[1]) / long * r, (b[0] - a[0]) / long * r, 0]
    const up = (p: Point, s: number, z: number): Point => [p[0] + side[0] * s, p[1] + side[1] * s, p[2] + z * r]
    f.quad('iron', up(a, -1, 1), up(b, -1, 1), up(b, 1, 1), up(a, 1, 1), tone)
    f.quad('iron', up(a, 1, -1), up(a, 1, 1), up(b, 1, 1), up(b, 1, -1), tone)
  }
  for (const u of [-0.54, 0.54]) for (let i = 0; i < N; i++) {
    const at = (n: number, r: number): Point => [u + Math.cos(n / N * Math.PI * 2) * r, 0.34 + Math.sin(n / N * Math.PI * 2) * r, 0]
    f.quad('iron', at(i, 0.3), at(i, 0.34), at(i + 1, 0.34), at(i + 1, 0.3), '#101113')
    if (i % 2 === 0) f.quad('iron', at(i, 0.02), at(i, 0.3), at(i + 0.25, 0.3), at(i + 0.25, 0.02), '#8a8d90')
  }
  const [hub, pedal, seat, head, front]: Point[] = [[-0.54, 0.34, 0], [-0.08, 0.3, 0], [-0.22, 0.86, 0], [0.36, 0.84, 0], [0.54, 0.34, 0]]
  for (const [a, b] of [[hub, pedal], [pedal, seat], [pedal, head], [hub, seat], [head, front]] as const) tube(a, b, 0.025, '#3f6f62')
  tube(head, [0.3, 1.04, 0], 0.02, steel)
  f.box('iron', [0.24, 1.02, -0.26], [0.34, 1.06, 0.26], steel, '')
  f.box('iron', [-0.36, 0.92, -0.08], [-0.1, 0.98, 0.08], steel, '')
  f.box('iron', [0.4, 0.78, -0.16], [0.66, 0.98, 0.16], '#3a3c40', '')
}

/** Two doormen in long dark coats and top hats. */
function doormen(to: Collector, stands: readonly Stand[]) {
  const shapes = figure('stand')
  const coloured = (colour: string) => stands.map((each) => ({ ...each, colour: new Color(colour) }))
  for (const [part, colour] of [['coats', '#1d2a24'], ['legs', '#121316'], ['heads', '#c99a78']] as const) to.crowd(to.shape(`stand ${part}`, () => shapes[part]), coloured(colour), { name: `own doormen ${part}`, frame: 'building', finish: part === 'heads' ? 'skin' : 'cloth', casts: true, receives: true })
  setDown(to, 'doormen dress', (f) => {
    f.lathe('painted', 0, 0, [[0.235, 0.42], [0.2, 0.9], [0.165, 1.06]], '#1d2a24', 10)
    f.lathe('painted', 0, 0, [[0.17, 1.715], [0.17, 1.73], [0.108, 1.735], [0.104, 1.9], [0.112, 1.92], [0, 1.925]], '#101114', 12)
    for (const y of [1.0, 1.14, 1.28]) for (const side of [-1, 1]) f.box('gilt', [side * 0.05 - 0.012, y, 0.1], [side * 0.05 + 0.012, y + 0.024, 0.152], COLOURS.gilt, '')
  }, stands)
}

/** Those who walk by or wait, in the coats of an evening in town. */
function folk(to: Collector, groups: Group[], random: Random) {
  const pick = (list: readonly string[]) => new Color(list[Math.floor(random() * list.length)])
  const all = gather(groups, random)
  for (const pose of ['stand', 'walk'] as const) {
    const shapes = figure(pose)
    const stands = all.filter((each) => each.pose === pose).map(({ u, v, turn }): Stand => ({ at: [u, 0.01, v], turn, size: 0.93 + random() * 0.1 }))
    for (const [part, tones] of [['coats', ['#26304a', '#2b2b30', '#8a7c68', '#4a2a2e', '#39443e', '#c2b8a4']], ['legs', ['#20222a', '#33302c', '#2c3446']], ['heads', ['#d0a184', '#a8765a', '#7c5038', '#d8b496']]] as const)
      to.crowd(to.shape(`${pose} ${part}`, () => shapes[part]), stands.map((each) => ({ ...each, colour: pick(tones) })), { name: `own people ${pose} ${part}`, frame: 'building', finish: part === 'heads' ? 'skin' : 'cloth', casts: true, receives: true })
  }
}

export function traffic(work: Work) {
  const { k, to, whole, random } = work
  const black = (each: Stand): Stand => ({ ...each, colour: new Color('#1c1e23') })
  const waits = Array.from({ length: k.fine ? 7 : 5 }, (_, i): Stand => ({ at: [DOOR + RANK.from + i * RANK.step, ROAD, RANK.v], turn: -Math.PI / 2 }))
  const moves: Stand[] = [{ at: [DAVIES.middle + 5.6, ROAD, BROOK.middle - 2.1], turn: Math.PI / 2 - 0.08 }, { at: [DAVIES.middle - 2.2, ROAD, 15], turn: Math.PI }, { at: [DAVIES.middle + 2.2, ROAD, BROOK.middle + 4.4], turn: 0.04 }]
  const cabs = [...waits, ...moves].map(black)
  // pressed steel takes its light round corners, so its shape is made by itself
  const f = new Faces(() => 0.5)
  cab(k.fine)(f)
  for (const { finish, shape } of f.raise()) {
    to.crowd(to.shape(`cab ${finish}`, () => (finish === 'paint' ? pressed(shape) : shape)), finish === 'paint' ? cabs : cabs.map((each) => ({ ...each, colour: undefined })), { name: `own cabs ${finish}`, frame: 'building', finish, casts: finish !== 'lit', receives: true })
  }
  setDown(to, 'bus', bus, [{ at: [98, ROAD, BROOK.middle + 2.2], turn: -Math.PI / 2 }], {}, [])
  if (!whole) return
  setDown(to, 'bicycles', bicycle, Array.from({ length: 9 }, (_, i): Stand => ({ at: [DAVIES.middle + DAVIES.half + 0.7, 0, 25 + i * 0.78 + SOUTH * 0.55], turn: 0.5 })))
  const step = NORTH - MIDDLE.out - 1.9
  doormen(to, [{ at: [DOOR - 2.1, 0, step], turn: Math.PI + 0.25 }, { at: [DOOR + 2.3, 0, step + 0.15], turn: Math.PI - 0.5 }])
  folk(to, [
    { u: DOOR + 4.4, v: NORTH - 3.1, n: 2 }, { u: -24, v: NORTH - 3, n: 2, pose: 'walk', turn: Math.PI / 2 }, { u: 21, v: NORTH - 1.9, n: 1, pose: 'walk', turn: -Math.PI / 2 },
    { u: WEST - 2.6, v: 6, n: 2, pose: 'walk', turn: Math.PI }, { u: WEST + 14, v: BROOK.far + 1.7, n: 1, pose: 'walk', turn: -Math.PI / 2 }, { u: DAVIES.far + 1.7, v: -12, n: 1, pose: 'walk', turn: 0 },
  ], random)
  setDown(to, 'cases', (c) => {
    c.box('painted', [-0.3, 0.03, -0.13], [0.3, 0.5, 0.13], '#5b3a22', '')
    for (const u of [-0.16, 0.13]) c.box('painted', [u, 0.02, -0.14], [u + 0.04, 0.51, 0.14], '#c0a06a', '')
    c.box('iron', [-0.08, 0.5, -0.02], [0.08, 0.56, 0.02], '#1b1b1c', '')
  }, [{ at: [DOOR + 3.5, 0, NORTH - 2.5], turn: 0.3 }, { at: [DOOR + 4.9, 0, NORTH - 2.3], turn: 1.2, size: 0.85 }])
}
