import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { GameState } from '../../net/protocol'
import { Button } from '../common/Button'
import { finalePages } from '../logic/finale'
import { publicPlayer } from '../table/public'
import { Confetti } from './Confetti'
import { stepsOf, totalsAt } from './counting'
import { EndPaper } from './EndPaper'
import { EndTable } from './EndTable'
import styles from './Finale.module.css'
import { FinaleContent } from './FinaleContent'
import { onSteps, Podium } from './Podium'
import { usePages } from './usePages'
import { useSteps } from './useSteps'

interface Props { state: GameState; myId: string; onDone: () => void; /** What stands at the top right. */ corner?: (wide: boolean) => ReactNode }

/** The end of the game, a page at a time: the last day, the count, what was kept quiet, and then the podium from the last place to the first. It can be skipped at any point. */
export function Finale({ state, myId, onDone, corner }: Props) {
  // Settled once, since every message from the server is a new state, and new times would start the page's time again.
  const [pages] = useState(() => finalePages(state))
  const [times] = useState(() => pages.map(({ ms }) => ms))
  const { at, last, waits, still, next, back } = usePages(times, onDone)
  const page = pages[at]
  const step = useSteps(at, stepsOf(page, state.result), still)
  const ref = useRef<HTMLElement>(null)
  useEffect(() => ref.current?.focus({ preventScroll: true }), [])

  const turn = (event: KeyboardEvent) => {
    if (event.key === 'ArrowRight') next()
    else if (event.key === 'ArrowLeft' && at > 0) back()
    else if (event.key === 'Escape') onDone()
  }

  if (!page) return null
  const totals = totalsAt(page, step, state)
  const place = page.kind === 'place' ? page : null
  const up = place ? onSteps(state).flatMap(({ placing: { playerId } }) => (place.known.includes(playerId) ? [playerId] : [])) : []
  const winner = place?.finisher.placing.place === 1 ? state.players.find(({ id }) => id === place.finisher.placing.playerId) : undefined
  return (
    <EndTable
      seated={state.players.map((player) => ({ player: publicPlayer(player), me: player.id === myId, points: totals ? totals.get(player.id) ?? 0 : undefined, onSteps: up.includes(player.id) }))}
      corner={corner}
      beside={place && <><Podium state={state} myId={myId} known={place.known} rising={place.finisher.placing.playerId} />{place.finisher.placing.place === 1 && <Confetti key={at} colour={winner?.colour} />}</>}
    >
      <EndPaper
        ref={ref}
        label="How it ended"
        page={at}
        live
        onKeyDown={turn}
        foot={
          <>
            <div className={styles.progress} aria-hidden="true">
              {pages.map(({ ms }, i) => <i key={i} style={{ flexGrow: ms }}>{(i < at || i === at) && <b className={i === at && !waits ? styles.now : ''} style={{ animationDuration: `${ms}ms` }} />}</i>)}
            </div>
            <Button primary cue="ui-confirm" onClick={next}>{last ? 'See the results' : 'Next'}</Button>
            <Button aria-disabled={at === 0 || undefined} onClick={back}>Back</Button>
            {!last && <Button cue="ui-cancel" onClick={onDone}>Skip to the results</Button>}
          </>
        }
      >
        <div className={`${styles.page} ${still ? '' : styles.moving}`}><FinaleContent page={page} state={state} myId={myId} still={still} step={step} /></div>
      </EndPaper>
    </EndTable>
  )
}
