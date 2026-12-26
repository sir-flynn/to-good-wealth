/** Small repeatable random source, so the stone looks the same on every visit. */
export function seeded(seed: number): () => number {
  let state = seed
  return () => (state = (state * 16807) % 2147483647) / 2147483647
}
