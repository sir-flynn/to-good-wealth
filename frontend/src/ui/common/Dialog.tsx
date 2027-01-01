import { type ReactNode, useId } from 'react'
import { TurnBar } from '../turn/TurnBar'
import { IconButton } from './IconButton'
import { LOST } from './Notices'
import { useDialog } from './useDialog'
import styles from './Dialog.module.css'

interface Props { title: string; /** With room for columns side by side. */ wide?: boolean; onClose: () => void; children: ReactNode }

/** A side sheet on wide screens and a bottom sheet on a tall phone. The browser traps focus and restores it. */
export function Dialog({ title, wide, onClose, children }: Props) {
  const { dialog, close, lost } = useDialog(onClose)
  const titleId = useId()

  return (
    <dialog
      {...dialog}
      className={`${styles.dialog} ${wide ? styles.wide : ''}`}
      aria-labelledby={titleId}
    >
      <div className={styles.sheet}>
        <header className={styles.header}>
          <h2 id={titleId} tabIndex={-1}>{title}</h2>
          <IconButton icon="close" label="Close" onClick={close} />
        </header>
        {lost && <p role="alert" className={styles.lost}>{LOST}</p>}
        <div className={styles.body}>{children}</div>
        <TurnBar onClose={close} roof />
      </div>
    </dialog>
  )
}
