import { audio } from '../../audio'
import type { Dream, DreamId, GameState, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { useDraft } from '../useDraft'
import { rememberDream } from '../usualChoices'
import { surprise } from './groups'
import { useDreamOnTerrace } from './useDreamOnTerrace'

export interface DreamChoice {
  dreams: Dream[]
  /** The one being saved for, which shows before the server has agreed to it. */
  shown: DreamId
  dream: Dream | undefined
  others: Player[]
  pick: (dreamId: DreamId) => void
  onSurprise: () => void
}

/** What a player is saving for, and how they change their mind. */
export function useDreamChoice({ dreams, players }: GameState, me: Player): DreamChoice {
  const others = players.filter(({ id }) => id !== me.id)
  const { shown, choose } = useDraft(me.dreamId, (dreamId: DreamId) => {
    const { state, send } = useGame.getState()
    if (state?.phase === 'lobby') send({ type: 'setDream', dreamId }) // the last choice can come too late, if the host has just started the game
  })
  useDreamOnTerrace(shown, shown === me.dreamId)

  function pick(dreamId: DreamId, cue = 'ui-click') {
    audio.play(cue)
    rememberDream(dreamId)
    choose(dreamId)
  }

  return {
    dreams, shown, others, dream: dreams.find(({ id }) => id === shown), pick,
    onSurprise: () => pick(surprise(dreams, shown, others.map(({ dreamId }) => dreamId)), 'ui-confirm'),
  }
}
