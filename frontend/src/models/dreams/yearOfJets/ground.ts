import { Matrix4, Vector3 } from 'three'
import { box } from '../../sculpt/box'
import { limb } from '../../sculpt/organic'
import { bulb, plaster, timberDeck, warmWall } from '../../sculpt/palette'
import { revolve } from '../../kit/turned/creased'
import type { Sculptor } from '../../sculpt/Sculptor'
import { sheet } from '../../sculpt/sheet'
import { darkMetal, tyre } from './finishes'
import { LENGTH, skin } from './fuselage'

const DOOR = 4.75
const forward = (aft: number) => LENGTH / 2 - aft

function wheel(s: Sculptor, x: number, z: number, radius: number, width: number, sides: number): void {
  const place = new Matrix4().makeRotationZ(Math.PI / 2).setPosition(x + width / 2, radius, z)
  revolve(s, [[0.001, 0], [radius * 0.5, 0], [radius * 0.92, 0], [radius, width * 0.25], [radius, width * 0.75], [radius * 0.92, width], [0.001, width]], sides, tyre, place)
  revolve(s, [[radius * 0.5, -0.02], [radius * 0.5, width + 0.02], [0.001, width + 0.03]], sides, plaster, place)
}

export function landingGear(s: Sculptor, high: boolean): void {
  const sides = high ? 14 : 8
  for (const [x, aft, radius, height] of [[0, 3.4, 0.36, 1.5], [-2.1, 16.4, 0.52, 1.75], [2.1, 16.4, 0.52, 1.75]]) {
    limb(s, new Vector3(x, radius, forward(aft)), new Vector3(x, height, forward(aft)), 0.11, 0.14, 6, darkMetal)
    for (const side of [-1, 1]) wheel(s, x + side * radius * 0.62 - radius * 0.26, forward(aft), radius, radius * 0.52, sides)
  }
}

/** The front door let down as its own flight of steps, with light spilling from the cabin. */
export function airstair(s: Sculptor, high: boolean): void {
  sheet(s, 8, 1, (u, v) => skin(DOOR - 0.5 + v, 0.78 + u * 1.12, 0.05), warmWall)
  sheet(s, 8, 1, (u, v) => skin(DOOR - 0.6 + v * 1.2, 0.72 + u * 1.22, 0.025), darkMetal)
  const sill = new Vector3(1.3, 1.95, forward(DOOR))
  const foot = new Vector3(3.35, 0.12, forward(DOOR))
  const treads = high ? 7 : 5
  for (let i = 0; i < treads; i++) {
    const at = sill.clone().lerp(foot, (i + 0.6) / treads)
    box(s, [at.x - 0.17, at.x + 0.17], [at.y - 0.05, at.y + 0.02], [at.z - 0.42, at.z + 0.42], timberDeck)
    box(s, [at.x + 0.15, at.x + 0.18], [at.y - 0.05, at.y], [at.z - 0.36, at.z + 0.36], bulb)
  }
  const down = Math.atan2(foot.y - sill.y, foot.x - sill.x)
  const slope = new Matrix4().makeRotationZ(down).setPosition(sill.x, sill.y - 0.1, sill.z)
  box(s, [0, sill.distanceTo(foot)], [-0.09, -0.02], [-0.47, 0.47], darkMetal, { matrix: slope })
  for (const z of [-0.46, 0.46]) {
    const rise = new Vector3(0, 0.85, z)
    limb(s, sill.clone().add(rise), foot.clone().add(rise), 0.03, 0.03, 4, darkMetal)
    for (const t of [0.05, 0.5, 0.96]) {
      const base = sill.clone().lerp(foot, t).add(new Vector3(0, -0.05, z))
      limb(s, base, base.clone().add(new Vector3(0, 0.9, 0)), 0.025, 0.025, 4, darkMetal)
    }
  }
}

