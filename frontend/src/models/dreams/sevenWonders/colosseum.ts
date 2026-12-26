import { Euler, Vector3 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'
import { place } from '../../kit/placing/place'
import { arch, pane, slab } from '../../kit/shapes/slab'
import { turned } from '../../kit/turned/crisp'
import type { Profile } from '../../kit/turned/crisp'
import { litOpening, roseShade, travertine } from './finishes'

const LONG = 0.32
const SHORT = 0.264
const OUTER_FROM = Math.PI * 0.52
const OUTER_TO = Math.PI * 1.62
const SQUASH = new Vector3(1, 1, SHORT / LONG)

/** Arches round one storey of an oval wall of the given radius. */
function arcade(s: Sculptor, radius: number, y: number, height: number, bays: number, arc: readonly [number, number], steps: number, opening: Finish): void {
  const step = (arc[1] - arc[0]) / bays
  for (let i = 0; i < bays; i++) {
    const a = arc[0] + (i + 0.5) * step
    const [x, z] = [Math.sin(a) * radius, Math.cos(a) * radius * SQUASH.z]
    const facing = Math.atan2(Math.sin(a), Math.cos(a) / SQUASH.z)
    pane(s, arch(0, y, radius * step * 0.52, height, steps), 0.0025, opening, place(x, 0, z, new Euler(0, facing, 0)))
  }
}

/** The Colosseum: an oval of arches in four storeys, the outer wall standing on one side only and the arena open to the sky. */
export function colosseum(s: Sculptor, high: boolean): void {
  const around = high ? 38 : 18
  const matrix = place(0, 0, 0, 0, SQUASH)
  const steps = high ? 6 : 3
  const storey = 0.044
  const inner = LONG * 0.9
  const ledges = (r: number, floors: number): Profile => Array.from({ length: floors }, (_, i) => {
    const y = i * storey
    return [[r, y], [r, y + storey - 0.006], [r + 0.006, y + storey - 0.006], [r + 0.006, y + storey]] as const
  }).flat()

  // seats step down from the inner wall to the arena floor
  const rows = high ? 6 : 3
  const seats: Profile = Array.from({ length: rows }, (_, i) => {
    const r = inner - 0.03 - (i * 0.132) / rows
    const y = 0.088 * (1 - i / rows)
    return [[r, y], [r, y - 0.076 / rows]] as const
  }).flat()
  turned(s, [...ledges(inner, 2), [inner, 0.088], ...seats, [0.15, 0.012], [0, 0.012]], around, travertine, { matrix })
  arcade(s, inner, 0.002, 0.032, high ? 38 : 12, [0, Math.PI * 2], steps, litOpening)
  arcade(s, inner, storey + 0.002, 0.03, high ? 38 : 12, [0, Math.PI * 2], steps, litOpening)

  // the passages under the lost arena floor
  for (let i = -3; i <= 3; i += high ? 1 : 2) {
    const half = 0.125 * Math.sqrt(1 - (i / 4.2) ** 2)
    slab(s, [[-half, 0.012], [half, 0.012], [half, 0.022], [-half, 0.022]], [i * 0.025 - 0.004, i * 0.025 + 0.004], roseShade)
  }

  // the surviving outer wall, four storeys, ending in sloped buttresses
  const arc = [OUTER_FROM, OUTER_TO] as const
  const r = LONG - 0.006
  turned(s, [...ledges(r, 4), [r - 0.022, storey * 4], [r - 0.022, 0]], Math.round(around * 0.6), travertine, { matrix, arc })
  for (let floor = 0; floor < 3; floor++) arcade(s, r, floor * storey + 0.002, 0.031, high ? 26 : 11, arc, steps, litOpening)
  if (high) arcade(s, r, 3 * storey + 0.014, 0.012, 13, arc, 2, roseShade)
  for (const [a, turn] of [[OUTER_FROM, 0], [OUTER_TO, Math.PI]]) {
    const matrixAt = place(Math.sin(a) * (r - 0.012), 0, Math.cos(a) * (r - 0.012) * SQUASH.z, a + turn)
    slab(s, [[0.01, 0], [-0.075, 0], [-0.004, storey * 4], [0.01, storey * 4]], [-0.011, 0.011], travertine, matrixAt)
  }
}
