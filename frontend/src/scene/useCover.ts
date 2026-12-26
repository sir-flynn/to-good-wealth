import { type RefObject, useLayoutEffect } from 'react'
import { useBoard } from './store'

const STEP_PX = 40 // coarse, so that a line of text more or less does not move the camera

/** Tells the camera how much of the bottom of the window this element hides. */
export function useCover(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => useBoard.setState({ covered: Math.ceil(element.offsetHeight / STEP_PX) * STEP_PX })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      observer.disconnect()
      useBoard.setState({ covered: null })
    }
  }, [ref])
}
