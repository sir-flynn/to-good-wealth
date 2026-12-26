export type Random = () => number

/** Repeatable random numbers, so a model looks the same every time it is built. */
export function seeded(seed: number): Random {
  let state = seed
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}
