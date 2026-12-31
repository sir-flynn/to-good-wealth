import type { Score } from '../../net/protocol'
import { sourcesOf } from '../logic/points'
import styles from './PointsLine.module.css'

/** Where somebody's points came from, with a striped mark on what they could still lose. */
export function PointsLine({ score, settled }: { score: Score; /** The game is over, so nothing can be lost any more. */ settled?: boolean }) {
  const sources = sourcesOf(score)
  const hand = settled ? 0 : score.inHand ?? 0
  if (sources.length === 0 && hand === 0) return <p className={styles.sources}>No points yet.</p>
  return (
    <ul className={styles.sources}>
      {sources.map(({ id, name, points, canFall }) => (
        <li key={id}>{canFall && !settled && <i className={styles.stripes} aria-hidden="true" />}{name} <b>{points}</b></li>
      ))}
      {hand > 0 && <li className={styles.hand}>In hand <b>{hand}</b></li>}
    </ul>
  )
}
