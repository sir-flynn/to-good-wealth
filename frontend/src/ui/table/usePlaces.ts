import { createContext, type CSSProperties, type RefObject, useContext, useLayoutEffect, useState } from 'react'
import { type Box, type PlaceName, type Places, placesFor } from './places'

export interface Size { width: number; height: number }
export interface Laid extends Size { places: Places }

const SIZE: Size = { width: 1366, height: 768 }
export const PlacesContext = createContext<Laid>({ ...SIZE, places: placesFor(SIZE.width, SIZE.height) })

/** Where everything stands on the table that this lies on. */
export const usePlaces = () => useContext(PlacesContext)

/** The room there is inside the safe edges of the window. */
export function useRoom(ref: RefObject<HTMLElement | null>): Size {
  const [size, setSize] = useState(() => (typeof innerWidth === 'number' ? { width: innerWidth, height: innerHeight } : SIZE))
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => setSize((was) => (was.width === element.clientWidth && was.height === element.clientHeight ? was : { width: element.clientWidth, height: element.clientHeight }))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return size
}

const px = (n: number) => `${Math.round(n * 100) / 100}px`

/** What hangs from the top of the window, or fills its place. */
export const fromTop = ([left, top, right, bottom]: Box): CSSProperties => ({ left: px(left), top: px(top), width: px(right - left), height: px(bottom - top) })

/** What stands at the foot of its place, as high as what is in it and no higher than the place. */
export const fromFoot = ([left, top, right, bottom]: Box, height: number): CSSProperties => ({ left: px(left), bottom: px(height - bottom), width: px(right - left), maxHeight: px(bottom - top) })

/** For what is opened over the whole window: an edge at the end of its room is the window's own, and any other keeps clear of the safe edges too. */
export function overWindow([left, top, right, bottom]: Box, { width, height }: Size): CSSProperties {
  const from = (side: string, gap: number) => (gap <= 0 ? 0 : `calc(${px(gap)} + var(--safe-${side}))`)
  return { left: from('left', left), top: from('top', top), right: from('right', width - right), bottom: from('bottom', height - bottom) }
}

/** The place of something, or nothing where it has none just now. */
export function usePlace(name: PlaceName, from: 'top' | 'foot' = 'top'): CSSProperties | null {
  const { places, height } = usePlaces()
  const box = places.at[name]
  return box ? (from === 'top' ? fromTop(box) : fromFoot(box, height)) : null
}
