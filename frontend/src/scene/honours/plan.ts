/** What the ceremony looks like at one moment. Everything is in units of a space, seen from in front of the piece. */
export interface Pose {
  /** How much of the cushion and the sword is there, from 0 to 1. */
  here: number
  /** The sword: which side of the piece it is on, from -1 to 1, how far its flat is above a shoulder, and how far it leans over. */
  side: number
  above: number
  lean: number
  /** The light of a touch. */
  light: number
}

export const LASTS_S = 4.8
/** When the sword comes down on one side, and then on the other. */
export const TOUCHES = [1.5, 2.9]
/** Held for somebody who has asked for less motion. */
export const STILL: Pose = { here: 1, side: 0, above: 0.55, lean: 0, light: 0.35 }

const ease = (from: number, to: number, at: number) => {
  const t = Math.min(1, Math.max(0, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const near = (touch: number, at: number, reach: number) => Math.max(0, 1 - Math.abs(at - touch) / reach)

export function poseAt(seconds: number): Pose {
  const [first, second] = TOUCHES
  const here = ease(0, 0.7, seconds) * (1 - ease(LASTS_S - 0.7, LASTS_S, seconds))
  const down = Math.max(near(first, seconds, 0.7), near(second, seconds, 0.7))
  const low = ease(0, 1, down * 1.4) // it rests a moment on each side
  const crossing = ease(first + 0.3, second - 0.3, seconds)
  const back = ease(second + 0.3, second + 1, seconds)
  return {
    here,
    side: (-1 + 2 * crossing) * (1 - back),
    above: 0.55 * (1 - low),
    lean: low,
    light: Math.max(near(first, seconds, 0.45), near(second, seconds, 0.45)),
  }
}
