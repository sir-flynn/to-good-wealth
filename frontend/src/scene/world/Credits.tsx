import type { Destination } from '../../world'
import { Credits as Sources } from '../../world/credits/Credits'
import styles from './WorldPanels.module.css'

/** Whose maps and surveys a place is made from, folded away under how true it is. */
export function Credits({ told, credits, extracts }: Pick<Destination, 'told' | 'credits' | 'extracts'>) {
  return (
    <details className={styles.credits}>
      <summary>{told.split('. ')[0]}. Credits</summary>
      <p>{told}</p>
      <Sources credits={credits} extracts={extracts} />
    </details>
  )
}
