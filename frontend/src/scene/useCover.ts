import { type RefObject, useLayoutEffect } from 'react'
import { useBoard } from './store'

const STEP_PX = 40 // coarse, so that a line of text more or less does not move the camera

/** Tells the camera how much of the window this element hides: up from the bottom, or in from the right. */
export function useCover(ref: RefObject<HTMLElement | null>, from: 'bottom' | 'right' = 'bottom') {
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => useBoard.setState({ covered: Math.ceil((from === 'bottom' ? element.offsetHeight : element.offsetWidth) / STEP_PX) * STEP_PX })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      observer.disconnect()
      useBoard.setState({ covered: null })
    }
  }, [ref, from])
}
