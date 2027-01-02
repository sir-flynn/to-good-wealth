import { audio } from '..'
import { getEnvironment } from '../../environment/useEnvironment'
import { useGame } from '../../net/store'
import { pieceInfo } from '../../pieces'
import { useEvening } from '../../scene/skyDinner/evening'
import { useSettings } from '../../settings/store'
import { isFinalStretch, layersFor, musicFor } from './background'
import { countdownCue, isHoldingUp, secondsLeft } from './countdown'
import { dinnerCue, dinnerLayers } from './dinner'
import { momentOf } from './events'
import { Follower } from './follow'
import { Schedule } from './schedule'

const TICK_MS = 250
const CATCH_UP_MS = 1000 // messages held back while the tab was hidden arrive in a burst

/** Listens to the game and the sky, and tells the sound engine what to play. Returns a function that stops it. */
export function direct(): () => void {
  const follower = new Follower()
  const schedule = new Schedule()
  let scene = ''
  let stretch = false
  let left = Infinity
  let quietUntil = 0

  const setBackground = () => {
    const { state, myId } = useGame.getState()
    const sky = getEnvironment()
    stretch = isFinalStretch(state, stretch)
    const music = musicFor(state, myId, sky, stretch)
    audio.setMusic(music.playlist, music.scene === scene)
    scene = music.scene
    audio.setAmbience(dinnerLayers(useEvening.getState().stage) ?? layersFor(state, myId, sky))
  }

  const announce = () => {
    const { status, state, myId } = useGame.getState()
    if (status === 'open' && (document.hidden || performance.now() < quietUntil)) {
      follower.adopt(state)
      return
    }
    const before = follower.next({ state, live: status === 'open' })
    if (!before || !state) return
    schedule.play(momentOf({
      before,
      after: state,
      myId,
      motionOf: (piece) => pieceInfo[piece].motion,
      calm: useSettings.getState().reducedMotion,
    }))
  }

  const countDown = () => {
    const { status, state, myId } = useGame.getState()
    const now = status === 'open' && state && isHoldingUp(state, myId) ? secondsLeft(state.deadline, Date.now()) : Infinity
    const cue = countdownCue(left, now)
    left = now
    if (cue) audio.play(cue.id, cue)
  }

  const onVisibility = () => {
    if (document.hidden) schedule.clear()
    else quietUntil = performance.now() + CATCH_UP_MS
  }

  const stopGame = useGame.subscribe((now, earlier) => {
    if (now.status !== 'open' && earlier.status === 'open') {
      schedule.clear()
      if (now.status === 'reconnecting') audio.play('net-lost')
    }
    if (now.status === 'open' && earlier.status === 'reconnecting') audio.play('net-back')
    if (now.status !== earlier.status || now.state !== earlier.state) {
      announce()
      schedule.whenSettled(setBackground)
    }
  })
  const stopDinner = useEvening.subscribe(({ stage }, { stage: before }) => {
    if (stage === before) return
    const cue = dinnerCue(before, stage)
    if (cue) audio.play(cue.id, cue)
    setBackground()
  })
  document.addEventListener('visibilitychange', onVisibility)
  const timer = setInterval(countDown, TICK_MS)
  const sky = setInterval(() => schedule.whenSettled(setBackground), 1000)
  setBackground()

  return () => {
    stopGame()
    stopDinner()
    document.removeEventListener('visibilitychange', onVisibility)
    clearInterval(timer)
    clearInterval(sky)
    schedule.clear()
  }
}
