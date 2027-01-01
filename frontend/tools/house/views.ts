import { Vector3 } from 'three'
import { defaultView, frame, HOUSE_VIEW, type Insets, NO_INSETS, type View, viewDirection, wideView } from '../../src/scene/camera/framing'
import { insetsFor } from '../../src/scene/camera/insets'
import { HOUSE_POSITION, HOUSE_SCALE, type Vec3 } from '../../src/scene/layout'

export interface Stand { eye: Vector3; at: Vector3; shiftX: number; shiftY: number; fov?: number }

const degrees = (angle: number) => (angle * Math.PI) / 180
const inHouse = ([x, y, z]: Vec3) => new Vector3(x, y, z).multiplyScalar(HOUSE_SCALE).add(new Vector3(...HOUSE_POSITION))

function framed(view: View, width: number, height: number, insets: Insets, nearer = 1): Stand {
  const { distance, shiftX, shiftY } = frame(view, width, height, insets)
  const at = new Vector3(...view.centre)
  return { eye: at.clone().addScaledVector(viewDirection(view), distance * nearer), at, shiftX: shiftX / nearer, shiftY: shiftY / nearer }
}

const inGame = (width: number, height: number, closeUp = false) =>
  insetsFor('game', width < 600 ? 'portrait' : height < 500 ? 'landscape' : 'laptop', width, height, closeUp)

const from = (azimuth: number, elevation = 13): View => ({ ...HOUSE_VIEW, azimuth: degrees(azimuth), elevation: degrees(elevation) })

/** Where to stand to look into each room, in the units of the house: as near as anybody can come, or a step nearer. */
const INTO: Record<string, [eye: Vec3, at: Vec3, fov?: number]> = {
  living: [[-0.9, 0.95, -0.6], [-1.42, 0.72, -3.8]],
  fireside: [[-1.5, 0.8, -1.9], [-1.42, 0.66, -4.4]],
  dining: [[0.4, 1, -0.7], [0.75, 0.72, -3.4]],
  hall: [[0.9, 0.95, -1.4], [1.6, 0.8, -4.2]],
  kitchen: [[3.7, 1.05, -0.4], [4.4, 0.75, -3.5]],
  worktop: [[4.6, 1, -1.8], [4.5, 0.75, -4.2]],
  bedroom: [[-2.9, 2.2, 0], [-3.1, 2, -3]],
  bath: [[-7.5, 2.25, -0.9], [-4.7, 1.9, -2.75]],
  study: [[-1, 2.2, 0], [-1.25, 2, -3]],
  younger: [[1, 2.2, 0], [1.2, 2, -3]],
  landing: [[-0.4, 2.1, 0], [0.05, 2, -3.5]],
  along: [[2.1, 0.95, -1.75], [-0.6, 0.8, -3.2]],
  terrace: [[1.4, 1.5, 1.8], [3.4, 0.5, -1.1]],
  shade: [[-3.4, 1, 0.2], [-4.4, 0.7, -3]],
  pool: [[-1, 1.4, 1.6], [-3.2, 0.3, -1]],
}
/** Every view there is, in the order in which they are drawn. */
export const VIEWS = ['play', 'wide', 'look', 'front', 'left', 'right', 'back', 'above', 'near', ...Object.keys(INTO)]

export function standFor(name: string, width: number, height: number): Stand {
  const insets = inGame(width, height, true)
  if (name in INTO) {
    const [eye, at, fov] = INTO[name]
    return { eye: inHouse(eye), at: inHouse(at), shiftX: 0, shiftY: 0, fov }
  }
  switch (name) {
    case 'play': return framed(defaultView(width, height, inGame(width, height)), width, height, inGame(width, height))
    case 'wide': return framed(wideView(width, height, NO_INSETS), width, height, NO_INSETS)
    case 'look': return framed(HOUSE_VIEW, width, height, insets)
    case 'front': return framed(from(0, 9), width, height, NO_INSETS)
    case 'left': return framed(from(-62), width, height, NO_INSETS)
    case 'right': return framed(from(58), width, height, NO_INSETS)
    case 'back': return framed(from(172, 16), width, height, NO_INSETS)
    case 'above': return framed(from(-20, 52), width, height, NO_INSETS)
    case 'near': return framed(from(-14, 12), width, height, NO_INSETS, 0.5)
  }
  throw new Error(`There is no view called ${name}.`)
}
