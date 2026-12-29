import type { Happening } from './protocol'

/** The number of the latest thing the board has been told, to go on from. An empty list says nothing, so what was seen before still counts. */
export const newestOf = (happenings: Happening[] = [], seen: number | null = null) => Math.max(seen ?? 0, happenings.at(-1)?.seq ?? 0)

/** What has happened since. A page that has only just arrived, or come back, has seen nothing and starts from the newest. */
export const happenedSince = (seen: number | null, happenings: Happening[] = []) => (seen === null ? [] : happenings.filter(({ seq }) => seq > seen))
