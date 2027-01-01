import type { Spot } from '../../kit/building/Faces'
import { alongLine } from '../../kit/land/rows'
import { chance } from '../../kit/random'
import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { LAKE } from './grounds'
import { bearing } from './measures'

// The flat land: fields of wheat and beans between hedges, a railway on the level, low chalk hills with a clump of beeches, and a hint of the town.

function hedges({ k, at, whole, plant }: Work) {
  k.group = 'own hedges'
  const random = chance(260)
  const oaks: { at: Spot; high: number }[] = []
  const row = (a: Spot, b: Spot) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1])
    const pieces = Math.ceil(long / (whole ? 60 : 140))
    for (let i = 0; i < pieces; i++) {
      if (random() < 0.08) continue // a gate
      const spot = (t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      alongLine(k, 'hedge', [...spot(i / pieces), ...spot((i + 0.97) / pieces)], at, { high: 2 + random() * 1.6, thick: 2.4, step: 60, colour: ['#56652f', '#64703a', '#4c5b2c'][i % 3] })
      if (random() < 0.4) oaks.push({ at: spot((i + random()) / pieces), high: 9 + random() * 7 })
    }
  }
  for (const v of [285, 470, 690, 980]) row([-420, v + 20], [760, v - 30])
  for (const u of [-250, 20, 300, 560]) for (const [v0, v1] of [[285, 470], [470, 690], [690, 980]]) row([u + v0 * 0.1, v0], [u + v1 * 0.14, v1])
  for (const u of [330, 520, 760]) row([u, -60], [u + 40, 285])
  row([300, 60], [900, 20])
  plant('broad', oaks, 0)
}

/** The crescent pool behind the building. Its water lies level, a hand under its banks. */
function lake({ to, at, whole }: Work) {
  const [cu, cv] = LAKE
  const y = at(cu, cv - 9) + 0.12
  const steps = whole ? 30 : 16
  const position: number[] = []
  const edge = (i: number) => {
    const a = (-98 + 196 * i / steps) * Math.PI / 180
    return [[cu + Math.sin(a) * 22.5, cv - Math.cos(a) * 15.5], [cu + Math.sin(a) * 15.5, cv + 5 - Math.cos(a) * 9]] as const
  }
  for (let i = 0; i < steps; i++) {
    const [[a, b], [c, d]] = [edge(i), edge(i + 1)]
    for (const [u, v] of [a, b, d, a, d, c]) position.push(u, y, v)
  }
  to.add(shapeOf({ position: values(position, 3), normal: values(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3) }), { name: 'own crescent pool', frame: 'building', finish: 'pond', receives: true })
}

/** The railway, 300 m to the west: two tracks on a low bank, with the posts of the wires over them. */
function railway({ k, at, whole }: Work) {
  k.group = 'own railway'
  const line = (t: number): Spot => [-330 - t * 0.3, t]
  for (let t = -600; t < 700; t += whole ? 55 : 110) {
    const [u, v] = line(t)
    const y = at(u, v)
    k.box('painted', [u - 5.1, y, v - 0.1], [u - 4.8, y + 7, v + 0.1], '#6d7275')
    k.box('painted', [u - 5, y + 6.2, v - 0.06], [u + 2.4, y + 6.35, v + 0.06], '#6d7275', '')
  }
}

/** The only hills for miles: chalk downs, sixty metres at most, with beeches on the nearest. */
function downs({ k, at, plant }: Work) {
  const random = chance(1300)
  k.group = 'own downs'
  const clump: { at: Spot; high: number }[] = []
  for (let i = 0; i < 46; i++) {
    const [u, v] = bearing(1750 + random() * 130, 117 + random() * 5)
    clump.push({ at: [u, v], high: 17 + random() * 6 })
  }
  plant('broad', clump, 0)
  for (const [far, from, to] of [[1500, 110, 120], [2100, 112, 128], [2700, 108, 130]]) for (let a = from; a < to; a += 2.4) {
    if (random() < 0.3) continue
    alongLine(k, 'hedge', [...bearing(far, a), ...bearing(far + random() * 90, a + 2.2)], at, { high: 3 + random() * 5, thick: 12, step: 90, colour: '#68744a' })
  }
}

/** Woods far over the plain, as dark lines under the sky, and four pinnacles of a chapel in the north. */
function horizon({ k, at, whole }: Work) {
  k.group = 'own woods far off'
  const random = chance(1441)
  const step = whole ? 5 : 9
  for (const far of whole ? [1500, 2300, 3400] : [1900, 3200]) for (let a = 0; a < 360; a += step * (0.7 + random() * 0.8)) {
    if (a > 104 && a < 134 && far < 3000) continue
    if (random() < 0.25) continue
    const wide = step * (0.6 + random() * 0.6)
    alongLine(k, 'hedge', [0, 0.5, 1].flatMap((t) => bearing(far + Math.sin(t * 5 + a) * 50, a + wide * t)), at, { high: 7 + random() * 9, thick: 40, step: 400, colour: ['#7d8a66', '#8c9268', '#748061'][Math.floor(random() * 3)] })
  }
  const [u, v] = bearing(4000, 345)
  const y = at(u, v)
  for (const [a, b] of [[-36, -6], [-36, 6], [36, -6], [36, 6]]) k.lathe('ashlar', u + a, v + b, [[2, y], [2, y + 36], [1.2, y + 38], [0, y + 45]], '#a89f92', 6)
  k.box('ashlar', [u - 36, y, v - 7], [u + 36, y + 27, v + 7], '#a89f92')
}

export function far(work: Work) {
  hedges(work)
  lake(work)
  railway(work)
  downs(work)
  horizon(work)
}
