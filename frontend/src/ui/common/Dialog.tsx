import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { audio } from '../../audio'
import { useGame } from '../../net/store'
import { TurnBar } from '../turn/TurnBar'
import { IconButton } from './IconButton'
import { LOST } from './Notices'
import styles from './Dialog.module.css'

interface Props { title: string; /** With room for columns side by side. */ wide?: boolean; onClose: () => void; children: ReactNode }

/** A side sheet on wide screens and a bottom sheet on a tall phone. The browser traps focus and restores it. */
export function Dialog({ title, wide, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const lost = useGame(({ status }) => status === 'reconnecting') // said on the board too, which this covers

  // A layout effect closes it while it is still in the page, which is what lets the browser hand focus back.
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    audio.play('ui-panel-open')
    return () => dialog?.close()
  }, [])

  const close = () => {
    audio.play('ui-panel-close')
    onClose()
  }

  return (
    <dialog
      ref={ref}
      className={`${styles.dialog} ${wide ? styles.wide : ''}`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (event.target !== ref.current) return // from a sheet opened within this one, which closes alone
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === ref.current) close()
      }}
    >
      <div className={styles.sheet}>
        <header className={styles.header}>
          <h2 id={titleId}>{title}</h2>
          <IconButton icon="close" label="Close" onClick={close} />
        </header>
        {lost && <p role="alert" className={styles.lost}>{LOST}</p>}
        <div className={styles.body}>{children}</div>
        <TurnBar onClose={close} />
      </div>
    </dialog>
  )
}
