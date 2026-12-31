// Finds the edge of the land from a shape that says how far inside it each point lies.
import type { Spot } from '../../../src/scene/town/kit/sums'
import type { Field } from './land'

const [ACROSS, DOWN] = [66, 50]

/** Closed lines round every piece of land, with the land on the left of the way they run (seen with the board at the bottom of the page). */
export function outline(field: Field, cell = 1): Spot[][] {
  const next = new Map<string, { at: Spot; to: string }>()
  const crossing = (a: Spot, b: Spot) => {
    // always from the wet end to the dry one, so that neighbouring cells agree to the last figure
    let [wet, dry] = field(...a) > 0 ? [b, a] : [a, b]
    for (let i = 0; i < 12; i++) {
      const middle: Spot = [(wet[0] + dry[0]) / 2, (wet[1] + dry[1]) / 2]
      if (field(...middle) > 0) dry = middle
      else wet = middle
    }
    return dry
  }
  const name = (a: Spot, b: Spot) => [a.join(), b.join()].sort().join('|')
  for (let x = -ACROSS; x < ACROSS; x += cell) {
    for (let z = -DOWN; z < DOWN; z += cell) {
      const box: Spot[] = [[x, z], [x, z + cell], [x + cell, z + cell], [x + cell, z]]
      const dry = box.map((spot) => field(...spot) > 0)
      if (dry.every(Boolean) || !dry.some(Boolean)) continue
      const cuts = box.flatMap((a, i) => {
        const b = box[(i + 1) % 4]
        return dry[i] === dry[(i + 1) % 4] ? [] : [{ key: name(a, b), at: crossing(a, b), leaving: dry[i] }]
      })
      cuts.forEach((from, i) => {
        if (from.leaving) next.set(from.key, { at: from.at, to: cuts[(i + 1) % cuts.length].key })
      })
    }
  }
  const loops: Spot[][] = []
  while (next.size) {
    const loop: Spot[] = []
    let key = next.keys().next().value!
    for (let step = next.get(key); step; step = next.get(key)) {
      next.delete(key)
      loop.push(step.at)
      key = step.to
    }
    if (loop.length > 12) loops.push(loop)
  }
  return loops
}

/** Leaves out the points that a straight line would pass within `slack` metres of. */
export function simpler(loop: Spot[], slack: number, longest = 5): Spot[] {
  const keep = new Set([0, Math.floor(loop.length / 2)])
  const thin = (from: number, to: number) => {
    const [a, b] = [loop[from], loop[to % loop.length]]
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
    const long = Math.hypot(dx, dz) || 1
    let [most, at] = [0, -1]
    for (let i = from + 1; i < to; i++) {
      const off = Math.abs((loop[i][0] - a[0]) * dz - (loop[i][1] - a[1]) * dx) / long
      if (off > most) [most, at] = [off, i]
    }
    if (at < 0) return
    if (most <= slack) {
      if (long <= longest) return
      at = Math.floor((from + to) / 2)
    }
    keep.add(at)
    thin(from, at)
    thin(at, to)
  }
  thin(0, Math.floor(loop.length / 2))
  thin(Math.floor(loop.length / 2), loop.length)
  return [...keep].sort((a, b) => a - b).map((i) => loop[i])
}
