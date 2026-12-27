import { useContext } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { SeenDreams } from '../closing/SeenDreams'
import { newLegacy } from '../logic/legacy'

const LEGACY = 'legacy' // there is only ever one in a game

/** The gift to the whole table that this player has yet to be told about, and how to say that they have read it. */
export function useLegacyNews(state: GameState, me: Player) {
  const [seen, setSeen] = useContext(SeenDreams)
  return { legacy: newLegacy(state, me, seen.includes(LEGACY)), readLegacy: () => setSeen([...seen, LEGACY]) }
}
