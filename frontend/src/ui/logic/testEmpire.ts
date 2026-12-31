import type { Landmark, Quarter, QuarterId } from '../../net/protocol'

/** Small builders for the quarters and the landmarks, for tests and for looking at their screens. */
const NAMES = ['The Harbour', 'The Market', 'The Gardens', 'The Old Town']

/** One quarter, from what everybody's things there pay. The one who pays most runs it, unless somebody else is named. */
export function quarter(id: QuarterId, pays: Record<string, number> = {}, runnerId?: string): Quarter {
  const strengths = Object.entries(pays).map(([playerId, each]) => ({ playerId, pays: each })).sort((a, b) => b.pays - a.pays)
  const level = strengths.length > 1 && strengths[0].pays === strengths[1].pays
  return { id, name: NAMES[id - 1], runnerId: runnerId ?? (level ? undefined : strengths[0]?.playerId), strengths }
}

/** "bea" runs the first, "me" the second, two are level in the third, and the last is nobody's. */
export const quarters = (): Quarter[] => [quarter(1, { bea: 120_000, me: 90_000 }), quarter(2, { me: 80_000 }), quarter(3, { bea: 50_000, me: 50_000 }), quarter(4)]

const paid = (...ids: string[]) => ids.map((id) => ({ playerId: id, name: id === 'me' ? 'Marlowe' : 'Bea', colour: '#A183A6' }))

/** One finished, two on offer and one to come. */
export const landmarks = (): Landmark[] => [
  { id: 'ferry', name: 'The Ferry', does: 'Visiting a place costs half.', parts: paid('me', 'bea', 'bea'), of: 3, done: 40 },
  { id: 'tram', name: 'The Tram', does: 'Builders get there sooner, so what you do up is finished at your next payday.', parts: paid('bea'), of: 3, open: true },
  { id: 'workshop', name: 'The Workshop', does: 'Putting right what is damaged or run down costs half.', parts: paid('me', 'bea'), of: 3, open: true },
  { id: 'lookout', name: 'The Lookout', does: 'Looking into a big deal is free.', parts: [], of: 3 },
]
