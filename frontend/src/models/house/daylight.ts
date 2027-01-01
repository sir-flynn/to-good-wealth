import { Color, type IUniform } from 'three'
import type { Look } from '../../environment/look'
import { smoothstep } from '../../environment/math'

/** How far the day is up, 0 to 1. Nothing at all from dusk until dawn: the evening has lamps of its own. */
export const dayShare = (t: number): number => smoothstep(0.05, 0.17, t) * (1 - smoothstep(0.42, 0.56, t))

/** How high the sun stands over the skylights in the roof. It passes across them around noon. */
const overhead = (t: number): number => smoothstep(0.17, 0.25, t) * (1 - smoothstep(0.33, 0.41, t))

/** What the day is to the house right now, shared by the building and its rooms. */
export const day = {
  /** The light that comes from the sky and the lit water before the house, as the sun itself stands behind it. */
  sky: { value: new Color(0, 0, 0) } as IUniform<Color>,
  /** The sun through the skylights. */
  sun: { value: new Color(0, 0, 0) } as IUniform<Color>,
}

const PALE = new Color('#fff1e9')

export function setDay(t: number, { key, overcast }: Pick<Look, 'key' | 'overcast'>): void {
  const share = dayShare(t)
  day.sky.value.copy(PALE).lerp(key, 0.3).multiplyScalar(share * (1 - 0.4 * overcast))
  day.sun.value.copy(key).multiplyScalar(share * overhead(t) * (1 - overcast))
}
