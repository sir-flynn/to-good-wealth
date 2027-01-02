import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { beforeQuarters, bySeat } from '../logic/finale'
import { capital } from '../logic/relying'
import { listOf } from '../logic/words'
import { partsOf } from './counting'
import styles from './Count.module.css'
import { SHADES } from './shades'
import { Tag } from './Tag'

interface Props { state: GameState; /** The part that is being counted. */ step: number; still: boolean }

/** Everybody's points added up together, one part at a time and in the order of the seats, so that nobody knows until the end. Neither the quarters nor what anybody has kept quiet are in it yet. */
export function Count({ state, step, still }: Props) {
  const scores = state.result ? beforeQuarters(state.result) : []
  const parts = partsOf(scores)
  const most = Math.max(1, ...scores.map((score) => parts.reduce((sum, { of }) => sum + Math.max(0, of(score)), 0)))
  return (
    <>
      <h1>The count</h1>
      <p className={text.note}>{still ? capital(listOf(parts.map(({ name }) => name.toLowerCase()))) : parts[step]?.name ?? 'Nobody has any points'}</p>
      <ul className={styles.rows}>
        {bySeat(scores, state.players).map((score) => (
          <li key={score.playerId}>
            <Tag colour={state.players.find(({ id }) => id === score.playerId)?.colour} />
            <span className={styles.who}>{score.name}</span>
            <span className={`${text.figure} ${styles.total}`}>{parts.slice(0, step + 1).reduce((sum, { of }) => sum + of(score), 0)}</span>
            <span className={styles.bar} aria-hidden="true">
              {parts.map(({ id, of }, i) => of(score) > 0 && <i key={id} className={i > step ? styles.yet : ''} style={{ width: `${(of(score) / most) * 100}%`, background: i === step && !still ? 'var(--lamplight)' : SHADES[id] }} />)}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
