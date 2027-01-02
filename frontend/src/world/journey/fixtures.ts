import { Group, Mesh, PerspectiveCamera, Vector3 } from 'three'
import type { GlobeParts } from '../../scene/globe/boardGlobe'
import { boardAt, type Outing, type Showings } from './outing'

/** A globe and a place with nothing to see in them, for the tests of the way between. */
export const emptyGlobe = () => ({ turning: new Group(), ball: new Mesh(), stand: new Group(), covers: [], fit() {} }) as unknown as GlobeParts

/** The board's camera as somebody at the table might have it. */
export function seatedCamera() {
  const camera = new PerspectiveCamera(35, 1.6, 0.5, 3000)
  camera.position.set(-8, 8, 20)
  camera.lookAt(0, 0, -1.5)
  camera.setViewOffset(1440, 900, -72, -27, 1440, 900)
  return camera
}

export function emptyOuting(shown: Showings[] = [], more: Partial<Outing> = {}) {
  return {
    place: { viewOf: () => ({ eye: new Vector3(24, 3.4, 131), at: new Vector3(-6, 14, 55), fov: 48 }), hand: { round: [-180, 180], up: [1, 60], away: [20, 400], within: [[-90, 0, -90], [90, 30, 90]], above: 2 }, groundAt: () => 0 },
    setSize() {}, leave() {}, awake: () => true, dispose() {},
    draw(now: Showings) {
      shown.push(now)
      const { shown: seen, ball } = boardAt(now.look.left)
      if (seen) now.drawBoard(ball)
    },
    ...more,
  } as unknown as Outing
}
