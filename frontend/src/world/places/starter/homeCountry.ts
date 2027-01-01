import type { Country } from '../built/kind'

/** The ground under a home and nothing else: how steep it is in round steps, and which way it falls of the eight of a compass. Nothing that is near the true one. */
export const country: Country = {
  height: (x, z) => -(x + z) * 0.03,
  colour: '#64713f',
}
