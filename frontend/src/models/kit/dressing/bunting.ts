import { Vector3 } from 'three'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { limb } from '../../sculpt/organic'
import { bulb, linen } from '../../sculpt/palette'
import type { Sculptor } from '../../sculpt/Sculptor'
import { turned } from '../turned/smooth'

const cord = finish('#4a3654', 0.9)
const CLOTH = [linen, finish('#9a5262', 0.9), finish('#6a6496', 0.9), finish('#c49a78', 0.9)]

/** Points along a cord hanging between two posts, `sag` below the straight line at its middle. */
const hang = (from: Vector3, to: Vector3, sag: number) => (t: number) =>
  from.clone().lerp(to, t).add(new Vector3(0, -4 * sag * t * (1 - t), 0))

function string(s: Sculptor, from: Vector3, to: Vector3, sag: number, pieces: number): (t: number) => Vector3 {
  const at = hang(from, to, sag)
  for (let i = 0; i < pieces; i++) limb(s, at(i / pieces), at((i + 1) / pieces), 0.0025, 0.0025, 3, cord)
  return at
}

/** A string of small cloth pennants. */
export function bunting(s: Sculptor, from: Vector3, to: Vector3, sag: number, flags: number, size = 0.05): void {
  const at = string(s, from, to, sag, Math.ceil(flags / 2))
  const along = to.clone().sub(from).normalize()
  const normal = new Vector3(-along.z, 0, along.x)
  for (let i = 0; i < flags; i++) {
    const middle = at((i + 0.5) / flags)
    const cloth: Finish = CLOTH[i % CLOTH.length]
    const corner = (x: number, y: number) => s.vertex(middle.clone().addScaledVector(along, x * size).add(new Vector3(0, y * size, 0)), normal, cloth)
    s.triangle(corner(-0.42, 0), corner(0, -1.1), corner(0.42, 0))
  }
}

/** A string of small round lamps. */
export function festoon(s: Sculptor, from: Vector3, to: Vector3, sag: number, lamps: number): void {
  const at = string(s, from, to, sag, Math.ceil(lamps / 2))
  for (let i = 0; i < lamps; i++) {
    const p = at((i + 0.5) / lamps)
    turned(s, [[0, -0.022], [0.011, -0.012], [0.007, 0]], p, lamps > 6 ? 5 : 4, bulb)
  }
}
