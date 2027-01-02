import { create } from 'zustand'
import type { GameState, Letter, Mine, Player } from '../../../net/protocol'
import { type HomeName, HOMES, type Piece } from './homes'

// What a player has read, which the server need not know. It is kept in the browser, by game, so that it outlasts a reload, a lost line and a
// tab that was closed, and so that a rematch begins with nothing read.

export interface Read {
  /** Of each company, how many reports it had: see `reportOf`. */
  reports: string[]
  /** Pieces of news: see `newsKey`. */
  news: string[]
  /** Letters: see `letterKey`. */
  letters: string[]
}
type Games = Record<string, Read>

const KEY = 'tgw-read'
const KEPT = 6 // games, the latest
const NOTHING: Read = { reports: [], news: [], letters: [] }

const listOf = (kept: unknown) => (Array.isArray(kept) ? kept.filter((each): each is string => typeof each === 'string') : [])

/** What is kept may be from another release, or not ours at all. */
export function gamesIn(kept: string | null): Games {
  const games = JSON.parse(kept ?? 'null') as unknown
  if (!games || typeof games !== 'object') return {}
  return Object.fromEntries(Object.entries(games).map(([game, read]: [string, Partial<Read> | null]) => [game, { reports: listOf(read?.reports), news: listOf(read?.news), letters: listOf(read?.letters) }]))
}

function kept(): Games {
  try {
    return gamesIn(localStorage.getItem(KEY))
  } catch { // some private windows refuse, where the worst that can happen is being told again
    return {}
  }
}

export const useRead = create<{ games: Games }>(() => ({ games: kept() }))

type Game = Pick<GameState, 'code' | 'townSeed'>
type Reader = Pick<Player, 'colour'>

/** One player's part of one game. A rematch keeps its code and draws other towns. A table that moves to another release does the opposite, and gives everybody another id, but never another colour. */
const gameOf = ({ code, townSeed }: Game, { colour }: Reader) => `${townSeed ?? code} ${colour}`

export const readIn = ({ games }: { games: Games }, game: Game, me: Reader | undefined): Read => (me && games[gameOf(game, me)]) || NOTHING

/** Remembers more of what has been read. Another tab may have another seat, so what is kept is looked at afresh. */
export function noteRead(game: Game, me: Reader, more: (read: Read) => Partial<Read>) {
  const own = gameOf(game, me)
  const was = readIn(useRead.getState(), game, me)
  const now = { ...was, ...more(was) }
  if (JSON.stringify(now) === JSON.stringify(was)) return
  const { [own]: _, ...others } = { ...useRead.getState().games, ...kept() }
  const games = Object.fromEntries([...Object.entries(others), [own, now] as const].slice(-KEPT))
  useRead.setState({ games })
  try {
    localStorage.setItem(KEY, JSON.stringify(games))
  } catch {
    // Nothing to do: see kept.
  }
}

/** Short, so that no news stands in the browser's own storage. */
const mark = (words: string) => ([...words].reduce((sum, letter) => (Math.imul(sum, 31) + letter.charCodeAt(0)) >>> 0, 7)).toString(36)

/** What one turn after another may say and is still the same. All else is of one turn, and with the same words on another turn it has happened again. */
const LASTS: HomeName[] = ['case', 'ending', 'loans', 'market', 'repay', 'pension']

/** Advice has other figures every time, and is the same all along. */
export const newsKey = ({ turnNo }: Pick<GameState, 'turnNo'>, { name, words }: Pick<Piece, 'name' | 'words'>) =>
  HOMES[name].rank === 'advice' && LASTS.includes(name) ? name : `${LASTS.includes(name) ? '' : `${turnNo} `}${name}:${mark(words)}`

/** What is over once it has been read: it asks for nothing, and sticks out. */
const canGo = ({ mark: asks, quiet }: Pick<Piece, 'mark' | 'quiet'>) => !asks && !quiet

/** What is left to say. */
export const unreadOf = (state: Pick<GameState, 'turnNo'>, pieces: Piece[], { news }: Pick<Read, 'news'>) => pieces.filter((piece) => !canGo(piece) || !news.includes(newsKey(state, piece)))

export const readNews = (state: GameState, me: Player, pieces: Piece[]) =>
  noteRead(state, me, ({ news }) => ({ news: [...new Set([...news, ...pieces.filter(canGo).map((piece) => newsKey(state, piece))])] }))

/** As a turn of theirs begins: what is of an earlier one is forgotten, and so is what lasts once it holds no more, whether or not this turn has room to say it. */
export function forgetNews(state: GameState, me: Player, mine: Mine | null) {
  const holds = LASTS.flatMap((name) => { const said = HOMES[name].say({ state, me, mine }); return said ? [newsKey(state, { name, words: said.words })] : [] })
  noteRead(state, me, ({ news }) => ({ news: news.filter((key) => holds.includes(key) || key.startsWith(`${state.turnNo} `)) }))
}

/** One that a second came to be a part of, which makes it longer, has yet to be read again. */
export const letterKey = ({ no, body }: Pick<Letter, 'no' | 'body'>) => `${no}:${body.length}`

export const readLetter = (game: Game, me: Reader, letter: Letter) => noteRead(game, me, ({ letters }) => ({ letters: [...new Set([...letters, letterKey(letter)])] }))

const REPORTS = 6 // those now and a few before, as the table is behind the folder while a piece moves

export const readReports = (game: Game, me: Reader, reports: string[]) =>
  noteRead(game, me, ({ reports: before }) => ({ reports: [...before.filter((each) => !reports.includes(each)), ...reports].slice(-REPORTS) }))
