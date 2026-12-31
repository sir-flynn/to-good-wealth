import type { CSSProperties } from 'react'
import type { GameState } from '../../net/protocol'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { finishersOf, STEPS, type Finisher } from '../logic/finale'
import { ordinal } from '../logic/moments'
import { plural } from '../logic/words'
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

/** The highest in the middle, with the second and third either side. */
const inOrder = ([first, second, ...rest]: Finisher[]) => (second && rest.length > 0 ? [second, first, ...rest] : [first, second]).filter((each): each is Finisher => Boolean(each))

/** First, second and third, on steps of their own colour. Those whose place is not known yet are only an outline. */
export function Podium({ state, myId, known, rising }: Props) {
  const steps = finishersOf(state).filter(({ placing }) => placing.place <= STEPS).slice(0, COLUMNS)
  if (steps.length === 0) return null
  return (
    <ol className={`${styles.podium} ${steps.length === COLUMNS ? styles.crowded : ''} ${known ? '' : styles.settled}`} aria-label="The podium">
      {inOrder(steps).map(({ placing: { place, playerId }, score }) => {
        const shown = !known || known.includes(playerId)
        const { colour = 'var(--mauve)', bot = false } = state.players.find(({ id }) => id === playerId) ?? {} // for somebody who has left since
        return (
          <li
            key={playerId}
            className={`${styles.column} ${styles[ordinal(place)]} ${shown ? '' : styles.waiting} ${rising === playerId ? styles.rising : ''}`}
            style={{ '--own': colour } as CSSProperties}
          >
            {shown && (
              <>
                {place === 1 && <span className={styles.flag}><Icon name="flag" size={30} weight={7} /></span>}
                <span className={styles.name}>{playerId === myId ? 'You' : score.name}{bot && <> <span className={text.whole}>(bot)</span></>}</span>
                <span className={styles.points}><b>{score.total}</b> {plural(score.total, 'point').replace(/^\S+ /, '')}</span>
              </>
            )}
            <span className={styles.step}><span className={styles.numeral} aria-hidden="true">{place}</span><span className={text.hidden}>{shown ? ordinal(place) : `${ordinal(place)}, not known yet`}</span></span>
          </li>
        )
      })}
    </ol>
  )
}
