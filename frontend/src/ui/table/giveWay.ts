import { type RefObject, useState } from 'react'
import { useParts } from '../common/useParts'
import { usePlaces } from './usePlaces'

/** What a card with its emblem beside the title does without. 0 has everything; 1 has no emblem and is in smaller type; 2 has the facts among the words, for the lowest windows with the most answers. */
export type Brief = 0 | 1 | 2

const LEAST = 48 // of words in view, so that there is something to scroll
const UPRIGHT = 124 // what never gives way above and below a card there: the crew, one line of things and the edges
const TIDY = 210 // the same with both things whole enough to read, and the least of the board
const THUMB = 14 // of the room a question mark keeps for one, past its line

/** Every part, and what is in it, since a part that scrolls stays as high as it is when its words grow. */
const followed = (paper: HTMLElement) => [paper, ...paper.querySelectorAll('[data-part], [data-part] > *')]

const highOf = (part: Element | null | undefined) => (part ? Math.max((part as HTMLElement).offsetHeight, part.scrollHeight) : 0)

/**
 * `ref` is the card. How much of a card has to give way for its answers and figures to stay in view. Said once it stays said, for as long as the card tells the same in
 * the same window, since with less on it there would be room for more again.
 */
export function useBrief(ref: RefObject<HTMLElement | null>, told: string, asked: boolean): Brief {
  const { places: { form }, width, height } = usePlaces()
  const now = `${told} ${width}x${height}`
  const [found, setFound] = useState<{ now: string; brief: Brief }>({ now, brief: 0 })
  const brief = found.now === now ? found.brief : 0
  const measures = asked && brief < 2
  useParts(ref, (paper) => (measures ? followed(paper) : []), (paper) => {
    const words = paper.querySelector<HTMLElement>('[data-words]')
    if (!measures || !words) return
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
  }, `${now} ${brief} ${measures}`)
  return brief
}

const LEAST_EMBLEM = 80 // one that is lower goes

/** What the words, figures and answers would leave of a card, with nothing to scroll to. */
function left(paper: HTMLElement): number {
  const first = paper.firstElementChild as HTMLElement
  const column = getComputedStyle(first).display === 'contents' ? paper : first // on its side the emblem shares a column with the words alone
  const { paddingTop, paddingBottom } = getComputedStyle(column)
  const parts = [...column.querySelectorAll<HTMLElement>('[data-part]')].reduce((sum, part) => sum + highOf(part), 0)
  return Math.floor(column.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom) - parts)
}

/** How high an emblem of the whole width may be, which takes what the words leave. `ref` is the card. On an upright phone the table itself has seen to it. */
export function useEmblem(ref: RefObject<HTMLElement | null>, asked: boolean): number {
  const { places: { form, emblem } } = usePlaces()
  const [room, setRoom] = useState(Infinity)
  const measures = asked && form !== 'upright'
  useParts(ref, (paper) => (measures ? followed(paper) : []), (paper) => { if (measures) setRoom(left(paper)) }, `${measures}`) // a phone that is turned has other parts to follow
  return !measures || room >= emblem ? emblem : room < LEAST_EMBLEM ? 0 : room
}
