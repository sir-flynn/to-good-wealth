import { audio } from '../audio'
import type { ClientMessage, GameState } from '../net/protocol'
import { useGame } from '../net/store'
import { clearCelebrations } from '../scene/celebrations/celebrate'
import { live } from '../scene/pieces/live'
import { useBoard, view } from '../scene/store'
import { CROSS_MS, rollMs } from '../scene/timing'
import { useSettings } from '../settings/store'
import { momentOf, YOU } from './moments'
import type { Entrance } from './projector'
import type { Beat } from './script'
import { codeFor } from './sky'

/** What the welcome screen's sky goes by, so that it does not change as the reel begins. See environment/useEnvironment.ts. */
const SAME_SKY = 'terrace'

/** The name in the script for something pressed on a card. */
const nameOf = (message: ClientMessage) => (message.type === 'haggle' ? `haggle ${message.amount}` : message.type)

/** How long the board takes to get from one state to the next. */
function actingMs(before: GameState | null, after: GameState): number {
  if (useSettings.getState().reducedMotion) return 0
  const ringOf = (state: GameState | null) => state?.players.find(({ id }) => id === YOU)?.ring
  if (ringOf(before) === 'inner' && ringOf(after) === 'outer') return CROSS_MS
  return after.lastRoll && after.lastRoll.seq !== before?.lastRoll?.seq ? rollMs(after.lastRoll) : 0
}

/**
 * Lends the reel the real board. Everything that draws or sounds the game follows the store, so a state put there is played like any
 * other, while whatever a card sends comes here and not to the server. Call only while no game is on; `giveBack` leaves things as they were.
 */
export function borrowBoard(press: (answer: string) => void) {
  const { status, state, mine, happened, myId, error, send } = useGame.getState()
  let code = SAME_SKY
  let shown: Beat['show'] | null = null

  function jumpTo(next: GameState) {
    // Nothing in between is told: not the money, the stamps, nor the walk from there to here.
    useGame.setState({ status: 'idle', state: next })
    clearCelebrations()
    if (shown) audio.hush() // though not the sound of coming in
    useBoard.setState(({ jumps }) => ({ jumps: jumps + 1, moving: [] }))
    useGame.setState({ status: 'open', state: { ...next } })
  }

  useGame.setState({ mine: null, happened: [], myId: YOU, error: null, send: (message) => press(nameOf(message)) })

  return {
    show({ show, cut, sky }: Beat, entrance: Entrance): number {
      if (sky !== undefined) code = codeFor(sky, Date.now())
      const next = { ...momentOf(show), code }
      if (cut || entrance === 'jump') {
        jumpTo(next)
        shown = show
        return 0
      }
      if (show === shown) return 0
      shown = show
      const ms = actingMs(useGame.getState().state, next)
      useGame.setState({ state: next })
      return ms
    },
    giveBack() {
      useGame.setState({ status, state, mine, happened, myId, error, send })
      clearCelebrations()
      audio.hush()
      live.travelling = false // the piece may have been on its way somewhere
      view(null)
      useBoard.setState({ shot: null, tapped: null, hovered: null })
    },
  }
}
