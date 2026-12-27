/** A value on its way to another. */
export interface Spring { value: number; speed: number }

export const at = (value: number): Spring => ({ value, speed: 0 })

const SETTLES = 3 // times the smoothing, by which all but a hundredth of the way is done

/** Moves a spring on: it sets off gently, slows as it arrives, never overshoots, and may be given a new goal on the way. */
export function spring(moving: Spring, goal: number, seconds: number, delta: number): number {
  if (seconds <= 0) return Object.assign(moving, at(goal)).value
  const pull = (2 * SETTLES) / seconds
  const gap = moving.value - goal
  const drift = (moving.speed + pull * gap) * delta
  const fade = Math.exp(-pull * delta)
  moving.speed = (moving.speed - pull * drift) * fade
  moving.value = goal + (gap + drift) * fade
  return moving.value
}
