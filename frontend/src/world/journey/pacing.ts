const EASE_IN = 0.13
const EASE_OUT = 0.17
const TOP = 1 / (1 - (EASE_IN + EASE_OUT) / 2)
const ramp = (x: number, width: number) => width * ((x / width) ** 3 - (x / width) ** 4 / 2)

/** Sets off and comes to rest gently, and in between covers the same share of the way each second. From 0 to 1, for 0 to 1. */
export function pacing(t: number): number {
  if (t <= 0) return 0
  if (t >= 1) return 1
  if (t < EASE_IN) return TOP * ramp(t, EASE_IN)
  if (t > 1 - EASE_OUT) return TOP * (1 - (EASE_IN + EASE_OUT) / 2 - ramp(1 - t, EASE_OUT))
  return TOP * (t - EASE_IN / 2)
}
