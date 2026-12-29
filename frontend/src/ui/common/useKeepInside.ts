import { useLayoutEffect, type RefObject } from 'react'

const EDGE = 8

/** How far to move something so that neither edge of it is cut off. The left edge wins, since that is where reading begins. */
export const shiftInside = (box: { left: number; right: number }, room: { left: number; right: number }) =>
  Math.max(Math.min(0, room.right - EDGE - box.right), room.left + EDGE - box.left)

/** Moves a bubble wider than the column it hangs in back inside the sheet or panel around it. */
export function useKeepInside(bubble: RefObject<HTMLElement | null>, open: boolean) {
  useLayoutEffect(() => {
    const element = bubble.current
    if (!open || !element) return
    const room = (element.closest('dialog, section') ?? document.documentElement).getBoundingClientRect()
    const box = element.getBoundingClientRect()
    const over = box.right > room.right - EDGE || box.left < room.left + EDGE
    element.style.translate = over ? `${shiftInside(box, room)}px` : ''
  }, [bubble, open])
}
