import type { Destination } from '../../world'
import styles from './WorldPanels.module.css'

const AWAY = { target: '_blank', rel: 'noreferrer' }

interface Props { credits: Destination['credits']; /** How true the place is, where that is not said beside it already. */ told?: string }

/** Whose maps and surveys a place is made from, each with a way to it and to its terms. */
export function Credits({ told, credits }: Props) {
  return (
    <details className={styles.credits}>
      <summary>{told ? `${told.split('. ')[0]}. Credits` : 'Whose maps these are'}</summary>
      {told && <p>{told}</p>}
      {credits.map(({ title, wording, address, licence, terms }) => (
        <p key={title}><a href={address} {...AWAY}>{wording}</a> (<a href={terms} {...AWAY}>{licence}</a>)</p>
      ))}
    </details>
  )
}
