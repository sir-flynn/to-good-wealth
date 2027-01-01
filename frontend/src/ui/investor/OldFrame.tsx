import { type ReactNode, useMemo, useRef } from 'react'
import { placesFor } from '../table/places'
import { PlacesContext, useRoom } from '../table/usePlaces'
import styles from './OldFrame.module.css'

/** Tells a folder opened in the old frame how large the window is, which the table does in the new one. It goes with the old frame. */
export function OldFrame({ children }: { children: ReactNode }) {
  const room = useRef<HTMLDivElement>(null)
  const { width, height } = useRoom(room)
  const laid = useMemo(() => ({ width, height, places: placesFor(width, height) }), [width, height])
  return (
    <>
      <div ref={room} className={styles.room} />
      <PlacesContext value={laid}>{children}</PlacesContext>
    </>
  )
}
