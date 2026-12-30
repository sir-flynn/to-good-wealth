import { useLayoutEffect, type RefObject } from 'react'

const EDGE = 8

/** How far to move something so that neither edge of it is cut off. The left edge wins, since that is where reading begins. */
export const shiftInside = (box: { left: number; right: number }, room: { left: number; right: number }) =>
  Math.max(Math.min(0, room.right - EDGE - box.right), room.left + EDGE - box.left)

/** The sheet or panel that would cut something off, which is whatever scrolls around it. A column within one is often narrower than a bubble. */
export function roomAround(element: HTMLElement): { left: number; right: number } {
  for (let box = element.parentElement; box; box = box.parentElement) {
    if (!/auto|scroll/.test(getComputedStyle(box).overflowY)) continue
    const left = box.getBoundingClientRect().left + box.clientLeft
    return { left, right: left + box.clientWidth }
  }
  return { left: 0, right: document.documentElement.clientWidth }
}

/** Moves a bubble wider than the column it hangs in back inside the sheet or panel around it. */
export function useKeepInside(bubble: RefObject<HTMLElement | null>, open: boolean) {
  useLayoutEffect(() => {
    const element = bubble.current
    if (!open || !element) return
    const room = roomAround(element)
    const box = element.getBoundingClientRect()
    const over = box.right > room.right - EDGE || box.left < room.left + EDGE
    element.style.translate = over ? `${shiftInside(box, room)}px` : ''
  }, [bubble, open])
}
