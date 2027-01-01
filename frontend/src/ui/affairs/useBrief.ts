import { type RefObject, useLayoutEffect, useState } from 'react'
import { usePlaces } from '../table/usePlaces'

/** 0 with everything; 1 without the emblem and in smaller type; 2 with the facts among the words, for the lowest windows with the most answers. */
export type Brief = 0 | 1 | 2

const LEAST = 48 // of words in view, so that there is something to scroll
const UPRIGHT = 124 // what never gives way above and below a card there: the crew, one line of things and the edges
const TIDY = 210 // the same with both things whole enough to read, and the least of the board
const THUMB = 14 // of the room a question mark keeps for one, past its line

const highOf = (part: Element | null | undefined) => (part ? Math.max((part as HTMLElement).offsetHeight, part.scrollHeight) : 0)

/**
 * How much of a card has to give way for its answers and figures to stay in view. Said once it stays said, for as long as the card tells the same in
 * the same window, since with less on it there would be room for more again.
 */
export function useBrief(inside: RefObject<HTMLElement | null>, told: string): Brief {
  const { places: { form }, width, height } = usePlaces()
  const now = `${told} ${width}x${height}`
  const [found, setFound] = useState<{ now: string; brief: Brief }>({ now, brief: 0 })
  const brief = found.now === now ? found.brief : 0
  useLayoutEffect(() => { // after every change, since the height of the table is settled by what this takes
    const words = inside.current?.parentElement
    const paper = words?.closest<HTMLElement>('[data-paper]')
    if (brief === 2 || !words || !paper) return
    const { paddingTop, paddingBottom } = getComputedStyle(paper)
    const edges = parseFloat(paddingTop) + parseFloat(paddingBottom)
    const parts = [...paper.querySelectorAll('[data-part]')]
    const need = Math.ceil(parts.reduce((sum, part) => sum + highOf(part), edges))
    const figures = words.parentElement?.nextElementSibling?.querySelector('[data-part]:not(:last-child)')
    const cut = form === 'side' && Boolean(figures && figures.scrollHeight > figures.clientHeight + THUMB) // where they stand beside the words
    const fits = brief === 0
      ? form === 'upright' ? need <= height - TIDY : !cut && words.scrollHeight <= words.clientHeight + 1
      : form === 'upright' ? need - highOf(words) + Math.min(LEAST, highOf(words)) <= height - UPRIGHT : !cut && (words.clientHeight >= LEAST || words.scrollHeight <= words.clientHeight + 1)
    if (!fits) setFound({ now, brief: brief === 0 ? 1 : 2 })
  })
  return brief
}
