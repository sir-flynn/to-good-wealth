import type { OwnPart, SharedState } from './protocol'

// A name may be written from right to left, and would then take the words and the full stop after it along. In the page a name by itself stands in a
// <bdi>. Where there are only letters, as in what is read out, these two invisible ones say where it begins and ends.
const [BEGINS, ENDS] = ['\u2068', '\u2069']

/** A name among other words, for an accessible name. */
export const apart = (name: string) => `${BEGINS}${name}${ENDS}`
/** Only its letters, to be counted or cut. */
export const bare = (name: string) => name.replace(/[\u2068\u2069]/g, '')

/** Every block that Unicode keeps for writing from the right, those of old and seldom scripts too. */
const FROM_THE_RIGHT = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC\u{10800}-\u{10FFF}\u{1E800}-\u{1EEFF}]/u
const inJSON = (words: string) => JSON.stringify(words).slice(1, -1)

/** Every sentence with such a name in it, those of the server too, has it set apart before anything reads it. Any other table, which is nearly all of them, is left as it came. */
export function setApart(told: { state: SharedState; own?: OwnPart }): { state: SharedState; own?: OwnPart } {
  const names = told.state.players.map(({ name }) => name).filter((name) => FROM_THE_RIGHT.test(name)).sort((a, b) => b.length - a.length)
  if (names.length === 0) return told
  const any = new RegExp(names.map((name) => inJSON(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'g') // all at once, or a name within a name would be set apart twice
  return JSON.parse(JSON.stringify(told).replace(any, (name) => apart(name))) as typeof told
}
