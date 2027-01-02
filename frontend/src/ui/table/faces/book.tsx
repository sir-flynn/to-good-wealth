import { money } from '../../../net/money'
import { usePlaces } from '../usePlaces'
import styles from './Faces.module.css'
import type { Face } from './props'
import { Sum } from './Sum'

export const bookFace: Face = {
  nameOf: (_, me) => `Bank book, ${money(me.cash)}`,
  Shown: ({ me, lies }) => {
    const { form, at } = usePlaces().places
    /** Its edges, and its name where they share a line, which on a phone on its side they do not beside the other four. */
    const aside = form === 'side' ? (at.card ? 106 : 32) : lies === 'line' ? 66 : form === 'laptop' ? 34 : 22
    return (
      <span className={`${styles.book} ${lies === 'line' ? styles.line : lies === 'short' ? styles.short : ''}`}>
        <b className={styles.label}>{lies === 'line' ? 'Cash' : 'Bank book'}</b>
        {lies !== 'low' && <Sum amount={me.cash} on="book" beside={aside} />}
      </span>
    )
  },
}
