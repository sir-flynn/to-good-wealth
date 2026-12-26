import { useGame } from '../net/store'
import styles from './Connecting.module.css'

/** Shown between asking for a seat and getting it, which is usually a blink. */
export function Connecting() {
  const send = useGame((game) => game.send)
  return (
    <div className={styles.connecting}>
      <p role="status">Finding your seat…</p>
      <button type="button" className="button" onClick={() => send({ type: 'leave' })}>Cancel</button>
    </div>
  )
}
