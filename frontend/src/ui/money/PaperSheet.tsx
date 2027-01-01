import { type ReactNode, useId } from 'react'
import { LOST } from '../common/Notices'
import { type Box, placesFor } from '../table/places'
import { fromFoot } from '../table/usePlaces'
import { TurnBar } from '../turn/TurnBar'
import styles from './PaperSheet.module.css'
import { useBookPlaces } from './useBookPlaces'
import { usePaper } from './usePaper'

interface Props { title: string; onClose: () => void; children: ReactNode }

/** One thing taken out of the book to look at: a card that lies over it, where a card is dealt. */
export function PaperSheet({ title, onClose, children }: Props) {
  const id = useId()
  const { width, height } = useBookPlaces()
  const { dialog, close, lost } = usePaper(onClose)
  const { form, at, sheet } = placesFor(width, height, { dealt: true })
  const place: Box | undefined = at.card && (form === 'upright' ? [at.card[0], sheet[1] + 12, at.card[2], at.card[3]] : at.card) // nothing lies above it on a phone but the book
  return (
    <dialog {...dialog} className={styles.sheet} data-form={form} data-on="paper" style={place && fromFoot(place, height)} aria-labelledby={id}>
      {lost && <p role="alert" className={styles.lost}>{LOST}</p>}
      <h1 id={id} tabIndex={-1} autoFocus className={styles.title}>{title}</h1>
      <div className={styles.body}>{children}</div>
      <TurnBar onClose={close} />
      <button type="button" className={`button ${styles.close}`} onClick={close}>Close</button>
    </dialog>
  )
}
