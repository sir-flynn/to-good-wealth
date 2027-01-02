import { Matrix4, Vector3 } from 'three'
import type { Point } from '../../kit/building/Faces'
import type { Fine } from './carving'
import { mix, noise, smooth } from '../../kit/noise'
import { dog, type Visitor, visitor } from './people'
import { sandAt } from './plaza'
import { between, type Sheets, type Tone, tone } from './sheets'
import { gear, hung, rug, table } from './stall'

const [HIDE, DARK_HIDE] = ['#bb946c', '#7c5c42']
const STRIPES = ['#8f2a28', '#8f2a28', '#e0d0ae', '#2b3558', '#8f2a28', '#c8783a', '#2b3558', '#e0d0ae']

/** Puts what is drawn next at a spot of the plaza, turned so many radians from facing u. */
const stand = (sheets: Sheets, u: number, v: number, turn: number, size = 1) => {
  sheets.placed = new Matrix4().makeRotationY(turn).scale(new Vector3(size, size, size)).setPosition(u, sandAt(u, v), v)
}

/** A camel with its saddle, lying down or standing. It looks along its own u. */
function camel(sheets: Sheets, lies: boolean, fine: Fine) {
  const sides = [7, 8, 14, 16][fine]
  const up = lies ? -0.3 : 0.98
  const hide = (_: number, __: number, [x, y, z]: Point): Tone => between(tone(HIDE, 0.86 + 0.2 * noise(x * 4, y * 4, z * 4)), tone(DARK_HIDE), smooth(0.5, 0.05, y - up) * 0.4)
  const wool = (_: number, __: number, [x, y, z]: Point): Tone => tone('#94704e', 0.8 + 0.35 * noise(x * 9, y * 9, z * 9))
  const limb = (line: Point[], radii: (number | readonly [number, number])[], paint: Parameters<Sheets['limb']>[3] = hide, n = sides) => sheets.limb('soft', line, radii, paint, n)
  // the barrel of it, from the tail to the chest
  limb([[-1.06, 0.74 + up, 0], [-0.92, 0.78 + up, 0], [-0.6, 0.82 + up, 0], [-0.15, 0.84 + up, 0], [0.3, 0.82 + up, 0], [0.66, 0.8 + up, 0], [0.9, 0.84 + up, 0], [1.02, 0.9 + up, 0]], [[0.12, 0.2], [0.27, 0.34], [0.39, 0.42], [0.45, 0.46], [0.43, 0.46], [0.35, 0.42], [0.25, 0.32], [0.14, 0.2]])
  limb([[-0.5, 1.12 + up, 0], [-0.34, 1.3 + up, 0], [-0.1, 1.42 + up, 0], [0.12, 1.3 + up, 0], [0.3, 1.12 + up, 0]], [[0.12, 0.12], [0.2, 0.2], [0.2, 0.22], [0.2, 0.2], [0.12, 0.12]], wool)
  // the neck hangs and climbs again, and the head is carried level
  limb([[0.8, 0.92 + up, 0], [1.08, 0.84 + up, 0], [1.34, 0.96 + up, 0], [1.5, 1.24 + up, 0], [1.56, 1.56 + up, 0], [1.6, 1.84 + up, 0], [1.68, 1.98 + up, 0]], [[0.2, 0.28], [0.17, 0.23], [0.14, 0.19], [0.115, 0.15], [0.1, 0.125], [0.1, 0.115], [0.09, 0.09]])
  limb([[1.54, 1.97 + up, 0], [1.66, 2.02 + up, 0], [1.82, 1.99 + up, 0], [2, 1.91 + up, 0], [2.12, 1.86 + up, 0]], [[0.08, 0.08], [0.108, 0.115], [0.088, 0.092], [0.068, 0.07], [0.055, 0.05]])
  sheets.lump('soft', [2.06, 1.82 + up, 0], [0.085, 0.04, 0.045], tone(DARK_HIDE, 1.2), 6)
  for (const side of [-1, 1]) {
    sheets.lump('soft', [1.56, 2.11 + up, side * 0.085], [0.035, 0.065, 0.022], hide, 5)
    sheets.lump('soft', [1.76, 2.05 + up, side * 0.078], [0.03, 0.02, 0.014], tone('#1d1410'), 5)
    if (lies) { // the legs are folded under it: the knees before, the hocks behind
      limb([[0.56, 0.44, side * 0.26], [0.86, 0.26, side * 0.34], [1.02, 0.12, side * 0.36], [0.76, 0.08, side * 0.38], [0.4, 0.07, side * 0.38]], [0.15, 0.12, 0.1, 0.07, 0.08], hide, Math.min(8, sides))
      limb([[-0.66, 0.42, side * 0.28], [-0.36, 0.32, side * 0.42], [-0.12, 0.16, side * 0.46], [-0.46, 0.08, side * 0.47], [-0.92, 0.07, side * 0.44]], [0.26, 0.21, 0.13, 0.075, 0.08], hide, Math.min(8, sides))
    } else {
      const step = side * 0.1
      limb([[0.66, 1.55, side * 0.24], [0.7 + step, 1.1, side * 0.24], [0.72 + step, 0.74, side * 0.23], [0.72 + step * 1.4, 0.36, side * 0.22], [0.74 + step * 1.6, 0.06, side * 0.22]], [0.19, 0.11, 0.088, 0.055, 0.06], hide, Math.min(8, sides))
      limb([[-0.72, 1.6, side * 0.25], [-0.74 - step, 1.16, side * 0.26], [-0.92 - step, 0.8, side * 0.23], [-0.84 - step * 1.4, 0.38, side * 0.22], [-0.8 - step * 1.6, 0.06, side * 0.22]], [0.24, 0.17, 0.082, 0.055, 0.06], hide, Math.min(8, sides))
      for (const [x, by] of [[0.78 + step * 1.6, 1], [-0.76 - step * 1.6, 1]]) sheets.lump('soft', [x * by, 0.04, side * 0.22], [0.13, 0.05, 0.1], tone(DARK_HIDE), 6)
    }
  }
  limb([[-1.06, 0.86 + up, 0], [-1.16, 0.68 + up, 0.02], [-1.17, 0.42 + up, 0.03], [-1.16, 0.28 + up, 0.03]], [0.045, 0.03, 0.022, 0.04], tone(DARK_HIDE), 5)
  // a striped cloth over the hump and down both sides, a pad, and the two horns of the saddle
  const across = fine > 1 ? 17 : 9
  const over = (x: number, t: number, by: number): Point => {
    const a = (t - 0.5) * 3.5
    const hump = Math.exp(-(((x + 0.1) / 0.42) ** 2)) * Math.max(0, Math.cos(a)) ** 3 * 0.24
    const fall = Math.max(0, Math.abs(a) - 1.35) * 0.26
    return [x, 0.86 + up + Math.cos(a) * (0.5 * by + hump) - fall, Math.sin(Math.max(-1.45, Math.min(1.45, a))) * 0.5 * by]
  }
  sheets.net('soft', across, 9, (i, j) => over(-0.72 + j * 0.155, i / (across - 1), 1), (i, j) => tone(STRIPES[i % STRIPES.length], j === 0 || j === 8 ? 0.7 : 1))
  sheets.net('soft', across, 5, (i, j) => over(-0.46 + j * 0.2, 0.2 + 0.6 * i / (across - 1), 1.1), (i) => tone(i % 4 < 2 ? '#2b3558' : '#b8412f'))
  for (const x of [-0.48, 0.3]) limb([[x, 1.28 + up, 0], [x, 1.6 + up, 0], [x, 1.66 + up, 0]], [0.05, 0.035, 0.05], tone('#6a4a33'), 6)
  if (fine > 1) for (const side of [-1, 1]) for (let i = 0; i < 8; i++) { // tassels along its hem
    const [x, y, z] = over(-0.7 + i * 0.172, side > 0 ? 1 : 0, 1)
    limb([[x, y, z], [x, y - 0.08, z + side * 0.01], [x, y - 0.16, z + side * 0.01]], [0.01, 0.025, 0.018], tone(i % 2 ? '#c8783a' : '#8f2a28'), 4)
  }
  // the halter
  limb([[1.86, 2.07 + up, 0], [1.86, 1.99 + up, 0.095], [1.85, 1.9 + up, 0], [1.86, 1.99 + up, -0.095], [1.86, 2.07 + up, 0]], [0.012, 0.012, 0.012, 0.012, 0.012], tone('#b8412f'), 4)
}

/** The guide: a long pale robe, a dark jacket, and a red check headcloth with its black cord. */
function guide(sheets: Sheets, fine: Fine) {
  const sides = fine > 1 ? 14 : 8
  const limb = (line: Point[], radii: (number | readonly [number, number])[], paint: Parameters<Sheets['limb']>[3], n = sides) => sheets.limb('soft', line, radii, paint, n)
  const robe = (i: number, j: number): Tone => tone('#e2d8c4', 0.84 + 0.16 * Math.sin(j * 2.4 + i * 0.3))
  limb([[0, 0.06, 0], [0, 0.4, 0], [0, 0.9, 0], [0, 1.2, 0], [0, 1.42, 0], [0, 1.5, 0]], [[0.25, 0.22], [0.215, 0.18], [0.185, 0.15], [0.19, 0.14], [0.2, 0.12], [0.08, 0.07]], robe)
  limb([[0, 0.86, 0], [0, 1.2, 0], [0, 1.42, 0], [0, 1.51, 0]], [[0.215, 0.18], [0.212, 0.165], [0.216, 0.14], [0.09, 0.08]], tone('#3b3430'))
  for (const side of [-1, 1]) {
    limb([[0, 1.42, side * 0.2], [0.04, 1.16, side * 0.27], [side > 0 ? 0.24 : 0.1, side > 0 ? 1.1 : 0.92, side * 0.24]], [0.07, 0.06, 0.045], tone('#3b3430'), 7)
    sheets.lump('soft', [side > 0 ? 0.28 : 0.11, side > 0 ? 1.1 : 0.87, side * 0.24], [0.05, 0.045, 0.04], tone('#8f6244'), 6)
    sheets.lump('soft', [0.05, 0.04, side * 0.09], [0.13, 0.05, 0.05], tone('#4a3528'), 6)
  }
  sheets.lump('soft', [0.02, 1.64, 0], [0.095, 0.125, 0.085], tone('#96684a'), 10)
  const check = (i: number, j: number): Tone => tone((i + j) % 2 ? '#a8302c' : '#efe6d8')
  sheets.net('soft', 6, sides, (i, j) => {
    const t = (j / (sides - 1) - 0.5) * 4.6 + Math.PI // open over the face
    const r = [0.2, 0.17, 0.13, 0.125, 0.09, 0][i]
    return [-Math.cos(t + Math.PI) * r * 1.05 - 0.015, [1.36, 1.46, 1.6, 1.7, 1.79, 1.81][i], Math.sin(t) * r]
  }, check)
  limb(Array.from({ length: 9 }, (_, i): Point => [Math.cos(i / 8 * 6.283) * 0.125, 1.725, Math.sin(i / 8 * 6.283) * 0.118]), [0.014], tone('#191615'), 5)
}

/** One regrettable bicycle, its front tyre flat and a bag on its carrier. It looks along its own u and leans away from v. */
function bicycle(sheets: Sheets, fine: Fine) {
  const paint = tone('#2f6f6d')
  const [STEEL, RUBBER] = [tone('#b9b4ad'), tone('#2a2523')]
  const tube = (line: Point[], r: number, colour: Tone = paint, n = 6) => sheets.limb('soft', line, [r], colour, n)
  const steps = fine > 1 ? 26 : 14
  for (const [x, flat] of [[-0.52, 0], [0.54, 0.055]]) {
    const wheel = (r: number, y = 0): Point[] => Array.from({ length: steps + 1 }, (_, i) => {
      const a = i / steps * Math.PI * 2
      const h = 0.34 - flat + Math.sin(a) * r
      return [x + Math.cos(a) * r * (flat && h < 0.1 ? 1.16 : 1), Math.max(0.022, h) + y, 0]
    })
    tube(wheel(0.325), 0.021, RUBBER)
    tube(wheel(0.298), 0.011, STEEL, 4)
    tube([[x, 0.34 - flat, -0.06], [x, 0.34 - flat, 0.06]], 0.026, STEEL)
    for (let i = 0; i < (fine > 1 ? 18 : 8); i++) {
      const a = i / (fine > 1 ? 18 : 8) * Math.PI * 2
      tube([[x, 0.34 - flat, i % 2 ? 0.03 : -0.03], [x + Math.cos(a) * 0.295, 0.34 - flat + Math.sin(a) * 0.295, 0]], 0.0028, STEEL, 3)
    }
    tube(Array.from({ length: 8 }, (_, i): Point => [x + Math.cos(0.3 + i * 0.33) * 0.365, 0.34 - flat + Math.sin(0.3 + i * 0.33) * 0.365, 0]), 0.018, paint) // its mudguard
  }
  const [crank, seat, head, fork, back]: Point[] = [[-0.06, 0.29, 0], [-0.2, 0.8, 0], [0.36, 0.82, 0], [0.54, 0.285, 0], [-0.52, 0.34, 0]]
  for (const [a, b, r] of [[crank, seat, 0.017], [seat, head, 0.016], [crank, [0.38, 0.72, 0], 0.019], [crank, back, 0.011], [seat, back, 0.01], [[0.33, 0.94, 0], head, 0.018], [head, fork, 0.015]] as [Point, Point, number][]) tube([a, b], r)
  tube([seat, [-0.225, 0.92, 0]], 0.013, STEEL)
  sheets.limb('soft', [[-0.36, 0.95, 0], [-0.24, 0.955, 0], [-0.08, 0.945, 0]], [[0.09, 0.03], [0.07, 0.028], [0.022, 0.018]], tone('#5a3826'), 8)
  tube([[0.24, 0.98, 0.29], [0.35, 1.0, 0.24], [0.36, 0.98, 0.08], [0.33, 0.95, 0], [0.36, 0.98, -0.08], [0.35, 1.0, -0.24], [0.24, 0.98, -0.29]], 0.011, STEEL)
  for (const side of [-1, 1]) tube([[0.3, 0.995, side * 0.27], [0.2, 0.972, side * 0.3]], 0.017, tone('#5a3826'))
  tube([[-0.06, 0.2, 0.07], [-0.06, 0.38, 0.07]], 0.01, STEEL)
  for (const [y, z] of [[0.2, 0.11], [0.38, -0.11]]) sheets.lump('soft', [-0.06, y, z], [0.05, 0.012, 0.045], RUBBER, 6)
  tube(Array.from({ length: 11 }, (_, i): Point => [-0.06 + Math.cos(i * 0.628) * 0.09, 0.29 + Math.sin(i * 0.628) * 0.09, 0.045]), 0.008, STEEL, 4)
  tube([[-0.2, 0.7, 0], [-0.84, 0.72, 0]], 0.01, STEEL)
  sheets.boulder('soft', [-0.6, 0.86, 0], [0.22, 0.14, 0.17], 3, (_, j) => tone('#8a6a44', j % 3 ? 1 : 0.85), 10)
  tube([[-0.6, 1.02, -0.02], [-0.44, 0.98, 0.12], [-0.42, 0.74, 0.15]], 0.01, tone('#4b3423'))
}

/** A travelling case, open, with a stamp on its lid for each of the seven. No words, only shapes. */
function luggage(sheets: Sheets) {
  const flat = (at: (x: number, y: number) => Point, x0: number, y0: number, x1: number, y1: number, colour: string) => sheets.net('soft', 2, 2, (i, j) => at(j ? x1 : x0, i ? y1 : y0), tone(colour))
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, colour: string) => {
    sheets.net('soft', 2, 4, (i, j) => [j === 1 || j === 2 ? x1 : x0, i ? y1 : y0, j < 2 ? z1 : z0], tone(colour), { loop: true })
    flat((x, y) => [x, y1, y], x0, z1, x1, z0, colour)
  }
  box(-0.38, 0, -0.25, 0.38, 0.2, 0.25, '#7b4a2f')
  box(-0.34, 0.2, -0.21, 0.34, 0.215, 0.21, '#d8c3a2')
  for (const x of [-0.24, 0.24]) box(x - 0.022, 0.0, -0.256, x + 0.022, 0.205, 0.256, '#4a2c1e')
  const lid = (x: number, y: number, out = 0): Point => [x, 0.2 + y * 0.96 - out * 0.28, -0.25 - y * 0.28 + out * 0.96]
  flat((x, y) => lid(x, y), -0.38, 0, 0.38, 0.5, '#8a5536')
  const stamps: [string, string, [number, number, number, number][]][] = [
    ['#e9c1ab', '#a8513f', [[0.1, 0.1, 0.9, 0.25], [0.2, 0.25, 0.32, 0.7], [0.68, 0.25, 0.8, 0.7], [0.1, 0.7, 0.9, 0.85]]], ['#bfd6e4', '#4c5d52', [[0.44, 0.15, 0.56, 0.9], [0.15, 0.58, 0.85, 0.7]]], ['#cfe0c0', '#566b45', [[0.1, 0.1, 0.9, 0.3], [0.25, 0.3, 0.7, 0.55], [0.4, 0.55, 0.58, 0.9]]],
    ['#ecd9a8', '#9a6a3a', [[0.08, 0.15, 0.92, 0.5], [0.08, 0.5, 0.6, 0.75]]], ['#d9cde6', '#6f5a7d', [[0.05, 0.2, 0.95, 0.38], [0.15, 0.38, 0.3, 0.62], [0.65, 0.38, 0.8, 0.7]]], ['#f0c98d', '#7d6a42', [[0.1, 0.1, 0.9, 0.28], [0.22, 0.28, 0.78, 0.46], [0.34, 0.46, 0.66, 0.64], [0.42, 0.64, 0.58, 0.84]]], ['#b9cfe8', '#f4f1ea', [[0.25, 0.1, 0.75, 0.5], [0.36, 0.5, 0.64, 0.72], [0.08, 0.1, 0.13, 0.8], [0.87, 0.1, 0.92, 0.8]]],
  ]
  stamps.forEach(([ground, ink, marks], n) => {
    const [x, y, w, h] = [-0.34 + (n % 4) * 0.172 + (n > 3 ? 0.08 : 0), n > 3 ? 0.05 : 0.27, 0.15, 0.185]
    const at = (out: number) => (a: number, b: number) => lid(a, b, out)
    flat(at(0.006), x, y, x + w, y + h, '#f3eee2')
    flat(at(0.009), x + 0.014, y + 0.014, x + w - 0.014, y + h - 0.014, ground)
    for (const [a, b, c, d] of marks) flat(at(0.012), mix(x + 0.014, x + w - 0.014, a), mix(y + 0.014, y + h - 0.014, b), mix(x + 0.014, x + w - 0.014, c), mix(y + 0.014, y + h - 0.014, d), ink)
  })
}

const SELLER: Visitor = { pose: 'stand', skin: '#94664a', hair: '#1d1815', top: '#5b4a3c', legs: '#b9aa90', hat: ['cloth', '#a8302c'] }
/** The visitors, those first who count most in the picture: where they are, which way they look, and what they wear. */
const CROWD: readonly (readonly [u: number, v: number, turn: number, who: Visitor])[] = [
  [-1.5, 8.6, -1.3, { pose: 'hips', skin: '#c48d6c', hair: '#5a3b26', long: true, top: '#a9b0a0', legs: '#7d6a58', skirt: true, hat: ['brim', '#d3bd92'] }],
  [1.3, 13.1, 2.1, { pose: 'photo', skin: '#b07a58', hair: '#2b211b', top: '#6f7a62', legs: '#a08c6c', pack: '#8c5a35' }],
  [1, 27.6, 1.5, { pose: 'walk', skin: '#c9977a', hair: '#8a6844', top: '#8f5146', legs: '#5d6168', hat: ['brim', '#c2a878'], pack: '#4f5b4c' }],
  [5.6, 15.4, 1.35, { pose: 'point', skin: '#8a5a3f', hair: '#17120f', top: '#c8b897', legs: '#5e5142', hat: ['cap', '#7c4a3a'] }],
  [-4, 31.6, -0.35, { pose: 'phone', skin: '#c28e6e', hair: '#3a2a20', long: true, top: '#56707a', legs: '#8f8270', scarf: '#c08a3e' }],
  [6.5, 15.9, 1.6, { pose: 'stand', skin: '#d0a083', hair: '#a5804f', long: true, top: '#b9826a', legs: '#6b6f78', scarf: '#dccfb4' }],
  [25.2, 18.6, 0.3, { pose: 'photo', skin: '#b98463', hair: '#33261e', long: true, top: '#74808a', legs: '#a8977a', scarf: '#a0443a', hat: ['brim', '#cdb88f'] }],
  [26.9, 21.4, 2.3, { pose: 'hips', skin: '#c99a7c', hair: '#6d5138', top: '#a6977a', legs: '#4f4a44', pack: '#6b3f36', hat: ['cap', '#5e6b58'] }],
  [2.3, 28.8, 1.62, { pose: 'walk', skin: '#9a674a', hair: '#17110e', top: '#cdbfa4', legs: '#77684f', scarf: '#8f3a34', pack: '#39434f', hat: ['cap', '#d8c8a6'] }],
  [9.6, 18.4, 1.2, { pose: 'stand', skin: '#c89274', hair: '#8f8a84', top: '#7c8a8c', legs: '#a3947c', hat: ['brim', '#e0d2b0'] }],
  [10.6, 19.6, 1.9, { pose: 'photo', skin: '#a8714f', hair: '#1c1613', top: '#9a6a48', legs: '#56524c', pack: '#7a6f4c' }],
  [8.7, 19.9, 1.5, { pose: 'hips', skin: '#d2a488', hair: '#b9a68c', long: true, top: '#c5a69a', legs: '#70625a', skirt: true, scarf: '#5b6d6a' }],
  [-19, 22.4, 0.9, { pose: 'phone', skin: '#bf8a6a', hair: '#4a3524', top: '#8b7f68', legs: '#55606a', hat: ['cap', '#9b4a3a'] }],
  [-17.8, 23.3, 1.2, { pose: 'stand', skin: '#94623f', hair: '#1b1512', long: true, top: '#d0c2a6', legs: '#8a5a48', skirt: true, pack: '#a0764a' }],
  [11.9, 42.2, 1.45, { pose: 'sit', skin: '#c79070', hair: '#9a938c', top: '#8a938a', legs: '#9c8a6c', hat: ['brim', '#c9b184'] }],
  [13, 42.2, 1.75, { pose: 'sit', skin: '#d0a082', hair: '#d6cfc4', top: '#a86f5c', legs: '#6d6a66', scarf: '#d9c9a2' }],
  [42.5, 23.4, 3.3, { pose: 'walk', skin: '#a8714f', hair: '#1f1814', top: '#b8a988', legs: '#5a5f66', hat: ['brim', '#bfa577'], pack: '#54684f' }],
  [43.4, 25.2, 3.1, { pose: 'walk', skin: '#c9977a', hair: '#6e4b30', long: true, top: '#a3594a', legs: '#8d8069', scarf: '#d8c69e' }],
  [55, 21.6, 0.3, { pose: 'photo', skin: '#b57f5e', hair: '#2a201a', top: '#7a8794', legs: '#a0917a', pack: '#913f33' }],
]

/** Who is there this morning. */
export function life( sheets: Sheets, fine: Fine) {
  sheets.group = 'camels'
  for (const [u, v, turn, lies] of [[-8.6, 9.6, 0.5, true], ...(fine ? [[-13.4, 12.6, 0.12, true], [16.4, 13.4, 2.75, false]] : [])] as [number, number, number, boolean][]) {
    stand(sheets, u, v, turn)
    camel(sheets, lies, fine)
  }
  sheets.group = 'guide'
  stand(sheets, -5.6, 10.4, -2.5)
  guide(sheets, fine)
  if (fine) {
    stand(sheets, 13.6, 14.6, 0.2)
    guide(sheets, fine)
  }
  sheets.group = 'bicycle'
  sheets.placed = new Matrix4().makeRotationY(0.32).multiply(new Matrix4().makeRotationX(-0.2)).setPosition(-7.3, sandAt(-7.3, 36.4) + 0.01, 36.5)
  bicycle(sheets, fine)
  stand(sheets, -5.5, 37.1, 0.5, 1.15)
  luggage(sheets)
  sheets.group = 'visitors'
  for (const [u, v, turn, who] of CROWD.slice(0, fine > 1 ? 99 : fine ? 9 : 5)) {
    stand(sheets, u, v, turn, 0.96 + noise(u, 1, v) * 0.08)
    visitor(sheets, who, fine)
  }
  // what is sold, and who sells it
  sheets.group = 'stall'
  stand(sheets, 16.9, 39.9, 0.08)
  table(sheets, fine)
  stand(sheets, 18.9, 40.9, 1.75)
  visitor(sheets, { ...SELLER, pose: 'sit' }, fine)
  if (fine) {
    stand(sheets, 27.4, 28.2, 2.5)
    gear(sheets, fine)
    stand(sheets, 33.4, 26.4, 2.3)
    camel(sheets, true, fine)
    stand(sheets, 26.6, 30.6, 2.5)
    visitor(sheets, { ...SELLER, pose: 'sit', top: '#4c5560', legs: '#cfc3ac' }, fine)
    stand(sheets, 22.8, 26, 1.9, 0.85)
    dog(sheets, fine)
  }
  sheets.placed = null
  rug(sheets, [28.3, 31.6], 3, 1.5, 0.35, sandAt, 3, fine)
  rug(sheets, [18.2, 41.2], 2.6, 1.3, 0.1, sandAt, 0, fine)
  rug(sheets, [14.6, 40.1], 1.7, 1, -0.16, sandAt, 5, fine)
  const line = (u: number): Point => [u, sandAt(u, 39.2) + 1.92, 39.35]
  hung(sheets, line(14.5), line(20.7), fine)
}
