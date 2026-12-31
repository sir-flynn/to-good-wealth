import { Follower } from '../../../audio/director/follow'
import { useGame } from '../../../net/store'
import { pieceInfo } from '../../../pieces'
import { useSettings } from '../../../settings/store'
import { grounds } from '../../town/beacon/grounds'
import { celebrate, clearCelebrations } from '../celebrate'
import { occasionsIn } from './occasions'
import { Prompter } from './Prompter'

const CATCH_UP_MS = 1000 // messages held back while the tab was hidden arrive in a burst

/** Watches the game as the audio director does, and celebrates what happens in it. Returns a function that stops it. */
export function watch(): () => void {
  const follower = new Follower()
  const prompter = new Prompter(celebrate)
  let quietUntil = 0

  const look = () => {
    const { status, state, myId } = useGame.getState()
    if (status === 'open' && (document.hidden || performance.now() < quietUntil)) return follower.adopt(state)
    const before = follower.next({ state, live: status === 'open' })
    if (!before || !state) return
    prompter.cue(occasionsIn({
      before, after: state, myId, motionOf: piece => pieceInfo[piece].motion, calm: useSettings.getState().reducedMotion,
    }, playerId => Boolean(grounds.current?.island(playerId))))
  }

  const onVisibility = () => {
    if (document.hidden) prompter.clear()
    else quietUntil = performance.now() + CATCH_UP_MS
  }

  const stop = useGame.subscribe((now, earlier) => {
    if (now.status === earlier.status && now.state === earlier.state) return
    const again = earlier.state?.phase === 'over' && now.state?.phase === 'lobby'
    const left = now.status === 'idle' && earlier.status === 'open'
    if (again || left || now.state?.code !== earlier.state?.code) {
      prompter.clear()
      clearCelebrations()
    }
    look()
  })
  document.addEventListener('visibilitychange', onVisibility)
  look()

  return () => {
    stop()
    document.removeEventListener('visibilitychange', onVisibility)
    prompter.clear()
  }
}
