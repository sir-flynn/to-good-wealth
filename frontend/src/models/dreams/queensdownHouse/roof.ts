import { Vector3 } from 'three'
import { hipRoof } from '../../kit/buildings/roofs'
import { slope } from '../../kit/buildings/slope'
import type { Covering } from '../../kit/buildings/slope'
import { box } from '../../sculpt/box'
import type { Span } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import type { Sculptor } from '../../sculpt/Sculptor'
import * as F from './finishes'
import { EAVES, MIDDLE, RANGE, WING } from './plan'

/** The eaves kick outwards at a gentler pitch before the roof climbs. */
const KICK = { overhang: 0.052, inset: 0.026, rise: 0.045 }
export const RIDGE = EAVES + 0.35

const tiles = (high: boolean): Covering => ({ finish: F.clayTile, second: F.clayTileDark, lay: 'slates', pitch: high ? 0.026 : 0.07, lift: high ? 0.003 : 0.004 })
const CAPPING = { finish: F.pot, radius: 0.0095 }
const grown = ([from, to]: Span, by: number): Span => [from - by, to + by]
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)

/** A hipped roof with the sweep of the period at its foot, and a boarded underside. */
export function sweptHip(s: Sculptor, x: Span, z: Span, eaves: number, rise: number, high: boolean, kick = KICK): void {
  const covering = tiles(high)
  const [ox, oz] = [grown(x, kick.overhang), grown(z, kick.overhang)]
  const [ix, iz] = [grown(x, -kick.inset), grown(z, -kick.inset)]
  const corners = (sx: Span, sz: Span, y: number) => [v(sx[0], y, sz[1]), v(sx[1], y, sz[1]), v(sx[1], y, sz[0]), v(sx[0], y, sz[0])]
  const [low, top] = [corners(ox, oz, eaves), corners(ix, iz, eaves + kick.rise)]
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4
    slope(s, [low[i], low[next], top[next], top[i]], covering)
    limb(s, low[i], top[i], CAPPING.radius, CAPPING.radius, 5, F.pot)
  }
  hipRoof(s, ix, iz, eaves + kick.rise, rise - kick.rise, covering, CAPPING)
  box(s, grown(x, kick.overhang - 0.008), [eaves - 0.018, eaves - 0.003], grown(z, kick.overhang - 0.008), F.band)
}

/** The curved bay's own low cone, running back into the wing. */
export function bayRoof(s: Sculptor, x: number, z: number, radius: number, rise: number, high: boolean): void {
  const covering = tiles(high)
  const sides = high ? 12 : 6
  const apex = v(x, EAVES + rise, z)
  const rim = (i: number) => {
    const a = (i / sides) * Math.PI - Math.PI / 2
    return v(x + Math.sin(a) * radius, EAVES + 0.001, z + Math.cos(a) * radius)
  }
  for (let i = 0; i < sides; i++) slope(s, [rim(i), rim(i + 1), apex], covering)
  // the ridge that ties it to the hip behind
  for (const side of [-1, 1]) slope(s, [v(x + side * radius, EAVES + 0.001, z), v(x + side * radius, EAVES + 0.001, z - 0.24), v(x, EAVES + rise, z - 0.24), apex], covering)
}

/** Two long hipped wings joined by the middle range. */
export function roofs(s: Sculptor, high: boolean): void {
  const covering = tiles(high)
  for (const side of [-1, 1]) {
    const x = MIDDLE + side * WING.offset
    sweptHip(s, [x - WING.half, x + WING.half], [WING.back, WING.front], EAVES, RIDGE - EAVES + 0.004, high)
  }
  const [from, to] = [MIDDLE - WING.offset, MIDDLE + WING.offset]
  const middle = (RANGE.back + RANGE.front) / 2
  for (const [wall, out] of [[RANGE.front, 1], [RANGE.back, -1]]) {
    const [foot, bend] = [wall + out * KICK.overhang, wall - out * KICK.inset]
    slope(s, [v(from, EAVES, foot), v(to, EAVES, foot), v(to, EAVES + KICK.rise, bend), v(from, EAVES + KICK.rise, bend)], covering)
    slope(s, [v(from, EAVES + KICK.rise, bend), v(to, EAVES + KICK.rise, bend), v(to, RIDGE, middle), v(from, RIDGE, middle)], covering)
  }
  limb(s, v(from, RIDGE, middle), v(to, RIDGE, middle), CAPPING.radius, CAPPING.radius, 5, F.pot)
  box(s, [from, to], [EAVES - 0.018, EAVES - 0.003], [RANGE.back - KICK.overhang + 0.008, RANGE.front + KICK.overhang - 0.008], F.band)
}
