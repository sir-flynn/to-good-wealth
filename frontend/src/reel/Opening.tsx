import styles from '../App.module.css'
import { closeReel } from './door'

/** Stands in for the reel while it downloads, so that there is a way out from the start. */
export const Opening = () => (
  <main className={styles.opening} aria-label="How it works">
    <p role="status">Setting the scene…</p>
    <button type="button" className="button" onClick={() => closeReel()}>Close</button>
  </main>
)
