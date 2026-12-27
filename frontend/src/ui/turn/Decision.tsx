import { useState, type ReactNode } from 'react'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import styles from './Decision.module.css'

interface Props { title: string; detail: string; /** Names the sheet that opens. */ sheet: string; children: ReactNode }

/** One thing to settle before rolling, as a line that opens the rest of it. Settling it takes the line away, and the sheet with it. */
export function Decision({ title, detail, sheet, children }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <li>
      <Button className={styles.decision} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className={styles.title}>{title}</span>
        <span className={styles.detail}>{detail}</span>
      </Button>
      {open && <Dialog title={sheet} onClose={() => setOpen(false)}><div className={styles.sheet}>{children}</div></Dialog>}
    </li>
  )
}
