import type { Destination } from '../../world'
import styles from './WorldPanels.module.css'

const AWAY = { target: '_blank', rel: 'noreferrer' }

/** Whose maps and surveys a place is made from, each with a way to it and to its terms. */
export function Credits({ told, credits }: Pick<Destination, 'told' | 'credits'>) {
  return (
    <details className={styles.credits}>
      <summary>{told.split('. ')[0]}. Credits</summary>
      <p>{told}</p>
      {credits.map(({ title, wording, address, licence, terms }) => (
        <p key={title}><a href={address} {...AWAY}>{wording}</a> (<a href={terms} {...AWAY}>{licence}</a>)</p>
      ))}
    </details>
  )
}
