import { Vector3 } from 'three'
import type { Matrix4 } from 'three'
import { finish, PATTERN } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sashWindow } from '../../kit/buildings/sashWindow'
import { facing, placer } from '../../kit/placing/placer'
import type { Put } from '../../kit/placing/placer'
import { upright } from '../../kit/shapes/upright'
import { column } from '../../kit/turned/smooth'
import { bay, LEVEL, shadedWhite, WALL_Z, whitewash } from './facade'

const HALF = 1.3
const BACK = -1.36
const roofing = finish('#8a7b92', 0.8, { pattern: PATTERN.stone })
const flagRed = finish('#8f4654', 0.9)
const flagBlue = finish('#46426f', 0.9)

/** A run of balustrade: solid panels between short lengths of turned balusters. */
export function balustrade(put: Put, x0: number, x1: number, y: number, z: number, high: boolean): void {
  put([x0, x1], [y, y + 0.02], [z - 0.014, z + 0.014], whitewash)
  put([x0, x1], [y + 0.075, y + 0.09], [z - 0.016, z + 0.016], whitewash)
  const step = high ? 0.036 : 0.13
  const count = Math.floor((x1 - x0) / step)
  for (let i = 0; i < count; i++) {
    const x = x0 + (i + 0.5) * ((x1 - x0) / count)
    const wide = i % (high ? 6 : 3) === 0 ? 0.016 : 0.0055
    put([x - wide, x + wide], [y + 0.02, y + 0.075], [z - 0.007, z + 0.007], whitewash, { bevel: 0 })
  }
}

function flag(s: Sculptor, high: boolean): void {
  const foot = new Vector3(0, 1.14, -1.0)
  const top = foot.clone().setY(1.72)
  limb(s, foot, top, 0.007, 0.004, 6, whitewash)
  const strips = high ? 13 : 7
  const waves = high ? 10 : 4
  const length = 0.27
  const height = 0.145
  const wave = (u: number) => -1.0 + Math.sin(u * 7) * 0.016 * u
  for (let i = 0; i < strips; i++) {
    const y1 = 1.7 - (i * height) / strips
    const y0 = y1 - height / strips
    for (let k = 0; k < waves; k++) {
      const [u0, u1] = [k / waves, (k + 1) / waves]
      const colour = u1 <= 0.41 && i < strips * 0.54 ? flagBlue : i % 2 ? P.linen : flagRed
      const slope = new Vector3(wave(u0) - wave(u1), 0, (u1 - u0) * length).normalize()
      const corner = (u: number, y: number) => s.vertex(new Vector3(0.006 + u * length, y - u * 0.012, wave(u)), slope, colour)
      s.quad(corner(u0, y0), corner(u1, y0), corner(u1, y1), corner(u0, y1))
    }
  }
}

/** The north door's four columns and pediment, kept shallow so the south lawn has the room. */
function northPortico(s: Sculptor, north: Matrix4, high: boolean): void {
  const put = placer(s, 0, north)
  for (const x of [-0.31, -0.105, 0.105, 0.31]) {
    const at = new Vector3(x, LEVEL.state - 0.1, 0.032).applyMatrix4(north)
    column(s, at, LEVEL.cornice - LEVEL.state + 0.1, 0.026, whitewash, high)
  }
  put([-0.37, 0.37], [LEVEL.grade, LEVEL.state - 0.1], [0, 0.075], whitewash)
  put([-0.37, 0.37], [LEVEL.cornice, LEVEL.cornice + 0.03], [0, 0.075], whitewash)
  upright(s, [[-0.38, LEVEL.cornice + 0.03], [0.38, LEVEL.cornice + 0.03], [0, 1.045]], -0.05, 0.075, whitewash, north)
  upright(s, [[-0.29, LEVEL.cornice + 0.042], [0.29, LEVEL.cornice + 0.042], [0, 1.022]], 0.075, 0.0765, shadedWhite, north)
}

/** The house itself: eleven bays wide, four of them either side of the bow, under a balustrade that hides the top floor. */
export function residence(s: Sculptor, high: boolean): void {
  const put = placer(s, high ? 0.005 : 0)
  put([-HALF, HALF], [0.08, LEVEL.cornice], [BACK, WALL_Z], whitewash)
  put([-HALF - 0.012, HALF + 0.012], [LEVEL.state - 0.018, LEVEL.state], [BACK - 0.012, WALL_Z + 0.014], whitewash)
  put([-HALF - 0.03, HALF + 0.03], [LEVEL.cornice, LEVEL.cornice + 0.028], [BACK - 0.03, WALL_Z + 0.032], whitewash)
  const roof = LEVEL.cornice + 0.028
  put([-HALF + 0.03, HALF - 0.03], [roof, roof + 0.012], [BACK + 0.03, WALL_Z - 0.03], roofing, { bevel: 0 })

  // dentils under the cornice
  const dentils = high ? 46 : 0
  for (let i = 0; i < dentils; i++) {
    const x = -HALF + ((i + 0.5) * 2 * HALF) / dentils
    if (Math.abs(x) > 0.38) put([x - 0.01, x + 0.01], [LEVEL.cornice - 0.016, LEVEL.cornice], [WALL_Z, WALL_Z + 0.018], whitewash, { bevel: 0 })
  }

  const south = facing(0, WALL_Z, 0)
  const wall = placer(s, 0, south)
  // shallow joints cut the ground floor into stone courses
  if (high) for (const y of [0.15, 0.2, 0.25]) for (const side of [-1, 1]) {
    const [near, far] = [side * 0.42, side * HALF]
    wall([Math.min(near, far), Math.max(near, far)], [y - 0.002, y + 0.002], [0, 0.002], shadedWhite)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) bay(s, south, side * (0.55 + i * 0.205), i % 2 === 0, high)
    wall([side * 1.27 - 0.022, side * 1.27 + 0.022], [LEVEL.state, LEVEL.cornice - 0.03], [0, 0.014], whitewash)
    const end = facing(side * HALF, (BACK + WALL_Z) / 2, (side * Math.PI) / 2)
    for (const x of [-0.24, 0, 0.24]) bay(s, end, x, x === 0, high)
    balustrade(placer(s, 0, facing(side * (HALF - 0.005), (BACK + WALL_Z) / 2, (side * Math.PI) / 2)), -0.35, 0.35, roof, 0, high)
  }
  const north = facing(0, BACK, Math.PI)
  const northWall = placer(s, 0, north)
  for (let i = 0; i < 11; i++) bay(s, north, (i - 5) * 0.22, i % 2 === 0, false)
  balustrade(northWall, -HALF, HALF, roof, 0.005, false)
  balustrade(wall, -HALF, -0.4, roof, 0.005, high)
  balustrade(wall, 0.4, HALF, roof, 0.005, high)

  // the set-back third floor with its sunroom, and four pairs of chimneys
  put([-0.95, 0.95], [roof, 1.06], [BACK + 0.12, WALL_Z - 0.14], whitewash)
  put([-0.97, 0.97], [1.06, 1.078], [BACK + 0.1, WALL_Z - 0.12], shadedWhite)
  put([-0.26, 0.26], [roof, 1.11], [BACK + 0.16, WALL_Z - 0.07], whitewash)
  put([-0.28, 0.28], [1.11, 1.128], [BACK + 0.14, WALL_Z - 0.05], roofing)
  const attic = facing(0, WALL_Z - 0.14, 0)
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) sashWindow(s, attic, { x: side * (0.36 + i * 0.16), y: 0.975, width: 0.06, height: 0.06, frame: whitewash, plain: true })
  const sunroom = facing(0, WALL_Z - 0.07, 0)
  for (let i = -2; i <= 2; i++) sashWindow(s, sunroom, { x: i * 0.095, y: 0.98, width: 0.07, height: 0.09, frame: whitewash, plain: true })
  for (const x of [-0.8, -0.42, 0.42, 0.8]) {
    put([x - 0.045, x + 0.045], [1.04, 1.2], [-1.05, -0.97], whitewash)
    put([x - 0.053, x + 0.053], [1.2, 1.215], [-1.058, -0.962], whitewash)
    for (const dx of [-0.02, 0.02]) put([x + dx - 0.01, x + dx + 0.01], [1.215, 1.24], [-1.02, -1.0], P.sandstone, { bevel: 0 })
  }
  northPortico(s, north, high)
  flag(s, high)
}
