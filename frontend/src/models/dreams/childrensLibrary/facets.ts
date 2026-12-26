import { Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { bronze } from '../../sculpt/palette'
import type { PlanPoint } from '../../sculpt/prism'
import type { Sculptor } from '../../sculpt/Sculptor'

const mesh = finish('#aca4b8', 0.5, { metalness: 0.25 })
const meshLight = finish('#c3bac9', 0.48, { metalness: 0.25 })
const officeGlass = finish('#8a7898', 0.2, { glow: 0.42 })

const corner = ([x, z]: PlanPoint, y: number) => new Vector3(x, y, z)

/** One flat four-sided panel, its normal taken from its own corners. */
function panel(s: Sculptor, a: Vector3, b: Vector3, c: Vector3, d: Vector3, material: Finish): void {
  const out = new Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize()
  const [i, j, k, l] = [a, b, c, d].map((p) => s.vertex(p, out, material))
  s.quad(i, j, k, l)
}

type Surface = (along: number, up: number) => Vector3

/** A facet that may be gently twisted, laid in strips so that everything drawn on it lies flush. */
function strips(s: Sculptor, count: number, at: Surface, low: (t: number) => number, high: (t: number) => number, material: Finish): void {
  for (let i = 0; i < count; i++) {
    const [t, u] = [i / count, (i + 1) / count]
    panel(s, at(t, low(t)), at(u, low(u)), at(u, high(u)), at(t, high(t)), material)
  }
}

interface Slice {
  foot: readonly PlanPoint[]
  waist: readonly PlanPoint[]
  brow: readonly PlanPoint[]
  y: readonly [foot: number, waist: number, brow: number]
}

/** The metal slice that floats on the glass: leaning facets, cut by a ribbon window that climbs from corner to corner. */
export function facetedSlice(s: Sculptor, detail: Detail, { foot, waist, brow, y }: Slice): void {
  for (let i = 0; i < foot.length; i++) {
    const next = (i + 1) % foot.length
    const low = [corner(foot[i], y[0]), corner(foot[next], y[0])]
    const mid = [corner(waist[i], y[1]), corner(waist[next], y[1])]
    const top = [corner(brow[i], y[2]), corner(brow[next], y[2])]

    // the ribbon narrows to a point at alternate corners, which gives the building its twist
    const out = new Vector3().crossVectors(mid[1].clone().sub(mid[0]), top[0].clone().sub(mid[0])).normalize()
    const surface = (bottom: Vector3[], above: Vector3[], proud: number): Surface => (t, v) =>
      bottom[0].clone().lerp(bottom[1], t).lerp(above[0].clone().lerp(above[1], t), v).addScaledVector(out, proud)
    const count = detail === 'high' ? 8 : 3
    const [none, full] = [() => 0, () => 1]
    strips(s, count, surface(low, mid, 0), none, full, mesh)
    strips(s, count, surface(mid, top, 0), none, full, meshLight)
    const [startTop, endTop] = i % 2 ? [0.78, 0.2] : [0.2, 0.78]
    strips(s, count, surface(mid, top, 0.003), () => 0.08, (t) => startTop + (endTop - startTop) * t, officeGlass)
    if (detail === 'low') continue

    const [over, under] = [surface(mid, top, 0.006), surface(low, mid, 0.004)]
    // seams of the expanded metal, and the window posts between them
    const seams = Math.round(mid[0].distanceTo(mid[1]) / 0.055)
    for (let k = 1; k < seams; k++) {
      const t = k / seams
      const w = 0.0016 / mid[0].distanceTo(mid[1])
      for (const at of [over, under]) panel(s, at(t - w, 0), at(t + w, 0), at(t + w, 1), at(t - w, 1), bronze)
    }
  }
}
