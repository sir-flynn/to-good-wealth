import { create } from 'zustand'
import type { GameState, Player } from '../../../net/protocol'
import type { Piece } from './homes'

// What a player has read, which the server need not know. It is kept in the browser, by game, so that it outlasts a reload, a lost line and a
// tab that was closed, and so that a rematch begins with nothing read.

export interface Read {
  /** Of each company, how many reports it had: see `reportOf`. */
  reports: string[]
  /** Pieces of news, for as long as they go on being told: see `newsKey`. */
  news: string[]
  /** Letters, by their numbers. */
  letters: number[]
}
type Games = Record<string, Read>

const KEY = 'tgw-read'
const KEPT = 6 // games, the latest
const NOTHING: Read = { reports: [], news: [], letters: [] }

const listOf = <Kind>(kept: unknown, kind: string) => (Array.isArray(kept) ? kept.filter((each): each is Kind => typeof each === kind) : [])

/** What is kept may be from another release, or not ours at all. */
export function gamesIn(kept: string | null): Games {
  const games = JSON.parse(kept ?? 'null') as unknown
  if (!games || typeof games !== 'object') return {}
  return Object.fromEntries(Object.entries(games).map(([game, read]: [string, Partial<Read> | null]) => [game, { reports: listOf<string>(read?.reports, 'string'), news: listOf<string>(read?.news, 'string'), letters: listOf<number>(read?.letters, 'number') }]))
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

/** The same words are the same news for as long as each turn says them. Advice has other figures every time, and is the same all along. */
export const newsKey = ({ name, rank, words }: Pick<Piece, 'name' | 'rank' | 'words'>) => (rank === 'advice' ? name : `${name}:${mark(words)}`)

/** What is over once it has been read: it asks for nothing, and sticks out. */
const canGo = ({ mark: asks, quiet }: Pick<Piece, 'mark' | 'quiet'>) => !asks && !quiet

/** What is left to say. */
export const unreadOf = <Kind extends Piece>(pieces: Kind[], { news }: Pick<Read, 'news'>) => pieces.filter((piece) => !canGo(piece) || !news.includes(newsKey(piece)))

export const readNews = (game: Game, me: Reader, pieces: Piece[]) =>
  noteRead(game, me, ({ news }) => ({ news: [...new Set([...news, ...pieces.filter(canGo).map(newsKey)])] }))

/** As a turn of theirs begins: what it does not say any more is forgotten, so that it is news when it comes again. */
export const forgetNews = (game: Game, me: Reader, pieces: Piece[]) => {
  const told = pieces.map(newsKey)
  noteRead(game, me, ({ news }) => ({ news: news.filter((key) => told.includes(key)) }))
}

export const readLetters = (game: Game, me: Reader, numbers: number[]) =>
  noteRead(game, me, ({ letters }) => ({ letters: [...new Set([...letters, ...numbers])].sort((a, b) => a - b) }))
