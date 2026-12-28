import { type RefObject, useEffect, useState } from 'react'

/** Whether something that scrolls has more below what is in view. */
export function useMoreBelow(ref: RefObject<HTMLElement | null>): boolean {
  const [more, setMore] = useState(false)
  useEffect(() => { // after every change, since what is inside may be new
    const box = ref.current
    if (!box) return
    const look = () => setMore(box.scrollHeight - box.scrollTop - box.clientHeight > 1)
    look()
    const sizes = new ResizeObserver(look)
    for (const part of [box, ...box.children]) sizes.observe(part)
    box.addEventListener('scroll', look, { passive: true })
    return () => {
      sizes.disconnect()
      box.removeEventListener('scroll', look)
    }
  })
  return more
}
