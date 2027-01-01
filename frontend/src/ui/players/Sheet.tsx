import { type ReactNode, useMemo, useSyncExternalStore } from 'react'
import { Opened } from '../table/Opened'
import { useOnTable } from '../table/onTable'
import { type Box, placesFor } from '../table/places'
import { type Laid, PlacesContext, usePlaces } from '../table/usePlaces'
import styles from './Sheet.module.css'

export type SheetLook = 'flag' | 'plate' | 'post' | 'place' | 'everybody'

interface Props {
  title: string
  look: SheetLook
  onClose: () => void
  /** Where it lies, if not where every opened thing does. */
  at?: (laid: Laid) => Box | undefined
  children: ReactNode
}

const onResize = (tell: () => void) => { addEventListener('resize', tell); return () => removeEventListener('resize', tell) }

/** Where everything stands on the table this lies on. The old frame has no table, so there it goes by the window. */
export function useLaid(): Laid {
  const laid = usePlaces()
  const onTable = useOnTable()
  const size = useSyncExternalStore(onResize, () => `${innerWidth} ${innerHeight}`, () => `${laid.width} ${laid.height}`)
  return useMemo(() => {
    if (onTable) return laid
    const [width, height] = size.split(' ').map(Number)
    return { width, height, places: placesFor(width, height) }
  }, [onTable, laid, size])
}

/** An opened thing with the covers, tabs and way to close it of the drawings, for the people, the race, the plate and the post. */
export function Sheet({ title, look, onClose, at, children }: Props) {
  const laid = useLaid()
  const place = at?.(laid)
  const moved = place ? { ...laid, places: { ...laid.places, sheet: place } } : laid
  return (
    <PlacesContext value={moved}>
      <Opened title={title} onClose={onClose}>
        <div className={`${styles.sheet} ${styles[look]}`} data-on={look === 'place' || look === 'everybody' ? 'dusk' : undefined}>{children}</div>
      </Opened>
    </PlacesContext>
  )
}

/** Two pages side by side where there is room for them, and else one under the other. */
export const Pages = ({ children }: { children: ReactNode }) => <div className={styles.pages}>{children}</div>
export const Page = ({ children }: { children: ReactNode }) => <div className={styles.page}><div className={styles.inner}>{children}</div></div>

/** A part of a page, under a ruled heading. */
export function Part({ title, titled, id, children }: { title: string; /** It says what the title of the sheet does, which a wide window leaves out. */ titled?: boolean; id?: string; children: ReactNode }) {
  return (
    <section id={id} tabIndex={id ? -1 : undefined} className={`${styles.part} ${titled ? styles.titled : ''}`}>
      <h2 className={styles.heading}>{title}</h2>
      {children}
    </section>
  )
}
