import { Vector3 } from 'three'

export const between = (low: number, high: number) => low + Math.random() * (high - low)
export const oneOf = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]
export const times = (count: number, run: (index: number) => void) => { for (let i = 0; i < Math.round(count); i++) run(i) }

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5))

/** Evenly spread directions, a little out of true so that they never look like a pattern. */
export function onSphere(index: number, count: number): Vector3 {
  const y = 1 - (2 * (index + 0.5)) / count
  const round = Math.sqrt(1 - y * y)
  const angle = index * GOLDEN_ANGLE
  return new Vector3(Math.cos(angle) * round + between(-0.08, 0.08), y + between(-0.08, 0.08), Math.sin(angle) * round + between(-0.08, 0.08))
}

/** A direction over the ground, with a lift of its own. */
export function outwards(lift: number): Vector3 {
  const angle = between(0, Math.PI * 2)
  return new Vector3(Math.cos(angle), lift, Math.sin(angle))
}
