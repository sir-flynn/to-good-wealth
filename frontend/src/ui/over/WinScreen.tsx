import { useEffect, useRef } from 'react'
import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { view } from '../../scene/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { fameStory } from '../logic/legacy'
import { standings } from '../logic/standings'
import { headline, whyWon } from '../logic/verdict'
import { listOf, plural } from '../logic/words'
import { stillWatching } from '../logic/finale'
import { CarryOn } from './CarryOn'
import { Finale } from './Finale'
import { LastDayNews } from './LastDayNews'
import { StandingRow } from './StandingRow'
import { useFinale } from './useFinale'
import styles from './WinScreen.module.css'

const NAMED = 3

interface Props { state: GameState; myId: string }

/** How it ended, for whoever was there for it, and then the results. */
export function WinScreen({ state, myId }: Props) {
  const { showing, finish } = useFinale(state, myId)
  return showing ? <Finale state={state} myId={myId} onDone={finish} /> : <Results state={state} myId={myId} />
}

/** Sits to one side, so the dream itself stays in view. */
function Results({ state, myId }: Props) {
  const ref = useRef<HTMLHeadingElement>(null)
  const send = useGame((s) => s.send)
  const { winner } = state
  const stamps = winner?.stamps ?? []
  const dream = state.dreams.find((d) => d.id === winner?.dreamId)
  const gone = !state.players.some((p) => p.id === state.winnerId)
  const host = state.players.find((p) => p.id === state.hostId)
  const waiting = stillWatching(state).length > 0

  useEffect(() => ref.current?.focus({ preventScroll: true }), [])
  useEffect(() => view(dream?.id ?? null), [dream?.id])
  useEffect(() => () => view(null), [])

  const places = stamps.slice(0, NAMED).map((stamp) => stamp.name)
  const why = whyWon(state, myId)
  const fame = fameStory(state, myId)
  const rest = stamps.length - places.length
  return (
    <section className={styles.screen} aria-labelledby="win-title">
      <div className={styles.detail}>
        <h1 id="win-title" ref={ref} tabIndex={-1}>
          {headline(state, myId)}{winner?.points ? ` with ${winner.points} points${(state.result?.winnerIds.length ?? 1) > 1 ? ' each' : ''}` : ''}
        </h1>
        {why && <p className={text.body}>{why}</p>}
        <LastDayNews state={state} myId={myId} />
        {fame && <p className={state.legacy ? text.note : text.quiet}>{fame}</p>}
        {gone && <p className={text.note}>The winner has left the table.</p>}
        {dream && winner?.bought !== false && <p className={`${text.body} ${styles.blurb}`}>{dream.name}, {dream.location}. {dream.blurb}</p>}
        {places.length > 0 && (
          <p className={`${text.body} ${styles.story}`}>
            Lived a little on the way: {listOf(rest > 0 ? [...places, `${rest} more`] : places)}. That is{' '}
            {plural(stamps.length, 'stamp')} in the passport.
          </p>
        )}
        <ol className={styles.standings} aria-label="Final standings">
          {standings(state).map((player) => <StandingRow key={player.id} player={player} state={state} />)}
        </ol>
      </div>
      <div className={styles.buttons}>
        <CarryOn state={state} myId={myId} />
        {state.hostId === myId || !host?.connected ? (
          <Button cue="ui-confirm" disabled={waiting} onClick={() => send({ type: 'rematch' })}>Play again together</Button>
        ) : (
          <p className={text.quiet}>{host.name} can start another game.</p>
        )}
        <Button cue="ui-cancel" onClick={() => send({ type: 'leave' })}>Leave</Button>
      </div>
    </section>
  )
}
