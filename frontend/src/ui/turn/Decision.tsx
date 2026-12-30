import { useState, type ReactNode } from 'react'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import styles from './Decision.module.css'

interface Props { title: string; detail: string; /** Beside the title. */ mark?: ReactNode; /** Names the sheet that opens. */ sheet: string; /** The rest of it. Closing the sheet leaves things as they are. */ children: ReactNode | ((close: () => void) => ReactNode) }

/** One thing to settle before rolling, as a line that opens the rest of it. Settling it takes the line away, and the sheet with it. */
export function Decision({ title, detail, mark, sheet, children }: Props) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <li>
      <Button className={styles.decision} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className={styles.title}>{mark}{title}</span>
        <span className={styles.detail}>{detail}</span>
      </Button>
      {open && <Dialog title={sheet} onClose={close}><div className={styles.sheet}>{typeof children === 'function' ? children(close) : children}</div></Dialog>}
    </li>
  )
}
