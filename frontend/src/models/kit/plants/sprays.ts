import { IcosahedronGeometry, Matrix4, Vector3 } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import { bark } from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'

const GOLDEN_ANGLE = 2.399

const onSphere = (i: number, count: number) => {
  const y = 1 - (2 * (i + 0.5)) / count
  const r = Math.sqrt(1 - y * y)
  return new Vector3(Math.cos(i * GOLDEN_ANGLE) * r, y, Math.sin(i * GOLDEN_ANGLE) * r)
}

/** A rounded mass of foliage: an uneven core with leaves standing off it. */
export function sprayFoliage(s: Sculptor, centre: Vector3, size: Vector3, leaves: number, core: number, finish: Finish, random: Random): void {
  const base = new IcosahedronGeometry(1, core)
  base.deleteAttribute('normal')
  base.deleteAttribute('uv')
  const geometry = mergeVertices(base)
  const position = geometry.getAttribute('position')
  for (let i = 0; i < position.count; i++) {
    const swell = 0.84 + random() * 0.22
    position.setXYZ(i, position.getX(i) * size.x * swell, position.getY(i) * size.y * swell, position.getZ(i) * size.z * swell)
  }
  geometry.computeVertexNormals()
  s.add(geometry, finish, new Matrix4().setPosition(centre))
  const reach = (size.x + size.y + size.z) / 3
  for (let i = 0; i < leaves; i++) {
    const out = onSphere(i, leaves)
    const root = centre.clone().add(out.clone().multiply(size).multiplyScalar(0.9))
    // each spray lies along the surface and is shaded like it, so the outline stays soft
    const heading = new Vector3(random() - 0.5, random() - 0.6, random() - 0.5).cross(out).normalize().addScaledVector(out, 0.3 + random() * 0.4)
    const side = new Vector3().crossVectors(out, heading).normalize().multiplyScalar(reach * 0.15)
    const tip = root.clone().addScaledVector(heading, reach * 0.44)
    const belly = root.clone().lerp(tip, 0.45)
    const normal = out.clone().addScaledVector(heading, (random() - 0.5) * 0.5).normalize()
    const [a, b, c, d] = [root, belly.clone().add(side), tip, belly.clone().sub(side)].map((p) => s.vertex(p, normal, finish))
    s.quad(d, c, b, a)
  }
}

/** A spreading broadleaf tree: oak, orange or anything else with a round head. */
export function broadleaf(s: Sculptor, root: Vector3, height: number, spread: number, high: boolean, finish: Finish, random: Random): void {
  const fork = root.clone().add(new Vector3(0, height * 0.42, 0))
  limb(s, root, fork, height * 0.05, height * 0.035, high ? 7 : 5, bark)
  const heads = high ? 6 : 4
  for (let i = 0; i < heads; i++) {
    const turn = (i / (heads - 1)) * Math.PI * 2 + random() * 0.5
    const away = i === 0 ? 0 : spread * 0.52
    const centre = root.clone().add(new Vector3(Math.cos(turn) * away, height * (i === 0 ? 0.78 : 0.56 + random() * 0.12), Math.sin(turn) * away))
    limb(s, fork, centre, height * 0.025, height * 0.01, 4, bark)
    const size = spread * (i === 0 ? 0.62 : 0.5)
    sprayFoliage(s, centre, new Vector3(size, Math.min(size, height * 0.24), size), high ? 170 : 34, 0, finish, random)
  }
}

/** An Italian cypress: one tall flame of upright foliage. */
export function cypress(s: Sculptor, root: Vector3, height: number, high: boolean, finish: Finish, random: Random): void {
  limb(s, root, root.clone().add(new Vector3(0, height * 0.1, 0)), height * 0.02, height * 0.02, 5, bark)
  const width = (t: number) => height * 0.085 * Math.sin(Math.PI * Math.min(1, 0.14 + t * 0.86)) ** 0.7
  const steps = high ? 6 : 3
  for (let i = 0; i < steps; i++) {
    const [low, top] = [i / steps, (i + 1) / steps]
    const y = (t: number) => root.clone().add(new Vector3(0, height * (0.05 + t * 0.95), 0))
    limb(s, y(low), y(top), width(low) * 0.86, width(top) * 0.86, high ? 8 : 6, finish)
  }
  const leaves = high ? 70 : 16
  for (let i = 0; i < leaves; i++) {
    const t = (i + random()) / leaves
    const turn = i * GOLDEN_ANGLE
    const from = root.clone().add(new Vector3(Math.cos(turn) * width(t) * 0.75, height * (0.03 + t * 0.9), Math.sin(turn) * width(t) * 0.75))
    leaf(s, from, from.clone().add(new Vector3(Math.cos(turn) * height * 0.022, height * 0.09, Math.sin(turn) * height * 0.022)), height * 0.045, finish)
  }
}

interface ConiferOptions {
  high: boolean
  finish: Finish
  /** Settled snow on the upper side of each branch. */
  snow?: Finish
}

/** A pine or spruce: whorls of drooping branches, widest at the foot. */
export function conifer(s: Sculptor, root: Vector3, height: number, spread: number, { high, finish, snow }: ConiferOptions, random: Random): void {
  limb(s, root, root.clone().add(new Vector3(0, height * 0.9, 0)), height * 0.026, height * 0.006, 5, bark)
  const tiers = high ? 11 : 6
  const branches = high ? 11 : 6
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1)
    const reach = spread * (1 - t * 0.86) * (0.9 + random() * 0.2)
    const y = root.y + height * (0.15 + t * 0.74)
    for (let i = 0; i < branches; i++) {
      const turn = ((i + tier * 0.5) / branches) * Math.PI * 2 + random() * 0.2
      const out = reach * (0.84 + random() * 0.3)
      // fewer tiers at low detail, so each hangs further to hide the trunk
      const from = new Vector3(root.x, y + height * (high ? 0.07 : 0.13), root.z)
      const tip = new Vector3(root.x + Math.cos(turn) * out, y - height * 0.045 * (1 - t * 0.6), root.z + Math.sin(turn) * out)
      const width = reach * (high ? 0.62 : 0.95)
      leaf(s, from, tip, width, finish)
      if (snow && (i + tier) % 3 > 0) {
        const raise = new Vector3(0, height * 0.007, 0)
        leaf(s, from.clone().add(raise), from.clone().lerp(tip, 0.86).add(raise), width * 0.6, snow)
      }
    }
  }
  const peak = new Vector3(root.x, root.y + height, root.z)
  limb(s, new Vector3(root.x, root.y + height * 0.84, root.z), peak, spread * 0.15, 0.001, 5, snow ?? finish)
}
