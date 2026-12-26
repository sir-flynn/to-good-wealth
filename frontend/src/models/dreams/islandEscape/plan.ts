export interface Plot {
  x: number
  z: number
  /** The way the deck looks, as a turn from +z. */
  facing: number
  /** Where along the jetty its own short walkway joins, from 0 at the beach to 1 at the far end. */
  joins: number
}

export const JETTY_Y = 0.235

export const BUNGALOWS: readonly Plot[] = [
  { x: -0.24, z: 0.56, facing: 0.12, joins: 0.46 },
  { x: -0.98, z: 0.5, facing: -0.1, joins: 0.84 },
  { x: -0.62, z: -0.27, facing: 2.9, joins: 0.62 },
  { x: 0.3, z: -0.2, facing: 2.6, joins: 0.24 },
]

/** The line of the jetty: from the beach, bending out along the lagoon. */
export function jettyLine(t: number): readonly [x: number, z: number] {
  const [a, b, c] = [(1 - t) ** 2, 2 * t * (1 - t), t * t]
  return [a * 0.95 + b * 0.1 + c * -1.3, a * 0.76 + b * -0.16 + c * 0.14]
}
