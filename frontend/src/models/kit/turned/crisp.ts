import { BufferAttribute, BufferGeometry, type Matrix4, Vector2 } from 'three'
import type { Finish } from '../../sculpt/finish'
import type { Sculptor } from '../../sculpt/Sculptor'

export type Profile = readonly (readonly [radius: number, y: number])[]

interface TurnedOptions {
  matrix?: Matrix4
  /** Rounds the profile's own corners; without it every step stays crisp. */
  smooth?: boolean
  /** Flat faces between the segments instead of a round section. */
  facets?: boolean
  /** Part of a full turn, in radians from the front. */
  arc?: readonly [from: number, to: number]
}

/** A profile, listed from the bottom up, spun about the vertical axis. */
export function turned(s: Sculptor, profile: Profile, segments: number, finish: Finish, options: TurnedOptions = {}): void {
  const { matrix, smooth = false, facets = false, arc = [0, Math.PI * 2] } = options
  const positions: number[] = []
  const normals: number[] = []
  const index: number[] = []
  const slopes = profile.slice(1).map(([r, y], i) => new Vector2(y - profile[i][1], profile[i][0] - r).normalize())
  const slopeAt = (band: number, end: 0 | 1) => {
    const beside = smooth ? slopes[band + (end ? 1 : -1)] : undefined
    return beside ? slopes[band].clone().add(beside).normalize() : slopes[band]
  }
  const angle = (i: number) => arc[0] + ((arc[1] - arc[0]) * i) / segments
  const vertex = ([r, y]: Profile[number], at: number, facing: number, slope: Vector2) => {
    positions.push(Math.sin(at) * r, y, Math.cos(at) * r)
    normals.push(Math.sin(facing) * slope.x, slope.y, Math.cos(facing) * slope.x)
    return positions.length / 3 - 1
  }
  for (let band = 0; band < slopes.length; band++) {
    const [low, high] = [profile[band], profile[band + 1]]
    for (let i = 0; i < segments; i++) {
      const [from, to] = [angle(i), angle(i + 1)]
      const middle = (from + to) / 2
      const [left, right] = facets ? [middle, middle] : [from, to]
      const a = vertex(low, from, left, slopeAt(band, 0))
      const b = vertex(low, to, right, slopeAt(band, 0))
      const c = vertex(high, to, right, slopeAt(band, 1))
      const d = vertex(high, from, left, slopeAt(band, 1))
      if (low[0] > 1e-6) index.push(a, b, c)
      if (high[0] > 1e-6) index.push(a, c, d)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
  geometry.setIndex(index)
  s.add(geometry, finish, matrix)
}

/** The same with a square plan, sides facing the axes. The profile gives half widths. */
export function squared(s: Sculptor, profile: Profile, finish: Finish, matrix?: Matrix4): void {
  const corners = profile.map(([half, y]) => [half * Math.SQRT2, y] as const)
  turned(s, corners, 4, finish, { matrix, facets: true, arc: [Math.PI / 4, Math.PI * 2.25] })
}
