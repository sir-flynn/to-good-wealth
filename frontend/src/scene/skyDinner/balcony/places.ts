import { Matrix4, SphereGeometry, Vector3 } from 'three'
import { placed } from '../../../models/kit/placing/placed'
import { ball, rod } from '../../../models/kit/shapes/solids'
import { type Profile, turned } from '../../../models/kit/turned/crisp'
import { box } from '../../../models/sculpt/box'
import { type Finish, finish } from '../../../models/sculpt/finish'
import { leaf } from '../../../models/sculpt/organic'
import { type Random, seeded } from '../../../models/sculpt/random'
import { Sculptor } from '../../../models/sculpt/Sculptor'
import type { DinnerLevel } from '../levels'
import { brass, linen, paleBrass, WEAVE } from '../light/solid'
import { before, FREE, LAMPS, SEATS, TABLE } from '../seats'
import type { Panes } from './panes'

const { top } = TABLE
const china = finish('#fbf7f3', 0.13)
const shade = finish('#ffd9a0', 0.9, { glow: 1.9 })
const silver = finish('#d9d6e0', 0.16, { metalness: 1 })
const food = (hex: string, rough = 0.42) => finish(hex, rough, { pattern: WEAVE.skin })
const [SALMON, BEET, GREEN, SAGE, CREAM, CRUST, FIG, GOLD, INK, BERRY] = ['#e5805c', '#7d1d3c', '#4c7a32', '#8aa05c', '#f6e2bc', '#b06a30', '#54203a', '#e0a03a', '#2a1824', '#a82238'].map((hex) => food(hex))

const PLATE: Profile = [[0.05, 0], [0.085, 0.004], [0.098, 0.009], [0.138, 0.015], [0.1385, 0.0175], [0.098, 0.0125], [0.085, 0.0085], [0, 0.0085]]
const CHARGER: Profile = [[0.09, 0], [0.166, 0.006], [0.167, 0.009], [0.13, 0.006]]
const WINE_GLASS: Profile = [[0, 0.003], [0.034, 0.003], [0.033, 0.005], [0.005, 0.01], [0.0035, 0.05], [0.0045, 0.088], [0.022, 0.1], [0.037, 0.125], [0.0405, 0.15], [0.036, 0.185], [0.0315, 0.208]]
const TUMBLER: Profile = [[0, 0.004], [0.027, 0.004], [0.031, 0.02], [0.0345, 0.06], [0.0355, 0.092]]

/** Four dishes, so that no two people side by side eat the same. */
const DISHES: readonly ((s: Sculptor, random: Random) => void)[] = [
  (s, random) => { // salmon with greens and a spoonful of cream
    box(s, [-0.045, 0.03], [0.012, 0.034], [-0.022, 0.022], SALMON, { bevel: 0.009, matrix: new Matrix4().makeRotationY(0.5) })
    for (let i = 0; i < 7; i++) rod(s, [0.02 + i * 0.006, 0.014, -0.045 + i * 0.009], [-0.03 + i * 0.008, 0.022, 0.03 + i * 0.004], 0.0035, GREEN, 4)
    ball(s, [0.045, 0.018, 0.03], [0.018, 0.009, 0.014], 1, CREAM)
    scatter(s, random, 9, GOLD, 0.0035)
  },
  (s, random) => { // a little garden of beetroot, figs and goat's cheese
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05
      s.add(new SphereGeometry(1, 9, 6), [BEET, FIG, CREAM][i % 3], new Matrix4().makeScale(0.02, 0.013, 0.019).setPosition(Math.cos(a) * 0.045, 0.02, Math.sin(a) * 0.04))
    }
    for (let i = 0; i < 8; i++) leaf(s, new Vector3(random() * 0.05 - 0.025, 0.016, random() * 0.05 - 0.025), new Vector3(random() * 0.14 - 0.07, 0.045, random() * 0.14 - 0.07), 0.016, i % 2 ? SAGE : GREEN)
    scatter(s, random, 8, BERRY, 0.004)
  },
  (s, random) => { // a small round pie in a dark sauce
    turned(s, [[0.064, 0.0095], [0.062, 0.0125], [0, 0.0125]], 14, INK, { smooth: false })
    turned(s, [[0.034, 0.01], [0.038, 0.034], [0.035, 0.041], [0.018, 0.048], [0, 0.05]], 14, CRUST, { smooth: true })
    for (let i = 0; i < 4; i++) leaf(s, new Vector3(0, 0.05, 0), new Vector3(Math.cos(i * 1.7) * 0.032, 0.066, Math.sin(i * 1.7) * 0.032), 0.013, SAGE)
    scatter(s, random, 7, GREEN, 0.004)
  },
  (s, random) => { // three scallops on a green smear
    s.add(new SphereGeometry(1, 12, 5), SAGE, new Matrix4().makeRotationY(0.6).scale(new Vector3(0.072, 0.003, 0.026)).setPosition(0, 0.0105, 0))
    for (const [x, z] of [[-0.036, 0.016], [0.003, 0], [0.038, -0.022]]) {
      turned(s, [[0.0175, 0.011], [0.019, 0.02], [0.0165, 0.027], [0, 0.028]], 11, CREAM, { matrix: new Matrix4().setPosition(x, 0, z), smooth: true })
      ball(s, [x, 0.029, z], [0.011, 0.002, 0.011], 1, CRUST)
    }
    scatter(s, random, 10, INK, 0.0032)
  },
]

function scatter(s: Sculptor, random: Random, count: number, of: Finish, size: number) {
  for (let i = 0; i < count; i++) {
    const [a, r] = [random() * 6.283, 0.05 + 0.034 * random()]
    ball(s, [Math.cos(a) * r, 0.0125, Math.sin(a) * r], size * (0.7 + 0.6 * random()), 0, of)
  }
}

function cutlery(s: Sculptor) {
  const lay = (x: number, long: number, head: (at: number) => void) => {
    box(s, [x - 0.0035, x + 0.0035], [0.002, 0.005], [-long / 2, long * 0.22], silver, { bevel: 0.0012 })
    head(long * 0.22)
  }
  for (const x of [0.192, 0.214]) lay(x, 0.19, (at) => {
    box(s, [x - 0.01, x + 0.01], [0.002, 0.005], [at, at + 0.018], silver, { bevel: 0.0015 })
    for (const tine of [-0.0078, -0.0026, 0.0026, 0.0078]) box(s, [x + tine - 0.0013, x + tine + 0.0013], [0.002, 0.005], [at + 0.018, at + 0.05], silver)
  })
  lay(-0.192, 0.21, (at) => box(s, [-0.2, -0.187], [0.002, 0.0045], [at, at + 0.085], silver, { bevel: 0.0015 }))
  lay(-0.214, 0.18, (at) => ball(s, [-0.214, 0.005, at + 0.022], [0.0125, 0.003, 0.021], 1, silver))
}

function napkin(s: Sculptor, free: boolean) {
  if (free) { // folded to a fan on the plate, and a card that says nothing to anybody else
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.24
      box(s, [-0.014, 0.014], [0, 0.12 - Math.abs(i) * 0.008], [-0.003, 0.003], linen, { bevel: 0.002, matrix: new Matrix4().makeRotationZ(-a).setPosition(i * 0.006, 0.014, i * 0.0035) })
    }
    s.add(new SphereGeometry(1, 8, 6), brass, new Matrix4().makeScale(0.021, 0.013, 0.016).setPosition(0, 0.026, 0))
    box(s, [-0.04, 0.04], [0, 0.046], [-0.001, 0.001], china, { matrix: new Matrix4().makeRotationX(0.3).setPosition(0, 0.001, 0.2) })
    return
  }
  box(s, [0.235, 0.3], [0.001, 0.011], [-0.085, 0.075], linen, { bevel: 0.005 })
}

function lamp(s: Sculptor, sides: number) {
  turned(s, [[0.036, 0], [0.036, 0.005], [0.012, 0.011], [0.0045, 0.02], [0.0045, 0.15], [0.009, 0.155], [0, 0.158]], sides, brass)
  turned(s, [[0.05, 0.128], [0.03, 0.196], [0, 0.199]], sides, shade)
  turned(s, [[0, 0.13], [0.049, 0.129]], sides, shade)
  ball(s, [0, 0.206, 0], 0.006, 1, brass)
}

/** What lies before each chair: plate, food, glasses, cutlery, napkin and lamp; and what they share. */
export function* places(s: Sculptor, small: Sculptor, glass: Panes, { sides, fine }: DinnerLevel): Generator<void, void> {
  const random = seeded(4711)
  const round = fine ? sides + 6 : sides + 2
  const knives = new Sculptor()
  cutlery(knives)
  const light = new Sculptor()
  lamp(light, sides)
  for (const [i, seat] of SEATS.entries()) {
    yield
    const [x, z] = before(seat, 0.25)
    const at = new Matrix4().makeRotationY(seat.turn).setPosition(x, top + 0.001, z)
    placed(small, at, (p) => {
      turned(p, CHARGER, round, paleBrass)
      const plate = new Sculptor()
      turned(plate, PLATE, round, china, { smooth: true })
      turned(plate, [[0.1345, 0.0172], [0.1375, 0.0178]], round, paleBrass) // a fine gold line
      if (i !== FREE) DISHES[(i * 3) % 4](plate, random)
      p.append(plate, new Matrix4().makeRotationY(random() * 6).setPosition(0, 0.006, 0))
      if (fine || i !== FREE) napkin(p, i === FREE)
    })
    if (fine) small.append(knives, at)
    const stand = (aside: number, ahead: number) => new Matrix4().makeTranslation(...along(before(seat, ahead, aside)))
    glass.turned(WINE_GLASS, sides, stand(-0.17, 0.5))
    glass.turned(TUMBLER, sides, stand(-0.085, 0.53))
    if (i !== FREE) {
      const [gx, gz] = before(seat, 0.5, -0.17)
      const wine = i % 3 ? finish('#5d1028', 0.08) : finish('#e8c069', 0.08)
      turned(small, [[0.021, top + 0.102], [0.0345, top + 0.125], [0.0375, top + 0.143], [0, top + 0.143]], sides, wine, { matrix: new Matrix4().setPosition(gx, 0, gz), smooth: false })
    }
  }
  yield
  for (const [x, z] of LAMPS) s.append(light, new Matrix4().setPosition(x, top + 0.001, z))
  shared(s, glass, sides)
}

const along = ([x, z]: readonly [number, number]): [number, number, number] => [x, top, z]

const BOTTLE: Profile = [[0.036, 0], [0.038, 0.01], [0.038, 0.19], [0.03, 0.225], [0.0145, 0.25], [0.0135, 0.3], [0.0155, 0.302], [0.0155, 0.312], [0, 0.313]]
function shared(s: Sculptor, glass: Panes, sides: number) {
  const dark = finish('#1a2418', 0.1)
  const label = finish('#efe3cf', 0.8)
  for (const [x, z] of [[-1.02, 0.34], [0.96, -0.4]]) {
    const at = new Matrix4().setPosition(x, top, z)
    turned(s, BOTTLE, sides, dark, { matrix: at, smooth: true })
    turned(s, [[0.0386, 0.05], [0.0386, 0.13]], sides, label, { matrix: at })
    turned(s, [[0.0158, 0.27], [0.0158, 0.313], [0, 0.314]], sides, brass, { matrix: at })
  }
  for (const [x, z] of [[0.9, 0.5], [-0.92, -0.5]]) { // bread in a shallow dish
    const at = new Matrix4().setPosition(x, top, z)
    turned(s, [[0.05, 0], [0.105, 0.03], [0.108, 0.032], [0.05, 0.008], [0, 0.008]], sides, paleBrass, { matrix: at, smooth: false })
    for (let i = 0; i < 5; i++) ball(s, [x + Math.cos(i * 1.3) * 0.052 * Math.min(1, i), top + 0.035 + (i ? 0 : 0.018), z + Math.sin(i * 1.3) * 0.05 * Math.min(1, i)], [0.036, 0.024, 0.029], 1, CRUST)
  }
  for (const [x, z] of [[0.35, 1.0], [-0.4, -1.02]]) glass.turned([[0.03, 0.002], [0.05, 0.03], [0.055, 0.08], [0.035, 0.15], [0.022, 0.19], [0.03, 0.235]], sides, new Matrix4().setPosition(x, top, z))
}
