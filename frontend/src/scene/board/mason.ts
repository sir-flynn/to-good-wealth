import { BoxGeometry, BufferAttribute, type BufferGeometry, ExtrudeGeometry, Shape, Vector2 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Preset } from '../../settings/quality'
import type { Finish } from './finishes'
import type { Spot } from './line'
import { seeded } from './noise'

export type Fineness = Pick<Preset, 'detail' | 'surface'>
type Size = [width: number, height: number, depth: number]
type Point = [x: number, y: number, z: number]

const STONE_SCALE = 0.28
/** How round the edges of a block are, and in how many steps. */
const EDGE = { fine: [1, 0.01], finest: [2, 0.013] } as const

/** Where each point lies on the upper face of its own block, from the middle, and how far that face reaches; nothing on the sides. */
function slabOf(position: BufferGeometry['attributes'][string], normal: BufferGeometry['attributes'][string], w: number, d: number): BufferAttribute {
  const slab = new Float32Array(position.count * 4)
  for (let i = 0; i < position.count; i++) if (normal.getY(i) > 0.5) slab.set([position.getX(i), position.getZ(i), w / 2, d / 2], i * 4)
  return new BufferAttribute(slab, 4)
}

/** Collects stone and timber blocks by finish, then welds each finish into one geometry. */
export class Mason {
  private readonly blocks = new Map<Finish, BufferGeometry[]>()
  private readonly random = seeded(23)
  /** Done to every part once it has its place, such as bending it along a causeway. */
  shape: (part: BufferGeometry) => BufferGeometry = part => part

  /** `edges`: far more blocks than the terrace has can do without the finest. */
  constructor(private readonly fineness: Fineness, private readonly edges: keyof typeof EDGE = fineness.surface === 'finest' ? 'finest' : 'fine') {}

  /** The bottom of a block is never seen, so `top` says where its upper face lies. `cuts` leaves its edges square and parts it along z, so that it can be bent. */
  block(finish: Finish, [w, h, d]: Size, [x, top, z]: Point, { boards, cuts = 0 }: { boards?: 'across' | 'along'; cuts?: number } = {}) {
    const box = this.fineness.detail === 'high' && !cuts ? new RoundedBoxGeometry(w, h, d, ...EDGE[this.edges]) : new BoxGeometry(w, h, d, 1, 1, Math.max(1, cuts)).toNonIndexed()
    this.lay(finish, box, [w, d], boards, [x, top - h / 2, z])
  }

  /** A flat stone of any outline, from `foot` up to `top`. */
  plate(finish: Finish, outline: Spot[], foot: number, top: number) {
    const stone = new ExtrudeGeometry(new Shape(outline.map(([x, z]) => new Vector2(x, -z))), { depth: top - foot, bevelEnabled: false })
    this.lay(finish, stone.rotateX(-Math.PI / 2), [100, 100], undefined, [0, foot, 0]) // no edge near enough to gather dust along
  }

  /** Gives a part its own piece of the texture and a tone of its own, and puts it in its place. */
  lay(finish: Finish, part: BufferGeometry, [w, d]: [width: number, depth: number], boards?: 'across' | 'along', at: Point = [0, 0, 0]) {
    const finest = this.fineness.surface === 'finest'
    const tone = 0.93 + this.random() * 0.14
    const shiftU = this.random()
    const shiftV = this.random()
    const { position, normal, uv } = part.attributes
    const colours = new Float32Array(position.count * 3).fill(tone)
    const turned = finest && shiftU > 0.5 // so that the beds of one slab never run on into the next
    for (let i = 0; i < position.count; i++) {
      const flat = Math.abs(normal.getY(i)) > 0.5
      const side = Math.abs(normal.getX(i)) > 0.5
      const u = !flat && side ? position.getZ(i) : position.getX(i)
      const v = flat ? position.getZ(i) : position.getY(i)
      if (!boards && flat && turned) uv.setXY(i, v * STONE_SCALE + shiftV, u * STONE_SCALE + shiftU)
      else if (!boards) uv.setXY(i, u * STONE_SCALE + shiftU, v * STONE_SCALE + shiftV)
      else if (boards === 'along') uv.setXY(i, u / w + 0.5, v / d + 0.5)
      else uv.setXY(i, v / d + 0.5, u / w + 0.5)
    }
    part.setAttribute('color', new BufferAttribute(colours, 3))
    if (finest) part.setAttribute('slab', slabOf(position, normal, w, d))
    this.blocks.set(finish, [...(this.blocks.get(finish) ?? []), this.shape(part.translate(...at))])
  }

  /** A square-cornered run of four blocks round the edge of a w by d rectangle. */
  frame(finish: Finish, w: number, d: number, thick: number, h: number, top: number) {
    for (const s of [-1, 1]) {
      this.block(finish, [w, h, thick], [0, top, (s * (d - thick)) / 2])
      this.block(finish, [thick, h, d - 2 * thick], [(s * (w - thick)) / 2, top, 0])
    }
  }

  build(): [Finish, BufferGeometry][] {
    return [...this.blocks].map(([finish, parts]) => {
      const merged = mergeGeometries(parts)
      parts.forEach(part => part.dispose())
      return [finish, merged]
    })
  }
}
