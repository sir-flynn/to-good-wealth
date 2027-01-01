import { DataTexture, LinearFilter, LinearMipmapLinearFilter, type Texture } from 'three'

// What hangs, creeps and grows here, worked out dot by dot: light in its colours, and its edge. Four cells by two, in the order of CELL.

const SIDE = 256
export const [ACROSS, UP] = [4, 2]

/** Draws in one cell, from its lower left corner. */
function penOf(dots: Uint8Array, cell: number) {
  const [x0, y0, wide] = [cell % ACROSS * SIDE, Math.floor(cell / ACROSS) * SIDE, ACROSS * SIDE]
  const dot = (x: number, y: number, light: number) => {
    if (x < 1 || y < 0 || x >= SIDE - 1 || y >= SIDE) return
    const at = ((y0 + y) * wide + x0 + x) * 4
    dots[at] = dots[at + 1] = dots[at + 2] = Math.max(20, Math.min(255, light))
    dots[at + 3] = 255
  }
  const fill = (x: number, y: number, reach: number, light: (p: number, q: number) => number | null) => {
    for (let j = Math.floor(y - reach); j <= y + reach; j++) for (let i = Math.floor(x - reach); i <= x + reach; i++) {
      const found = light(i + 0.5 - x, j + 0.5 - y)
      if (found !== null) dot(i, j, found)
    }
  }
  /** A narrow leaf about its middle, darker along its rib. */
  const blade = (x: number, y: number, turn: number, long: number, wideness: number, light: number) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    fill(x, y, long + 1, (i, j) => {
      const [p, q] = [(i * c + j * s) / long, (j * c - i * s) / wideness]
      return p * p + q * q > 1 ? null : light * (0.86 + 0.14 * Math.abs(q))
    })
  }
  /** A thread that wanders and grows thinner. */
  const thread = (x: number, y: number, turn: number, long: number, thick: number, light: number, sway = 0, random = () => 0.5) => {
    let [a, b, way] = [x, y, turn]
    for (let t = 0; t < long; t += 1.5) {
      const r = Math.max(0.75, thick * (1 - t / long))
      fill(a, b, r + 0.5, (i, j) => (i * i + j * j > r * r + 0.3 ? null : light))
      a += Math.cos(way) * 1.5
      b += Math.sin(way) * 1.5
      way += (random() - 0.5) * sway + (turn - way) * 0.1
    }
  }
  /** A maple's leaf: five deep lobes with pale ribs. */
  const maple = (x: number, y: number, turn: number, size: number, light: number) => fill(x, y, size, (i, j) => {
    let a = Math.atan2(j, i) - turn
    a = Math.atan2(Math.sin(a), Math.cos(a))
    const r = Math.hypot(i, j) / size
    let [edge, rib] = [0.4, 9]
    for (const [at, long, wide] of [[0, 1, 0.42], [0.95, 0.94, 0.4], [-0.95, 0.94, 0.4], [1.9, 0.66, 0.4], [-1.9, 0.66, 0.4]]) {
      edge = Math.max(edge, long * Math.exp(-(((a - at) / wide) ** 2)) * (1 + 0.09 * Math.sin((a - at) * 26)))
      rib = Math.min(rib, Math.abs(Math.sin(a - at)) * r + (Math.abs(a - at) > 1 ? 1 : 0))
    }
    return r > edge ? null : light * (rib < 0.022 ? 1.25 : 0.9 + 0.12 * Math.sin(r * 9 + a * 3))
  })
  return { blade, thread, maple }
}

export function leafSheet(): Texture {
  const [wide, tall] = [SIDE * ACROSS, SIDE * UP]
  const dots = new Uint8Array(wide * tall * 4).fill(150)
  for (let i = 3; i < dots.length; i += 4) dots[i] = 0
  let seed = 29
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const pens = Array.from({ length: ACROSS * UP }, (_, cell) => penOf(dots, cell))

  // moss that hangs: threads with wisps along them, the hindmost dark, out of a thick matted edge
  const hang = (pen: typeof pens[number], from: number, to: number, count: number, long: (x: number) => number, mat: number) => {
    for (let n = 0; n < count; n++) {
      const x = from + random() * (to - from)
      const light = 86 + 120 * n / count + random() * 40
      const far = long((x - from) / (to - from)) * (0.45 + 0.55 * random())
      const drift = (random() - 0.5) * 0.25
      pen.thread(x, 255, -1.57 + drift, far, 3.4, light, 0.5, random)
      for (let t = 8; t < far; t += 5 + random() * 3) pen.blade(x + Math.sin(drift) * t + (random() - 0.5) * 6, 255 - t, -1.57 + (random() - 0.5) * 1.5, 5 + random() * 6 * (1 - t / far), 1.7, light * (0.9 + random() * 0.25))
    }
    for (let n = 0, x = 0; n < mat; n++) pen.blade(from + (x = (random() + random()) / 2) * (to - from), 252 - random() ** 2 * 50 * Math.sin(x * 3.14), random() * 6.3, 9, 4, 120 + random() * 90)
  }
  hang(pens[0], 12, 244, 92, (x) => (34 + 222 * Math.sin(x * 3.14) ** 0.9) * (0.8 + 0.25 * Math.sin(x * 11 + 0.6)), 150)
  hang(pens[1], 74, 182, 34, (x) => 250 * Math.sin(0.25 + x * 2.7) ** 0.7, 90)

  // a sword fern's frond, from its foot up
  for (let t = 10; t < 250; t += 7.6) for (const side of [-1, 1]) {
    const long = 54 * Math.min(1, t / 46 + 0.25) * (1 - (t / 256) ** 2.6)
    pens[2].blade(128 + side * long * 0.94, t + 5 + long * 0.16, side > 0 ? 0.2 : Math.PI - 0.2, long, 2.9, 140 + random() * 74)
  }
  pens[2].thread(128, 0, 1.57, 250, 2.6, 110)

  // a spray of maple: leaves of several sizes on their stalks
  for (const [x, y, turn, size] of [[70, 60, 3.6, 54], [190, 70, 5.6, 52], [62, 176, 2.5, 56], [196, 184, 0.7, 54], [128, 128, 1.5, 62], [128, 214, 1.7, 40]]) {
    pens[3].thread(128, 20, Math.atan2(y - 20, x - 128), Math.hypot(x - 128, y - 20), 1.8, 96)
    pens[3].maple(x, y, turn, size, 150 + random() * 66)
  }

  // the bough of a hemlock: flat, its twigs hanging a little
  for (let t = 6; t < 250; t += 9) for (const side of [-1, 1]) {
    const long = (106 * Math.min(1, t / 60 + 0.3) * (1 - t / 262) + 8) * (0.8 + random() * 0.3)
    const turn = side > 0 ? 0.5 : Math.PI - 0.5
    const light = 104 + random() * 84
    for (let s = 2; s < long; s += 3.4) for (const over of [-1, 1]) pens[4].blade(128 + Math.cos(turn) * s, t + Math.sin(turn) * s - s * s * 0.002, turn + over * 1, 6.5 * (1 - 0.4 * s / long), 1.5, light + random() * 44)
  }
  pens[4].thread(128, 0, 1.57, 244, 2.4, 70)

  // wood sorrel from above: three hearts to a leaf
  for (let n = 0; n < 46; n++) {
    const [a, far, turn, light] = [random() * 6.3, Math.sqrt(random()) * 100, random() * 6.3, 96 + n * 2.3 + random() * 30]
    for (let k = 0; k < 3; k++) for (const lobe of [-0.34, 0.34]) {
      const way = turn + k * 2.094 + lobe
      pens[5].blade(128 + Math.cos(a) * far + Math.cos(way) * 10, 128 + Math.sin(a) * far + Math.sin(way) * 10, way, 11, 6.6, light + random() * 18)
    }
  }

  // the nap of moss, from a thick foot up
  for (let n = 0; n < 210; n++) {
    const x = 128 + (random() - 0.5) * 210
    const long = (60 + random() * 120) * (1 - ((x - 128) / 128) ** 2 * 0.72)
    const light = 84 + n * 0.5 + random() * 44
    pens[6].thread(x, 0, 1.57 - (x - 128) / 190 + (random() - 0.5) * 0.5, long, 3.1, light, 0.5, random)
    for (let t = 20; t < long; t += 9) pens[6].blade(x + (x - 128) / 190 * t + (random() - 0.5) * 7, t, random() * 3.1, 5, 1.6, light * 1.1)
  }

  // the leaves of a bush, small and toothless
  for (let n = 0; n < 150; n++) {
    const [a, far] = [random() * 6.3, Math.sqrt(random()) * 108]
    pens[7].blade(128 + Math.cos(a) * far, 128 + Math.sin(a) * far, random() * 6.3, 13 + random() * 7, 6 + random() * 3, 84 + n * 0.7 + random() * 40)
  }

  const sheet = new DataTexture(dots, wide, tall)
  Object.assign(sheet, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true })
  return sheet
}
