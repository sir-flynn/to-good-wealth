import { Color } from 'three'
import type { Point } from '../../kit/building/Faces'
import type { Pen } from '../../kit/land/plan'
import { chance } from '../../kit/random'
import { shade } from '../../plain/paint'
import type { Work } from '../kind'
import { tended, TREES } from './garden'
import { creosote, scrub, tuftOf, yucca } from './plants'
import { boulder } from '../../kit/Mould'
import { type Lie, plentyOf, strew } from './strew'

// The open slope as nobody tends it, and a film crew on it that would like to borrow the sunset.

/** Where somebody stands and looks from close to the ground: nothing tall grows there. */
const LOOKS = [[-4.4, 37.5], [7.4, 36], [-6, 3]] as const
const CREW = { u: 24.6, v: -6 } as const
/** The way from whoever arrives to the house stays low. */
const inSight = (u: number, v: number, r: number) => LOOKS.some(([a, b]) => Math.hypot(a - u, b - v) < 7 + r) || (v > 14 && v < 44 && Math.abs(u + 2) < 13 + r)
/** Shallow dry runnels, where sand is paler and nothing stands. */
const wash = (u: number, v: number) => Math.abs(Math.sin(u / 23 + Math.sin(v / 41) * 1.6 + v / 90))

export function wild({ to, at, detail }: Work) {
  const { share, near, usual } = plentyOf(detail)
  const random = chance(1909)
  const about = { finish: 'grown', receives: true } as const
  const kinds = [
    { name: 'creosote', make: creosote, many: 330, size: [1, 1.55], reach: 62, colour: () => new Color('#f2f0c8').multiplyScalar(0.72 + random() * 0.3) },
    { name: 'bursage', make: tuftOf, many: 560, size: [0.3, 0.6], reach: 90, colour: () => new Color(['#a7a58c', '#8f8d74', '#b5a98a'][Math.floor(random() * 3)]) },
    { name: 'dry grass', make: tuftOf, many: 300, size: [0.25, 0.5], reach: 70, colour: () => new Color(['#d9bf86', '#cdae78', '#bd9f6c'][Math.floor(random() * 3)]).multiplyScalar(1.1) },
  ] as const
  for (const { name, make, many, size: [least, most], reach, colour } of kinds) {
    const rings: Lie[][] = [[], [], []]
    for (let i = 0; i < many * share; i++) {
      const before = name !== 'creosote' && i % 7 === 0 // a share of them where whoever arrives looks first
      const [turn, far] = before ? [(random() - 0.5) * 1.7, 11 + random() * 22] : [random() * 6.28, 13 + random() ** 0.72 * (detail.garden === 'whole' ? reach : reach * 0.62)]
      const [u, v] = [Math.sin(turn) * far, Math.cos(turn) * far + 4]
      const s = least + random() * (most - least)
      const small = s < 0.7
      if (tended(u, v, s * 0.7) || wash(u, v) < 0.14 || (!small && inSight(u, v, s)) || Math.hypot(u - CREW.u - 2, v - CREW.v) < 6) continue
      if (small && LOOKS.some(([a, b]) => Math.hypot(a - u, b - v) < 4)) continue
      const from = Math.hypot(u + 6, v - 34)
      rings[from < 26 ? 0 : far < 60 ? 1 : 2].push({ at: [u, at(u, v) + 0.03, v], size: [s * (0.9 + random() * 0.4), s, s * (0.9 + random() * 0.4)], turn: random() * 6.28, colour: colour() })
    }
    rings.forEach((lies, ring) => {
      const fine = [near, usual, 0][ring] as 0 | 1 | 2
      for (const half of [0, 1]) strew(to, `${name} ${fine} ${half}`, () => make(40 + half * 9, fine), lies.filter((_, i) => i % 2 === half), { ...about, casts: ring < 2, name: `brush ${name}` })
    })
  }
  // from sixty metres on a bush is a few dots, and the plainest there is will do. Each keeps the rain of its own ground
  const bushes: Lie[] = []
  const rows = share < 0.4 ? [[13.4, 190]] : share < 1 ? [[9, 190], [19, 380]] : [[5.8, 190], [14, 420]]
  for (const [apart, most] of rows) for (let a = -most; a < most; a += apart) for (let b = -most; b < most; b += apart) {
    const [u, v] = [a + random() * apart * 0.9, b + random() * apart * 0.9]
    const far = Math.hypot(u, v)
    if (far < (most > 190 ? 186 : 44) || far > most - 4 || random() < 0.16 + far / 900 || wash(u, v) < 0.14 || inSight(u, v, 1)) continue
    const s = (1 + random() * 0.8) * (most > 190 ? 1.5 : 1)
    bushes.push({ at: [u, at(u, v) - 0.05, v], size: [s * 1.15, s, s * 1.15], turn: random() * 6.28, colour: new Color('#f2f0c8').multiplyScalar(0.62 + random() * 0.3) })
  }
  strew(to, 'scrub', () => scrub(3), bushes, { ...about, casts: true, name: 'brush far' })
  const swords = Array.from({ length: Math.round(22 * share) }, (): Lie | null => {
    const [turn, far] = [random() * 6.28, 30 + random() * 95]
    const [u, v] = [Math.sin(turn) * far, Math.cos(turn) * far]
    return tended(u, v, 1) || inSight(u, v, 1) ? null : { at: [u, at(u, v), v], size: 0.8 + random() * 0.5, turn: random() * 6.28 }
  }).filter((each) => each !== null)
  strew(to, 'yucca far', () => yucca(9, 0), swords, { ...about, casts: true, name: 'brush yucca' })

  // stones in families: a large one, and those that broke off it
  const stones: Lie[][] = [[], [], []]
  for (let i = 0; i < (share < 0.4 ? 26 : 210 * share); i++) {
    const [turn, far] = [random() * 6.28, 15 + random() ** 0.8 * 120]
    const [u, v] = [Math.sin(turn) * far, Math.cos(turn) * far + 4]
    const big = 0.12 + random() ** 3.2 * 0.95
    for (let n = 0; n < 2 + random() * 4; n++) {
      const [p, q, r] = [u + (random() - 0.5) * big * 7, v + (random() - 0.5) * big * 7, big * (n ? 0.2 + random() * 0.45 : 1)]
      if (tended(p, q, r) || (r > 0.35 && inSight(p, q, r))) continue
      stones[(i + n) % 3].push({ at: [p, at(p, q) + r * 0.3, q], size: [r * (1 + random() * 0.5), r * (0.5 + random() * 0.38), r * (0.8 + random() * 0.4)], turn: random() * 6.28, lean: [(random() - 0.5) * 0.4, (random() - 0.5) * 0.4], colour: new Color().setHSL(0.045 + random() * 0.03, 0.06 + random() * 0.1, 0.5).multiplyScalar(1.5 + random() * 0.5) })
    }
  }
  stones.forEach((lies, i) => strew(to, `stone ${i}`, () => boulder(200 + i, 2, { rough: 0.04, square: 8, grooves: 0, light: '#ab9884', dark: '#85756a' }), lies, { finish: 'rock', casts: true, receives: true, name: 'small stones' }))
  ribs(at, to, share, random)
}

/** Ledges of purple-brown rock that break out of the slope in rows. */
function ribs(at: Work['at'], to: Work['to'], share: number, random: () => number) {
  const lies: Lie[] = []
  for (const [u0, v0, turn, long] of [[-58, 34, 0.5, 9], [-42, 62, 0.35, 11], [30, 58, 0.2, 10], [58, 26, 0.6, 9], [64, -24, 0.4, 8], [-66, -14, 0.5, 9], [4, 84, 0.3, 12], [-30, -58, 0.45, 8], [34, -62, 0.3, 9], [-96, 40, 0.5, 10], [92, 52, 0.3, 11]] as const) {
    const many = Math.round(long * (share < 1 ? 1.1 : 2.4))
    for (let i = 0; i < many; i++) { // two or three beds, one above another, each broken where a gully runs
      const bed = i % 3
      const t = (random() - 0.5) * long * (2.4 - bed * 0.5)
      if (Math.abs(Math.sin(t * 0.7 + bed * 1.9)) < 0.3) continue
      const [u, v] = [u0 + Math.cos(turn) * t + Math.sin(turn) * bed * 1.7, v0 - Math.sin(turn) * t + Math.cos(turn) * bed * 1.7 + random() * 0.6]
      const r = (random() < 0.35 ? 0.35 : 0.9) + random() * 0.7
      lies.push({ at: [u, at(u, v) + r * 0.12, v], size: [r * (1.2 + random()), r * (0.34 + random() * 0.24), r * (0.7 + random() * 0.4)], turn: turn + (random() - 0.5) * 0.7, lean: [0.16 + random() * 0.14, (random() - 0.5) * 0.16], colour: new Color('#cfc3ba').multiplyScalar(0.8 + random() * 0.35) })
    }
  }
  strew(to, 'rib', () => boulder(317, share >= 1 ? 3 : 2, { cuts: 9, square: 12, rough: 0.03, light: '#a8937f', dark: '#80706a' }), lies, { finish: 'rock', casts: true, receives: true, name: 'rock ribs' })
}

/** A camera on its tripod, a lamp with a soft white box, and a plain van. They film the sunset and not the house. */
export function crew({ k, at, people }: Work) {
  const { u, v } = CREW
  const y = at(u, v) + 0.05
  const [BLACK, GREY] = ['#1d1d20', '#5b5b60']
  k.group = 'own crew'
  const rod = (a: Point, b: Point, r: number, colour: string) => { // a thin four-sided stick
    const ring = ([x, h, z]: Point): Point[] => [[x - r, h, z + r], [x + r, h, z + r], [x + r, h, z - r], [x - r, h, z - r]]
    const [low, high] = [ring(a), ring(b)]
    for (let i = 0; i < 4; i++) k.quad('gloss', low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i], colour)
  }
  for (let i = 0; i < 3; i++) rod([u + Math.sin(i * 2.1 + 0.5) * 0.62, y, v + Math.cos(i * 2.1 + 0.5) * 0.62], [u, y + 1.3, v], 0.022, BLACK)
  k.box('gloss', [u - 0.11, y + 1.32, v - 0.16], [u + 0.11, y + 1.6, v + 0.34], BLACK, '')
  k.box('gloss', [u - 0.08, y + 1.38, v - 0.44], [u + 0.08, y + 1.54, v - 0.16], GREY, '')
  k.box('gloss', [u - 0.17, y + 1.34, v - 0.62], [u + 0.17, y + 1.6, v - 0.44], BLACK, '')
  k.box('gloss', [u + 0.13, y + 1.5, v + 0.02], [u + 0.15, y + 1.68, v + 0.26], GREY, '')
  const [a, b] = [u + 2.9, v - 0.7]
  for (let i = 0; i < 3; i++) rod([a + Math.sin(i * 2.1) * 0.7, y, b + Math.cos(i * 2.1) * 0.7], [a, y + 0.9, b], 0.02, BLACK)
  rod([a, y + 0.8, b], [a, y + 2.5, b], 0.022, BLACK)
  const S = 0.55
  const box = (s: number, t: number, deep: number, size: number): Point => [a + s * size, y + 2.55 + t * size, b + deep]
  k.quad('lampGlass', box(-1, -1, 0.2, S), box(1, -1, 0.2, S), box(1, 1, 0.2, S), box(-1, 1, 0.2, S), '#f4efe2')
  for (const [s, t, p, q] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]] as const) k.quad('gloss', box(p, q, 0.2, S), box(s, t, 0.2, S), box(s, t, -0.25, 0.16), box(p, q, -0.25, 0.16), BLACK)
  people([{ u: u + 0.1, v: v + 0.75, n: 1, turn: Math.PI }, { u: u + 1.5, v: v + 0.5, n: 1, turn: Math.PI - 0.5, pose: 'glass' }], (p, q) => at(p, q) + 0.05)
  van(k, at, u + 2, v - 12)
}

function van(k: Work['k'], at: Work['at'], u: number, v: number) {
  const y = at(u, v) + 0.1
  const [WHITE, GLASS, RUBBER] = ['#d8d6d0', '#1c2226', '#1b1a19']
  // its side from the back bumper to the front one
  const line: readonly (readonly [number, number])[] = [[-2.7, 0.45], [2.55, 0.45], [2.62, 0.95], [2.3, 1.22], [1.62, 2.2], [1.2, 2.42], [-2.55, 2.46], [-2.72, 2.2]]
  const p = (i: number, side: number): Point => [u + line[i][0], y + line[i][1], v + side * (line[i][1] > 1.3 ? 0.88 : 0.98)]
  for (const side of [1, -1]) for (const [a, b, c, d] of [[0, 1, 2, 3], [0, 3, 4, 7], [7, 4, 5, 6]]) {
    if (side > 0) k.quad('gloss', p(a, 1), p(b, 1), p(c, 1), p(d, 1), WHITE)
    else k.quad('gloss', p(b, -1), p(a, -1), p(d, -1), p(c, -1), WHITE)
  }
  line.forEach((_, i) => {
    const j = (i + 1) % line.length
    k.quad('gloss', p(i, 1), p(i, -1), p(j, -1), p(j, 1), i === 3 ? GLASS : WHITE)
  })
  for (const side of [1, -1]) {
    const q = (x: number, h: number): Point => [u + x, y + h, v + side * 0.955]
    const corners = [q(0.75, 1.3), q(2.08, 1.3), q(1.5, 2.12), q(0.75, 2.12)] as const
    if (side > 0) k.quad('gloss', corners[0], corners[1], corners[2], corners[3], GLASS)
    else k.quad('gloss', corners[1], corners[0], corners[3], corners[2], GLASS)
    for (const x of [-1.75, 1.65]) for (let i = 0; i < 14; i++) {
      const rim = (n: number, out: number, r = 0.36): Point => { const t = n / 14 * Math.PI * 2; return [u + x + Math.cos(t) * r, y + 0.32 + Math.sin(t) * r, v + side * out] }
      const [a, b] = side > 0 ? [i, i + 1] : [i + 1, i]
      k.quad('gloss', rim(a, 0.99), rim(a, 0.7), rim(b, 0.7), rim(b, 0.99), RUBBER)
      k.tri('gloss', [u + x, y + 0.32, v + side * 1], rim(a, 0.995), rim(b, 0.995), i % 2 ? '#8d8d8d' : '#6f6f70')
    }
  }
}

/** Sand and gravel for where the skin of grit thins out: washes, scrub with the shade it throws, and stones. */
export function paintWild(pen: Pen) {
  const random = chance(64)
  const blot = (u: number, v: number, r: number, flat: number, colour: string) => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.ellipse(u, v, r, r * flat, random() * 3, 0, 7)
    pen.fill()
  }
  for (let i = 0; i < 420; i++) blot((random() - 0.5) * 320, (random() - 0.5) * 320, 3 + random() * 10, 0.4 + random() * 0.5, random() < 0.5 ? 'rgba(112,76,62,.1)' : 'rgba(214,178,140,.1)')
  for (let v = -150; v < 150; v += 2.2) for (let u = -150; u < 150; u += 2.2) if (wash(u, v) < 0.16) blot(u, v, 2.2, 0.8, 'rgba(206,172,136,.16)')
  for (let i = 0; i < 5200; i++) {
    const [u, v, r] = [(random() - 0.5) * 300, (random() - 0.5) * 300, 0.12 + random() ** 2 * 0.5]
    blot(u, v, r, 0.8, ['rgba(92,62,54,.55)', 'rgba(122,104,66,.5)', 'rgba(190,156,124,.5)', 'rgba(84,76,52,.5)'][i % 4])
  }
  for (const [u, v, size] of TREES.palo) shade(pen, u, v, 2.6 * size, 0.3)
}
