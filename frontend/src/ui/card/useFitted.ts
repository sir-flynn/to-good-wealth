import { type RefObject, useLayoutEffect, useState } from 'react'
import { type Laid, usePlaces } from '../table/usePlaces'

const LEAST = 80 // an emblem lower than this goes
const BESIDE = 96
const TALL = 800

/** What the words, figures and answers of a card would leave of it, with nothing to scroll to. */
function left(paper: HTMLElement): number {
  const told = paper.firstElementChild as HTMLElement
  const column = getComputedStyle(told).display === 'contents' ? paper : told // on its side the emblem shares a column with the words alone
  const { paddingTop, paddingBottom } = getComputedStyle(column)
  const parts = [...column.querySelectorAll<HTMLElement>('[data-part]')].reduce((sum, part) => sum + Math.max(part.offsetHeight, part.scrollHeight), 0)
  return column.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom) - parts
}

/** The places of a card whose emblem takes what its words leave, and whether there are more words than can be seen. On an upright phone the table itself sees to the emblem. Only a `large` one takes any room of its own. `words` is what stands in the part that scrolls. */
export function useFitted(words: RefObject<HTMLElement | null>, large: boolean): { laid: Laid; more: boolean } {
  const laid = usePlaces()
  const [room, setRoom] = useState(Infinity)
  const [more, setMore] = useState(false)
  useLayoutEffect(() => { // after every change, since any of them may bring other words
    const part = words.current?.parentElement
    const paper = part?.closest<HTMLElement>('[data-paper]')
    if (!part || !paper) return
    const look = () => setMore(part.scrollHeight - part.scrollTop - part.clientHeight > 2)
    const measure = () => { setRoom(Math.floor(left(paper))); look() }
    measure()
    const sizes = new ResizeObserver(measure)
    for (const each of [paper, ...paper.querySelectorAll('[data-part]'), ...part.children]) sizes.observe(each)
    part.addEventListener('scroll', look, { passive: true })
    return () => {
      sizes.disconnect()
      part.removeEventListener('scroll', look)
    }
  })
  const { places } = laid
  // Beside its title an emblem costs hardly any height, and an upright phone with its whole height has that
  if (!large && places.form === 'upright' && laid.height >= TALL) return { laid: { ...laid, places: { ...places, emblem: BESIDE } }, more }
  if (!large || places.form === 'upright' || room >= places.emblem) return { laid, more }
  return { laid: { ...laid, places: { ...places, emblem: room < LEAST ? 0 : room } }, more }
}
