import type { Destination } from '../../world'
import { Credits as Sources } from '../../world/credits/Credits'
import styles from './WorldPanels.module.css'

interface Props extends Pick<Destination, 'credits' | 'extracts'> { /** How true the place is, where that is not said beside it already. */ told?: string }

/** Whose maps and surveys a place is made from, each with a way to it and to its terms. */
export function Credits({ told, credits, extracts }: Props) {
  return (
    <details className={styles.credits}>
      <summary>{told ? `${told.split('. ')[0]}. Credits` : 'Whose maps these are'}</summary>
      {told && <p>{told}</p>}
      <Sources credits={credits} extracts={extracts} />
    </details>
  )
}
