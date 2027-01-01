import { type RefObject, useEffect, useRef } from 'react'

/** What was pressed may have gone with what was sold, so a keyboard is brought to the words that say what happened. */
export function useSaid(news: unknown): RefObject<HTMLParagraphElement | null> {
  const said = useRef<HTMLParagraphElement>(null)
  useEffect(() => { if (news && document.activeElement === document.body) said.current?.focus() }, [news])
  return said
}
