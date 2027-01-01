import type { Point } from '../../kit/building/Faces'
import type { Fine } from './carving'
import { mix, noise } from '../../kit/noise'
import { type Sheets, type Tone, tone } from './sheets'

// What the people who live from it set out on the sand every morning: a table under the awning, rugs, and the gear of the camels.

const REDS = ['#8e2f2b', '#a3392f', '#d9c7a4', '#2d3654', '#c07a3a', '#8e2f2b', '#4a2a2a', '#d9c7a4']

/** A rug along u, striped across, with fringes and a border, on sand whose height `floor` tells. */
export function rug(sheets: Sheets, [u, v]: readonly [number, number], long: number, deep: number, turn: number, floor: (u: number, v: number) => number, seed: number, fine: Fine) {
  const [s, c] = [Math.sin(turn), Math.cos(turn)]
  const [rows, columns] = fine > 1 ? [9, 25] : [3, 11]
  sheets.net('soft', rows, columns, (i, j) => {
    const [a, b] = [(j / (columns - 1) - 0.5) * long, (0.5 - i / (rows - 1)) * deep]
    const [x, z] = [u + a * c + b * s, v - a * s + b * c]
    return [x, floor(x, z) + 0.035 + noise(x * 1.6, 3, z * 1.6) * 0.05, z]
  }, (i, j) => {
    const end = j === 0 || j === columns - 1
    if (end) return tone('#d8c8a8')
    if (i === 0 || i === rows - 1) return tone('#3a2020')
    const diamond = (Math.abs(i - (rows - 1) / 2) + Math.abs((j % 8) - 4)) % 4 < 1.5
    return tone(REDS[(Math.floor(j / 2) + seed + (diamond ? 2 : 0)) % REDS.length], 0.86 + noise(i * 1.3, j * 1.3, seed) * 0.25)
  })
}

const cushion = (sheets: Sheets, at: Point, colour: string, size = 1, turn = 0) => sheets.lump('soft', at, [0.3 * size, 0.1 * size, 0.24 * size], tone(colour), 8, turn)

/** The table, looking along v away from the cliff: a cloth to the ground, coloured sand in bottles, headcloths in piles, and strings of beads. */
export function table(sheets: Sheets, fine: Fine) {
  const [half, deep, high] = [1.25, 0.42, 0.74]
  const hem = (_: number, j: number): Tone => tone(j % 4 < 1 ? '#d2b98c' : '#7c2c2b', 0.8 + 0.2 * (j % 2))
  const columns = fine > 1 ? 21 : 9
  const along = (j: number) => mix(-half, half, j / (columns - 1))
  sheets.net('soft', 2, columns, (i, j) => [along(j), i ? high : 0.06, -deep - (i ? 0 : 0.05 + (j % 2) * 0.05)], hem)
  sheets.net('soft', 2, columns, (i, j) => [along(columns - 1 - j), i ? high : 0.06, deep], hem)
  for (const side of [-1, 1]) sheets.net('soft', 2, 2, (i, j) => [side * half, i ? high : 0.06, (j ? 1 : -1) * deep], tone('#6b2625'))
  sheets.net('soft', 2, 2, (i, j) => [j ? half : -half, high, i ? deep : -deep], tone('#93403a'))
  const bottles = fine > 1 ? 11 : 5
  const sands = ['#c98a3c', '#a8402f', '#e6cfa2', '#7d5a78', '#d99a5b']
  for (let i = 0; i < bottles; i++) for (const row of fine > 1 ? [0, 1] : [0]) {
    const [x, z, tall] = [mix(-1.12, 0.15, i / (bottles - 1)), -0.3 + row * 0.17, 0.13 + noise(i, row, 4) * 0.12]
    sheets.turned('soft', x, z, [[0.045, high], [0.052, high + tall * 0.3], [0.05, high + tall * 0.68], [0.018, high + tall * 0.86], [0.02, high + tall]], (k) => tone(sands[(k + i + row * 2) % 5]), fine > 1 ? 7 : 5)
  }
  for (const [x, n] of [[0.42, 4], [0.74, 6], [1.04, 3]]) for (let i = 0; i < n; i++) {
    const [w, y] = [0.13 - (i % 2) * 0.01, high + i * 0.045]
    sheets.net('soft', 2, 4, (k, j) => [x + (j === 1 || j === 2 ? w : -w), y + k * 0.045, (j < 2 ? -0.05 : -0.34)], tone(['#b03a34', '#e5d9c6', '#2f2b2c', '#57714f', '#c8a25a', '#37507a'][(i + n) % 6]), { loop: true })
    if (i === n - 1) sheets.net('soft', 2, 2, (k, j) => [x + (j ? w : -w), y + 0.045, k ? -0.34 : -0.05], tone('#c9584c'))
  }
}

/** Scarves and beads that hang in a row from a line between two points, and stir nowhere. */
export function hung(sheets: Sheets, from: Point, to: Point, fine: Fine) {
  const at = (t: number): Point => [mix(from[0], to[0], t), mix(from[1], to[1], t) - Math.sin(t * Math.PI) * 0.08, mix(from[2], to[2], t)]
  sheets.limb('soft', [at(0), at(0.5), at(1)], [0.008], tone('#a98f70'), 3)
  const count = fine > 1 ? 11 : 6
  const colours = ['#b23b34', '#d8b26a', '#35507c', '#e4d8c3', '#6d3f63', '#c9743c', '#3f6a62']
  for (let i = 0; i < count; i++) {
    const [u, y, v] = at((i + 0.7) / (count + 0.4))
    const [wide, long] = [0.13 + noise(i, 2, 6) * 0.06, 0.55 + noise(i, 1, 6) * 0.5]
    sheets.net('soft', 4, 4, (k, j) => [u + (j / 3 - 0.5) * wide * 2 * (1 - k * 0.1), y - long * (1 - k / 3), v + (j % 2) * 0.05 * (1 - k / 4)], (k, j) => tone(k === 0 ? '#e4d8c3' : colours[i % colours.length], j % 2 ? 1 : 0.74))
  }
}

/** A heap of what a camel wears: a saddle on its side, folded cloths, a bag with tassels, a coil of rope, and a can of water. */
export function gear(sheets: Sheets, fine: Fine) {
  const sides = fine > 1 ? 9 : 6
  for (let i = 0; i < 4; i++) sheets.lump('soft', [0.05 * (i % 2), 0.09 + i * 0.13, 0], [0.48 - i * 0.03, 0.085, 0.34], tone(['#8f2a28', '#d9c7a4', '#2b3558', '#b8412f'][i]), sides, i * 0.12)
  for (const x of [-0.22, 0.24]) { // the two arches of the saddle, and the bars between them
    sheets.limb('soft', [[x, 0.55, -0.28], [x, 0.78, -0.16], [x, 0.98, 0], [x, 0.78, 0.16], [x, 0.55, 0.28]], [0.032], tone('#6a4a33'), 6)
    sheets.limb('soft', [[x, 0.95, 0], [x, 1.16, 0]], [0.035, 0.045], tone('#6a4a33'), 6)
  }
  for (const z of [-0.23, 0.23]) sheets.limb('soft', [[-0.34, 0.64, z], [0.36, 0.64, z]], [0.028], tone('#7b583d'), 5)
  sheets.limb('soft', [[0.86, 0.02, 0.2], [0.88, 0.2, 0.2], [0.86, 0.4, 0.2], [0.85, 0.5, 0.2]], [[0.24, 0.2], [0.27, 0.22], [0.2, 0.17], [0.07, 0.07]], (_, j) => tone(j % 3 ? '#b99a6d' : '#8f2a28', 0.95), sides)
  sheets.limb('soft', Array.from({ length: 15 }, (_, i): Point => [-0.86 + Math.cos(i * 0.9) * (0.2 - i * 0.004), 0.03 + i * 0.008, 0.26 + Math.sin(i * 0.9) * (0.2 - i * 0.004)]), [0.022], tone('#c4a57a'), 5)
  sheets.turned('soft', -0.72, -0.34, [[0.13, 0], [0.14, 0.04], [0.14, 0.3], [0.05, 0.37], [0.05, 0.42], [0.01, 0.42]], tone('#4f7a86'), sides)
  cushion(sheets, [0.9, 0.1, -0.4], '#a3392f', 1, 0.3)
  cushion(sheets, [1.3, 0.1, -0.15], '#c9a25c', 0.9, -0.4)
}
