import { useId, useRef, useState } from 'react'
import styles from './Explain.module.css'
import { useKeepInside } from './useKeepInside'

/** A small question mark that explains the line it stands on: on hover with a mouse, or on a tap or key press. */
export function Explain({ about, children }: { about: string; children: string }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [asked, setAsked] = useState(false) // and not only open because the mouse lay there
  const bubble = useRef<HTMLSpanElement>(null)
  useKeepInside(bubble, open)
  const close = () => {
    setOpen(false)
    setAsked(false)
  }
  return (
    <span
      className={styles.explain}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') setOpen(true) }}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') close() }}
    >
      <button
        type="button"
        className={styles.button}
        aria-label={`What is ${about}?`}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => { setOpen(true); setAsked(true) }}
        onBlur={close}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open) return
          close()
          if (!asked) return
          event.preventDefault() // or it would close the whole panel
          event.stopPropagation()
        }}
      >
        ?
      </button>
      {open && <span ref={bubble} id={id} role="tooltip" className={styles.bubble}>{children}</span>}
    </span>
  )
}
