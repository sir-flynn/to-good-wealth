// How much a player downloads for one place, so that a list of many small excesses is seen before it is published.
/** The most bytes for the six maps of a place and its own pack. The picture of the whole world comes on top, once: 1.2 MB, or 0.4 MB light. */
export const PLACE = { fine: 6_900_000, light: 3_300_000 }

/** `weigh(name)` gives the bytes of a finished file, such as "petra-4-fine". */
export function weightFaults(site, six, weigh) {
  return Object.entries(PLACE).flatMap(([detail, most]) => {
    const bytes = six.reduce((sum, { id }) => sum + weigh(`${id}-${detail}`), weigh(`${site.id}-site`))
    return bytes > most ? [`${site.id} takes ${(bytes / 1e6).toFixed(1)} MB in ${detail} maps, more than ${(most / 1e6).toFixed(1)}`] : []
  })
}
