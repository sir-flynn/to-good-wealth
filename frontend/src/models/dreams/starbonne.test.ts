import { Box2, type BufferGeometry, Vector2, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { buildModel } from '../sculpt/model'
import { buildStarbonne } from './starbonne'

/** Closer than this, two faces would take turns to show as the camera moves. */
const APART = 0.003
/** Only faces large enough to be seen changing places. */
const LARGE = 0.1
/** What lies below the terrace is buried in it. */
const GROUND = 0.35

interface Level { y: number; up: boolean; colour: string; reach: Box2 }

/** The triangles that lie flat, with the space that each takes up seen from above. */
function levels({ index, attributes: { position, normal, color } }: BufferGeometry): Level[] {
  const found: Level[] = []
  for (let i = 0; i < index!.count; i += 3) {
    const corners = [0, 1, 2].map((k) => index!.getX(i + k))
    if (corners.some((k) => Math.abs(normal.getY(k)) < 0.999)) continue
    const points = corners.map((k) => new Vector3().fromBufferAttribute(position, k))
    if (points.some(({ y }) => y < GROUND || Math.abs(y - points[0].y) > 1e-4)) continue
    const reach = new Box2().setFromPoints(points.map(({ x, z }) => new Vector2(x, z)))
    if (size(reach) < LARGE) continue
    const colour = [color.getX(corners[0]), color.getY(corners[0]), color.getZ(corners[0])].join()
    found.push({ y: points[0].y, up: normal.getY(corners[0]) > 0, colour, reach })
  }
  return found
}

const size = (box: Box2) => {
  const { x, y } = box.getSize(new Vector2())
  return x * y
}

it('has no two ceilings, floors or roofs in the same place', () => {
  const found = levels(buildModel(buildStarbonne, 'high').solid)
  expect(found.length).toBeGreaterThan(10)
  for (const [i, a] of found.entries())
    for (const b of found.slice(i + 1)) {
      if (a.up !== b.up || a.colour === b.colour || Math.abs(a.y - b.y) > APART) continue
      expect.soft(size(a.reach.clone().intersect(b.reach)), `at height ${a.y.toFixed(3)} and ${b.y.toFixed(3)}`).toBeLessThan(LARGE)
    }
})
