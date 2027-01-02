import { apart } from '../../net/apart'
import type { CSSProperties } from 'react'
import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { finishersOf, STEPS, type Finisher } from '../logic/finale'
import { ordinal } from '../logic/moments'
import styles from './Podium.module.css'

const COLUMNS = 4 // a tie for the last step may bring one more

interface Props {
  state: GameState
  myId: string
  /** Whose places are known so far. Without it, everybody's are. */
  known?: string[]
  /** Whose step is going up now. */
  rising?: string
}

/** Everybody with a step to stand on, best first. */
export const onSteps = (state: Pick<GameState, 'result'>) => finishersOf(state).filter(({ placing }) => placing.place <= STEPS).slice(0, COLUMNS)

/** The highest in the middle, with the second and third either side. */
const inOrder = ([first, second, ...rest]: Finisher[]) => (second && rest.length > 0 ? [second, first, ...rest] : [first, second]).filter((each): each is Finisher => Boolean(each))

/** First, second and third, each place card on a step of its own. Those whose place is not known yet are only an outline. */
export function Podium({ state, myId, known, rising }: Props) {
  const steps = onSteps(state)
  if (steps.length === 0) return null
  return (
    <ol className={styles.podium} aria-label="The podium">
      {inOrder(steps).map(({ placing: { place, playerId }, score }) => {
        const shown = !known || known.includes(playerId)
        const { colour = 'var(--mauve)', bot = false } = state.players.find(({ id }) => id === playerId) ?? {} // for somebody who has left since
        const name = playerId === myId ? 'You' : score.name
        return (
          <li key={playerId} className={`${styles.column} ${styles[ordinal(place)]} ${shown ? '' : styles.waiting} ${rising === playerId ? styles.rising : ''}`}>
            {shown && (
              <>
                {place === 1 && <svg className={styles.flag} viewBox="0 0 40 62" aria-hidden="true"><path d="M0 0h4v62H0z" fill="currentColor" /><path d="M4 2h34l-9 11 9 11H4z" fill="var(--lamplight)" /></svg>}
                <span className={styles.card} style={{ '--own': colour } as CSSProperties}>
                  <span className={styles.name} aria-hidden="true"><bdi>{name}</bdi>{bot && <> <span className={styles.bot}>(bot)</span></>}</span>
                  <span className={styles.points}><b>{score.total}</b> <span className={styles.unit}>{score.total === 1 ? 'point' : 'points'}</span></span>
                </span>
              </>
            )}
            <span className={styles.step}><span className={styles.numeral} aria-hidden="true">{place}</span><span className={text.hidden}>{shown ? `${ordinal(place)}, ${apart(name)}${bot ? ' (bot)' : ''}` : `${ordinal(place)}, not known yet`}</span></span>
          </li>
        )
      })}
    </ol>
  )
}
