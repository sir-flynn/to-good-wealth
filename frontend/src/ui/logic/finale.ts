import type { Epilogue, GameState, Opened, Placing, Player, Result, Score } from '../../net/protocol'

type Loose = Result['loose'][number]

export type FinalePage =
  | { kind: 'day'; ms: number }
  | { kind: 'suit'; ms: number; end: Loose }
  | { kind: 'count'; ms: number }
  | { kind: 'quarters'; ms: number; opened: Opened[]; /** The table before any of them, and after each. */ tables: Standing[][] }
  | { kind: 'secret'; ms: number; end: Loose; after: Standing[] }
  | { kind: 'left'; ms: number; epilogue: Epilogue }
  | { kind: 'place'; ms: number; finisher: Finisher; /** Everybody whose place is known by now. */ known: string[] }

/** One player's place, with everything there is to tell about their game. */
export interface Finisher { placing: Placing; score: Score; epilogue?: Epilogue }

/** Where somebody stands while secrets come out. */
export interface Standing { playerId: string; name: string; total: number }

const DAY = 4000
const SUIT = 5000
const COUNT = 10_000
const QUARTERS = 10_000 // for all four
const SECRET = 6000
const LEFT = 4000 // one line for somebody who had gone
const ON_STEPS = [8000, 14_000] as const // for each place on the podium, as the time allows
const BESIDE = 7000 // for each of the others
const FOR_TWO = 45_000
const FOR_SIX = 90_000 // which is also when the server stops waiting

/** The places that have a step to stand on. */
export const STEPS = 3

const sum = (all: number[]) => all.reduce((total, one) => total + one, 0)

/** Everybody who finished, best first. */
export function finishersOf({ result }: Pick<GameState, 'result'>): Finisher[] {
  return (result?.places ?? []).flatMap((placing) => {
    const score = result?.scores.find(({ playerId }) => playerId === placing.playerId)
    return score ? [{ placing, score, epilogue: result?.epilogues.find(({ playerId }) => playerId === placing.playerId) }] : []
  })
}

/** Everybody's points as they stood before any secret came out. What a secret cost goes back on. */
export const beforeSecrets = ({ scores, loose }: Pick<Result, 'scores' | 'loose'>): Score[] =>
  scores.map((score) => {
    const cost = sum(loose.filter(({ kind, playerId }) => kind === 'news' && playerId === score.playerId).map(({ points = 0 }) => points))
    return { ...score, reputation: score.reputation - cost, total: score.total - cost }
  })

/** The same before the quarters were opened, which nobody had any points for until then. */
export const beforeQuarters = (result: Pick<Result, 'scores' | 'loose'>): Score[] =>
  beforeSecrets(result).map((score) => ({ ...score, quarters: undefined, total: score.total - (score.quarters ?? 0) }))

/** The table as it stood before the quarters, and after each of them was opened. */
function opening(result: Result, opened: Opened[]): Standing[][] {
  const begun = beforeQuarters(result)
  const each = (id: string) => (result.scores.find(({ playerId }) => playerId === id)?.quarters ?? 0) / Math.max(1, opened.filter(({ runnerId }) => runnerId === id).length)
  const totals = new Map(begun.map(({ playerId, name, total }) => [playerId, { playerId, name, total }]))
  const inOrder = (order: string[]) => order.flatMap((id) => totals.get(id) ?? [])
  const first = inOrder([...begun].sort((a, b) => b.total - a.total).map(({ playerId }) => playerId))
  return [first, ...opened.map(({ runnerId, order }) => {
    const theirs = runnerId && totals.get(runnerId)
    if (theirs) totals.set(theirs.playerId, { ...theirs, total: theirs.total + each(theirs.playerId) })
    return inOrder(order)
  })]
}

/** The table after each secret, one after another. */
function comingOut(result: Result): { end: Loose; after: Standing[] }[] {
  const totals = new Map(beforeSecrets(result).map(({ playerId, name, total }) => [playerId, { playerId, name, total }]))
  let order = result.before ?? result.scores.map(({ playerId }) => playerId)
  return result.loose.filter(({ kind }) => kind === 'news').map((end) => {
    const theirs = totals.get(end.playerId)
    if (theirs) totals.set(end.playerId, { ...theirs, total: theirs.total + (end.points ?? 0) })
    order = end.order ?? order
    return { end, after: order.flatMap((id) => totals.get(id) ?? []) }
  })
}

/** The end of the game a page at a time, in about 45 seconds for two and never more than 90: what was still open, the count, the quarters, what had been kept quiet, and then the places from the last to the first. */
export function finalePages({ result }: Pick<GameState, 'result'>): FinalePage[] {
  if (!result) return []
  const finishers = finishersOf({ result })
  const onSteps = finishers.filter(({ placing }) => placing.place <= STEPS).length
  const before: FinalePage[] = [
    { kind: 'day', ms: DAY },
    ...result.loose.filter(({ kind }) => kind === 'suit').map((end) => ({ kind: 'suit' as const, ms: SUIT, end })),
    { kind: 'count', ms: COUNT },
    ...(result.quarters?.length ? [{ kind: 'quarters' as const, ms: QUARTERS, opened: result.quarters, tables: opening(result, result.quarters) }] : []),
    ...comingOut(result).map((news) => ({ kind: 'secret' as const, ms: SECRET, ...news })),
    ...result.epilogues.filter(({ left }) => left).map((epilogue) => ({ kind: 'left' as const, ms: LEFT, epilogue })),
  ]
  const most = Math.min(FOR_SIX, FOR_TWO + ((FOR_SIX - FOR_TWO) / 4) * Math.max(0, finishers.length - 2))
  const rest = sum(before.map(({ ms }) => ms)) + (finishers.length - onSteps) * BESIDE
  const each = Math.min(ON_STEPS[1], Math.max(ON_STEPS[0], (most - rest) / Math.max(1, onSteps)))
  const places = finishers.map((finisher, i): FinalePage => ({
    kind: 'place', ms: finisher.placing.place <= STEPS ? each : BESIDE, finisher, known: finishers.slice(i).map(({ score }) => score.playerId),
  })).reverse()
  const pages = [...before, ...places]
  const squeeze = Math.min(1, FOR_SIX / sum(pages.map(({ ms }) => ms)))
  return pages.map((page) => ({ ...page, ms: Math.floor(page.ms * squeeze) }))
}

/** Everybody's points in the order of the seats, which gives nothing away about who is ahead. */
export function bySeat(scores: Score[], players: Player[]): Score[] {
  const seat = ({ playerId }: Score) => players.findIndex(({ id }) => id === playerId)
  return [...scores].sort((a, b) => seat(a) - seat(b))
}

/** Whoever is still being shown the end, whom nothing new starts without. */
export const stillWatching = ({ result, players }: Pick<GameState, 'result' | 'players'>): string[] =>
  players.filter(({ id }) => result?.watching?.includes(id)).map(({ name }) => name)
