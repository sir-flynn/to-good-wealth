import { type ReactNode, useId, useLayoutEffect, useRef } from 'react'
import { audio } from '../../audio'
import { useGame } from '../../net/store'
import { LOST } from '../common/Notices'
import { type Tab, Tabs } from '../common/Tabs'
import { TurnBar } from '../turn/TurnBar'
import styles from './Opened.module.css'
import { fromFoot, fromTop, usePlaces } from './usePlaces'

interface Props {
  title: string
  onClose: () => void
  /** "Close the book", on the button that does. */
  closes?: string
  /** Its parts, one in view at a time. Where the tabs stand goes by the size of the window. */
  tabs?: { label: string; list: Tab[]; start?: string }
  children?: ReactNode
}

/** A thing opened over the board. All else is out of reach until it is closed, which Escape and a press beside it do too. The browser traps the focus and hands it back. */
export function Opened({ title, onClose, closes = 'Close', tabs, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const lost = useGame(({ status }) => status === 'reconnecting') // said on the table too, which this covers
  const { places, height } = usePlaces()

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
      className={styles.opened}
      data-form={places.form}
      data-tabs={places.tabs}
      data-on="paper"
      style={places.form === 'laptop' ? fromTop(places.sheet) : fromFoot(places.sheet, height)}
      aria-labelledby={id}
      onCancel={(event) => {
        if (event.target !== ref.current) return // from something opened within this, which closes alone
        event.preventDefault()
        close()
      }}
      onClick={(event) => { if (event.target === ref.current) close() }}
    >
      <div className={styles.sheet}>
        <h1 id={id} tabIndex={-1} autoFocus className={styles.title}>{title}</h1>
        {lost && <p role="alert" className={styles.lost}>{LOST}</p>}
        <div className={styles.body}>{children}{tabs && <Tabs label={tabs.label} tabs={tabs.list} start={tabs.start} />}</div>
        <TurnBar onClose={close} />
        <button type="button" className={`button ${styles.close}`} onClick={close}>{closes}</button>
      </div>
    </dialog>
  )
}
