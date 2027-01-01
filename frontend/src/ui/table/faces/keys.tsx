import { money } from '../../../net/money'
import { usePlaces } from '../usePlaces'
import styles from './Faces.module.css'
import { KEY } from './keyShape'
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
        <svg viewBox="0 0 60 112" aria-hidden="true" dangerouslySetInnerHTML={{ __html: KEY }} />
        {(lies === 'low' || pays) && (
          <span className={styles.tag}>
            {lies !== 'line' && <b className={styles.label}>{lies === 'low' ? 'Keys' : 'Passive income'}</b>}
            {lies === 'up' ? <><span data-figure className={styles.smaller} style={fitting(money(passive).length, width - edges, form === 'laptop' && width < 190 ? 17 : most)}>{money(passive)}</span><span className={styles.words}>of {money(expenses)}<span className={styles.unit}> expenses</span></span></> : lies !== 'low' && both}
          </span>
        )}
      </span>
    )
  },
}
