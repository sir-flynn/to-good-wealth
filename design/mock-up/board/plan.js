// Where everything stands on the ocean. Board units; x is right, z towards the usual camera. Taken from plan.md.
export const DECK = 0.2
export const WIDTH = 0.8
export const HOUSE_FRONT = -9.2
export const HOUSE_STEPS = { from: 2.2, to: 4.2 }
/** A dream's plinth is 3 units square before this scale. */
export const DREAM_SCALE = 1.15
/** From the middle of a dream to its gate. */
export const GATE = 2.05

/**
 * `start` is the outer edge of the board's step at the middle of the dream's space and `out` the way off the board. `gate` is
 * the way the gate faces in degrees, 0 towards +z and 90 towards +x. `side` is the side of the model that meets the gate, in the
 * same degrees, and `slide` moves the gate along that side to where the model has its own way in.
 */
export const DREAMS = [
  { space: 4, id: 'queensdown-house', start: [-6.26, -0.6], out: [-1, 0], centre: [-16, 0.8], gate: 90, handles: [3.2, 3], side: 90, slide: 0.2 },
  { space: 9, id: 'invisible-house', start: [-3, -5.06], out: [0, -1], centre: [-14, -10.8], gate: 65, handles: [2.8, 5], side: 0, slide: 0 },
  { space: 12, id: 'alpine-winter', start: [0.6, -5.06], out: [0, -1], centre: [14.4, -12], gate: -60, handles: [2.8, 7.5], side: 0, slide: 0.1 },
  { space: 20, id: 'finca-cortesin', start: [6.26, 0.6], out: [1, 0], centre: [17, -0.8], gate: -90, handles: [3.4, 3.2], side: 0, slide: -0.55 },
  { space: 25, id: 'namesake-park', start: [3, 5.06], out: [0, 1], centre: [13.6, 11.2], gate: -75, handles: [3.2, 5], side: 0, slide: 0 },
  { space: 28, id: 'fairway-tour', start: [-0.6, 5.06], out: [0, 1], centre: [-12.6, 12.2], gate: 75, handles: [3.2, 6], side: 0, slide: -0.55 },
]

export const AQUALOT = { position: [38, 0, -30], rotation: 2.75, scale: 0.8 }

const RAD = Math.PI / 180
export const facing = (degrees) => [Math.sin(degrees * RAD), Math.cos(degrees * RAD)]

/** The four points of the curve from the board to a dream's gate. */
export function curveTo({ start, out, centre, gate, handles, slide }) {
  const [nx, nz] = facing(gate)
  // the way the model's own +x runs once it is turned to face the gate
  const [tx, tz] = [nz, -nx]
  const end = [centre[0] + nx * GATE + tx * slide, centre[1] + nz * GATE + tz * slide]
  return [start, [start[0] + out[0] * handles[0], start[1] + out[1] * handles[0]], [end[0] + nx * handles[1], end[1] + nz * handles[1]], end]
}
/** Yaw of a dream's model. */
export const yawOf = ({ gate, side }) => (gate - side) * RAD
