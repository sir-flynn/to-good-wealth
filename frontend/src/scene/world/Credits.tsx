import type { Destination } from '../../world'
import { Credits as Sources } from '../../world/credits/Credits'
import styles from './WorldPanels.module.css'

/** Whose maps and surveys a place in the list is made from, folded away under what is said of it. */
export function Credits({ name, credits, extracts }: Pick<Destination, 'name' | 'credits' | 'extracts'>) {
  return (
    <details className={styles.credits}>
      <summary aria-label={`Credits for ${name}`}>Credits</summary>
      <Sources credits={credits} extracts={extracts} />
    </details>
  )
}
