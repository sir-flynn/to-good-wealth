import { Color } from 'three'
import type { Point } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { Mason, tone } from './mason'
import { from, POND, WALL_U, WALL_V } from './measures'

/** The cloth of a balloon, 21 metres high over its basket, in twelve gores, and the basket with its ropes. */
function balloon(fine: boolean) {
  const [cloth, rest] = [new Mason(), new Mason()]
  const columns = fine ? 24 : 12
  const line = [[0.9, 4.4], [1.9, 6], [4.2, 9.4], [6.9, 13], [8.5, 16.4], [8.9, 19.2], [8.2, 22], [6.3, 24.3], [3.4, 25.9], [0.02, 26.5]] as const
  cloth.net('x', line.length, columns, (i, j) => {
    const a = j / columns * Math.PI * 2
    const r = line[i][0] * (j % 2 ? 1 : 0.955)
    return [Math.sin(a) * r, line[i][1], Math.cos(a) * r]
  }, (i) => tone('#ffffff', i === 0 ? 0.5 : 1), { loop: true, metres: (i, j) => [j / 2, line[i][1] / 26] })
  rest.box('x', [-1, 0, -0.75], [1, 1.15, 0.75], '#7d5c3a', '')
  for (const [u, v] of [[-1, -0.75], [1, -0.75], [1, 0.75], [-1, 0.75]]) rest.limb('x', [[u, 1.1, v], [u * 0.8, 4.6, v]], [0.045], '#4a3a2c', 3)
  if (fine) for (const [u, v] of [[-0.6, 0.3], [-0.2, -0.3], [0.3, 0.35], [0.65, -0.2]]) rest.limb('x', [[u, 0.9, v], [u, 1.45, v], [u, 1.62, v], [u, 1.9, v]], [0.18, 0.2, 0.1, 0.09], ['#3c4454', '#8c3b30', '#d4c6a8', '#50604a'][Math.round((u + 1) * 2) % 4], 5)
  return { cloth: cloth.shape(), rest: rest.shape() }
}

/** Where they drift this morning: in the west and north, between 60 and 250 metres up, the nearest a little to the right of the temple for whoever arrives. */
function drifting(most: number) {
  const random = chance(19)
  return Array.from({ length: most }, (_, i) => {
    const near = i === 0
    const across = (i * 0.618 + 0.55) % 1 // spread evenly, however many there are
    return { metres: near ? 560 : 760 + random() * 1700, bearing: near ? 334 : 284 + across * (i < 8 ? 68 : 104) - (i < 8 ? 0 : 12), up: near ? 96 : 66 + random() * 165, tint: i % 4 === 3 ? 1 : i % 3 ? 0 : 2 }
  })
}
function balloons({ to, at, detail, whole }: Work) {
  const most = detail.corners && detail.mirror ? 15 : whole ? 12 : detail.shadows ? 7 : 5
  const tints = ['#7c2422', '#a8662a', '#8f332a']
  const stands = drifting(most).map(({ metres, bearing, up, tint }, i): Stand => {
    const [u, v] = from(metres, bearing)
    return { at: [u, at(u, v) + up, v], turn: i * 1.3, colour: new Color(tints[tint]) }
  })
  for (const [key, finish] of [['cloth', 'balloon'], ['rest', 'woven']] as const) {
    to.crowd(to.shape(`balloon ${key} ${whole}`, () => balloon(whole)[key]), key === 'rest' ? stands.map((each) => ({ ...each, colour: undefined })) : stands, { name: `balloons ${key}`, frame: 'building', finish })
  }
}

/** The small plane that brought you: white, with its wing above and one propeller, low over the plain. */
function plane({ to, at }: Work) {
  const m = new Mason()
  m.group = 'plane'
  const [u, v] = from(1350, 327)
  const [white, red, glass] = ['#dcd8ce', '#9c3a2a', '#23292e']
  m.put([u, at(u, v) + 62, v], 1.25, 1.5, () => {
    m.limb('woven', [[0, 0.1, -4.3], [0, 0.1, -3], [0, 0, -0.8], [0, 0.05, 0.6], [0, -0.12, 2.1], [0, -0.14, 2.7]], [0.12, 0.28, 0.56, 0.62, 0.46, 0.2], white, 10)
    m.limb('woven', [[0, 0.5, -0.5], [0, 0.56, 0.4], [0, 0.34, 1.15]], [[0.44, 0.24], [0.5, 0.28], [0.42, 0.1]], glass, 8)
    for (const side of [-1, 1]) {
      m.limb('woven', [[0, 0.86, 0.3], [side * 2.6, 0.92, 0.3], [side * 5.4, 1.02, 0.25]], [[0.75, 0.09], [0.74, 0.08], [0.5, 0.05]], white, 8)
      m.limb('woven', [[side * 0.5, -0.3, 0.3], [side * 2.5, 0.86, 0.3]], [0.05], white, 4)
      m.limb('woven', [[0, 0.2, -4], [side * 1.7, 0.24, -4.05]], [[0.42, 0.05], [0.3, 0.04]], white, 6)
      m.limb('woven', [[side * 0.4, -0.4, 0.3], [side * 1.05, -1.05, 0.3]], [0.07], white, 4)
      m.limb('woven', [[side * 1, -1.3, 0.3], [side * 1.15, -1.3, 0.3]], [0.26], glass, 8)
    }
    m.faces('woven', [[0, 0.2, -3.3], [0, 0.2, -4.4], [0, 1.6, -4.7], [0, 1.6, -4.1]] as Point[], [[0, 1, 2], [0, 2, 3]], red)
  })
  m.setDown(to, { casts: false })
}

/** Long sheets of mist, low on the plain, thicker to the river in the north-west. */
function mists({ to, at, detail, whole }: Work) {
  if (!whole && !detail.shadows) return // the haze does it alone on the smallest screens
  const sheet = new Mason()
  sheet.net('x', 2, 2, (i, j) => [j * 2 - 1, i, 0], '#ffffff', { metres: (i, j) => [j * 2 - 1, i] })
  const random = chance(5150)
  const stands: Stand[] = []
  for (let i = 0; i < (whole ? 150 : 52); i++) {
    const north = random() < 0.62
    const [r, a] = [215 + random() ** 1.5 * 2700, north ? 262 + random() * 130 : random() * 360]
    const [u, v] = from(r, a)
    const wide = 60 + r * (0.08 + random() * 0.09)
    stands.push({ at: [u, at(u, v) - 1, v], size: [wide * 1.25, 8 + r * 0.008 + random() * 7, 1] })
  }
  // one lies over the pond, and two along the foot of the wall on the side away from the sun
  const [pu, pv] = POND.middle
  for (const [u, v, wide, high] of [[pu + 6, pv - 30, 70, 3.4], [-WALL_U - 110, -60, 90, 6], [-40, -WALL_V - 130, 110, 6]]) stands.push({ at: [u, at(u, v) - 0.3, v], size: [wide, high, 1] })
  to.crowd(to.shape('sheet of mist', () => sheet.shape()), stands, { name: 'mist', frame: 'building', finish: 'mist' })
}

/** The low ridges at the edge of the plain: across the river in the west, and Mount Popa's in the south-east. */
function ridges({ to, at }: Work) {
  const m = new Mason()
  m.group = 'far hills'
  for (const [near, far, metres, high, seed] of [[228, 334, 10400, 260, 1], [112, 152, 11600, 330, 2], [60, 96, 12600, 170, 3]] as const) {
    const n = 60
    const top = (t: number) => high * (0.5 + 0.28 * Math.sin(t * 9 + seed) + 0.14 * Math.sin(t * 23 + seed * 2) + 0.05 * Math.sin(t * 61)) * (seed === 2 ? 0.6 + 1.5 * Math.exp(-(((t - 0.45) / 0.14) ** 2)) : 1)
    m.net('hills', 2, n, (i, j) => {
      const t = j / (n - 1)
      const [u, v] = from(metres, near + (far - near) * t)
      return [u, at(u, v) * 0 + (i ? top(t) : -40), v]
    }, '#ffffff', { metres: (i, j) => [Math.min(1, j / 9, (n - 1 - j) / 9), i] })
  }
  m.setDown(to, { casts: false, receives: false })
}

/** The sun itself, just up: a small bright round in its own glow. */
function sun({ to }: Work) {
  const m = new Mason()
  m.net('x', 2, 2, (i, j) => [j * 2 - 1, i * 2 - 1, 0], '#ffffff')
  const [u, v] = from(12000, 117.8)
  to.crowd(to.shape('sun', () => m.shape()), [{ at: [u, 12000 * Math.tan(6 * Math.PI / 180), v], size: 1700 }], { name: 'sun', frame: 'building', finish: 'glow' })
}

export function air(work: Work) {
  sun(work)
  balloons(work)
  plane(work)
  mists(work)
  ridges(work)
}
