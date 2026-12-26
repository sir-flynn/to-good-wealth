import { CircleGeometry, CylinderGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { boulder, limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { gableRoof } from '../../kit/buildings/roofs'
import { at } from '../../kit/placing/at'
import { placed } from '../../kit/placing/placed'
import { facet } from '../../kit/shapes/facet'
import * as F from './finishes'
import { CABIN } from './shore'

const [HALF, BACK, FRONT, PORCH] = [0.34, -0.3, 0.2, 0.42]
const R = 0.0165
const COURSES = 9
const EAVES = COURSES * R * 2
const RISE = 0.27

/** One peeled log lying along x or z, its sawn ends showing. */
function log(s: Sculptor, along: 'x' | 'z', from: number, to: number, y: number, side: number, sides: number): void {
  const geometry = new CylinderGeometry(R * 1.04, R * 1.04, to - from, sides, 1, true)
  const end = new CircleGeometry(R * 1.04, sides)
  const middle = (from + to) / 2
  if (along === 'x') {
    s.add(geometry, F.log, at(middle, y, side, 1, { roll: Math.PI / 2 }))
    for (const [x, yaw] of [[from, -Math.PI / 2], [to, Math.PI / 2]]) s.add(end, F.logEnd, at(x, y, side, 1, { yaw }))
  } else {
    s.add(geometry, F.log, at(side, y, middle, 1, { pitch: Math.PI / 2 }))
    for (const [z, yaw] of [[from, Math.PI], [to, 0]]) s.add(end, F.logEnd, at(side, y, z, 1, { yaw }))
  }
}

/** Walls of round logs crossing at the corners, the gables stepped up in shorter ones. */
function walls(s: Sculptor, high: boolean): void {
  const sides = high ? 9 : 5
  const over = 0.036
  box(s, [-HALF, HALF], [0, EAVES], [BACK, FRONT], F.chinking)
  for (let i = 0; i < COURSES; i++) {
    const y = R + i * R * 2
    for (const z of [BACK, FRONT]) log(s, 'x', -HALF - over, HALF + over, y, z, sides)
    for (const x of [-HALF, HALF]) log(s, 'z', BACK - over, FRONT + over, y + (i < COURSES - 1 ? R : -R * 0.4), x, sides)
  }
  for (const z of [BACK, FRONT]) {
    facet(s, [new Vector3(-HALF, EAVES, z), new Vector3(HALF, EAVES, z), new Vector3(0, EAVES + RISE + 0.02, z)], F.chinking)
    for (let y = EAVES + R; y < EAVES + RISE - R * 2; y += R * 2) {
      const reach = HALF * (1 - (y - EAVES) / RISE) - 0.012
      log(s, 'x', -reach, reach, y, z, sides)
    }
  }
}

function pane(s: Sculptor, x: number, y: number, z: number, yaw: number, width: number, height: number, bars: number): void {
  placed(s, at(x, y, z, 1, { yaw }), (w) => {
    box(w, [-width / 2 - 0.012, width / 2 + 0.012], [-0.012, height + 0.012], [0, R + 0.006], P.timberDark)
    box(w, [-width / 2, width / 2], [0, height], [0, R + 0.009], P.warmWall, { glow: [1, 1.7] })
    for (let i = 1; i <= bars; i++) {
      const bx = -width / 2 + (width * i) / (bars + 1)
      box(w, [bx - 0.004, bx + 0.004], [0, height], [R, R + 0.013], P.timberDark)
    }
    box(w, [-width / 2, width / 2], [height * 0.62, height * 0.62 + 0.007], [R, R + 0.013], P.timberDark)
  })
}

function rockingChair(s: Sculptor, x: number, z: number, yaw: number): void {
  placed(s, at(x, 0, z, 1, { yaw }), (c) => {
    box(c, [-0.026, 0.026], [0.036, 0.042], [-0.024, 0.028], P.timberDeck)
    box(c, [-0.026, 0.026], [0, 0.065], [-0.004, 0.002], P.timberDeck, { matrix: at(0, 0.038, -0.022, 1, { pitch: -0.25 }) })
    for (const side of [-0.025, 0.025]) {
      box(c, [side - 0.003, side + 0.003], [0.004, 0.036], [-0.02, -0.014], P.timberDark)
      box(c, [side - 0.003, side + 0.003], [0.004, 0.06], [0.018, 0.024], P.timberDark)
      box(c, [side - 0.004, side + 0.004], [0.058, 0.064], [-0.03, 0.026], P.timberDeck)
      limb(c, new Vector3(side, 0.012, -0.05), new Vector3(side, 0.003, 0), 0.003, 0.003, 4, P.timberDark)
      limb(c, new Vector3(side, 0.003, 0), new Vector3(side, 0.01, 0.042), 0.003, 0.003, 4, P.timberDark)
    }
  })
}

/** The deep porch towards the lake: log posts, a truss in the gable, a lamp and somewhere to sit. */
function porch(s: Sculptor, high: boolean): void {
  const sides = high ? 8 : 5
  box(s, [-HALF - 0.05, HALF + 0.05], [-0.035, 0], [BACK - 0.03, PORCH + 0.03], P.timberDeck)
  box(s, [-HALF - 0.03, HALF + 0.03], [-0.12, -0.035], [BACK - 0.01, PORCH], F.riverStone)
  for (let i = 0; i < 3; i++) box(s, [-0.09, 0.09], [-0.12, -0.03 - i * 0.026], [PORCH + 0.03 + i * 0.03, PORCH + 0.06 + i * 0.03], P.timberDeck)
  const posts = [-HALF, -0.115, 0.115, HALF]
  const front = PORCH
  for (const x of posts) limb(s, new Vector3(x, 0, front), new Vector3(x, EAVES - R * 2, front), 0.015, 0.013, sides, F.log)
  log(s, 'x', -HALF - 0.045, HALF + 0.045, EAVES - R * 2, front, sides)
  limb(s, new Vector3(0, EAVES, front), new Vector3(0, EAVES + RISE - 0.03, front), 0.012, 0.012, sides, F.log)
  for (const side of [-1, 1]) {
    limb(s, new Vector3(side * HALF, EAVES, front), new Vector3(0, EAVES + RISE - 0.015, front), 0.013, 0.013, sides, F.log)
    limb(s, new Vector3(0, EAVES + 0.03, front), new Vector3(side * 0.15, EAVES + 0.13, front), 0.009, 0.009, 5, F.log)
    log(s, 'z', FRONT, front + 0.035, EAVES - R * 1.2, side * HALF, sides)
    // a railing between the outer posts, open at the steps
    const [a, b] = [side * 0.115, side * HALF]
    for (const y of [0.025, 0.085]) limb(s, new Vector3(a, y, front), new Vector3(b, y, front), 0.006, 0.006, 5, F.log)
    const bars = high ? 6 : 3
    for (let i = 1; i < bars; i++) {
      const x = a + ((b - a) * i) / bars
      limb(s, new Vector3(x, 0.025, front), new Vector3(x, 0.085, front), 0.004, 0.004, 4, F.log)
    }
  }
  box(s, [-0.012, 0.012], [EAVES - 0.055, EAVES - 0.025], [front - 0.012, front + 0.012], P.bulb)
  rockingChair(s, -0.22, 0.31, 0.25)
  rockingChair(s, 0.23, 0.31, -0.3)
}

function chimney(s: Sculptor, high: boolean, random: Random): void {
  const x = HALF + 0.055
  box(s, [x - 0.05, x + 0.045], [-0.12, 0.24], [-0.17, 0.03], F.riverStone, { bevel: 0.01 })
  box(s, [x - 0.045, x + 0.03], [0.22, EAVES + RISE + 0.09], [-0.13, -0.01], F.riverStone, { bevel: 0.01 })
  box(s, [x - 0.058, x + 0.043], [EAVES + RISE + 0.085, EAVES + RISE + 0.1], [-0.145, 0.005], P.paleStone)
  box(s, [x - 0.03, x + 0.015], [EAVES + RISE + 0.095, EAVES + RISE + 0.112], [-0.105, -0.035], F.flame)
  if (!high) return
  // rounded stones from the lake set proud of the mortar
  for (let i = 0; i < 34; i++) {
    const y = -0.08 + (i / 34) * 0.62
    const base = y < 0.22
    const [near, far] = base ? [-0.155, 0.015] : [-0.12, -0.02]
    const across = (i * 0.618) % 1
    const spot = i % 2
      ? new Vector3(x - 0.035 + (base ? 0.07 : 0.055) * across, y, base ? 0.03 : -0.01)
      : new Vector3(x + (base ? 0.045 : 0.03), y, near + (far - near) * across)
    boulder(s, spot, new Vector3(i % 2 ? 0.017 : 0.008, 0.017, i % 2 ? 0.008 : 0.018), 0, i % 3 ? P.granite : F.riverStone, random)
  }
}

function woodpile(s: Sculptor, high: boolean): void {
  const rows = high ? 5 : 3
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < 9 - row; i++) {
      s.add(new CylinderGeometry(0.013, 0.013, 0.09, 6), i % 3 ? F.logEnd : F.log, at(-HALF - 0.075, -0.035 + row * 0.022, -0.2 + i * 0.027 + row * 0.013, 1, { roll: Math.PI / 2 }))
    }
  }
}

/** A handmade log cabin of eight metres by six, gable to the water. */
export function cabin(s: Sculptor, high: boolean, random: Random): void {
  placed(s, at(CABIN.x, CABIN.floor, CABIN.z, 1.06, { yaw: 0.22 }), (c) => {
    walls(c, high)
    porch(c, high)
    gableRoof(c, 'z', [-HALF, HALF], [BACK, PORCH + 0.02], EAVES + 0.03, RISE, { finish: F.shake, second: F.shakeDark, lay: 'slates', pitch: high ? 0.034 : 0.08, lift: 0.005 },
      { finish: F.shakeDark, radius: 0.011 }, { overhang: 0.06 })
    pane(c, -0.21, 0.07, FRONT, 0, 0.15, 0.15, 1)
    pane(c, 0.21, 0.07, FRONT, 0, 0.15, 0.15, 1)
    pane(c, 0, EAVES + 0.035, FRONT, 0, 0.13, 0.1, 2)
    // a plank door
    box(c, [-0.056, 0.056], [0, 0.222], [FRONT, FRONT + R + 0.006], P.timberDark)
    box(c, [-0.045, 0.045], [0.004, 0.21], [FRONT, FRONT + R + 0.011], F.trim)
    box(c, [-0.022, 0.022], [0.13, 0.18], [FRONT, FRONT + R + 0.013], P.warmCeiling)
    for (const z of [-0.2, 0.06]) pane(c, -HALF, 0.09, z, -Math.PI / 2, 0.11, 0.11, 1)
    pane(c, HALF, 0.09, 0.11, Math.PI / 2, 0.1, 0.11, 1)
    for (const x of [-0.16, 0.16]) pane(c, x, 0.1, BACK, Math.PI, 0.11, 0.1, 1)
    chimney(c, high, random)
    woodpile(c, high)
  })
}
