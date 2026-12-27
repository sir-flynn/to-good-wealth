import { BoxGeometry, BufferAttribute, type BufferGeometry, PlaneGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Ring, SpaceKind } from '../../net/protocol'
import type { Preset } from '../../settings/quality'
import { DICE_DECK, DREAM_PLOTS, JOINT, RINGS, STEP_WIDTH, tileOf } from '../layout'
import { KINDS, ringCount } from '../spaces'
import { type Finish, finishOf, hasDarkInlay } from './finishes'
import { iconCell } from './icons'
import { seeded } from './noise'

type Fineness = Pick<Preset, 'detail' | 'surface'>
type Size = [width: number, height: number, depth: number]
type Point = [x: number, y: number, z: number]

const THICKNESS = 0.08
const STONE_SCALE = 0.28
/** How round the edges of a block are, and in how many steps. */
const EDGE = { fine: [1, 0.01], finest: [2, 0.013] } as const
const KERB = { width: 0.07, rise: 0.028 }
const WALKWAY = { width: 0.42, slab: 0.85, top: 0.085 }
const ICON_SHARE = 0.57
const ICON_OFFSET = 0.2

export const RING_NAMES: Ring[] = ['inner', 'outer']

/** Where each point lies on the upper face of its own block, from the middle, and how far that face reaches; nothing on the sides. */
function slabOf(position: BufferGeometry['attributes'][string], normal: BufferGeometry['attributes'][string], w: number, d: number): BufferAttribute {
  const slab = new Float32Array(position.count * 4)
  for (let i = 0; i < position.count; i++) if (normal.getY(i) > 0.5) slab.set([position.getX(i), position.getZ(i), w / 2, d / 2], i * 4)
  return new BufferAttribute(slab, 4)
}

/** Collects stone and timber blocks by finish, then welds each finish into one geometry. */
class Mason {
  private readonly blocks = new Map<Finish, BufferGeometry[]>()
  private readonly random = seeded(23)

  constructor(private readonly fineness: Fineness) {}

  /** The bottom of a block is never seen, so `top` says where its upper face lies. */
  block(finish: Finish, [w, h, d]: Size, [x, top, z]: Point, boards?: 'across' | 'along') {
    const finest = this.fineness.surface === 'finest'
    const box = this.fineness.detail === 'high' ? new RoundedBoxGeometry(w, h, d, ...EDGE[finest ? 'finest' : 'fine']) : new BoxGeometry(w, h, d).toNonIndexed()
    const tone = 0.93 + this.random() * 0.14
    const shiftU = this.random()
    const shiftV = this.random()
    const { position, normal, uv } = box.attributes
    const colours = new Float32Array(position.count * 3).fill(tone)
    const turned = finest && (d > w * 1.5 || (w < d * 1.5 && shiftU > 0.5)) // beds run along a kerb, and either way across a square slab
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
    box.setAttribute('color', new BufferAttribute(colours, 3))
    if (finest) box.setAttribute('slab', slabOf(position, normal, w, d))
    box.translate(x, top - h / 2, z)
    this.blocks.set(finish, [...(this.blocks.get(finish) ?? []), box])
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

function layRing(mason: Mason, ring: Ring) {
  const { across, deep, pitch, top } = RINGS[ring]
  const w = across * pitch
  const d = deep * pitch
  // the base is set back under the paving so the terrace seems to float
  mason.frame('base', w - 0.12, d - 0.12, pitch - 0.24, 0.6, top - THICKNESS)
  mason.frame('base', w - 0.03, d - 0.03, pitch - 0.03, 0.06, top - 0.03)
  mason.frame('light', w + KERB.width * 2, d + KERB.width * 2, KERB.width, THICKNESS + KERB.rise, top + KERB.rise)
  mason.frame('light', w - 2 * pitch, d - 2 * pitch, KERB.width, THICKNESS + KERB.rise, top + KERB.rise)
  KINDS[ring].forEach((kind, i) => {
    const { position: [x, , z], out } = tileOf(ring, i)
    const finish = finishOf(kind)
    const side = pitch - JOINT
    mason.block(finish, [side, THICKNESS, side], [x, top, z], finish === 'deck' ? (out[0] ? 'across' : 'along') : undefined)
  })
}

/** Long slabs laid end to end just above the water, turning square corners. */
function layWalkway(mason: Mason, corners: [number, number][]) {
  for (let i = 1; i < corners.length; i++) {
    const [ax, az] = corners[i - 1]
    const [bx, bz] = corners[i]
    const length = Math.abs(bx - ax) + Math.abs(bz - az)
    const count = Math.round(length / WALKWAY.slab)
    const run = length / count
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count
      const side = run - JOINT
      mason.block('light', ax === bx ? [WALKWAY.width, 0.07, side] : [side, 0.07, WALKWAY.width], [ax + (bx - ax) * t, WALKWAY.top, az + (bz - az) * t])
    }
  }
}

export function buildTerrace(fineness: Fineness): [Finish, BufferGeometry][] {
  const mason = new Mason(fineness)
  RING_NAMES.forEach(ring => layRing(mason, ring))
  const { across, deep, pitch } = RINGS.outer
  // a bathing step runs round the outer terrace, just above the water
  mason.frame('base', across * pitch + 2 * STEP_WIDTH, deep * pitch + 2 * STEP_WIDTH, STEP_WIDTH + 0.1, 0.12, 0.05)
  // three floating pads bridge The Grind to The Good Life
  for (let i = 0; i < 3; i++) mason.block('light', [0.46, 0.07, 0.36], [-4.48, 0.23 + i * 0.045, 1.35 - i * 0.44])
  mason.block('deck', [DICE_DECK.width, 0.1, DICE_DECK.depth], [DICE_DECK.x, DICE_DECK.top, DICE_DECK.z], 'along')
  mason.block('base', [DICE_DECK.width - 0.14, 0.5, DICE_DECK.depth - 0.14], [DICE_DECK.x, DICE_DECK.top - 0.1, DICE_DECK.z])
  for (const { path } of DREAM_PLOTS) layWalkway(mason, path)
  return mason.build()
}

function iconPlane(ring: Ring, index: number, kind: SpaceKind): BufferGeometry {
  const { pitch, top } = RINGS[ring]
  const { position: [x, , z], out } = tileOf(ring, index)
  const plane = iconGeometry(kind, pitch * ICON_SHARE)
  const off = pitch * ICON_OFFSET
  // icons keep facing the front of the board, so they read upright from the usual view
  return plane.translate(x + out[0] * off, top + 0.003, z + out[1] * off)
}

function iconGeometry(kind: SpaceKind, size: number): BufferGeometry {
  const plane = new PlaneGeometry(size, size).rotateX(-Math.PI / 2)
  const [u0, v0, u1, v1] = iconCell(kind)
  const uv = plane.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i))
  return plane
}

export function buildInlays(dark: boolean): BufferGeometry {
  const planes = RING_NAMES.flatMap(ring =>
    Array.from({ length: ringCount(ring) }, (_, i) => i)
      .filter(i => hasDarkInlay(KINDS[ring][i]) === dark)
      .map(i => iconPlane(ring, i, KINDS[ring][i])))
  const merged = mergeGeometries(planes)
  planes.forEach(plane => plane.dispose())
  return merged
}

/** The lamplight that marks the active space: its icon, ready to lie over the inlay, and the line round its edge. */
export const buildLitIcon = (ring: Ring, index: number) => iconPlane(ring, index, KINDS[ring][index])

export function buildOutline(size: number): BufferGeometry {
  const t = 0.04
  const bars = [-1, 1].flatMap(s => [
    new BoxGeometry(size + t, 0.022, t).translate(0, 0, (s * size) / 2),
    new BoxGeometry(t, 0.022, size - t).translate((s * size) / 2, 0, 0),
  ])
  const merged = mergeGeometries(bars)
  bars.forEach(bar => bar.dispose())
  return merged
}
