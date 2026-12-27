import { useCallback, useRef, useState } from 'react'

const SETTLE_MS = 450

// What has opened may be out of sight, and comes before the button that opened it.
const goTo = (opened: HTMLElement | null) => {
  opened?.scrollIntoView({ block: 'start' })
  opened?.focus({ preventScroll: true })
}

/** Choices that open from a button in a card, one set at a time. `goTo` is the ref for whatever holds them, which must take focus. A double tap on that button cannot also press one of them. */
export function useUnfold<Name extends string>() {
  const [open, setOpen] = useState<Name | null>(null)
  const openedAt = useRef(0)
  const toggle = (name: Name) => {
    openedAt.current = performance.now()
    setOpen(open === name ? null : name)
  }
  const whenSettled = useCallback((press: () => void) => {
    if (performance.now() - openedAt.current > SETTLE_MS) press()
  }, [])
  return { open, toggle, whenSettled, goTo }
}
