import type { Point, Spot } from '../../kit/building/Faces'
import type { Kit } from '../../kit/building/Kit'
import type { Pen } from '../../kit/land/plan'
import { alongLine } from '../../kit/land/rows'
import type { Ground } from '../../kit/land/survey'
import type { Work } from '../kind'
import { flat } from '../curves'
import { IRON } from './measures'

// Where the grounds end in the north: an iron fence on a low wall, a pavement with its lamps, a kerb, and the broad pale avenue on which nobody drives.

/** How far to either side of the middle it is ours, and from south to north: the fence, the two sides of the avenue, and the back of the far pavement. */
export const AVENUE = { reach: 168, fence: -96.5, near: -104, far: -122, end: -128 } as const
/** The drive leaves through a gate on either side of the lawn. */
const GATES: [number, number][] = [[-77.4, -66.6], [66.6, 77.4]]
export const [FLAGS, GRANITE, ASPHALT] = ['#c3bbab', '#d6d0c3', '#a59d8f']
const STONE = '#cdc5b4'

/** A level strip that follows the ground along u, a little over it. */
function strip(k: Kit, finish: string, at: Ground, v0: number, v1: number, lift: number, colour: string, step: number) {
  const { reach } = AVENUE
  const n = Math.round(reach * 2 / step)
  const spot = (i: number, v: number): Point => [-reach + reach * 2 * i / n, at(-reach + reach * 2 * i / n, v) + lift, v]
  for (let i = 0; i < n; i++) k.quad(finish, spot(i, v0), spot(i + 1, v0), spot(i + 1, v1), spot(i, v1), colour)
}

/** The upright side of a kerb, towards the avenue: `way` is 1 where that is south of it. */
function riser(k: Kit, at: Ground, v: number, way: 1 | -1, step: number) {
  const { reach } = AVENUE
  const n = Math.round(reach * 2 / step)
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map((j) => -reach + reach * 2 * j / n).sort((p, q) => (p - q) * way)
    k.quad('concrete', [a, at(a, v), v], [b, at(b, v), v], [b, at(b, v) + 0.1, v], [a, at(a, v) + 0.1, v], '#a8a295')
  }
}

/** A pier of a gate: dressed stone with a base, a cap and a ball on it. */
function pier({ k, at, whole }: Work, u: number, v: number, high = 3.1) {
  const y = at(u, v)
  k.box('ashlar', [u - 0.72, y - 1, v - 0.72], [u + 0.72, y + 0.55, v + 0.72], STONE)
  k.box('ashlar', [u - 0.55, y + 0.55, v - 0.55], [u + 0.55, y + high, v + 0.55], STONE)
  k.box('ashlar', [u - 0.72, y + high, v - 0.72], [u + 0.72, y + high + 0.22, v + 0.72], '#dad3c4', '')
  k.lathe('ashlar', u, v, [[0.5, y + high + 0.22], [0.22, y + high + 0.42], [0.36, y + high + 0.66], [0.34, y + high + 0.92], [0, y + high + 1.1]], '#dad3c4', whole ? 10 : 5)
}

export function avenue(work: Work) {
  const { k, at, lamps, whole } = work
  const { reach, fence, near, far, end } = AVENUE
  const step = whole ? 4 : 12
  k.group = 'own avenue'
  strip(k, 'paving', at, fence, near, 0.085, FLAGS, step)
  strip(k, 'concrete', at, near, near - 0.32, 0.1, GRANITE, step)
  riser(k, at, near - 0.32, -1, step)
  strip(k, 'concrete', at, near - 0.32, far + 0.32, 0.025, ASPHALT, step)
  riser(k, at, far + 0.32, 1, step)
  strip(k, 'concrete', at, far + 0.32, far, 0.1, GRANITE, step)
  strip(k, 'paving', at, far, end, 0.085, FLAGS, step)

  k.group = 'own fence'
  const edge = 116
  const runs: [number, number][] = [[-edge, GATES[0][0]], [GATES[0][1], GATES[1][0]], [GATES[1][1], edge]]
  for (const [a, b] of runs) {
    alongLine(k, 'ashlar', flat([[a, fence], [b, fence]]), at, { high: 0.62, thick: 0.5, colour: STONE, foot: 0.6, step: 12 })
    alongLine(k, 'railing', flat([[a, fence], [b, fence]]), at, { high: 2.25, thick: 0.06, colour: IRON, foot: 0, step: 12 })
  }
  for (const [a, b] of GATES) {
    alongLine(k, 'railing', flat([[a + 0.5, fence], [b - 0.5, fence]]), at, { high: 2.5, thick: 0.08, colour: IRON, foot: 0, step: 12 })
    for (const u of [a, b]) pier(work, u, fence)
  }
  for (const u of [-edge, edge]) {
    pier(work, u, fence, 2.6)
    alongLine(k, 'railing', flat([[u, fence], [u, 138]]), at, { high: 2.3, thick: 0.06, colour: IRON, foot: 0, step: 24 })
  }
  // on the smallest screens every post of the long fence would cost more than it shows
  if (whole) for (const [a, b] of runs) for (let i = 1, n = Math.round((b - a) / 9); i < n; i++) {
    const [u, y] = [a + (b - a) * i / n, at(a + (b - a) * i / n, fence)]
    k.box('iron', [u - 0.05, y + 0.5, fence - 0.05], [u + 0.05, y + 2.45, fence + 0.05], IRON)
  }

  k.group = 'own lamp posts'
  for (const v of [near + 1.3, far - 1.3]) for (const u of v === near + 1.3 ? (whole ? [-94, -50, -15.5, 15.5, 50, 94] : [-50, -15.5, 15.5, 50]) : whole ? [-72, -24, 24, 72] : []) {
    const y = at(u, v) + 0.08
    k.lathe('iron', u, v, [[0.26, y], [0.24, y + 0.35], [0.1, y + 0.6], [0.07, y + 3.1], [0.16, y + 3.25]], '#2b3230', whole ? 7 : 5)
    lamps.push({ u, v, y: y + 3.48, round: true })
  }
  if (!whole) return
  for (const u of [-reach * 0.5, -36, 36, reach * 0.5]) { // low posts that keep cars off
    for (const v of [-106.5, -112, -117.5]) k.lathe('iron', u, v, [[0.13, at(u, v)], [0.12, at(u, v) + 0.85], [0, at(u, v) + 0.95]], '#33383a', 6)
  }
}

/** Under it all, for the edges. */
export function paintAvenue(pen: Pen) {
  const { reach, fence, near, far, end } = AVENUE
  const band = (v0: number, v1: number, colour: string) => {
    pen.fillStyle = colour
    pen.fillRect(-reach - 6, Math.min(v0, v1), reach * 2 + 12, Math.abs(v1 - v0))
  }
  band(fence, end, FLAGS)
  band(near, far, ASPHALT)
  // dark where the low wall meets the lawn
  band(fence + 0.9, fence, 'rgba(24,26,16,.3)')
}

/** The spots that nothing of the map's may stand on or grow on. */
export const avenueRing: Spot[] = [[-AVENUE.reach - 4, AVENUE.end - 2], [AVENUE.reach + 4, AVENUE.end - 2], [AVENUE.reach + 4, AVENUE.fence], [-AVENUE.reach - 4, AVENUE.fence]]
