import type { CSSProperties, ReactNode } from 'react'
import { audio } from '../../audio'
import { Icon } from '../common/Icon'
import type { IconName } from '../common/icons'
import { onTop, type Slip as News } from '../logic/slips'
import type { ThingName } from '../logic/things'
import { type Lying, lyingIn } from './places'
import { Mark, Slip } from './Slip'
import styles from './Thing.module.css'
import { usePlace, usePlaces } from './usePlaces'

interface Props {
  thing: ThingName
  /** What it is and its figure, as it is read out: "Bank book, £640,000". */
  name: string
  slips?: News[]
  /** Somebody would buy what hangs there, so it is lifted. */
  wanted?: boolean
  /** Left out where it is only to be seen, as in the introduction. */
  onOpen?: () => void
  /** Its face, from ui/table/faces, by how it lies. */
  children: (lies: Lying) => ReactNode
}

/** For where not even a name fits. */
const PICTURES: Record<ThingName, IconName> = { dream: 'kind:dream', book: 'kind:payday', keys: 'kind:property', passport: 'passport', shares: 'kind:shares', plate: 'kind:publicity' }

const LOWER: ReadonlySet<ThingName> = new Set(['keys', 'passport', 'shares', 'plate'])

/** One of a player's things: a button with its figure, and what is new behind it. Slid down it still opens. */
export function Thing({ thing, name, slips = [], wanted, onOpen, children }: Props) {
  const style = usePlace(thing, 'foot')
  const { places } = usePlaces()
  const { form } = places
  const lies = lyingIn(places, thing)
  const news = onTop(slips)
  if (!style) return null
  const noRoom = lies === 'low' || lies === 'bare' || lies === 'line' || (form === 'side' && LOWER.has(thing))
  const box = places.at[thing]!
  const words = [name, ...slips.map(({ words, mark }) => `${mark ? 'New: ' : ''}${words}`)].join('. ')
  const inside = (
    <>
      {news && !noRoom && <Slip {...news} />}
      <span data-face className={styles.face}>{lies === 'bare' ? <span className={styles.bare}><Icon name={PICTURES[thing]} size={28} /></span> : children(lies)}</span>
      {news?.slip.mark && noRoom && <Mark />}
    </>
  )
  return (
    <li className={styles.place} style={{ ...style, '--high': `${box[3] - box[1]}px` } as CSSProperties} data-thing={thing} data-lies={lies} data-wanted={wanted || undefined}>
      {onOpen ? (
        <button
          type="button"
          className={styles.thing}
          data-on="dusk"
          aria-haspopup="dialog"
          aria-label={words}
          onClick={() => {
            audio.play('ui-click')
            onOpen()
          }}
        >
          {inside}
        </button>
      ) : <div className={`${styles.thing} ${styles.seen}`} data-on="dusk" role="img" aria-label={words}>{inside}</div>}
    </li>
  )
}
