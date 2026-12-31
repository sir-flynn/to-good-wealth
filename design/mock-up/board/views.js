// Where to stand to look at the board. Degrees as in the game: 0 looks from +z, negative from the left.
import { DREAMS } from './plan'
const RAD = Math.PI / 180

/** `lens` moves the picture without turning the camera, in shares of its width and height. */
export const VIEWS = {
  /** The seat: all six dreams, with their paths arriving. */
  usual: { azimuth: -8, elevation: 27, distance: 42, centre: [0, 0, 3] },
  near: { azimuth: -24, elevation: 20.5, distance: 22.4, centre: [0, 0, -1.5], lens: [0, 0.06] },
  wide: { azimuth: 0, elevation: 34, distance: 46, centre: [0, 0, -1] },
  above: { azimuth: 0, elevation: 72, distance: 46, centre: [0, 0, -0.5] },
  water: { azimuth: -34, elevation: 3.2, distance: 30, centre: [0, 1.1, -3] },
}
/** Low beside a dream's causeway, looking from the board towards the dream. */
export const dreamView = (space, { turn = 38, elevation = 13, distance = 9.5 } = {}) => {
  const { centre, gate } = DREAMS.find(dream => dream.space === space)
  return { azimuth: gate + turn, elevation, distance, centre: [centre[0], 0.6, centre[1]] }
}

export function place(camera, { azimuth, elevation, distance, centre, lens = [0, 0] }, width, height) {
  const [a, e] = [azimuth * RAD, elevation * RAD]
  camera.fov = 44
  camera.near = 0.2
  camera.far = 3000
  camera.aspect = width / height
  camera.position.set(centre[0] + distance * Math.sin(a) * Math.cos(e), centre[1] + distance * Math.sin(e), centre[2] + distance * Math.cos(a) * Math.cos(e))
  camera.lookAt(...centre)
  if (lens[0] || lens[1]) camera.setViewOffset(width, height, -lens[0] * width, -lens[1] * height, width, height)
  else camera.clearViewOffset()
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
