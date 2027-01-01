import { type RefObject, useLayoutEffect, useRef } from 'react'

/** What is in something that changes without getting another size itself, as where it scrolls. */
const CHANGES: MutationObserverInit = { childList: true, subtree: true, characterData: true, attributeFilter: ['open', 'hidden'] }

/**
 * Has something measured when it comes, when what is in it changes and when a part of it gets another size. Not after every render, as each message
 * from the server brings one, and to ask for a height has the whole page laid out.
 */
export function useParts<Box extends HTMLElement>(ref: RefObject<Box | null>, partsOf: (box: Box) => Iterable<Element>, measure: (box: Box) => void) {
  const now = useRef({ partsOf, measure })
  const kept = useRef<{ box: Box; changes: MutationObserver; follow: () => void; stop: () => void } | null>(null)
  useLayoutEffect(() => {
    now.current = { partsOf, measure }
    const box = ref.current
    if (kept.current?.box === box) { // what this render has changed is measured before it is painted
      if (kept.current?.changes.takeRecords().length) kept.current.follow()
      return
    }
    kept.current?.stop()
    kept.current = null
    if (!box) return
    const sizes = new ResizeObserver(() => now.current.measure(box))
    const follow = () => {
      sizes.disconnect()
      for (const part of now.current.partsOf(box)) sizes.observe(part)
      now.current.measure(box)
    }
    const changes = new MutationObserver(follow)
    changes.observe(box, CHANGES)
    kept.current = { box, changes, follow, stop: () => { sizes.disconnect(); changes.disconnect() } }
    follow()
  })
  useLayoutEffect(() => () => {
    kept.current?.stop()
    kept.current = null
  }, [])
}
