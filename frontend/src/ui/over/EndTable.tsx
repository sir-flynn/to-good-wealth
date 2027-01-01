import { type ReactNode, useMemo, useRef } from 'react'
import { Logo } from '../Logo'
import type { OpenPanel } from '../panels'
import { placesFor } from '../table/places'
import { fromTop, PlacesContext, useRoom } from '../table/usePlaces'
import styles from './EndTable.module.css'
import { EndSeats, type Seated } from './EndSeats'

interface Props {
  seated: Seated[]
  /** The way to everything that happened and to the others. Without it the place cards are only to be seen. */
  open?: OpenPanel
  /** What stands at the top right, by whether there is room for all of it. */
  corner?: (wide: boolean) => ReactNode
  /** What stands on the table beside the paper, or above it on a phone held upright. */
  beside?: ReactNode
  /** The one paper. */
  children: ReactNode
  opened?: ReactNode
}

/** The table once everything has been cleared from it: the place cards, the steps and one paper at a time. */
export function EndTable({ seated, open, corner, beside, children, opened }: Props) {
  const inner = useRef<HTMLDivElement>(null)
  const { width, height } = useRoom(inner)
  const count = seated.length
  const places = useMemo(() => placesFor(width, height, { ring: 'outer', seats: count, playing: -1 }), [width, height, count])
  const laid = useMemo(() => ({ width, height, places }), [width, height, places])
  const { form, at } = places
  const roomy = form === 'laptop'
  const wide = roomy && at.tools![2] - at.tools![0] > 100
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
          {roomy && <Logo variant="mark" className={styles.logo} />}
          <div className={styles.tools} style={fromTop(at.tools!)} data-place="tools">
            {corner?.(wide)}
          </div>
        </div>
        {opened}
      </div>
    </PlacesContext>
  )
}
