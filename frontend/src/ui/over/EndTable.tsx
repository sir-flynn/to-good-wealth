import { type ReactNode, useMemo, useRef } from 'react'
import type { OpenPanel } from '../panels'
import { Brand } from '../table/Brand'
import { Corner, type CornerProps } from '../table/Corner'
import { placesFor } from '../table/places'
import { PlacesContext, useRoom } from '../table/usePlaces'
import styles from './EndTable.module.css'
import { EndSeats, type Seated } from './EndSeats'

interface Props extends Pick<CornerProps, 'onSheet'> {
  seated: Seated[]
  /** The way to everything that happened and to the others. Without it the place cards are only to be seen. */
  open?: OpenPanel
  /** What stands on the table beside the paper, or above it on a phone held upright. */
  beside?: ReactNode
  /** The one paper. */
  children: ReactNode
  opened?: ReactNode
}

/** The table once everything has been cleared from it: the place cards, the steps and one paper at a time. */
export function EndTable({ seated, open, onSheet, beside, children, opened }: Props) {
  const inner = useRef<HTMLDivElement>(null)
  const { width, height } = useRoom(inner)
  const count = seated.length
  const places = useMemo(() => placesFor(width, height, { ring: 'outer', seats: count, playing: -1 }), [width, height, count])
  const laid = useMemo(() => ({ width, height, places }), [width, height, places])
  const { form } = places
  return (
    <PlacesContext value={laid}>
      <div className={styles.room} data-form={form} data-on="dusk">
        {form !== 'upright' && <div className={styles.surface} style={{ top: `calc(${places.edge}px + var(--safe-top))` }} />}
        <div ref={inner} className={styles.inner}>
          <div className={styles.lay}>
            {(beside || form !== 'upright') && <div className={styles.beside}>{beside}</div>}
            {children}
          </div>
          <EndSeats seated={seated} open={open} />
          <Brand />
          <Corner open={open} onSheet={onSheet} />
        </div>
        {opened}
      </div>
    </PlacesContext>
  )
}
