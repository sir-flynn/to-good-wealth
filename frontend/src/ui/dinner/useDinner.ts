import { useEffect } from 'react'
import { useGame } from '../../net/store'
import { director } from '../../scene/camera/director'
import { loan } from '../../scene/camera/loan'
import { useCeremony } from '../../scene/honours/room'
import { goToDinner, isAwayAtDinner, leaveDinner, prepareDinner, useEvening, wayToDinner } from '../../scene/skyDinner/evening'
import { isClose, useBoard } from '../../scene/store'
import { useAway } from '../../scene/world/away'
import { type Around, callHome, turnLeft } from '../../scene/world/when'
import { fetchWords } from './later'
import { acceptedIn, mayLeave, useOuting } from './outing'

const LOOK_MS = 500

const isTyping = () => document.activeElement?.matches('input, textarea, select, [contenteditable]') ?? false

function around(): Around {
  const board = useBoard.getState()
  const { folded, choosing, getting, still } = useAway.getState()
  return {
    busy: board.moving.length > 0 || isClose(board) || folded || getting !== null || still !== null || director.busy || loan.lent || useCeremony.getState().playerId !== null,
    reading: choosing || document.querySelector('dialog[open]') !== null || isTyping(),
    absent: document.hidden || useGame.getState().status !== 'open',
  }
}

/** Sends the car once they have accepted, and has them home as soon as the table needs them. The server is never told, and never waits. */
export function useDinner() {
  const coming = useGame(({ mine }) => Boolean(mine?.dinner?.invitation || mine?.dinner?.table))
  useEffect(() => {
    if (!coming) return
    prepareDinner()
    void fetchWords()
  }, [coming])

  useEffect(() => {
    let left: number | null = null // the turn of their own that they set off on
    const look = () => {
      const { state, myId, mine, status } = useGame.getState()
      const evening = useEvening.getState()
      const { waits } = useOuting.getState()
      const dinner = mine?.dinner
      if (!isAwayAtDinner(evening)) left = state && myId ? turnLeft(state, myId) : null
      else if (waits) useOuting.setState({ waits: null }) // they are off, and only go once by themselves
      if (evening.stage) {
        const over = !dinner?.table && dinner?.reply?.kind !== 'dined' && evening.stage !== 'after'
        if (!evening.hurry && (over || status !== 'open' || callHome(state, myId, Date.now(), left))) leaveDinner()
        return
      }
      if (!waits || !state || !myId) return
      if (dinner?.table?.id !== waits || wayToDinner() === 'still') useOuting.setState({ waits: null })
      else if (mayLeave(state, myId, around(), Date.now())) goToDinner(waits)
    }
    const timer = setInterval(look, LOOK_MS)
    const stop = useGame.subscribe((now, before) => {
      const id = now.mine !== before.mine && acceptedIn(before.mine, now.mine)
      if (id && wayToDinner() === 'fly') useOuting.setState({ waits: id })
      look()
    })
    const stopEvening = useEvening.subscribe((now, before) => {
      const table = useGame.getState().mine?.dinner?.table
      if (now.failed && !before.failed) useOuting.setState({ waits: null, picture: table?.id ?? null, broken: true })
    })
    return () => {
      clearInterval(timer)
      stop()
      stopEvening()
      useOuting.setState({ waits: null, picture: null, broken: false })
      leaveDinner()
    }
  }, [])
}
