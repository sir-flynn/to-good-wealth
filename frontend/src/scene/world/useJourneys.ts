import { useEffect, useMemo, useState } from 'react'
import { useGame } from '../../net/store'
import { useSettings } from '../../settings/store'
import { useBoard } from '../store'
import type { Way } from './allowed'
import { useAway } from './away'
import { keepJournal, readJournal } from './journal'
import { goHome, setOff } from './setOff'
import { STILLS } from './stills'
import { type Around, hasPassed, isAtLeisure, journalFor, lastLook, mayBeginItself, type Moment, momentOf, noted, roundOf } from './when'

const LOOK_MS = 500
/** How long it has to have been quiet first, and longer after a dream, whose beacon is worth seeing. */
const QUIET_MS = 1000
const BEACON_MS = 2000
/** How long somebody who did not ask to come stays, unless they take hold of the picture. */
const STAY_MS = 5000

export interface Offer { id: string; name: string; /** After the last result. */ again: boolean }

const isTyping = () => document.activeElement?.matches('input, textarea, select, [contenteditable]') ?? false

function around(): Around {
  const { moving, viewing } = useBoard.getState()
  const { folded, choosing, still } = useAway.getState()
  return {
    busy: moving.length > 0 || viewing !== null || folded || still !== null,
    reading: choosing || document.querySelector('dialog[open]') !== null || isTyping(),
    absent: document.hidden || useGame.getState().status !== 'open',
  }
}

/** Sends somebody off, or shows them the still. */
export function show(way: Way, id: string, itself = false) {
  if (way !== 'still') return void setOff(id, itself)
  useAway.setState({ still: STILLS.find(still => still.id === id) ?? null, choosing: false })
}

/** Begins journeys by themselves when it is quiet, and otherwise says which is on offer. The server is never told, and never waits. */
export function useJourneys(way: Way): Offer | null {
  const destinations = useAway(s => s.destinations)
  const itselfToo = useSettings(s => s.journeys)
  const state = useGame(s => s.state)
  const myId = useGame(s => s.myId)
  const [moment, setMoment] = useState<Moment | null>(null)
  const [journal, setJournal] = useState(readJournal)
  const places = useMemo(() => (way === 'fly' ? destinations : way === 'still' ? STILLS : []), [way, destinations])
  const now = state && journalFor(journal, state)
  const round = state ? roundOf(state) : 0
  const passed = !moment || !places.some(({ id }) => id === moment.place) || hasPassed(moment, round)
  const begins = !passed && itselfToo && now !== null && mayBeginItself(moment, now, round)

  useEffect(() => useGame.subscribe((now, before) => {
    if (now.state === before.state) return
    const news = now.state && momentOf(before.state, now.state, now.myId)
    if (news) setMoment(news)
    else if (!now.state || now.state.phase === 'lobby') setMoment(null)
  }), [])

  // every place that is seen is noted, however they came to see it
  useEffect(() => useAway.subscribe((now, before) => {
    const { state } = useGame.getState()
    const seen = now.place ?? now.still
    if (!state || !seen || seen === (before.place ?? before.still)) return
    const next = noted(journalFor(readJournal(), state), seen.id, roundOf(state), now.itself)
    keepJournal(next)
    setJournal(next)
    setMoment(last => (last?.place === seen.id ? null : last))
  }), [])

  useEffect(() => {
    if (!begins || !moment) return
    const { place, kind } = moment
    if (way === 'fly') useAway.setState({ coming: place })
    let quiet = 0
    const timer = setInterval(() => {
      const { state, myId } = useGame.getState()
      quiet = state && myId && isAtLeisure(state, myId, around()) ? quiet + LOOK_MS : 0
      if (quiet < (kind === 'dream' ? BEACON_MS : QUIET_MS) || (way === 'fly' && useAway.getState().ready !== place)) return
      clearInterval(timer)
      if (way === 'still') useAway.setState({ itself: true })
      show(way, place, true)
    }, LOOK_MS)
    return () => {
      clearInterval(timer)
      useAway.setState({ coming: null })
    }
  }, [begins, moment, way])

  const last = state && lastLook(state, myId)
  const wanted = last ?? (passed || begins ? null : moment.place)
  const found = places.find(({ id }) => id === wanted)
  return found ? { id: found.id, name: found.name, again: last !== null } : null
}

/** A journey that nobody asked for ends by itself, or at a press on the picture. Somebody who takes hold of the place may stay. */
export function useShortStay(there: boolean, leaving: boolean, reading: boolean) {
  const itself = useAway(s => s.itself)
  useEffect(() => {
    if (!itself || leaving || reading) return
    const timer = there ? setTimeout(goHome, STAY_MS) : undefined
    const press = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('aside, dialog')) return
      if (there) useAway.setState({ itself: false })
      else goHome(true)
    }
    addEventListener('pointerdown', press)
    addEventListener('wheel', press, { passive: true })
    return () => {
      clearTimeout(timer)
      removeEventListener('pointerdown', press)
      removeEventListener('wheel', press)
    }
  }, [itself, there, leaving, reading])
}
