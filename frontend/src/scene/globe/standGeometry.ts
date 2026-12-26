import { type BufferGeometry, CircleGeometry, LatheGeometry, RingGeometry, Vector2 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const PLINTH_TOP = 0.16

type Outline = [radius: number, y: number][]
const turned = (outline: Outline, sides: number) => new LatheGeometry(outline.map(([r, y]) => new Vector2(r, y)), sides)

/** Turned from one piece: a stepped foot, a narrow waist, and a cup that follows the curve of the globe. */
const FOOT: Outline = [
  [0.6, 0], [0.6, 0.018], [0.588, 0.028], [0.53, 0.03], [0.524, 0.044], [0.46, 0.052], [0.4, 0.068], [0.375, 0.092], [0.385, 0.116],
  [0.43, 0.14], [0.5, 0.17], [0.548, 0.198], [0.572, 0.216], [0.574, 0.232], [0.562, 0.24], [0.54, 0.236],
]

const COMPASS = { inner: 0.8, outer: 0.826, points: 32 }

/** The bronze parts: the stand, and a compass ring let into the plinth round it. */
export function buildStand(): BufferGeometry {
  const { inner, outer, points } = COMPASS
  const marks = Array.from({ length: points }, (_, i) => {
    const length = i % 8 === 0 ? 0.2 : i % 4 === 0 ? 0.13 : 0.07
    const half = i % 8 === 0 ? 0.034 : i % 4 === 0 ? 0.022 : 0.009
    const angle = (i / points) * Math.PI * 2
    return new CircleGeometry(1, 3, Math.PI / 6).deleteAttribute('uv').scale(half, length / 1.5, 1).translate(0, outer + length / 3 - 0.002, 0).rotateZ(angle)
  })
  const flat = [new RingGeometry(inner, outer, 72).deleteAttribute('uv'), ...marks].map(part => part.rotateX(-Math.PI / 2).translate(0, 0.003, 0))
  const parts = [turned(FOOT, 64).deleteAttribute('uv'), ...flat]
  const stand = mergeGeometries(parts).translate(0, PLINTH_TOP, 0)
  parts.forEach(part => part.dispose())
  return stand
}

const PLINTH: Outline = [
  [1.32, -0.24], [1.32, 0.06], [1.306, 0.074], [1.17, 0.074], [1.17, 0.146], [1.156, PLINTH_TOP], [0, PLINTH_TOP],
]
const STONE_SCALE = 0.28

/** Two shallow stone steps, with the stone laid flat across them rather than drawn in to the middle. */
export function buildPlinth(): BufferGeometry {
  const indexed = turned(PLINTH, 96)
  const plinth = indexed.toNonIndexed()
  indexed.dispose()
  plinth.computeVertexNormals()
  const { position, normal, uv } = plinth.attributes
  for (let i = 0; i < position.count; i++) {
    const isTop = normal.getY(i) > 0.6
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)]
    const round = isTop ? 1 : Math.hypot(x, z)
    // the drum is faceted; pointing its sides straight out from the middle makes it round
    if (!isTop) normal.setXYZ(i, x / round, normal.getY(i), z / round)
    if (isTop) uv.setXY(i, x * STONE_SCALE, z * STONE_SCALE)
    else uv.setXY(i, Math.atan2(z, x) * round * STONE_SCALE, y * STONE_SCALE)
  }
  return plinth
}
