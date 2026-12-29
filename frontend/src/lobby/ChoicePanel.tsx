import { lazy, Suspense, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { audio } from '../audio'
import type { GameState, Player } from '../net/protocol'
import { useGame } from '../net/store'
import { PartBoundary } from '../PartBoundary'
import { useSettings } from '../settings/store'
import { useLayout } from '../ui/useLayout'
import styles from './ChoicePanel.module.css'
import { DreamPicker } from './dreams/DreamPicker'

const PiecePicker = lazy(() => import('../pieces/PiecePicker').then((module) => ({ default: module.PiecePicker })))

const TABS = ['Your piece', 'Your dream'] as const

/** The two things each player chooses before the game, one at a time. */
export function ChoicePanel({ state, me }: { state: GameState; me: Player }) {
  const send = useGame((game) => game.send)
  const [chosen, setChosen] = useState<(typeof TABS)[number]>('Your piece')
  const id = useId()
  const layout = useLayout()
  const list = useRef<HTMLDivElement>(null)
  const opened = useRef(chosen)

  function choose(tab: (typeof TABS)[number]) {
    audio.play('ui-click')
    setChosen(tab)
  }

  // An upright phone scrolls the whole page, which would otherwise open the other choice halfway down.
  useEffect(() => {
    if (opened.current === chosen) return
    opened.current = chosen
    if (layout !== 'portrait') return
    list.current?.scrollIntoView({ block: 'start', behavior: useSettings.getState().reducedMotion ? 'auto' : 'smooth' })
  }, [chosen, layout])

  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    const other = TABS.find((tab) => tab !== chosen)!
    choose(other)
    list.current?.querySelector<HTMLElement>(`[data-tab="${other}"]`)?.focus()
  }

  return (
    <>
      {!me.ready && <p className={styles.next}>Choose a piece and a dream, then {state.hostId === me.id ? 'start the game' : 'say you are ready'}.</p>}
      <div ref={list} role="tablist" aria-label="Your choices" className={styles.tabs} onKeyDown={onKeyDown}>
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            data-tab={tab}
            id={`${id}-${tab}`}
            aria-selected={tab === chosen}
            aria-controls={`${id}-content`}
            tabIndex={tab === chosen ? 0 : -1}
            className={styles.tab}
            onClick={() => choose(tab)}
          >
            {tab}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-content`} aria-labelledby={`${id}-${chosen}`} className={styles.content}>
        {chosen === 'Your dream' ? (
          <DreamPicker
            dreams={state.dreams}
            chosen={me.dreamId}
            others={state.players.filter((player) => player.id !== me.id)}
            onChoose={(dreamId) => {
              // the last choice can come too late, if the host has just started the game
              if (useGame.getState().state?.phase === 'lobby') send({ type: 'setDream', dreamId })
            }}
          />
        ) : (
          <PartBoundary problem="The pieces did not load. Your seat is safe, so reload to choose one.">
            <Suspense fallback={<p role="status" className={styles.loading}>Unpacking the pieces…</p>}>
              <PiecePicker
                piece={me.piece}
                colour={me.colour}
                takenColours={state.players.filter((player) => player.id !== me.id).map((player) => player.colour)}
                onChange={(piece, colour) => send({ type: 'setPiece', piece, colour })}
              />
            </Suspense>
          </PartBoundary>
        )}
      </div>
    </>
  )
}
