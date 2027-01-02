import type { GameState, Pause } from '../../net/protocol'
import { useGame } from '../../net/store'
import { pausedWords } from '../logic/pause'
import { Answers } from '../table/Answers'
import { Figures } from '../table/Figures'
import { PaperCard } from '../table/PaperCard'
import { usePlaces } from '../table/usePlaces'
import { useCountdown } from '../turn/useCountdown'
import styles from './Paused.module.css'

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${`${seconds % 60}`.padStart(2, '0')}`

/** In place of the move, which is still there afterwards, with a cloth over the things. */
export function Paused({ state, pause, myId }: { state: GameState; pause: Pause; myId: string }) {
  const send = useGame((game) => game.send)
  const seconds = useCountdown(pause.until, Infinity)
  const { places: { at }, height } = usePlaces()
  const top = Math.min(...(['dream', 'book', 'keys', 'passport', 'shares', 'plate'] as const).flatMap((thing) => at[thing]?.[1] ?? []), height)
  return (
    <>
      <div className={styles.cloth} style={{ height: `calc(${height - top}px + var(--safe-bottom))` }} />
      <PaperCard
        form="report"
        title="The game is paused"
        words={<p>{pausedWords(state, pause, myId, seconds)}</p>}
        figures={seconds !== null && <div aria-hidden="true"><Figures first={{ value: clock(seconds), what: 'until it carries on' }} /></div>}
        answers={<Answers only busy={false} answers={[{ label: 'Resume the game', cue: 'ui-confirm', onPress: () => send({ type: 'resume' }) }]} />}
      />
    </>
  )
}
