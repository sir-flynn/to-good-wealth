import { type ComponentProps, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Opened } from '../table/Opened'
import { type Box, placesFor } from '../table/places'
import { PlacesContext } from '../table/usePlaces'
import styles from './Sheet.module.css'

const SIDE = 460
const TOP = 72
const FOOT = 32

/** Where a sheet lies that leaves the rest of the window in view: at the right, and on an upright phone at the foot. */
function beside(whole: Box, width: number, height: number, form: 'laptop' | 'upright' | 'side'): Box {
  if (form === 'laptop') return [width - FOOT - SIDE, TOP, width - FOOT, height - FOOT]
  return form === 'side' ? [Math.max(0, width - 580), 0, width, height] : [whole[0], Math.round(height * 0.32), whole[2], height]
}

type Room = { left: number; right: number; width: number; height: number }
const FIRST: Room = { left: 0, right: 0, width: 1366, height: 768 }
const now = (): Room => (typeof innerWidth === 'number' ? { left: 0, right: 0, width: innerWidth, height: innerHeight } : FIRST)

/** Something opened by itself, whether or not there is a table to lie on. With `aside` the picture stays in view beside it. */
export function Sheet({ aside, ...props }: ComponentProps<typeof Opened> & { aside?: boolean }) {
  const inner = useRef<HTMLDivElement>(null)
  const [{ left, right, width, height }, setRoom] = useState(now)
  useLayoutEffect(() => {
    const measure = () => {
      const edges = inner.current?.getBoundingClientRect()
      setRoom({ left: edges?.left ?? 0, right: edges ? innerWidth - edges.right : 0, width: innerWidth, height: innerHeight })
    }
    measure()
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  }, [])
  const laid = useMemo(() => {
    const places = placesFor(width, height)
    const [x, top, end, foot] = aside ? beside(places.sheet, width, height, places.form) : places.sheet
    const sheet: Box = [Math.max(x, left), top, Math.min(end, width - right), foot]
    return { width, height, places: { ...places, sheet } }
  }, [aside, left, right, width, height])
  return (
    <>
      <div ref={inner} className={styles.inner} />
      <div className={styles.holder}><PlacesContext value={laid}><Opened {...props} /></PlacesContext></div>
    </>
  )
}
