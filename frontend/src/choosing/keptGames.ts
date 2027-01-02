import { useEffect, useState } from 'react'
import type { ChoiceKind, Choosing, GameState, RaceLength } from '../net/protocol'
import { useGame } from '../net/store'

/** One finished game, for whoever played it on this device. It names nobody. A change to what is kept must change the privacy page too. */
export interface PastGame {
  id: string
  date: string // 2026-12-31, by the clock of the device
  length?: RaceLength
  place?: number
  score?: number // nothing with too few choices to go by
  judged: number
  kinds: ChoiceKind[]
}

const KEY = 'tgw-past-games'
const TAB_KEY = 'tgw-kept-game'
const KEPT = 50
const COMPARED = 10 // games, with as many before them. With fewer, chance alone would often show a change
const BETTER = 10 // points

const LENGTHS: readonly unknown[] = ['short', 'normal', 'long'] satisfies RaceLength[]
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const isKind = (kind: Partial<ChoiceKind> | null) => typeof kind?.kind === 'string' && isCount(kind.judged) && isCount(kind.stake) && isCount(kind.lost)

/** Another release may have kept something else, and anybody can change what their browser holds. */
const isGame = (game: Partial<PastGame> | null): game is PastGame =>
  typeof game?.id === 'string' && /^\d{4}-\d\d-\d\d$/.test(String(game.date)) && isCount(game.judged) && Array.isArray(game.kinds) && game.kinds.every(isKind)
  && (game.score === undefined || isCount(game.score)) && (game.place === undefined || isCount(game.place)) && (game.length === undefined || LENGTHS.includes(game.length))

/** Newest first. */
export function pastGames(): PastGame[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(kept) ? kept.filter(isGame) : []
  } catch {
    return []
  }
}

/** Keeps a game once, however often its end is looked at. Reports whether it is kept. */
export function keepGame(game: PastGame): boolean {
  const others = pastGames()
  if (others.some(({ id }) => id === game.id)) return true
  try {
    localStorage.setItem(KEY, JSON.stringify([game, ...others].slice(0, KEPT)))
    return true
  } catch {
    return false // storage can be full or blocked; the end page still tells them
  }
}

/** The report that this tab kept last. A tab may stay at the end of a game, and must not keep it again on a reload once it has been deleted. */
function keptHere(): string | null {
  try {
    return sessionStorage.getItem(TAB_KEY)
  } catch {
    return null
  }
}

function noteKept(id: string) {
  try {
    sessionStorage.setItem(TAB_KEY, id)
  } catch {
    // Nothing to do: a browser that keeps nothing for a tab keeps no games either.
  }
}

/** Whether they have gone, since a browser may refuse. */
export function deletePastGames(): boolean {
  try {
    localStorage.removeItem(KEY)
    return localStorage.getItem(KEY) === null
  } catch {
    return false
  }
}

const two = (n: number) => String(n).padStart(2, '0')
const dayOf = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`

export const gameToKeep = ({ id, score, judged, kinds }: Choosing, { race, result }: Pick<GameState, 'race' | 'result'>, myId: string, now = new Date()): PastGame => ({
  id, date: dayOf(now), length: race?.length, place: result?.places?.find(({ playerId }) => playerId === myId)?.place, score, judged,
  kinds: kinds.map(({ kind, judged, stake, lost }) => ({ kind, judged, stake, lost })),
})

/** Keeps this player's game as soon as its result is fixed, so that leaving in the middle of the finale loses nothing. */
export function useKeepGame(state: GameState | null, myId: string | null) {
  const chose = useGame((game) => game.mine?.chose)
  const [kept, setKept] = useState(keptHere)
  useEffect(() => {
    if (!chose || !myId || !state?.result || chose.id === kept) return
    if (keepGame(gameToKeep(chose, state, myId))) noteKept(chose.id)
    setKept(chose.id) // so that deleting it in another tab is not undone by the next message
  }, [chose, state, myId, kept])
}

/** The score of several games as if they were one, so that a game with three choices weighs less than one with thirty. */
function scoreOf(games: PastGame[]): number | undefined {
  const all = games.flatMap(({ kinds }) => kinds)
  const stake = all.reduce((sum, kind) => sum + kind.stake, 0)
  return stake > 0 ? 100 * (1 - all.reduce((sum, kind) => sum + kind.lost, 0) / stake) : undefined
}

/** Whether the last ten games with a score went clearly better than the ten before. Nobody is ever told that they went worse. */
export function choosingBetter(games: PastGame[]): boolean {
  const scored = games.filter(({ score }) => score !== undefined)
  if (scored.length < 2 * COMPARED) return false
  const [now, before] = [scoreOf(scored.slice(0, COMPARED)), scoreOf(scored.slice(COMPARED, 2 * COMPARED))]
  return now !== undefined && before !== undefined && now - before >= BETTER - 1e-9 // for sums that come to exactly ten
}
