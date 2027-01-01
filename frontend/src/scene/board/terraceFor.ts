import { buildTerrace } from './geometry'
import type { Fineness } from './mason'

const built = new Map<string, ReturnType<typeof buildTerrace>>()

/** The paving of both rings for a level, kept for the life of the page so that changing level and back costs nothing. */
export function terraceFor({ detail, surface }: Fineness) {
  const key = `${detail} ${surface}`
  const terrace = built.get(key) ?? buildTerrace({ detail, surface })
  built.set(key, terrace)
  return terrace
}
