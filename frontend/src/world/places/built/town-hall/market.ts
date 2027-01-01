import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import { chance, type Random } from '../../kit/random'
import type { Work } from '../kind'
import { apart, facing, limb, tube, turned } from './draw'
import { FLOOR, lie } from './measures'
import { dog, type Person, person } from './people'

// Market day: stalls under the hall and on the square, and those who came to them.

type Goods = 'fish' | 'bread' | 'flowers' | 'jet' | 'greens' | 'wool'
interface Stall { at: Spot; faces: number; y: number; goods: Goods; cloth: readonly [string, string]; /** Kept at Low as well. */ always?: true }

const [GREEN, CREAM, OAK] = ['#3f6b4c', '#ddd3b8', '#7d6144']
const onSquare = (u: number, v: number, faces: number, goods: Goods, cloth: readonly [string, string], always?: true): Stall => ({ at: [u, v], faces, y: lie(u, v), goods, cloth, always })
const STALLS: readonly Stall[] = [
  onSquare(-6.75, 11.3, 90, 'flowers', [GREEN, CREAM], true), onSquare(-7.15, 14.9, 88, 'bread', [CREAM, '#d3c7a8']), onSquare(-7.3, 18.5, 90, 'wool', [GREEN, CREAM]),
  onSquare(6.1, 12.2, -90, 'fish', [GREEN, CREAM], true), onSquare(6.05, 15.8, -88, 'greens', [CREAM, '#d3c7a8'], true), onSquare(5.9, 19.3, -92, 'jet', [GREEN, CREAM]),
  ...([[-2.6, 2.6, 30, 'bread'], [2.7, 2.2, -25, 'greens'], [-2.9, -2.7, 90, 'jet'], [3, -2.9, -90, 'wool']] as const).map(([u, v, faces, goods], i): Stall => ({ at: [u, v], faces, y: FLOOR, goods, cloth: i % 2 ? [CREAM, '#d3c7a8'] : [GREEN, CREAM] })),
]

/** A table of boards on trestles under a striped cloth, and what is sold on it. Its front looks the way it faces. */
function stall(k: Kit, flowers: Parameters<Work['flowers']>[0][number][], { at: [u, v], faces, y: ground, goods, cloth }: Stall, random: Random, sloped: boolean, fine: boolean) {
  const t = faces * Math.PI / 180
  const [c, s] = [Math.cos(t), Math.sin(t)]
  const spot = (x: number, z: number): Spot => [u + x * c + z * s, v + z * c - x * s]
  const at = (x: number, y: number, z: number): Point => [spot(x, z)[0], y, spot(x, z)[1]]
  const way = (x: number, y: number, z: number): Point => [x * c + z * s, y, z * c - x * s]
  const low = (x: number, z: number) => (sloped ? lie(...spot(x, z)) : ground)
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, colour: string, finish = 'plain', under = false) => {
    facing(k, finish, [at(x0, y0, z1), at(x1, y0, z1), at(x1, y1, z1), at(x0, y1, z1)], colour, way(0, 0, 1))
    facing(k, finish, [at(x0, y0, z0), at(x1, y0, z0), at(x1, y1, z0), at(x0, y1, z0)], colour, way(0, 0, -1))
    facing(k, finish, [at(x0, y0, z0), at(x0, y0, z1), at(x0, y1, z1), at(x0, y1, z0)], colour, way(-1, 0, 0))
    facing(k, finish, [at(x1, y0, z0), at(x1, y0, z1), at(x1, y1, z1), at(x1, y1, z0)], colour, way(1, 0, 0))
    facing(k, finish, [at(x0, y1, z0), at(x1, y1, z0), at(x1, y1, z1), at(x0, y1, z1)], colour, way(0, 1, 0))
    if (under) facing(k, finish, [at(x0, y0, z0), at(x1, y0, z0), at(x1, y0, z1), at(x0, y0, z1)], colour, way(0, -1, 0))
  }
  const [W, D] = [1.22, 0.72]
  const top = ground + 0.84
  const roof = ground + 2.12
  for (const x of [-W, W]) for (const z of [-D, D]) box(x - 0.028, low(x, z) - 0.05, z - 0.028, x + 0.028, roof, z + 0.028, OAK)
  box(-W, top - 0.05, -0.34, W, top, D + 0.1, '#8d6d4c', 'boards', true)
  // a cloth down the front of the table
  const skirt = goods === 'fish' ? '#c9cfcc' : goods === 'jet' ? '#54233c' : cloth[1]
  const folds = fine ? 14 : 4
  for (let i = 0; i < folds; i++) {
    const [x0, x1] = [-W + i * 2 * W / folds, -W + (i + 1) * 2 * W / folds]
    const [z0, z1] = [D + 0.12 + (i % 2 ? 0.03 : 0), D + 0.12 + (i % 2 ? 0 : 0.03)]
    k.quad('cloths', at(x0, low(x0, D) + 0.06, z0 + 0.03), at(x1, low(x1, D) + 0.06, z1 + 0.03), at(x1, top + 0.005, z1), at(x0, top + 0.005, z0), skirt)
  }
  // the roof: two slopes of striped cloth, with a wavy edge that hangs
  const stripes = fine ? 12 : 6
  const [e, d, ridge] = [W + 0.16, D + 0.3, roof + 0.44]
  for (let i = 0; i < stripes; i++) {
    const [x0, x1] = [-e + i * 2 * e / stripes, -e + (i + 1) * 2 * e / stripes]
    const tone = cloth[i % 2]
    for (const side of [-1, 1]) {
      const sag = 0.05
      const rows: [number, number][] = [[side * d, roof - 0.02], [side * d * 0.5, (roof + ridge) / 2 - sag], [0, ridge]]
      rows.slice(1).forEach(([z1, y1], n) => facing(k, 'canvas', [at(x0, rows[n][1], rows[n][0]), at(x1, rows[n][1], rows[n][0]), at(x1, y1, z1), at(x0, y1, z1)], tone, way(0, 1, side * 0.3)))
      const hem = roof - 0.02
      const m = (x0 + x1) / 2
      facing(k, 'canvas', [at(x0, hem, side * d), at(x1, hem, side * d), at(x1, hem - 0.14, side * (d + 0.01)), at(x0, hem - 0.14, side * (d + 0.01))], tone, way(0, 0, side))
      if (fine) facing(k, 'canvas', [at(x0, hem - 0.14, side * (d + 0.01)), at(x1, hem - 0.14, side * (d + 0.01)), at((m + x1) / 2, hem - 0.21, side * (d + 0.01)), at((m + x0) / 2, hem - 0.21, side * (d + 0.01))], tone, way(0, 0, side))
    }
  }
  for (const x of [-e, e]) facing(k, 'canvas', [at(x, roof - 0.16, -d), at(x, roof - 0.16, d), at(x, ridge, 0), at(x, ridge, 0)], cloth[1], way(Math.sign(x), 0, 0))

  const lump = (x: number, y: number, z: number, r: number, high: number, colour: string, long = r, turn = 0, n = 6) => {
    const [p, q] = [Math.sin(turn), Math.cos(turn)]
    const ring = (f: number, w: number) => ({ at: at(x + p * long * f, y + high, z + q * long * f), r: [r * w, high * w] as const })
    tube(k, 'plain', [ring(-1, 0.25), ring(-0.72, 0.72), ring(0, 1), ring(0.72, 0.72), ring(1, 0.25)], colour, n, way(q, 0, -p))
  }
  const of = (list: readonly string[]) => list[Math.floor(random() * list.length)]
  const many = fine ? 1 : 0.4
  const n = fine ? 6 : 5
  if (goods === 'bread') {
    box(-1.1, top, -0.3, 1.1, top + 0.16, 0.02, '#8d6d4c', 'boards')
    for (let i = 0; i < 26 * many; i++) {
      const back = i % 3 === 0
      const x = -1.05 + random() * 2.1
      const round = random() < 0.5
      lump(x, top + (back ? 0.16 : 0), back ? -0.14 : 0.16 + random() * 0.5, round ? 0.1 : 0.06, round ? 0.055 : 0.045, of(['#a8702f', '#b98442', '#8f5a28', '#c29a5c']), round ? 0.11 : 0.19, 0.3 + random() * 0.4, n)
    }
  } else if (goods === 'fish') {
    box(-1.14, top, -0.25, 1.14, top + 0.07, 0.78, '#dfe6e6')
    for (let i = 0; i < 20 * many; i++) {
      const [x, z] = [-1 + (i % 10) * 0.222, i < 10 ? 0.48 : 0.02]
      const [turn, tone] = [0.25 + random() * 0.2, of(['#8d9ba6', '#a3adb0', '#6f7f8b', '#b08a78'])]
      lump(x, top + 0.065, z, 0.055, 0.03, tone, 0.19, turn, n)
      const [p, q] = [Math.sin(turn), Math.cos(turn)]
      k.quad('cloths', at(x - p * 0.17, top + 0.1, z - q * 0.17), at(x - p * 0.17 + 0.01, top + 0.1, z - q * 0.17), at(x - p * 0.27 + 0.06, top + 0.1, z - q * 0.27), at(x - p * 0.27 - 0.06, top + 0.1, z - q * 0.27), tone)
    }
    for (const x of [-0.5, 0.55]) lump(x, top + 0.08, 0.66, 0.1, 0.035, '#a5452c', 0.075, 1.2, 7)
  } else if (goods === 'greens') {
    for (let b = 0; b < 4; b++) {
      const x = -0.87 + b * 0.58
      box(x - 0.25, top, 0.02, x + 0.25, top + 0.15, 0.72, '#9a7a52', 'boards')
      const tone = [['#8f3a2a', '#7f3024', '#9c4a30'], ['#56713a', '#647f42', '#4a6234'], ['#b07a34', '#a86e2c', '#bb8a44'], ['#8a5a78', '#d6c9a0']][b]
      for (let i = 0; i < 12 * many + 3; i++) lump(x - 0.17 + (i % 4) * 0.115, top + 0.1 + (i > 11 ? 0.07 : 0), 0.13 + Math.floor(i / 4) * 0.16, 0.052, 0.05, of(tone), 0.046, random() * 3, n + 1)
    }
  } else if (goods === 'jet') {
    for (let i = 0; i < 7; i++) { // black beads on small stands
      const x = -0.96 + i * 0.32
      turned(k, 'plain', ...spot(x, 0.02 + (i % 2) * 0.16), [[0.075, top], [0.06, top + 0.1], [0.085, top + 0.19], [0.03, top + 0.27], [0, top + 0.28]], '#c5b9a2', n + 2)
      if (fine) for (let b = 0; b < 9; b++) {
        const a = (b - 4) * 0.33
        lump(x + Math.sin(a) * 0.082, top + 0.19 - Math.cos(a) * 0.075, 0.02 + (i % 2) * 0.16 + 0.07, 0.015, 0.015, '#0c0c0e', 0.015, 0, 4)
      }
    }
    for (let i = 0; i < 18 * many; i++) lump(-1 + random() * 2, top + 0.004, 0.42 + random() * 0.3, 0.024, 0.012, '#0d0d10', 0.03, random() * 3, 4)
  } else if (goods === 'wool') {
    for (let i = 0; i < 6; i++) { // jumpers, folded and laid in piles
      const x = -0.95 + i * 0.38
      for (let b = 0; b < 2 + Math.floor(random() * 3); b++) box(x - 0.16, top + b * 0.06, 0.08, x + 0.16, top + b * 0.06 + 0.055, 0.6, of(['#1f2d4a', '#2c3f5f', '#7b2d38', '#c9bfa8', '#5e6b52', '#8a8d8f']))
    }
    for (const x of [-0.62, 0.1, 0.78]) { // and some hung up at the back
      tube(k, 'plain', [[1.16, 0.2], [1.5, 0.21], [1.68, 0.23], [1.76, 0.1]].map(([h, a]) => ({ at: at(x, ground + h, -0.55), r: [a, 0.045] as const })), of(['#1f2d4a', '#7b2d38', '#c9bfa8']), n + 2, way(1, 0, 0))
      for (const side of [-1, 1]) tube(k, 'plain', [[0.2, 1.7], [0.33, 1.45], [0.34, 1.2]].map(([a, h]) => ({ at: at(x + side * a, ground + h, -0.55), r: [0.055, 0.045] as const })), '#1f2d4a', n, way(1, 0, 0))
    }
  } else {
    const tones = ['#c4456a', '#e3c04f', '#e9e4d6', '#8a5fa8', '#d2603a', '#d98fa8', '#4f6fb0']
    for (let i = 0; i < 12; i++) { // buckets on the table, and before it on the ground
      const ahead = i >= 7
      const [x, z] = ahead ? [-1 + (i - 7) * 0.5, D + 0.45] : [-1 + i * 0.33, 0.2 + (i % 2) * 0.26]
      const foot = ahead ? low(x, z) : top
      turned(k, 'plain', ...spot(x, z), [[0.085, foot], [0.115, foot + 0.24], [0.1, foot + 0.24], [0.09, foot + 0.18]], i % 3 ? '#7d8a8c' : '#3f5f4a', n + 1)
      const tone = tones[i % tones.length]
      for (let b = 0; b < (fine ? 5 : 2); b++) flowers.push({ at: spot(x + (random() - 0.5) * 0.14, z + (random() - 0.5) * 0.14), y: foot + 0.22 + random() * 0.1, size: fine ? 0.3 : 0.42, colour: b ? tone : '#6b8a4a' })
    }
  }
}

/** Where people are. The mayor went out for bread, and has been stopped by three others. */
function crowd(random: Random): Person[] {
  const on = (u: number, v: number, turn: number, more: Partial<Person> = {}): Person => ({ at: [u, v], y: lie(u, v), turn, ...more })
  const inside = (u: number, v: number, turn: number, more: Partial<Person> = {}): Person => ({ at: [u, v], y: FLOOR, turn, ...more })
  return [
    on(-2.35, 14.9, 1.1, { pose: 'loaf', coat: '#4f2a42', legs: '#2b2c33', long: false, tall: 1 }), on(-1.15, 15.3, -1.75, { pose: 'talk', coat: '#8c9aa0', skirt: '#33465e', long: true }), on(-1.35, 14.1, -0.9, { pose: 'stand', coat: '#3f5a46', hat: '#4a4238' }), on(-2.1, 13.7, 0.15, { pose: 'talk', coat: '#8a5138', long: true }),
    on(-5.1, 11.5, -1.5, { coat: '#b8ad96', bag: '#6b4a2e', long: true }), on(4.45, 12.5, 1.5, { pose: 'serve', coat: '#33445f' }), on(4.5, 15.9, 1.6, { coat: '#7d3a34', bag: '#caa85a', long: true }), on(0.8, 10.3, 2.9, { pose: 'walk', coat: '#4c6f8c' }),
    // behind the stalls
    on(-7.75, 11.3, 1.57, { pose: 'serve', apron: '#dcd6c4', coat: '#50684f' }), on(-8.1, 14.9, 1.57, { pose: 'serve', apron: '#e4dfd0', coat: '#b9b2a2', hat: '#e4dfd0' }), on(-8.25, 18.4, 1.57, { pose: 'stand', coat: '#1f2d4a' }),
    on(7.05, 12.2, -1.57, { pose: 'serve', apron: '#2e4a60', coat: '#8d9aa0', hat: '#24303a' }), on(7, 15.8, -1.57, { pose: 'serve', apron: '#4e6b43', coat: '#a08a68' }), on(6.9, 19.3, -1.57, { coat: '#26262b', long: true }),
    on(-5.3, 15.2, -1.5, { pose: 'talk' }), on(-5.5, 14.4, -1.2, { skirt: '#6d5b45', long: true }), on(-5.6, 18.9, -1.7), on(4.15, 17.6, 1.7, { long: true, coat: '#a8894a' }), on(4.25, 11.4, 1.1),
    on(-0.3, 10.5, 2.9, { pose: 'walk', coat: '#8a7a62', skirt: '#473a52', long: true }), on(-5.9, 8.2, 0.7, { pose: 'walk' }), on(7.4, 23.6, -1.4, { pose: 'walk', coat: '#4a5a4e' }), on(-9.4, 23.4, 1.7, { pose: 'walk', coat: '#6d4a3a', bag: '#2c2a2a' }), on(-10.2, 23.9, 1.7, { pose: 'walk', coat: '#9aa5a8', long: true }),
    inside(-1.5, 5, 2.2, { pose: 'talk' }), inside(-0.75, 4.6, -1.6), inside(1.6, 4.9, 1.2, { coat: '#b8ad96' }), inside(-3.1, 1.7, 0.4, { pose: 'serve', apron: '#e4dfd0' }), inside(3.2, 1.3, -0.4, { pose: 'serve', apron: '#4e6b43' }), inside(-2, -3.3, -1.5), inside(2.1, -3.4, 1.5, { long: true }),
    inside(3.25, 6.3, 0.15, { pose: 'play', coat: '#3a3430', hat: '#2a2a2c' }),
    ...[[-13, 0.3], [-21, 2.8], [14, 0.4], [19, 3]].map(([u, turn]) => ({ at: [u, -7.6 - random()] as const, y: lie(u, -8), turn: 1.57 * (turn > 1 ? 1 : -1), pose: 'walk' as const })),
  ]
}

export function market(work: Work) {
  const { whole, detail, flowers } = work
  const random = chance(1640)
  const posies: Parameters<Work['flowers']>[0][number][] = []
  const some = whole ? STALLS : STALLS.filter(({ always }, i) => always || (detail.shadows && i > 5 && i < 8))
  apart(work, 'own stalls', (k) => { for (const each of some) stall(k, posies, each, random, each.y !== FLOOR, whole) })
  flowers(posies, 'flower', true)
  apart(work, 'people', (k) => {
    const all = crowd(random)
    for (const each of whole ? all : all.slice(0, detail.shadows ? 14 : 8)) person(k, each, random, whole ? 9 : detail.shadows ? 7 : 5)
    if (!whole) return
    // the player sits on a box
    k.box('plain', [3.05, FLOOR - 0.02, 6.05], [3.47, FLOOR + 0.45, 6.4], '#7d6144')
    dog(k, [-0.55, 14.6], lie(-0.55, 14.6), -1.2, '#8a6a48', 0.95)
    dog(k, [6.7, 23.3], lie(6.7, 23.3), -1.3, '#2b2826', 1.05)
    limb(k, 'plain', [6.65, lie(6.6, 23.3) + 0.66, 23.35], [7.1, lie(7.1, 23.5) + 0.95, 23.55], 0.008, 0.008, '#7b2d38', 4)
  }, { spare: whole })
}
