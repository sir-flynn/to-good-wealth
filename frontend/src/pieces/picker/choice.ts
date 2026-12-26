import { COLOURS, type PieceId, PIECES } from '../../net/protocol'

export interface Choice { piece: PieceId; colour: string }

const KEY = 'tgw-piece'
const anyOf = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]

export const sameChoice = (a: Choice, b: Choice) => a.piece === b.piece && a.colour === b.colour

export function remember(choice: Choice) {
  try {
    localStorage.setItem(KEY, JSON.stringify(choice))
  } catch {
    // Storage can be full or blocked; the choice still counts for this game.
  }
}

export function recall(): Choice | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Choice> | null
    const piece = PIECES.find((id) => id === saved?.piece)
    const colour = COLOURS.find((c) => c === saved?.colour)
    return piece && colour ? { piece, colour } : null
  } catch {
    return null
  }
}

/** A different piece, in any colour nobody else has. */
export function surprise(current: Choice, taken: readonly string[]): Choice {
  const free = COLOURS.filter((c) => !taken.includes(c))
  return {
    piece: anyOf(PIECES.filter((id) => id !== current.piece)),
    colour: free.length ? anyOf(free) : current.colour,
  }
}
