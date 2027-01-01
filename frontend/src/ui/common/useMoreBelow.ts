import { type RefObject, useEffect, useState } from 'react'
import { useParts } from './useParts'

const isMore = (box: HTMLElement) => box.scrollHeight - box.scrollTop - box.clientHeight > 1

/** Whether something that scrolls has more below what is in view. */
export function useMoreBelow(ref: RefObject<HTMLElement | null>): boolean {
  const [more, setMore] = useState(false)
  useParts(ref, (box) => [box, ...box.children], (box) => setMore(isMore(box)))
  useEffect(() => { // a scroll does not bubble, but it can be heard on its way down, whichever page of a paper it is on
    const look = ({ target }: Event) => { if (target === ref.current && ref.current) setMore(isMore(ref.current)) }
    document.addEventListener('scroll', look, { capture: true, passive: true })
    return () => document.removeEventListener('scroll', look, { capture: true })
  }, [ref])
  return more
}
