import { useEffect, useMemo, useState } from 'react'
import { useGame } from '../../net/store'
import { useSettings } from '../../settings/store'
import { director } from '../camera/director'
import { loan } from '../camera/loan'
import { useCeremony } from '../honours/room'
import { isClose, useBoard } from '../store'
import type { Way } from './allowed'
import { useAway, visit } from './away'
import { keepJournal, readJournal, useJournal } from './journal'
import { goHome, setOff } from './setOff'
import { STILLS } from './stills'
import { type Around, begun, hasPassed, isAtLeisure, journalFor, lastLook, latestAt, mayBeginItself, type Moment, momentOf, roundOf, seen } from './when'

const LOOK_MS = 500
/** How long it has to have been quiet first, and longer after a dream, whose beacon is worth seeing. */
const QUIET_MS = 1000
const BEACON_MS = 2000
/** How long somebody who did not ask to come stays, unless they take hold of the picture. */
const STAY_MS = 5000
/** A place that is ready is held this long for a quiet moment, and is then only offered. A slow machine may take as long to make it. */
const HELD_MS = 120_000

export interface Offer { id: string; name: string; /** Their own, which needs no name. */ dream: boolean; /** After the last result. */ again: boolean }

const isTyping = () => document.activeElement?.matches('input, textarea, select, [contenteditable]') ?? false

function around(): Around {
  const { moving } = useBoard.getState()
  const { folded, choosing, getting, still } = useAway.getState()
  return {
    busy: moving.length > 0 || isClose(useBoard.getState()) || folded || getting !== null || still !== null || director.busy || loan.lent || useCeremony.getState().playerId !== null, // a visit to a town has the camera until it is home
    reading: choosing || document.querySelector('dialog[open]') !== null || isTyping(),
    absent: document.hidden || useGame.getState().status !== 'open',
  }
}

/** Sends somebody off, or shows them the still. */
export function show(way: Way, id: string, itself = false) {
  if (way !== 'still') return itself ? void setOff(id, true) : visit(id)
  useAway.setState({ still: STILLS.find(still => still.id === id) ?? null, itself, choosing: false })
}

/** Begins journeys by themselves when it is quiet, and otherwise says which is on offer. The server is never told, and never waits. */
export function useJourneys(way: Way): Offer | null {
  const destinations = useAway(s => s.destinations)
  const itselfToo = useSettings(s => s.journeys)
  const state = useGame(s => s.state)
  const myId = useGame(s => s.myId)
  const [moments, setMoments] = useState<Moment[]>([])
  const [waited, setWaited] = useState<Moment | null>(null)
  const journal = useJournal(s => s.journal)
  const places = useMemo(() => (way === 'fly' ? destinations : way === 'still' ? STILLS : []), [way, destinations])
  const round = state ? roundOf(state) : 0
  const moment = latestAt(moments, places, round)
  const begins = moment !== null && moment !== waited && itselfToo && state !== null && mayBeginItself(moment, journalFor(journal, state), round)

  useEffect(() => useGame.subscribe((now, before) => {
    if (now.state === before.state) return
    const news = now.state && momentOf(before.state, now.state, now.myId)
    if (news) setMoments(kept => [...kept.filter(each => !hasPassed(each, news.round)), news])
    else if (!now.state || now.state.phase === 'lobby') setMoments([])
  }), [])

  // a journey counts from its beginning, but its place is only seen by whoever gets there, so one that was cut short is offered again
  useEffect(() => useAway.subscribe((now, before) => {
    const { state } = useGame.getState()
    if (!state) return
    const shown = now.still !== before.still ? now.still : null
    const setsOff = now.place !== null && before.place === null
    const there = now.stage === 'there' && before.stage !== 'there' ? now.place : shown
    const begins = now.itself && (setsOff ? now.place : shown)
    if (!there && !begins) return
    let next = journalFor(readJournal(), state)
    if (begins) next = begun(next, begins.id, roundOf(state))
    if (there) {
      next = seen(next, there.id, roundOf(state))
      setMoments(kept => kept.filter(({ place }) => place !== there.id))
    }
    keepJournal(next)
  }), [])

  // it goes on looking until they are off, since something may take the camera from under a journey that is about to begin
  useEffect(() => {
    if (!begins || !moment) return
    const { place, kind } = moment
    let quiet = 0
    let held = 0
    const timer = setInterval(() => {
      const { state, myId } = useGame.getState()
      const { coming, ready, hopeless } = useAway.getState()
      quiet = state && myId && isAtLeisure(state, myId, around()) ? quiet + LOOK_MS : 0
      if (hopeless === place) return setWaited(moment)
      if (coming === place && ready === place && (held += LOOK_MS) >= HELD_MS) return setWaited(moment)
      if (quiet < QUIET_MS) return
      if (way === 'fly' && coming !== place) useAway.setState({ coming: place }) // nothing is fetched before it is quiet
      if (quiet < (kind === 'dream' ? BEACON_MS : QUIET_MS) || (way === 'fly' && ready !== place)) return
      show(way, place, true)
    }, LOOK_MS)
    return () => {
      clearInterval(timer)
      useAway.setState({ coming: null })
    }
  }, [begins, moment, way])

  const last = state && lastLook(state, myId)
  const wanted = last ?? (begins ? null : moment?.place)
  const found = places.find(({ id }) => id === wanted)
  return found ? { id: found.id, name: found.name, dream: last !== null || moment?.kind === 'dream', again: last !== null } : null
}

/** A journey that nobody asked for ends by itself, or at a press on the picture. Whoever takes hold of the place or of the panel may stay. */
export function useShortStay(there: boolean, leaving: boolean) {
  const itself = useAway(s => s.itself)
  useEffect(() => {
    if (!itself || leaving) return
    const timer = there ? setTimeout(goHome, STAY_MS) : undefined
    const touch = ({ type, target }: Event) => {
      const within = target instanceof Element && target.closest('aside, dialog') !== null
      if (within || there) useAway.setState({ itself: false })
      else if (type !== 'focusin') goHome(true)
    }
    addEventListener('pointerdown', touch)
    addEventListener('focusin', touch)
    addEventListener('wheel', touch, { passive: true })
    return () => {
      clearTimeout(timer)
      removeEventListener('pointerdown', touch)
      removeEventListener('focusin', touch)
      removeEventListener('wheel', touch)
    }
  }, [itself, there, leaving])
}
