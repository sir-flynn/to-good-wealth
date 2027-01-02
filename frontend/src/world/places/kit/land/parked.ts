import { BufferAttribute, BufferGeometry, Color } from 'three'
import type { Site } from '../../../maps/site'
import type { Stand } from '../parts'
import type { Random } from '../random'
import { fromGeometry, type Shape } from '../shape'
import type { Ground } from './survey'

const PAINTS = ['#1a1c22', '#2b3340', '#8d9096', '#c9cbce', '#e6e4df', '#5b1f26', '#23405a', '#3c4a3c', '#6f6a60', '#101114']

/** A car in the plainest of shapes, of no particular make. */
export function plainCar(): Shape {
  const position: number[] = []
  const color: number[] = []
  /** A box that narrows towards its top, about a line `middle` to the side. */
  const box = (x: number, z0: number, z1: number, y0: number, y1: number, inX: number, inZ: number, tone: number, middle = 0) => {
    const ring = (y: number, a: number, b: number) => [[-x + a, z0 + b], [x - a, z0 + b], [x - a, z1 - b], [-x + a, z1 - b]].map(([u, v]) => [u + middle, y, v])
    const [low, high] = [ring(y0, 0, 0), ring(y1, inX, inZ)]
    const tri = (...corners: number[][]) => corners.forEach((corner) => {
      position.push(...corner)
      color.push(tone, tone, tone)
    })
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      tri(low[i], high[j], low[j])
      tri(low[i], high[i], high[j])
    }
    tri(high[0], high[2], high[1])
    tri(high[0], high[3], high[2])
  }
  box(0.88, -2.15, 2.15, 0.3, 0.86, 0.04, 0.06, 1)
  box(0.8, -1.35, 1.05, 0.84, 1.4, 0.16, 0.5, 0.05)
  box(0.62, -0.8, 0.5, 1.39, 1.43, 0.02, 0.02, 0.9)
  for (const x of [-0.72, 0.72]) for (const z of [-1.35, 1.35]) box(0.13, z - 0.32, z + 0.32, 0, 0.62, 0, 0.1, 0.02, x)
  const car = new BufferGeometry()
  car.setAttribute('position', new BufferAttribute(new Float32Array(position), 3)).setAttribute('color', new BufferAttribute(new Float32Array(color), 3))
  car.computeVertexNormals()
  return fromGeometry(car)
}

function within(outline: readonly number[], x: number, z: number): boolean {
  let inside = false
  for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
    const [ax, az, bx, bz] = [outline[i], outline[i + 1], outline[j], outline[j + 1]]
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside
  }
  return inside
}

function farFrom(line: readonly number[], x: number, z: number): number {
  let least = Infinity
  for (let i = 2; i < line.length; i += 2) {
    const [ax, az] = [line[i - 2], line[i - 1]]
    const [dx, dz] = [line[i] - ax, line[i + 1] - az]
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    least = Math.min(least, Math.hypot(x - ax - dx * t, z - az - dz * t))
  }
  return least
}

const [HALF_WIDE, HALF_LONG] = [1.1, 2.3]
const CORNERS = [[-HALF_WIDE, -HALF_LONG], [HALF_WIDE, -HALF_LONG], [HALF_WIDE, HALF_LONG], [-HALF_WIDE, HALF_LONG]]

/** Where they stand: in rows along the longest side of every car park on the map, and never on a road. */
export function parkCars({ areas, lines }: Pick<Site, 'areas' | 'lines'>, ground: Ground, random: Random): Stand[] {
  const roads = lines.filter(([w]) => w > 2.5).map(([w, , ...line]) => ({ w, line }))
  const onRoad = (x: number, z: number) => roads.some(({ w, line }) => farFrom(line, x, z) < w / 2 + HALF_LONG)
  const spots: [x: number, z: number, turn: number][] = []
  for (const outline of areas.parking ?? []) {
    let long = 0
    let a = 0
    for (let i = 0; i < outline.length; i += 2) {
      const j = (i + 2) % outline.length
      const [dx, dz] = [outline[j] - outline[i], outline[j + 1] - outline[i + 1]]
      const l = Math.hypot(dx, dz)
      if (l > long) {
        long = l
        a = Math.atan2(dz, dx)
      }
    }
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const us = outline.flatMap((x, i) => (i % 2 ? [] : [x * c + outline[i + 1] * s]))
    const vs = outline.flatMap((x, i) => (i % 2 ? [] : [outline[i + 1] * c - x * s]))
    let row = 0
    for (let v = Math.min(...vs) + 3.2; v < Math.max(...vs) - 2; v += row++ % 2 ? 5.1 : 11) for (let u = Math.min(...us) + 1.6; u < Math.max(...us) - 1; u += 2.62) {
      const [x, z] = [u * c - v * s, v * c + u * s]
      if (random() > 0.74 || !CORNERS.every(([p, q]) => within(outline, x + p * c - q * s, z + q * c + p * s)) || onRoad(x, z)) continue
      spots.push([x, z, -a + (random() < 0.5 ? Math.PI : 0) + (random() - 0.5) * 0.05])
    }
  }
  return spots.map(([x, z, turn]) => ({ at: [x, ground(x, z), z], turn, colour: new Color(PAINTS[Math.floor(random() * PAINTS.length)]) }))
}

/** Cars left along the kerbs of streets nearby, on either side, with gaps. Never near a corner, where streets meet. */
export function kerbCars(lines: Site['lines'], ground: Ground, random: Random, within: number, share = 0.42): Stand[] {
  const spots: Stand[] = []
  const [LONG, CORNER, WIDTH] = [6.4, 9, 6]
  const corners = lines.flatMap(([, , ...line]) => [[line[0], line[1]], [line[line.length - 2], line[line.length - 1]]])
  for (const [wide, , ...line] of lines) {
    if (wide < WIDTH) continue
    for (let i = 0; i + 3 < line.length; i += 2) {
      const [ax, az, bx, bz] = line.slice(i, i + 4)
      const long = Math.hypot(bx - ax, bz - az)
      const [p, q] = [(bx - ax) / long, (bz - az) / long]
      for (const side of [-1, 1]) for (let s = CORNER; s < long - CORNER; s += LONG) {
        const out = side * (wide / 2 - 1.05)
        const [x, z] = [ax + p * s - q * out, az + q * s + p * out]
        if (random() > share || Math.hypot(x, z) > within || corners.some(([u, v]) => Math.hypot(u - x, v - z) < CORNER)) continue
        if (spots.some(({ at }) => Math.hypot(at[0] - x, at[2] - z) < 5)) continue
        spots.push({ at: [x, ground(x, z) + 0.02, z], turn: Math.atan2(p, q) + (side < 0 ? Math.PI : 0), colour: new Color(PAINTS[Math.floor(random() * PAINTS.length)]) })
      }
    }
  }
  return spots
}
