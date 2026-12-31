// The second quay that comes with a metropolis: a landing stage from the shore, and a ferry lying across the end of it.
import { fromLine, type Spot } from '../../../src/scene/town/kit/sums'
import type { Boat, Plan } from '../../../src/scene/town/plans/plan'
import type { Field } from './land'
import { HULLS, away, mooring } from './room'

type Pier = Plan['piers'][number]
/** What the ferry must keep clear of: the other boats and piers, everything built, and lines that run out over the water. */
export interface Waterside { field: Field; boats: readonly Boat[]; piers: readonly Pier[]; plots: readonly Spot[][]; lines: readonly Spot[][]; flag: Spot }

/** How long the stage is: shorter only where there is no room for the first. */
const LONG = [4.2, 2.6, 1.4]

export function ferryStage(waterside: Waterside) {
  for (const long of LONG) {
    const found = stageOf(long, waterside)
    if (found) return found
  }
  return null
}

function stageOf(long: number, { field, boats, piers, plots, lines, flag }: Waterside): { boat: Boat; pier: Pier } | null {
  let best: { boat: Boat; pier: Pier; worth: number } | null = null
  const slope = (x: number, z: number): Spot => {
    const [a, b] = [field(x + 0.5, z) - field(x - 0.5, z), field(x, z + 0.5) - field(x, z - 0.5)]
    const steep = Math.hypot(a, b) || 1
    return [-a / steep, -b / steep]
  }
  for (let x = -54; x <= 54; x += 1) {
    for (let z = 46; z > -8; z -= 0.5) {
      // each place where the shore is crossed, from the board inwards
      if (!(field(x, z) > 0 && field(x, z + 0.5) <= 0)) continue
      const [nx, nz] = slope(x, z)
      if (nz < 0.1) continue
      const out = (far: number): Spot => [x + nx * far, z + nz * far]
      const pier: Pier = { a: out(-1.6), b: out(long), from: 'metropolis' }
      const at = out(long + HULLS.ferry[1] / 2 + 0.3)
      const boat: Boat = { kind: 'ferry', at, turn: Math.atan2(nz, -nx), from: 'metropolis' }
      if (plots.some((edge) => away(edge, ...pier.a) < 1.4)) continue
      if (lines.some((line) => line.some((_, i) => i > 0 && [pier.a, pier.b, at].some((p) => fromLine([line[i - 1], line[i]], ...p) < 5)))) continue
      if (boats.some((each) => fromLine([pier.a, pier.b], ...each.at) < HULLS[each.kind][0] / 2 + 1)) continue
      const found = mooring(boat, field, boats, piers)
      if (!found || Math.hypot(found.at[0] - at[0], found.at[1] - at[1]) > 0.1) continue
      // well away from the first quay, and facing the board
      const worth = Math.min(34, Math.hypot(x - flag[0], z - flag[1])) + nz * 14
      if (!best || worth > best.worth) best = { boat, pier, worth }
    }
  }
  return best && { boat: best.boat, pier: best.pier }
}
