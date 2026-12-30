import { useEffect, useRef, type FocusEvent, type RefObject } from 'react'

/** Whether the control last used has been taken away, and left the keyboard nowhere. */
export const lostPlace = (last: { isConnected: boolean } | null, active: unknown, body: unknown) => active === body && last !== null && !last.isConnected

/** Keeps a keyboard user in a panel when the control they were on goes from it, whoever's move it is. Returns what listens for where they are. */
export function useKeepPlace(panel: RefObject<HTMLElement | null>) {
  const last = useRef<HTMLElement | null>(null)
  useEffect(() => { // after every change, since any of them may take a control away
    if (lostPlace(last.current, document.activeElement, document.body)) panel.current?.focus({ preventScroll: true })
  })
  return (event: FocusEvent<HTMLElement>) => { last.current = event.target }
}
