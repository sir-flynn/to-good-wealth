import { MathUtils, type PerspectiveCamera, Vector3 } from 'three'
import type { Layout } from '../../../ui/useLayout'
import { type Insets, NO_INSETS } from '../../camera/framing'

const RAD = Math.PI / 180
const STEEP = -0.6

/** What the player sees: where the camera is, and which part of the window no panel covers. */
export class Outlook {
  insets: Insets = NO_INSETS
  layout: Layout = 'laptop'
  width = 1
  height = 1

  constructor(private readonly camera: PerspectiveCamera) {}

  /** The share of the window's height left clear. */
  get clear() { return Math.max(0.15, (this.height - this.insets.top - this.insets.bottom) / this.height) }

  /**
   * A point in the air seen at a place in the clear part of the window, -1 to 1 across and 0 to 1 from the bottom to the top. It is as
   * far off as asked unless that would put it lower than `least` above the water.
   */
  aim(across: number, up: number, far: number, least: number): Vector3 {
    const { insets: { left, right, top }, width, height } = this
    const x = left + ((width - left - right) * (across + 1)) / 2
    const y = top + height * this.clear * (1 - up)
    const { position } = this.camera
    const ray = new Vector3((x / width) * 2 - 1, 1 - (y / height) * 2, 0.5).unproject(this.camera).sub(position).normalize()
    const drop = Math.max(0, position.y - least)
    return ray.multiplyScalar(ray.y < 0 ? Math.min(far, drop / -ray.y) : far).add(position)
  }

  /** Where something stands across the clear part of the window, -1 to 1. */
  across(at: Vector3): number {
    const { insets: { left, right }, width } = this
    const x = ((at.clone().project(this.camera).x + 1) / 2) * width
    return MathUtils.clamp(((x - left) / Math.max(1, width - left - right)) * 2 - 1, -1, 1)
  }

  /** The size at this place of something that takes up a share of the clear height. */
  sized(share: number, at: Vector3): number {
    return at.distanceTo(this.camera.position) * Math.tan((this.camera.fov / 2) * RAD) * 2 * this.clear * share
  }

  /** Whether the board is seen from high above, as on an upright phone: no sky, and open water in front of the board instead of behind it. */
  get steep() { return this.camera.getWorldDirection(new Vector3()).y < STEEP }

  distance(at: Vector3) { return at.distanceTo(this.camera.position) }

  /** Where the player's money is on this layout, just under the edge of its panel. */
  money(from: Vector3): Vector3 {
    const near = this.distance(from) * 0.75
    if (this.layout === 'portrait') return this.aim(-0.55, -0.06, near, 0)
    return this.aim(1.06, this.layout === 'landscape' ? 0.92 : 0.2, near, 0)
  }
}
