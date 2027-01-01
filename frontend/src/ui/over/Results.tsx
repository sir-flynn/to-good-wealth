import { type ReactNode, useEffect, useRef } from 'react'
import type { GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { view } from '../../scene/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { fameStory } from '../logic/legacy'
import { headline, whyWon } from '../logic/verdict'
import { stillWatching } from '../logic/finale'
import type { OpenPanel } from '../panels'
import type { CornerProps } from '../table/Corner'
import { publicPlayer } from '../table/public'
import { useLayout } from '../useLayout'
import { Afterwards } from './Afterwards'
import { CarryOn } from './CarryOn'
import { EndPaper } from './EndPaper'
import { EndTable } from './EndTable'
import { FinalStandings } from './FinalStandings'
import { HowYouChose } from './HowYouChose'
import { LastDayNews } from './LastDayNews'
import { onSteps, Podium } from './Podium'
import styles from './Results.module.css'
import { WonDream } from './WonDream'

interface Props extends Pick<CornerProps, 'onSheet'> { state: GameState; myId: string; open: OpenPanel; /** What lies open over it all. */ opened?: ReactNode }

/** The id of its heading. */
export const TITLE = 'win-title'

/** The podium with everybody's own place card on it, and beside it one paper with all there is to read and the ways on. */
export function Results({ state, myId, open, onSheet, opened }: Props) {
  const ref = useRef<HTMLHeadingElement>(null)
  const send = useGame((s) => s.send)
  const roomy = useLayout() === 'laptop'
  const { winner, result } = state
  const dream = state.dreams.find((d) => d.id === winner?.dreamId)
  const bought = dream && winner?.bought !== false ? dream : undefined
  const gone = !state.players.some((p) => p.id === state.winnerId)
  const host = state.players.find((p) => p.id === state.hostId)
  const waiting = stillWatching(state).length > 0
  const mayAgain = state.hostId === myId || !host?.connected

  useEffect(() => ref.current?.focus({ preventScroll: true }), [])
  useEffect(() => view(dream?.id ?? null), [dream?.id])
  useEffect(() => () => view(null), [])

  const why = whyWon(state, myId)
  const fame = fameStory(state, myId)
  const up = onSteps(state).map(({ placing }) => placing.playerId)
  const totals = new Map((result?.scores ?? state.scores ?? []).map(({ playerId, total }) => [playerId, total]))
  const asked = waiting || Boolean(result?.carryOn) // what the table is asked stands above the other ways on
  const again = mayAgain && <Button primary={!asked} cue="ui-confirm" aria-disabled={waiting || undefined} onClick={() => send({ type: 'rematch' })}>Play again together</Button>
  const carryOn = <CarryOn state={state} myId={myId} first={!mayAgain} />
  const starts = !mayAgain && <p className={`${text.quiet} ${styles.host}`}>{host.name} can start another game.</p>
  return (
    <EndTable
      seated={state.players.map((player) => ({ player: publicPlayer(player), me: player.id === myId, points: totals.get(player.id) ?? 0, onSteps: up.includes(player.id) }))}
      open={open}
      onSheet={onSheet}
      beside={<>{bought && <WonDream dream={bought} whose={state.winnerId === myId ? 'Yours' : `${winner?.name}'s dream`} />}<Podium state={state} myId={myId} /></>}
      opened={opened}
    >
      <EndPaper
        titled={TITLE}
        whole
        foot={
          <>
            {asked ? <>{carryOn}{again}</> : <>{again}{carryOn}</>}
            {asked && starts}
            <Button cue="ui-cancel" onClick={() => send({ type: 'leave' })}>Leave</Button>
            {!asked && starts}
          </>
        }
      >
        <div>
          <h1 id={TITLE} ref={ref} tabIndex={-1}>
            {headline(state, myId)}{winner?.points ? ` with ${winner.points} points${(result?.winnerIds.length ?? 1) > 1 ? ' each' : ''}` : ''}
          </h1>
          {why && <p className={styles.why}>{why}</p>}
          {gone && <p className={text.note}>The winner has left the table.</p>}
        </div>
        <div>
          <FinalStandings state={state} myId={myId} mineOpen={roomy} />
          <HowYouChose state={state} myId={myId}><Afterwards /></HowYouChose>
        </div>
        <LastDayNews state={state} myId={myId} />
        {fame && <p className={state.legacy ? text.note : text.quiet}>{fame}</p>}
        {bought && <p className={text.quiet}>{bought.name}, {bought.location}. {bought.blurb}</p>}
      </EndPaper>
    </EndTable>
  )
}
