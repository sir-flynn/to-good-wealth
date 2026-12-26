import { CatmullRomCurve3, Vector3 } from 'three'
import type { PlanPoint } from './prism'

/** Points along a smooth curve through the given plan points. */
export function smooth(through: readonly PlanPoint[], steps: number): PlanPoint[] {
  const curve = new CatmullRomCurve3(through.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal')
  return Array.from({ length: steps + 1 }, (_, i): PlanPoint => {
    const p = curve.getPoint(i / steps)
    return [p.x, p.z]
  })
}

/** The line shifted sideways, to the right of its direction of travel when seen from above. */
export function offset(line: readonly PlanPoint[], by: number): PlanPoint[] {
  return line.map(([x, z], i): PlanPoint => {
    const [ax, az] = line[Math.max(0, i - 1)]
    const [bx, bz] = line[Math.min(line.length - 1, i + 1)]
    const length = Math.hypot(bx - ax, bz - az)
    return [x - ((bz - az) / length) * by, z + ((bx - ax) / length) * by]
  })
}

/** The outline of a band between two sideways offsets of a line: paths, kerbs, streams. */
export function ribbon(line: readonly PlanPoint[], from: number, to: number): PlanPoint[] {
  return [...offset(line, from), ...offset(line, to).reverse()]
}
