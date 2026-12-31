import { BoxGeometry, type BufferGeometry, PlaneGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Ring, SpaceKind } from '../../net/protocol'
import { DICE_DECK, JOINT, RINGS, STEP_WIDTH, tileOf } from '../layout'
import { KINDS, ringCount } from '../spaces'
import { type Finish, finishOf, hasDarkInlay } from './finishes'
import { iconCell } from './icons'
import { type Fineness, Mason } from './mason'


const THICKNESS = 0.08
const KERB = { width: 0.07, rise: 0.028 }
export const ICON_SHARE = 0.57
export const ICON_OFFSET = 0.2

export const RING_NAMES: Ring[] = ['inner', 'outer']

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
    mason.block(finish, [side, THICKNESS, side], [x, top, z], finish === 'deck' ? { boards: out[0] ? 'across' : 'along' } : {})
  })
}

export function buildTerrace(fineness: Fineness): [Finish, BufferGeometry][] {
  const mason = new Mason(fineness)
  RING_NAMES.forEach(ring => layRing(mason, ring))
  const { across, deep, pitch } = RINGS.outer
  // a bathing step runs round the outer terrace, just above the water
  mason.frame('base', across * pitch + 2 * STEP_WIDTH, deep * pitch + 2 * STEP_WIDTH, STEP_WIDTH + 0.1, 0.12, 0.05)
  // three floating pads bridge The Grind to The Good Life
  for (let i = 0; i < 3; i++) mason.block('light', [0.46, 0.07, 0.36], [-4.48, 0.23 + i * 0.045, 1.35 - i * 0.44])
  mason.block('deck', [DICE_DECK.width, 0.1, DICE_DECK.depth], [DICE_DECK.x, DICE_DECK.top, DICE_DECK.z], { boards: 'along' })
  mason.block('base', [DICE_DECK.width - 0.14, 0.5, DICE_DECK.depth - 0.14], [DICE_DECK.x, DICE_DECK.top - 0.1, DICE_DECK.z])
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
