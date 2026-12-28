import { BoxGeometry, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Ring, SpaceKind } from '../../net/protocol'
import { painted } from '../painted'
import { KINDS, type Spot } from '../spaces'

const WIDTH = 0.22
const LENGTH = 0.3
const THICK = 0.014
/** Leans towards the front of the board, as the icons face, so that it can be read from the usual view. */
const LEAN = 0.6
const BRONZE = '#c39a78'
const ENGRAVED = '#3a2433'
/** How far down the sheet each line of writing is, how thick it is and how far it runs. */
const LINES = [[-0.09, 0.036, 0.09], [-0.02, 0.022, 0.15], [0.035, 0.022, 0.11], [0.09, 0.022, 0.135]] as const

const spacesOf = (ring: Ring, wanted: SpaceKind): Spot[] => KINDS[ring].flatMap((kind, pos) => (kind === wanted ? [{ ring, pos }] : []))

/** Where nobody pays more than half any longer. */
export const HALVED: Spot[] = [...spacesOf('inner', 'bill'), ...spacesOf('outer', 'setback')]

/** A small copy of the sheet on the pillar box, propped up on its far edge. */
export function buildPlainBillMark(): BufferGeometry {
  const sheet = painted(new RoundedBoxGeometry(WIDTH, THICK, LENGTH, 1, 0.005), BRONZE)
  const lines = LINES.map(([z, tall, long]) =>
    painted(new BoxGeometry(long, 0.004, tall).toNonIndexed().translate((long - 0.15) / 2, THICK / 2, z), ENGRAVED))
  const parts = [sheet, ...lines]
  const mark = mergeGeometries(parts)
  parts.forEach(part => part.dispose())
  return mark.rotateX(LEAN).translate(0, (Math.sin(LEAN) * LENGTH + Math.cos(LEAN) * THICK) / 2, 0)
}
