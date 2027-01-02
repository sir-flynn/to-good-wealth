// How much a player downloads for one place, so that a list of many small excesses is seen before it is published.
/**
 * The most bytes for the six maps of a place and its own pack: just above the heaviest today, a farm in the middle of London, so that none
 * grows unnoticed. A test holds it there. The picture of the whole world comes on top, once: 1.2 MB, or 0.4 MB light. The plan had hoped for
 * 6.0 MB with that in it, and seven places need more.
 */
export const PLACE = { fine: 5_800_000, light: 2_650_000 }

/** `weigh(name)` gives the bytes of a finished file, such as "petra-4-fine". */
export function weightFaults(site, six, weigh) {
  return Object.entries(PLACE).flatMap(([detail, most]) => {
    const bytes = six.reduce((sum, { id }) => sum + weigh(`${id}-${detail}`), weigh(`${site.id}-site`))
    return bytes > most ? [`${site.id} takes ${(bytes / 1e6).toFixed(1)} MB in ${detail} maps, more than ${(most / 1e6).toFixed(1)}`] : []
  })
}
