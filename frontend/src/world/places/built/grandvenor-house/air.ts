import { shapeOf, values } from '../../kit/shape'
import { arc } from '../../kit/building/Kit'
import { chance } from '../../kit/random'
import type { Work } from '../kind'
import { driveLine } from './grounds'
import { COURT } from './measures'

/** The way the evening sun shines, along u and v, and how steeply it falls. */
const [SU, SV, FALL] = [0.37, 0.91, 0.187]
/** What hangs in the air of the evening: the sun itself, low behind the stems, and thin mist between them, in curtains from eighty metres off. */
export function air({ to, at, detail, whole }: Work) {
  // it is set against the sky by its shader, and lies under the ground here, where it is in nobody's way
  const corners = [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]]
  to.add(shapeOf({ position: values(corners.flatMap(([a, b]) => [a * 420, -70, b * 420]), 3), across: values(corners.flat(), 2) }), { name: 'own sun', frame: 'building', finish: 'sunburst' })
  const [position, across]: number[][] = [[], []]
  for (const [radius, high] of detail.shadows ? [[82, 7], [104, 9], [132, 12], [170, 15]] : [[96, 9], [150, 14]]) {
    const line = arc([0, 4], radius, 0, Math.PI * 2, 36)
    line.slice(1).forEach(([u, v], i) => {
      const [p, q] = line[i]
      const s = [i, i + 1].map((n) => n * radius * Math.PI / 18)
      for (const [a, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        const [x, z] = a ? [u, v] : [p, q]
        position.push(x, at(x, z) - 0.5 + t * high, z)
        across.push(s[a], t)
      }
    })
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'own mist', frame: 'building', finish: 'mist' })

  floor(to, at, detail.mouldings)
  if (!detail.shadows) shade(to, at)
  if (!whole || !detail.corners) return
  smoke(to)
  if (detail.mirror) beams(to, at)
}

/**
 * The wood from above: its floor, which lies in shade though no shadow is kept so far away, and over it banks of mist. They are one thing, as
 * what can be seen through has to be drawn in this order. Named so that no camera is carried over it: see built/overhead.ts.
 */
function floor(to: Work['to'], at: Work['at'], fine: boolean) {
  const [around, out, from] = fine ? [84, 15, 74] : [44, 8, 56]
  const [position, across]: number[][] = [[], []]
  for (let i = 0; i < around; i++) for (let j = 0; j < out; j++) for (const [a, b] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) {
    const [turn, t] = [((i + a) % around) / around * Math.PI * 2, (j + b) / out]
    const r = from + (1000 - from) * t ** 2
    const [u, v] = [Math.sin(turn) * r, 4 + Math.cos(turn) * r]
    position.push(u, at(u, v) + 0.3, v)
    across.push(2 + Math.min(1, t * 6), 0) // from 2 to 3 is shade, and mist lies between -1 and 1
  }
  const random = chance(41)
  for (let i = 0; i < 84; i++) {
    const [turn, wide] = [i * 239.996e-2, 34 + random() * 32]
    const r = 62 + wide * 1.3 + 230 * Math.sqrt(i / 84) // clear of the lawns
    const [u, v, high] = [Math.sin(turn) * r, Math.cos(turn) * r - 4, 3 + random() * 6]
    for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) {
      const [p, q] = [u + a * wide * 1.3, v + b * wide * 0.8]
      position.push(p, at(p, q) + high, q)
      across.push(a, b)
    }
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'far wood floor', frame: 'building', finish: 'bank' })
}

/** At Low no shadow falls. The evening shade of the house and the wood lies on the lawns before it all the same, as a thin sheet over them. */
function shade(to: Work['to'], at: Work['at']) {
  const [position, across]: number[][] = [[], []]
  const edge = (side: 1 | -1, v: number) => driveLine(side * 2.6).reduce((near, spot) => (Math.abs(spot[1] - v) < Math.abs(near[1] - v) ? spot : near))[0]
  const court = (v: number) => (v < COURT.from + COURT.deep ? COURT.wide * Math.sqrt(1 - ((v - COURT.from) / COURT.deep) ** 2) + 0.3 : 0)
  /** On either side of the gravel, from it to where the trees begin, and how dark at each. */
  const row = (side: 1 | -1, v: number): [u: number, dark: number][] => {
    const near = side < 0 ? (v < COURT.from + COURT.deep ? -court(v) : edge(-1, v)) : Math.max(court(v), v > 11 ? edge(1, v) : 0)
    // close to the ground, or it would swallow the feet of whatever stands there: its finish draws it before the grass all the same
    return [0, 0.06, 0.15, 0.25, 0.36, 0.48, 0.6, 0.74, 0.87, 1].map((t) => [near + (side * 46 - near) * t, t ? Math.min(1, (1 - t) * 3) : 0.9])
  }
  for (const side of [-1, 1] as const) for (let v = 4; v < 46; v += v > 12 && v < 15 ? 0.5 : 2) {
    const next = v + (v > 12 && v < 15 ? 0.5 : 2)
    const [p, q] = [row(side, v), row(side, next)]
    for (let i = 0; i < 9; i++) for (const [[u, dark], w] of [[p[i], v], [q[i], next], [q[i + 1], next], [p[i], v], [q[i + 1], next], [p[i + 1], v]] as const) {
      position.push(u, at(u, w) + 0.05, w)
      across.push(dark, w > 44 || w < 5 ? 0 : 1)
    }
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'own evening shade', frame: 'building', finish: 'dusk' })
}

/** A little wood smoke from one of the chimneys. Each puff is a spot, which its shader lifts and spreads. */
function smoke(to: Work['to']) {
  const puffs = 9
  const [position, across]: number[][] = [[], []]
  for (let i = 0; i < puffs; i++) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
    position.push(6.28, 13.3, 0.2)
    across.push(a + i * 4, b)
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'own smoke', frame: 'building', finish: 'smoke' })
}

/** Light that falls between the stems beside the house and over the lawn. */
function beams(to: Work['to'], at: Work['at']) {
  const [position, across]: number[][] = [[], []]
  for (const [u, v, wide] of [[-27, -8, 2.2], [-24.5, -5, 1.4], [-22, -12, 2.8], [-19.6, -4, 1.3], [20.5, -9, 1.8], [23.4, -3, 2.4]]) {
    const top = 11.5
    const long = top / FALL
    const end = (t: number) => [u + SU * long * t, v + SV * long * t] as const
    for (const [t, side] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) {
      const [x, z] = end(t)
      position.push(x, at(u, v) + top * (1 - t) + side * wide * 0.5, z)
      across.push(side, t)
    }
  }
  to.add(shapeOf({ position: values(position, 3), across: values(across, 2) }), { name: 'own light', frame: 'building', finish: 'beam' })
}
