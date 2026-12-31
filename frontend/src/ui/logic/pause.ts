import type { GameState, Pause } from '../../net/protocol'
import { listOf } from './words'

const nameOf = ({ players }: GameState, id: string) => players.find((player) => player.id === id)?.name

/** Whether this player has yet to say yes or no to a pause. */
export const isAskedToPause = ({ pause }: Pick<GameState, 'pause'>, myId: string) => Boolean(pause && !pause.on && !pause.agreed.includes(myId))

export const askedWords = (state: GameState, { byId }: Pause) => `${nameOf(state, byId) ?? 'Somebody'} asks to pause the game.`

/** For somebody who has agreed: who has not, of those who are here. */
export function stillToAgree({ players }: GameState, { agreed }: Pause): string {
  return listOf(players.filter(({ id, bot, connected }) => !bot && connected && !agreed.includes(id)).map(({ name }) => name))
}

/** Who asked, to everybody else, and how long it can last. */
export function pausedWords(state: GameState, { byId }: Pause, myId: string, seconds: number | null): string {
  const name = byId === myId ? 'You' : nameOf(state, byId)
  const minutes = Math.ceil((seconds ?? 0) / 60)
  return `${name ? `${name} asked for this. ` : ''}Anybody can resume. It carries on by itself in ${minutes <= 1 ? 'a minute' : `${minutes} minutes`}.`
}
