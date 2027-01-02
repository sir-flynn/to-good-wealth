import type { GameState } from '../../net/protocol'
import { callWords, isAskedForTime } from './calling'
import { askedWords, isAskedToPause } from './pause'

/** What the game is waiting for one player to do. */
export interface Call {
  /** Changes when the game starts waiting for something else. */
  key: string
  /** For the browser's tab. */
  title: string
  words: string
  /** What the button that leads to it says. */
  action: string
  deadline: number
}

/** What has come up since a sheet was opened, when the game was already waiting for `known`, if for anything. */
export const newsSince = (known: string | undefined, call: Call | null) => (call && call.key !== known ? call : null)

/** What a player is being waited for, or null while it is not their move or the pieces are still on their way. */
export function callFor(state: GameState, myId: string, moving: boolean): Call | null {
  const { phase, turnNo, turnId, card, waiting, deadline, pause } = state
  if (pause && isAskedToPause(state, myId)) {
    return { key: `pause-${pause.byId}-${pause.until}`, title: 'Pause?', words: askedWords(state, pause).replace(/\.$/, ''), action: 'Go and answer', deadline: pause.until }
  }
  if (moving || pause?.on) return null
  const mine = turnId === myId
  const call = (title: string, words: string, action: string): Call => ({ key: `${turnNo}-${phase}-${card?.id ?? ''}`, title, words, action, deadline })
  if (phase === 'card' && waiting.includes(myId)) {
    if (card?.kind === 'backing') return call('Your last money', 'You all have one last thing to choose', 'Go and choose')
    if (mine) return call('Your turn', 'Your card is waiting', 'See the card')
    const name = state.players.find(({ id }) => id === turnId)?.name ?? 'Somebody'
    return call('Your answer', `${name} needs your answer`, 'See the card')
  }
  if (phase === 'roll' && mine) return call('Your turn', 'Your turn', 'Go and roll')
  if (phase === 'choose' && mine) return call('Your turn', 'You have a deal to choose', 'Go and choose')
  if (isAskedForTime(state, myId)) return { key: `call-${state.call?.byId}`, title: 'Finish early?', words: callWords(state).replace(/\.$/, ''), action: 'Go and answer', deadline: 0 }
  return null
}
