import { stampCount, stampWords } from '../../logic/dreamRoute'
import styles from './Faces.module.css'
import type { Face } from './props'

export const passportFace: Face = {
  nameOf: (state, me) => `Passport, ${me.stamps.length === 0 ? 'no stamps yet' : stampWords(state, me)}`,
  Shown: ({ state, me, lies }) => {
    const [count, ...needed] = stampCount(state, me).split(' ')
    return (
      <span className={`${styles.passport} ${lies === 'line' ? styles.line : lies === 'short' ? styles.short : ''}`}>
        <b className={styles.label}>Passport</b>
        {lies === 'up' && <svg viewBox="0 0 42 42" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="21" cy="21" r="19" /><path d="M2 21H40M21 2c-12 10-12 28 0 38M21 2c12 10 12 28 0 38" /></svg>}
        {lies !== 'low' && <span className={styles.words}>{me.stamps.length === 0 ? 'None yet' : <><b>{count}</b> {needed.join(' ')}</>}</span>}
      </span>
    )
  },
}
