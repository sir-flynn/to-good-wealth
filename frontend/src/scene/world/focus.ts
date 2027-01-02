import { useEffect, useRef } from 'react'
import { MOVE_PANEL } from '../../ui/turn/movePanel'

/** On a button that goes while they are away, with a name of its own, so that the one that comes back can be told from it. */
export const WAY_IN = 'data-way-in'
/** The game's panels take a moment to come back into view, and cannot be stood on before. */
const TRIES = 60

type Place = Pick<HTMLElement, 'isConnected' | 'getAttribute'>

/** Where the keyboard goes back to: where it was, the same button made anew, or the move, when that has changed meanwhile. */
export function wayBack<Found>(last: Place & Found, find: (selector: string) => Found | null): Found | null {
  if (last.isConnected) return last
  const name = last.getAttribute(WAY_IN)
  return (name && find(`[${WAY_IN}="${name}"]`)) || find(`#${MOVE_PANEL}`)
}

/** Gives the keyboard back its place at the table, which it loses to whatever takes the table out of reach. `gone`: something does. */
export function useFocusBack(gone: boolean) {
  const last = useRef<HTMLElement | null>(null)
  const away = useRef(gone)
  away.current = gone
  useEffect(() => {
    // a sheet gives its place back by itself, and a hand needs none
    const come = ({ target }: FocusEvent) => { if (target instanceof HTMLElement && (target.hasAttribute(WAY_IN) || !target.closest('dialog, aside'))) last.current = target }
    const press = () => { if (!away.current) last.current = null } // a press on the picture of a flight says nothing of the table
    document.addEventListener('focusin', come)
    document.addEventListener('pointerdown', press)
    return () => {
      document.removeEventListener('focusin', come)
      document.removeEventListener('pointerdown', press)
    }
  }, [])
  useEffect(() => {
    if (!gone) return
    return () => {
      let tries = 0
      const give = () => {
        if (!last.current || document.activeElement !== document.body) return
        wayBack<HTMLElement>(last.current, selector => document.querySelector(selector))?.focus({ preventScroll: true })
        if (++tries < TRIES) requestAnimationFrame(give)
      }
      requestAnimationFrame(give)
    }
  }, [gone])
}
