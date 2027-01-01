import { type ReactNode, useEffect, useRef } from 'react'
import { useGame } from '../../net/store'
import { BOARD, useMissing } from '../../spare'
import { IconButton } from './IconButton'
import styles from './Notices.module.css'

const [CUT, REST] = ['Connection lost. Reconnecting', ', your place is safe']
export const LOST = `${CUT}${REST}.`
const READ_MS = 8000

/** Trouble with the connection, a refused move, or word that the server is about to stop. */
export function Notices() {
  const { status, error, warning, clearError, clearWarning } = useGame()
  const lost = status !== 'open'
  const missing = useMissing(({ parts, waved }) => !waved && parts.some(({ what }) => what !== BOARD)) // which has words of its own
  return (
    <div className={styles.notices} data-on="paper" data-lost={lost || undefined}>
      {lost && <p role="alert" className={`${styles.notice} ${styles.lost}`}><span>{CUT}<span className={styles.rest}>{REST}</span>.</span></p>}
      {!lost && error && <Refused key={error} onClear={clearError}>{error}</Refused>}
      {warning && (
        <p role="alert" className={styles.notice}>
          {warning}
          <IconButton icon="close" label="Dismiss" onClick={clearWarning} />
        </p>
      )}
      {!lost && missing && (
        <div role="status" className={`${styles.notice} ${styles.missing}`}>
          <p>Something did not load.<span className={styles.more}> The game can do without it.</span></p>
          <button type="button" className={styles.reload} onClick={() => location.reload()}>Reload</button>
          <IconButton icon="close" label="Dismiss" onClick={() => useMissing.setState({ waved: true })} />
        </div>
      )}
    </div>
  )
}

/** A move may be refused from something that lies open, which would hide why. Then it is shown over that, where no press reaches it, so it goes by itself. */
function Refused({ children, onClear }: { children: ReactNode; onClear: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!document.querySelector('dialog[open]')) return
    ref.current?.setAttribute('popover', 'manual')
    ref.current?.showPopover?.()
    const timer = setTimeout(onClear, READ_MS)
    return () => clearTimeout(timer)
  }, [onClear])
  return (
    <div ref={ref} role="alert" className={styles.notice}>
      <p>{children}</p>
      <IconButton icon="close" label="Dismiss" onClick={onClear} />
    </div>
  )
}
