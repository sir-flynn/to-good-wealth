import { useId, useState } from 'react'
import styles from './Explain.module.css'

/** A small question mark that explains the line it stands on: on hover with a mouse, or on a tap or key press. */
export function Explain({ about, children }: { about: string; children: string }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <span
      className={styles.explain}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') setOpen(true) }}
      onPointerLeave={(event) => { if (event.pointerType === 'mouse') setOpen(false) }}
    >
      <button
        type="button"
        className={styles.button}
        aria-label={`What is ${about}?`}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open) return
          event.preventDefault() // or it would close the whole panel
          event.stopPropagation()
          setOpen(false)
        }}
      >
        ?
      </button>
      {open && <span id={id} role="tooltip" className={styles.bubble}>{children}</span>}
    </span>
  )
}
