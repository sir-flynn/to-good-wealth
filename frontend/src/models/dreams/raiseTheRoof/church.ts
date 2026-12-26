import { Color, Matrix4, Vector3 } from 'three'
import { finish } from '../../sculpt/finish'
import { prism } from '../../sculpt/prism'
import { seeded } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { facing, placer } from '../../kit/placing/placer'
import type { Put } from '../../kit/placing/placer'
import { upright } from '../../kit/shapes/upright'
import type { ProfilePoint } from '../../kit/shapes/upright'
import { ARM, CHURCH_Z, cross, FACES, REACH } from './plan'
import type { Face } from './plan'
import { dressedTuff, lichen, moulding, shade } from './tuff'

const candlelit = finish('#6b4238', 0.9, { glow: 1.1 })
const BASE = 0.24
const TOP = 1.14
const HEIGHT = TOP - BASE
const COURSES = [0.4, 0.71, 0.9]

/** A wall face whose rock turns from red to lichen gold towards the top, as rain has streaked the real one. */
function weatheredWall(s: Sculptor, { x, z, angle, width }: Face, high: boolean, random: () => number): void {
  const at = facing(x, z, angle)
  const normal = new Vector3(Math.sin(angle), 0, Math.cos(angle))
  const [nx, ny] = high ? [Math.round(width / 0.045), 18] : [4, 6]
  const streak = Array.from({ length: nx + 1 }, () => random() ** 2)
  const grid = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_unused, i) => {
    const up = j / ny
    const gold = Math.min(0.85, Math.max(0, up - 0.35) * 1.5 * (0.25 + streak[i]) + (random() - 0.6) * 0.2 * up)
    const colour = new Color().lerpColors(dressedTuff.colour, lichen.colour, Math.max(0, gold))
    return s.vertex(new Vector3((i / nx - 0.5) * width, BASE + up * HEIGHT, 0).applyMatrix4(at), normal, { ...dressedTuff, colour })
  }))
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) s.quad(grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i])
}

/** The upper windows: an ogee point over a narrow light, with a small cross cut into the head. */
function ogeeWindow(s: Sculptor, put: Put, at: Matrix4): void {
  const y = 0.755
  const outline = (w: number, h: number): ProfilePoint[] => [
    [-w, 0], [w, 0], [w, h * 0.5], [w * 1.3, h * 0.56], [w * 1.15, h * 0.72], [w * 0.4, h * 0.86], [0, h], [-w * 0.4, h * 0.86], [-w * 1.15, h * 0.72], [-w * 1.3, h * 0.56], [-w, h * 0.5],
  ].map(([px, py]) => [px, y + py] as const)
  upright(s, outline(0.036, 0.125), 0, 0.012, moulding, at)
  upright(s, outline(0.022, 0.095), 0.012, 0.015, candlelit, at)
  put([-0.003, 0.003], [y + 0.02, y + 0.075], [0.015, 0.02], moulding)
  put([-0.02, 0.02], [y + 0.046, y + 0.052], [0.015, 0.02], moulding)
}

/** An Aksumite frame: beam ends poke out at the four corners, as they did when churches were built of timber and stone. */
function framed(put: Put, y: number, width: number, height: number, depth: number, open: boolean): void {
  const w = width / 2
  put([-w, w], [y, y + height], [0, open ? 0.004 : 0.003], open ? candlelit : dressedTuff)
  for (const side of [-1, 1]) {
    const x = side * w
    put([x - 0.013, x + 0.013], [y, y + height], [0, depth], moulding)
    for (const end of [y - 0.004, y + height - 0.02]) put([x - 0.024, x + 0.024], [end, end + 0.026], [0, depth + 0.014], moulding)
  }
  put([-w, w], [y + height - 0.014, y + height + 0.006], [0, depth], moulding)
  if (!open) {
    put([-w, w], [y - 0.002, y + 0.014], [0, depth], moulding)
    put([-0.007, 0.007], [y, y + height], [0, depth * 0.7], moulding)
    put([-w, w], [y + height * 0.46, y + height * 0.56], [0, depth * 0.7], moulding)
  }
}

/** The west door stands in a porch; the north and south doors are plainer. The fourth arm holds the sanctuary and has none. */
function lowerOpening(put: Put, { isEnd, arm }: Face): void {
  if (!isEnd || arm === 2) {
    framed(put, 0.475, 0.1, 0.13, 0.014, false)
    return
  }
  const porch = arm === 0 ? 0.075 : 0.03
  framed(put, BASE, 0.15, 0.27, porch, true)
  put([-0.115, 0.115], [BASE + 0.27, BASE + 0.3], [0, porch + 0.02], moulding)
  put([-0.062, -0.054], [BASE, BASE + 0.25], [0.004, 0.012], shade)
  put([0.054, 0.062], [BASE, BASE + 0.25], [0.004, 0.012], shade)
}

export function church(s: Sculptor, high: boolean): void {
  const random = seeded(29)
  // three broad steps follow the walls round
  for (let i = 0; i < 3; i++) prism(s, cross(REACH + 0.17 - i * 0.05, ARM + 0.17 - i * 0.05), 0.09, 0.15 + i * 0.045, dressedTuff)
  const plain = placer(s, 0)
  for (let i = 0; i < 4; i++) plain([-0.17, 0.17], [0.09, 0.24 - i * 0.037], [CHURCH_Z + REACH + 0.1, CHURCH_Z + REACH + 0.2 + i * 0.045], dressedTuff)

  for (const face of FACES) {
    weatheredWall(s, face, high, random)
    const at = facing(face.x, face.z, face.angle)
    const put = placer(s, 0, at)
    ogeeWindow(s, put, at)
    lowerOpening(put, face)
  }
  for (const y of COURSES) {
    // the doors interrupt the lowest course, so it runs only above and between them
    if (y > 0.6) prism(s, cross(REACH + 0.013, ARM + 0.013), y, y + 0.02, moulding)
  }
  prism(s, cross(REACH + 0.018, ARM + 0.018), TOP - 0.035, TOP, moulding)

  // the roof carries three crosses, one inside another
  prism(s, cross(REACH - 0.03, ARM - 0.03), TOP, TOP + 0.002, dressedTuff)
  for (const [reach, arm] of [[REACH + 0.018, ARM + 0.018], [REACH - 0.095, ARM - 0.09], [REACH - 0.2, ARM - 0.175]]) crossRidge(s, reach, arm)
  for (const face of FACES.filter(({ isEnd }) => isEnd)) {
    const put = placer(s, 0, facing(face.x, face.z, face.angle))
    put([-0.012, 0.012], [TOP - 0.06, TOP - 0.04], [0, 0.06], moulding)
  }
}

/** A raised line drawn round a cross. */
function crossRidge(s: Sculptor, reach: number, arm: number): void {
  const put = placer(s, 0)
  const outline = cross(reach, arm)
  outline.forEach(([x, z], i) => {
    const [nx, nz] = outline[(i + 1) % outline.length]
    const w = 0.016
    put([Math.min(x, nx) - w, Math.max(x, nx) + w], [TOP - 0.002, TOP + 0.026], [Math.min(z, nz) - w, Math.max(z, nz) + w], moulding)
  })
}
