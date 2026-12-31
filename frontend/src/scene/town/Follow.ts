import { Follower } from '../../audio/director/follow'
import { useGame } from '../../net/store'
import type { GameState } from '../../net/protocol'
import { Buyers, changesIn, type TownNews } from './changes'
import { rollMs } from '../timing'

/** Messages held back while the tab was hidden arrive in a burst. */
const CATCH_UP_MS = 1000

interface Told { news(news: TownNews[], state: GameState): void; /** Another game, or nobody looking: whatever is going on should stop. */ clear(): void }

/** Follows the game as the celebrations do, and tells what has happened in the towns. Returns a function that stops it. */
export function follow({ news, clear }: Told, travels: () => boolean): { stop(): void; /** Until when the last throw is on its way. */ movingUntil(): number } {
  const follower = new Follower()
  const buyers = new Buyers()
  let [quietUntil, movingUntil, roll] = [0, 0, useGame.getState().state?.lastRoll?.seq ?? null]

  const look = () => {
    const { state, happened } = useGame.getState()
    if (state) buyers.meet(state)
    compare()
    if (state) buyers.note(state, happened) // whether or not anybody was looking
  }
  const compare = () => {
    const { status, state, happened } = useGame.getState()
    const live = status === 'open'
    if (live && (document.hidden || performance.now() < quietUntil)) return follower.adopt(state)
    const before = follower.next({ state, live })
    const thrown = state?.lastRoll
    if (before && thrown && thrown.seq !== roll && travels()) movingUntil = performance.now() + rollMs(thrown)
    roll = thrown?.seq ?? null
    if (!before || !state) return
    const seen = changesIn(before, state, happened, buyers)
    if (seen.length) news(seen, state)
  }
  const onVisibility = () => {
    if (document.hidden) clear()
    else quietUntil = performance.now() + CATCH_UP_MS
  }
  const stop = useGame.subscribe((now, earlier) => {
    if (now.status === earlier.status && now.state === earlier.state) return
    if (now.status !== 'open' || now.state?.code !== earlier.state?.code || (earlier.state?.phase === 'over') !== (now.state?.phase === 'over')) clear()
    look()
  })
  document.addEventListener('visibilitychange', onVisibility)
  look()
  return {
    stop() {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    },
    movingUntil: () => movingUntil,
  }
}
