import { Matrix4, SphereGeometry, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import type { Finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import * as P from '../../sculpt/palette'
import { revolve } from '../../kit/turned/creased'
import type { ProfilePoint } from '../../kit/turned/creased'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { flagCloth, rough, sand, turf } from './finishes'
import type { Bunker } from './links'
import { BASE, turfAt } from './links'

/** A pot bunker: raked sand at the bottom of a wall of stacked turf. */
export function potBunker(s: Sculptor, { at, radius }: Bunker, high: boolean): void {
  const [x, z] = at
  const rim = turfAt(x, z) - BASE + 0.012
  const layers = high ? 6 : 3
  const steps: ProfilePoint[] = []
  for (let i = 0; i < layers; i++) {
    const [r, y] = [radius * (0.8 + (0.12 * i) / layers), 0.022 + ((rim - 0.022) * i) / layers]
    steps.push([r - 0.004, y], [r + 0.004, y + (rim - 0.022) / layers - 0.003])
  }
  // seen from inside, so the profile runs from the rim down
  revolve(s, [[radius + 0.055, rim - 0.024], [radius + 0.02, rim], ...steps.reverse()], high ? 26 : 14, turf, new Matrix4().setPosition(x, BASE, z))
  revolve(s, [[radius * 0.84, 0.04], [radius * 0.5, 0.024], [0.001, 0.02]], high ? 26 : 14, sand, new Matrix4().setPosition(x, BASE, z))
}

export function pin(s: Sculptor, x: number, z: number, high: boolean): void {
  const y = turfAt(x, z) + 0.01
  revolve(s, [[0.022, 0], [0.022, 0.003], [0.001, 0.0035]], high ? 12 : 7, P.bronze, new Matrix4().setPosition(x, y + 0.001, z))
  limb(s, new Vector3(x, y, z), new Vector3(x, y + 0.46, z), 0.006, 0.005, 5, P.plaster)
  // the flag streams in the sea wind, in three folds
  const folds = 4
  const strip = (i: number, down: number) => new Vector3(x + (i / folds) * 0.17, y + 0.455 - down * 0.11 - (i / folds) * 0.02, z + Math.sin((i / folds) * 5) * 0.018)
  for (let i = 0; i < folds; i++) {
    const [a, b, c, d] = [strip(i, 1), strip(i + 1, 1), strip(i + 1, 0), strip(i, 0)]
    const normal = b.clone().sub(a).cross(d.clone().sub(a)).normalize()
    const ids = [a, b, c, d].map((p) => s.vertex(p, normal, flagCloth))
    s.quad(ids[0], ids[1], ids[2], ids[3])
  }
}

export function ball(s: Sculptor, x: number, y: number, z: number, high: boolean): void {
  s.add(new SphereGeometry(0.013, high ? 10 : 6, high ? 8 : 4), P.linen, new Matrix4().setPosition(x, y + 0.012, z))
}

/** A stand bag leaning on its legs, with clubs showing at the top. */
export function golfBag(s: Sculptor, x: number, z: number, turn: number, cloth: Finish, high: boolean): void {
  const lean = new Matrix4().makeRotationY(turn).multiply(new Matrix4().makeRotationX(-0.32)).setPosition(x, turfAt(x, z) - 0.008, z)
  revolve(s, [[0.001, 0], [0.034, 0.002], [0.036, 0.03], [0.031, 0.09], [0.039, 0.16], [0.039, 0.172], [0.031, 0.165], [0.001, 0.15]], high ? 12 : 7, cloth, lean)
  box(s, [-0.026, 0.026], [0.025, 0.085], [0.024, 0.05], cloth, { matrix: lean, bevel: high ? 0.006 : 0 })
  const at = (px: number, py: number, pz: number) => new Vector3(px, py, pz).applyMatrix4(lean)
  for (const side of [-1, 1]) limb(s, at(side * 0.02, 0.14, -0.03), at(side * 0.06, 0.035, -0.105), 0.004, 0.004, 3, P.bronze)
  const clubs = high ? 6 : 3
  for (let i = 0; i < clubs; i++) {
    const angle = (i / clubs) * Math.PI * 2 + turn
    const [cx, cz, top] = [Math.sin(angle) * 0.02, Math.cos(angle) * 0.02, 0.215 + (i % 3) * 0.018]
    limb(s, at(cx, 0.15, cz), at(cx * 1.3, top, cz * 1.3), 0.0028, 0.0028, 3, P.linen)
    if (i % 3 === 0) s.add(new SphereGeometry(0.014, 6, 4), P.timberDark, new Matrix4().setPosition(at(cx * 1.5, top, cz * 1.5)))
    else box(s, [cx * 1.3 - 0.004, cx * 1.3 + 0.014], [top - 0.008, top + 0.01], [cz * 1.3 - 0.003, cz * 1.3 + 0.003], P.hullWhite, { matrix: lean })
  }
}

/** A tuft of marram grass, bent by the wind off the bay. */
export function marram(s: Sculptor, x: number, z: number, blades: number, random: Random): void {
  const root = new Vector3(x, turfAt(x, z) - 0.004, z)
  for (let i = 0; i < blades; i++) {
    const angle = i * 2.4
    const from = root.clone().add(new Vector3(Math.sin(angle) * 0.012, 0, Math.cos(angle) * 0.012))
    const tip = from.clone().add(new Vector3(Math.sin(angle) * 0.03 + 0.02, 0.05 + random() * 0.04, Math.cos(angle) * 0.03))
    leaf(s, from, tip, 0.01, rough)
  }
}
