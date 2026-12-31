import { useGame } from '../../net/store'
import { IconButton } from './IconButton'
import styles from './Notices.module.css'

export const LOST = 'Connection lost. Reconnecting, your place is safe.'

/** Trouble with the connection, a refused move, or word that the server is about to stop. */
export function Notices() {
  const { status, error, warning, clearError, clearWarning } = useGame()
  const lost = status !== 'open'
  return (
    <div className={styles.notices} role="alert">
      {lost && <p className={styles.notice}>{LOST}</p>}
      {!lost && error && (
        <p className={styles.notice}>
          {error}
          <IconButton icon="close" label="Dismiss" onClick={clearError} />
        </p>
      )}
      {warning && (
        <p className={styles.notice}>
          {warning}
          <IconButton icon="close" label="Dismiss" onClick={clearWarning} />
        </p>
      )}
    </div>
  )
}
