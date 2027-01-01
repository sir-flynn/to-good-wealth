// How much of an island can be seen in each of the six places while the game is played, so that everybody's own town goes where they see it best.
import { PerspectiveCamera, Vector3 } from 'three'
import type { Layout } from '../../ui/useLayout'
import { defaultView, FOV, frame, viewDirection, wideView } from '../camera/framing'
import { insetsFor, insetsForBay } from '../camera/insets'
import type { Covered } from '../camera/insets/table'
import { DREAM_PLOTS, HOUSE_POSITION, TOWN_PLACES, type TownPlace } from '../layout'

/** Half of an island each way, and the heights at which it is looked at: its shore and its roofs. */
const [ACROSS, DEEP, HEIGHTS] = [5, 3.7, [0, 1.2]]
/** What may stand in front, as upright drums: every dream and the house. */
const IN_FRONT = [
  ...DREAM_PLOTS.map(({ position: [x, , z] }) => ({ x, z, reach: 1.7, high: 1.7 })),
  { x: HOUSE_POSITION[0], z: HOUSE_POSITION[2] - 1.5, reach: 6, high: 2.4 },
]

/** Points all over an island in a place. */
function pointsOf({ position: [x, , z], rotation }: TownPlace): Vector3[] {
  const [cos, sin] = [Math.cos(rotation), Math.sin(rotation)]
  const points: Vector3[] = []
  for (let a = -1; a <= 1; a += 0.2) for (let b = -1; b <= 1; b += 0.2) {
    if (a * a + b * b > 1) continue
    for (const y of HEIGHTS) points.push(new Vector3(x + a * ACROSS * cos + b * DEEP * sin, y, z + b * DEEP * cos - a * ACROSS * sin))
  }
  return points
}

const isHidden = (from: Vector3, to: Vector3) => IN_FRONT.some(({ x, z, reach, high }) => {
  const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z]
  const along = ((x - from.x) * dx + (z - from.z) * dz) / (dx * dx + dz * dz)
  return along > 0 && along < 1 && Math.hypot(from.x + dx * along - x, from.z + dz * along - z) < reach && from.y + dy * along < high
})

/** The share of each place that nothing covers in a window of this size, from 0 to 1. An upright one shows towns in its wide view alone, so that is what counts there. */
export function clearIn(width: number, height: number, layout: Layout, covered: Covered = null): number[] {
  const upright = layout === 'portrait'
  const clear = insetsFor('game', layout, width, height, false, covered)
  const insets = upright ? insetsForBay(clear, 'game', layout) : clear
  const view = (upright ? wideView : defaultView)(width, height, insets)
  const { distance, shiftX, shiftY } = frame(view, width, height, insets)
  const camera = new PerspectiveCamera(FOV, width / height)
  camera.position.set(...view.centre).add(viewDirection(view).multiplyScalar(distance))
  camera.lookAt(...view.centre)
  camera.setViewOffset(width, height, (-shiftX * width) / 2, (shiftY * height) / 2, width, height)
  camera.updateMatrixWorld()
  const seen = new Vector3()
  return TOWN_PLACES.map((place) => {
    const points = pointsOf(place)
    return points.filter((point) => {
      seen.copy(point).project(camera)
      const [x, y] = [((seen.x + 1) / 2) * width, ((1 - seen.y) / 2) * height]
      return seen.z < 1 && x > insets.left && x < width - insets.right && y > insets.top && y < height - insets.bottom && !isHidden(camera.position, point)
    }).length / points.length
  })
}
