import { type BufferGeometry, Euler, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { block } from './block'
import { type Detail, type Finish, FINISHES } from './finishes'
import { brim, type Corner, flowing, folded, type Frame, hull, type Knot, limb, loft, type Point, sail, type Section, slab, turned } from './surfaces'

type Triple = readonly [number, number, number]
interface Placement { at?: Triple; turn?: Triple; scale?: Triple }
interface Mesh extends Placement { rings?: number; around?: number }
interface Cut extends Placement { bevel?: number; smooth?: number }

/** Pieces are drawn in hundredths of a board unit, nose towards +z, standing on y = 0. */
const UNIT = 0.01
/** How finely curves are cut, against the numbers each piece asks for at high detail. */
const FACETS = { low: 0.6, finest: 2.2 }
const SIDEWAYS: Triple = [0, -Math.PI / 2, 0]
const FLAT: Triple = [Math.PI / 2, 0, 0]
const UPRIGHT: Triple = [0, 0, 0]

export class Sculpture {
  private readonly parts = new Map<Finish, BufferGeometry[]>()

  constructor(private readonly detail: Detail) {}

  body(finish: Finish, sections: readonly Section[], { rings = 16, around = 14, ...place }: Mesh = {}) {
    this.add(finish, loft(sections, this.count(rings), this.count(around)), place)
  }

  hull(finish: Finish, frames: readonly Frame[], { rings = 14, around = 10, ...place }: Mesh = {}) {
    this.add(finish, hull(frames, this.count(rings), this.count(around)), place)
  }

  limb(finish: Finish, knots: readonly Knot[], { rings = 6, around = 7, ...place }: Mesh = {}) {
    this.add(finish, limb(knots, this.count(rings), this.count(around)), place)
  }

  rod(finish: Finish, from: Triple, to: Triple, radius: number) {
    this.add(finish, limb([[...from, radius], [...to, radius]], 1, this.count(6)))
  }

  turned(finish: Finish, profile: readonly Point[], { around = 16, ...place }: Mesh = {}) {
    this.add(finish, turned(profile, this.count(around)), place)
  }

  brim(finish: Finish, profile: readonly Point[], curl: number, { around = 32, ...place }: Mesh = {}) {
    this.add(finish, brim(profile, this.count(around), curl), place)
  }

  sail(finish: Finish, corners: readonly [Corner, Corner, Corner], belly: number, roach = 0) {
    this.add(finish, sail(corners, belly, roach, this.count(6)))
  }

  /** One segment of a turned form, for panels in alternating finishes. */
  gore(finish: Finish, profile: readonly Point[], from: number, sweep: number, around: number) {
    this.add(finish, turned(profile, this.count(around), from, sweep))
  }

  /** A slab whose outline is drawn from the side as [z, y]. */
  profile(finish: Finish, outline: readonly Point[], width: number, cut: Cut = {}) {
    this.cut(finish, outline, width, cut, SIDEWAYS)
  }

  /** A slab whose outline is drawn from above as [x, z]; `at` is the middle of its thickness. */
  plan(finish: Finish, outline: readonly Point[], height: number, cut: Cut = {}) {
    this.cut(finish, outline, height, cut, FLAT)
  }

  /** A slab whose outline is drawn from the front as [x, y]. */
  face(finish: Finish, outline: readonly Point[], depth: number, cut: Cut = {}) {
    this.cut(finish, outline, depth, cut, UPRIGHT)
  }

  box(finish: Finish, size: Triple, at: Triple, { radius = 0.8, turn }: { radius?: number; turn?: Triple } = {}) {
    const limit = Math.min(...size) / 2.01
    this.add(finish, block(size, Math.min(radius, limit)), { at, turn })
  }

  ball(finish: Finish, scale: Triple, at: Triple, { around = 12, turn }: { around?: number; turn?: Triple } = {}) {
    const n = Math.max(5, this.count(around))
    this.add(finish, new SphereGeometry(1, n, Math.ceil(n * 0.6)), { at, scale, turn })
  }

  /** Crisp paper: flat triangles, visible from both faces. */
  folded(finish: Finish, triangles: readonly (readonly Triple[])[]) {
    this.add(finish, folded(triangles))
  }

  /** A tyre with a dished metal hub on the outer face, or on both when it runs down the middle; axle along x. */
  wheel(x: number, y: number, z: number, radius: number, width: number) {
    const lay = (side: number) => ({ around: 14, at: [x, y, z], turn: [0, 0, (-side * Math.PI) / 2] }) as const
    const outer = Math.sign(x) || 1
    const half = width / 2
    const tread = [[radius, -half], [radius, half * 0.4], [radius * 0.62, half]] as const
    this.turned('glass', x ? [[0, -half], ...tread] : [[radius * 0.62, -half], ...tread], lay(outer))
    for (const side of x ? [outer] : [-1, 1]) {
      this.turned('metal', [[radius * 0.64, half], [radius * 0.2, half * 0.8], [0, half * 1.1]], lay(side))
    }
  }

  /** The slim desk stand shared by pieces that fly. */
  stand(height: number, z = 0) {
    this.turned('dusk', [[9, 0], [9, 0.9], [8.2, 1.7], [0, 1.9]], { around: 20, at: [0, 0, z] })
    this.rod('metal', [0, 1.6, z], [0, height, z], 0.75)
  }

  build(): BufferGeometry {
    const used = FINISHES.filter((finish) => this.parts.has(finish))
    const merged = mergeGeometries(used.map((finish) => mergeGeometries(this.parts.get(finish) ?? [])), true)
    merged.groups.forEach((group, i) => { group.materialIndex = FINISHES.indexOf(used[i]) })
    merged.scale(UNIT, UNIT, UNIT)
    merged.computeBoundingSphere()
    return merged
  }

  private count(n: number) {
    return this.detail === 'high' ? n : Math.max(3, Math.ceil(n * FACETS[this.detail]))
  }

  private cut(finish: Finish, outline: readonly Point[], thickness: number, { bevel = 0.6, smooth, ...place }: Cut, lay: Triple) {
    const points = smooth ? flowing(outline, this.count(smooth)) : outline
    const geometry = slab(points, thickness, bevel, this.detail === 'finest' ? 3 : 1)
    // Laying flat about x maps y to z; laying sideways about y maps x to z.
    geometry.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...lay)))
    this.add(finish, geometry, place)
  }

  private add(finish: Finish, source: BufferGeometry, { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1] }: Placement = {}) {
    const geometry = source.index ? source.toNonIndexed() : source
    geometry.deleteAttribute('uv')
    geometry.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...scale)))
    const parts = this.parts.get(finish)
    if (parts) parts.push(geometry)
    else this.parts.set(finish, [geometry])
  }
}

/** Runs once for each side of a symmetrical piece. */
export function bothSides(make: (side: -1 | 1) => void) {
  make(-1)
  make(1)
}
