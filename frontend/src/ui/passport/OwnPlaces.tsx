import { type ReactNode, useMemo, useRef } from 'react'
import { useOnTable } from '../table/onTable'
import { placesFor } from '../table/places'
import { PlacesContext, useRoom } from '../table/usePlaces'
import styles from './Cover.module.css'

/** While the old frame is there, a sheet that is opened from it has no table to ask for its place, and goes by the window. */
export function OwnPlaces({ children }: { children: ReactNode }) {
  return useOnTable() ? children : <ByWindow>{children}</ByWindow>
}

function ByWindow({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const { width, height } = useRoom(ref)
  const laid = useMemo(() => ({ width, height, places: placesFor(width, height) }), [width, height])
  return <PlacesContext value={laid}><div ref={ref} className={styles.window} />{children}</PlacesContext>
}
