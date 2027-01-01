import { Color, OctahedronGeometry } from 'three'
import type { Point } from '../../kit/building/Faces'
import { fromGeometry } from '../../kit/shape'
import type { Work } from '../kind'
import { mix, type Pencil, standing, tuft } from './draw'
import { LUNCH } from './measures'

const [CREAM, DARK, BRASS] = ['#ded3bd', '#4a3426', '#c79a4a']

/** An armchair with a low round back, a loose cushion and short legs. */
function armchair(pen: Pencil, fine: boolean) {
  const n = fine ? 9 : 5
  for (const x of [-0.3, 0.3]) for (const z of [-0.28, 0.3]) pen.turned('gloss', [x, 0, z], [x, 0.2, z], [[0.018, 0], [0.028, 0.2]], DARK, 6)
  pen.soft('canvas', [-0.42, 0.16, -0.4], [0.42, 0.4, 0.42], CREAM, 0.25, n)
  pen.soft('canvas', [-0.31, 0.34, -0.26], [0.31, 0.52, 0.44], '#e6dcc8', 0.35, n)
  // the back bends round into the arms, and falls towards the front
  pen.sheet('canvas', fine ? 22 : 12, fine ? 12 : 8, (a, b) => {
    const t = mix(-2.15, 2.15, a)
    const high = 0.6 + 0.28 * (0.5 + 0.5 * Math.cos(t * 1.1)) ** 1.2
    const s = b * Math.PI * 2
    const [r, y] = [0.415 + 0.07 * Math.cos(s), mix(0.28, high, 0.5) - Math.sin(s) * (high - 0.28) / 2]
    return [Math.sin(t) * r, y, -Math.cos(t) * r + 0.02]
  }, CREAM, { flip: true })
  for (const t of [-2.15, 2.15]) pen.soft('canvas', [Math.sin(t) * 0.415 - 0.075, 0.2, -Math.cos(t) * 0.415 - 0.06], [Math.sin(t) * 0.415 + 0.075, 0.67, -Math.cos(t) * 0.415 + 0.1], CREAM, 0.5, n)
  pen.soft('canvas', [-0.2, 0.5, -0.3], [0.2, 0.84, -0.16], '#6b4a7c', 0.5, n)
}

/** A round table under a white cloth, laid for two: plates, glasses, bread, a jug and a few flowers. */
function table(pen: Pencil, fine: boolean) {
  const [n, TOP] = [fine ? 40 : 20, 0.745]
  pen.turned('canvas', [0, TOP, 0], [0, 1, 0], [[0.56, 0], [0, 0.002]], '#e6e2d8', n)
  pen.sheet('canvas', n, 4, (a, b) => { // the cloth falls in folds
    const t = a * Math.PI * 2
    const r = 0.56 + (1 - b) * (0.03 + 0.035 * Math.cos(t * 10))
    return [Math.sin(t) * r, mix(0.3, TOP, b), Math.cos(t) * r]
  }, '#dedad0')
  pen.turned('iron', [0, 0, 0], [0, 1, 0], [[0.26, 0], [0.24, 0.03], [0.05, 0.05], [0.05, 0.7]], DARK, 12)
  const plate = (x: number, z: number) => {
    pen.turned('gloss', [x, TOP + 0.002, z], [x, 1, z], [[0.09, 0], [0.145, 0.016], [0.14, 0.02], [0.095, 0.008], [0, 0.008]], '#e4e2dc', fine ? 20 : 12)
    pen.turned('gloss', [x, TOP + 0.011, z], [x, 1, z], [[0.143, 0.01], [0.137, 0.0125]], '#5a3a6b', fine ? 20 : 12)
  }
  for (const side of [-1, 1]) {
    plate(side * 0.34, 0)
    for (const z of [-0.19, 0.19]) pen.box('steel', [side * 0.34 - 0.1, TOP, z - 0.008], [side * 0.34 + 0.1, TOP + 0.006, z + 0.008], '#d5d8da')
    pen.soft('canvas', [side * 0.34 - 0.06, TOP + 0.015, -0.035], [side * 0.34 + 0.06, TOP + 0.045, 0.035], '#6b4a7c', 0.5, 4)
    for (const [x, z, high] of [[0.16, 0.2, 0.19], [0.2, 0.28, 0.15]] as const) pen.turned('glassroof', [side * x, TOP, z * side], [side * x, 1, z * side], [[0.03, 0], [0.006, 0.008], [0.005, high * 0.45], [0.034, high * 0.62], [0.03, high]], '#dfe8ea', 10)
  }
  pen.turned('gloss', [0.02, TOP, -0.05], [0.02, 1, -0.05], [[0.04, 0], [0.05, 0.05], [0.03, 0.11], [0.036, 0.14]], '#e4e2dc', 12)
  for (let i = 0; i < (fine ? 11 : 6); i++) {
    const t = i * 2.4
    const r = 0.018 + 0.006 * i
    const at: Point = [0.02 + Math.sin(t) * r, TOP + 0.24 - i * 0.006, -0.05 + Math.cos(t) * r]
    pen.bar('skin', [0.02, TOP + 0.12, -0.05], at, 0.003, '#55723a', 3)
    pen.soft('skin', [at[0] - 0.024, at[1] - 0.016, at[2] - 0.024], [at[0] + 0.024, at[1] + 0.022, at[2] + 0.024], ['#e8dfe6', '#a877b4', '#f0ead8'][i % 3], 0.9, 4)
  }
  pen.turned('glassroof', [-0.1, TOP, 0.2], [-0.1, 1, 0.2], [[0.045, 0], [0.05, 0.02], [0.05, 0.13], [0.022, 0.19], [0.026, 0.24]], '#cfe0dc', 12)
  pen.soft('canvas', [0.06, TOP, -0.34], [0.24, TOP + 0.05, -0.2], '#a8763e', 0.5, 5)
}

/** A globe in a brass ring on three legs: lunch is wherever you say it is. */
function globe(pen: Pencil, fine: boolean) {
  const [y, r] = [0.82, 0.27]
  pen.soft('globe', [-r, y - r, -r], [r, y + r, r], '#4b7f93', 1, fine ? 16 : 9)
  const ring = (tilt: number, big: number) => Array.from({ length: 25 }, (_, i): Point => {
    const t = i / 24 * Math.PI * 2
    return [Math.sin(t) * big, y + Math.cos(t) * big * Math.sin(tilt), Math.cos(t) * big * Math.cos(tilt)]
  })
  for (const [tilt, big] of [[0, r + 0.05], [1.15, r + 0.03]] as const) pen.tube('gilt', ring(tilt, big), Array(25).fill(0.012), BRASS, 5, 1)
  for (let i = 0; i < 3; i++) {
    const t = i / 3 * Math.PI * 2 + 0.4
    pen.tube('gloss', [[Math.sin(t) * (r + 0.05), y, Math.cos(t) * (r + 0.05)], [Math.sin(t) * 0.24, 0.42, Math.cos(t) * 0.24], [Math.sin(t) * 0.32, 0, Math.cos(t) * 0.32]], [0.02, 0.024, 0.016], DARK, 6, 4)
  }
  pen.turned('gloss', [0, 0.34, 0], [0, 1, 0], [[0, 0], [0.24, 0], [0.24, 0.02], [0, 0.02]], DARK, 14)
}

export function lunch(work: Work) {
  const { k, whole, random, detail } = work
  const pen = standing(k, LUNCH.at, 0, LUNCH.turn)
  k.group = 'own lunch'
  const [W, D, H] = [LUNCH.wide, LUNCH.deep, 0.16]
  const boards = whole ? 20 : 1
  /** Where nothing casts a shadow the sun lies on everything, and these would burn out. */
  const held = (tone: string) => (detail.shadows ? tone : `#${new Color(tone).multiplyScalar(0.5).getHexString()}`)
  for (let i = 0; i < boards; i++) { // the deck, board by board
    const [a, b] = [-D + i * 2 * D / boards, -D + (i + 1) * 2 * D / boards - (whole ? 0.012 : 0)]
    const tone = held(['#6b4d34', '#735339', '#654830', '#6f503a'][(i * 7) % 4])
    pen.quad('boards', [-W, H, b], [W, H, b], [W, H, a], [-W, H, a], tone, [[-W, i * 0.19 + 0.17], [W, i * 0.19 + 0.17], [W, i * 0.19 + 0.02], [-W, i * 0.19 + 0.02]])
  }
  pen.box('boards', [-W, 0, -D], [W, H - 0.012, D], '#6e4f36')
  const on = (x: number, z: number, turn = 0) => pen.within(x, H, z, turn)
  on(0, 0).turned('canvas', [-0.3, 0.004, 0.1], [-0.3, 1, 0.1], [[1.75, 0], [1.75, 0.006], [0, 0.007]], '#cabfa9', whole ? 48 : 30) // a round rug
  on(0, 0).turned('canvas', [-0.3, 0.0115, 0.1], [-0.3, 1, 0.1], [[1.6, 0], [1.52, 0.0005]], '#6b4a7c', whole ? 48 : 30)
  armchair(on(-1.3, 0.05, 1.15), whole)
  armchair(on(0.7, 0.05, -1.15), whole)
  table(on(-0.3, 0.15), whole)
  globe(on(2.35, 0.35, 0.5), whole)
  // a reading lamp that bends over the left chair
  const lamp = on(-2.2, -0.9)
  lamp.turned('gloss', [0, 0, 0], [0, 1, 0], [[0, 0], [0.16, 0], [0.16, 0.025], [0, 0.03]], DARK, 16)
  lamp.tube('gilt', [[0, 0.02, 0], [0, 1.1, 0], [0.12, 1.62, 0.1], [0.5, 1.72, 0.42]], [0.014, 0.014, 0.012, 0.012], BRASS, 6, 5)
  lamp.turned('canvas', [0.5, 1.46, 0.42], [0.5, 2, 0.42], [[0.19, 0], [0.11, 0.24]], '#ece2cc', 18)
  lamp.turned('glow', [0.5, 1.475, 0.42], [0.5, 2, 0.42], [[0, 0], [0.175, 0]], '#ffe6b4', 18)
  // a long planter behind, of dark boards, with box, lavender and white flowers
  pen.box('boards', [-3, H, -1.9], [1.9, H + 0.48, -1.42], DARK, 'bt')
  pen.quad('lead', [-2.98, H + 0.44, -1.44], [1.88, H + 0.44, -1.44], [1.88, H + 0.44, -1.88], [-2.98, H + 0.44, -1.88], '#33281f')
  // lavender and white heads over green blades: the kit's own flowers melt away this near to a camera
  const { to } = work
  const [c, n] = [Math.cos(LUNCH.turn), Math.sin(LUNCH.turn)]
  const spots = Array.from({ length: whole ? 130 : detail.shadows ? 60 : 44 }, () => {
    const [x, z] = [-2.9 + random() * 4.7, -1.83 + random() * 0.34]
    return { u: LUNCH.at[0] + x * c + z * n, v: LUNCH.at[1] - x * n + z * c, size: 0.8 + random() * 0.5 }
  })
  const tones = ['#4f7040', '#5f8049', '#41603a'].map((tone) => new Color(held(tone)))
  const heads = ['#8a68b0', '#7556a0', '#e2dccb', '#9a7cc0'].map((tone) => new Color(held(tone)))
  const leaves = to.shape('tuft of lavender', () => tuft(11))
  to.crowd(leaves, spots.map(({ u, v, size }, i) => ({ at: [u, H + 0.42, v], turn: i * 2.4, size: size * 0.3, colour: tones[i % 3] })), { name: 'own planter green', frame: 'building', finish: 'blade', receives: true })
  const head = to.shape('head of lavender', () => fromGeometry(new OctahedronGeometry(1).scale(0.022, 0.06, 0.022), ['position', 'normal']))
  to.crowd(head, spots.flatMap(({ u, v, size }, i) => (detail.shadows ? [0, 1, 2] : [0, 1]).map((k) => {
    const t = i * 2.4 + k * 2.1
    return { at: [u + Math.sin(t) * 0.07, H + 0.42 + size * (0.27 + 0.05 * k), v + Math.cos(t) * 0.07] as const, size, colour: heads[(i + (k >> 1)) % 4] }
  })), { name: 'own planter heads', frame: 'building', finish: 'blade', receives: true })
}

