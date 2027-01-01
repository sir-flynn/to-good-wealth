import { money } from '../../../net/money'
import { usePlaces } from '../usePlaces'
import styles from './Faces.module.css'
import type { Face } from './props'
import { fitting } from './Sum'

/** What the key and the edges of its tag take, and the most the sum may be. */
const ROOM = { laptop: [90, 20], upright: [62, 17], side: [64, 17] } as const

export const keysFace: Face = {
  nameOf: (_, { holdings, finances: { passive, expenses } }) => `Keys to what you own. ${holdings.length > 0 || passive > 0 ? `Passive income ${money(passive)} of ${money(expenses)} expenses` : 'Nothing that pays yet'}`,
  Shown: ({ me: { holdings, finances: { passive, expenses } }, lies }) => {
    const { at, form } = usePlaces().places
    const [edges, most] = ROOM[form]
    const width = at.keys ? at.keys[2] - at.keys[0] : Infinity
    const pays = holdings.length > 0 || passive > 0
    const both = <span className={styles.words}>{money(passive)} of {money(expenses)}</span>
    return (
      <span className={`${styles.keys} ${lies === 'line' ? styles.line : lies === 'short' ? styles.short : ''}`}>
        <svg viewBox="0 0 60 112" aria-hidden="true"><path d="M30 8a22 22 0 1 0 .1 0M30 17a13 13 0 1 1-.1 0" fillRule="evenodd" fill="var(--brass)" /><path d="M26 50h8v56h-8ZM34 84h12v7H34ZM34 97h9v7h-9Z" fill="var(--brass)" /></svg>
        {(lies === 'low' || pays) && (
          <span className={styles.tag}>
            {lies !== 'line' && <b className={styles.label}>{lies === 'low' ? 'Keys' : 'Passive income'}</b>}
            {lies === 'up' ? <><span className={styles.smaller} style={fitting(money(passive).length, width - edges, form === 'laptop' && width < 190 ? 17 : most)}>{money(passive)}</span><span className={styles.words}>of {money(expenses)}<span className={styles.unit}> expenses</span></span></> : lies !== 'low' && both}
          </span>
        )}
      </span>
    )
  },
}
