// When the towns are begun. A window held upright has none of them in the picture while the game is played, so there nothing is fetched, drawn or kept
// for them until somebody wants to see one.
import { useEffect, useState } from 'react'
import { useGame } from '../../net/store'
import { useBoard } from '../store'
import { coach, giveUp, useGuide } from './guide'
import { boardTowns } from './handle'
import { BLOCKS } from './weights'

const LOOK_MS = 150
/** A town that has not come by then is not waited for. They are told, and may try again. */
const PATIENCE_MS = 30_000

/**
 * Calls `begin` once: with the first wide view, the first visit that is asked for, the first time anything asks for a town to be drawn finely, or the first
 * building the player comes to own from now on, which they may then go to see. Everybody may begin a game with one. Returns how to stop waiting.
 */
export function whenWanted(begin: () => void): () => void {
  let stops: (() => void)[] = []
  const stop = () => {
    for (const each of stops) each()
    stops = []
  }
  let had: Set<string> | undefined
  const look = () => {
    const { state, myId } = useGame.getState()
    const mine = state?.players.find(({ id }) => id === myId)?.holdings.filter(({ kind, plot }) => plot !== undefined && (kind === 'property' || kind === 'business'))
    had ??= mine && new Set(mine.map(({ id }) => id))
    const first = mine?.find(({ id }) => !had?.has(id))?.plot
    if (!useBoard.getState().wide && !useGuide.getState().wish && !boardTowns.nearAsked && first === undefined) return
    stop()
    if (first !== undefined && !useGuide.getState().wish) useGuide.setState({ missed: { playerId: myId!, block: first % BLOCKS } })
    begin()
  }
  stops = [useBoard.subscribe(look), useGuide.subscribe(look), useGame.subscribe(look), boardTowns.whenAsked(look)]
  look()
  return stop
}

/** Has the way to a town offered before there are any, and takes whoever asks there as soon as theirs stands. Returns how to stop. */
export function takeWishes(): () => void {
  let timer: ReturnType<typeof setInterval> | undefined
  const wait = () => {
    const since = performance.now()
    timer = setInterval(() => {
      const { wish } = useGuide.getState()
      const stands = wish && coach.current && boardTowns.shown(wish.playerId)
      if (wish && !stands && performance.now() - since < PATIENCE_MS) return
      clearInterval(timer)
      timer = undefined
      if (!stands) return giveUp()
      useGuide.setState({ wish: null })
      coach.current!.go(wish.playerId, wish.block)
    }, LOOK_MS)
  }
  useGuide.setState({ toCome: !useGuide.getState().open })
  const unsubscribe = useGuide.subscribe(({ open, toCome, wish }) => {
    if (open && toCome) useGuide.setState({ toCome: false, failed: null })
    if (wish && !timer) wait()
  })
  return () => {
    unsubscribe()
    clearInterval(timer)
    useGuide.setState({ toCome: false, wish: null, failed: null })
  }
}

/** Whether the towns are to be there: always in a window that shows them, and in an upright one once somebody wants them. After that they stay until the game is over and done with. */
export function useWanted(possible: boolean, playing: boolean, upright: boolean): boolean {
  const [wanted, setWanted] = useState(false)
  useEffect(() => {
    if (!playing) return setWanted(false)
    if (wanted || !possible) return
    if (!upright) return setWanted(true)
    return whenWanted(() => setWanted(true))
  }, [possible, playing, upright, wanted])
  useEffect(() => { if (possible && playing && upright) return takeWishes() }, [possible, playing, upright])
  return wanted || !upright
}
