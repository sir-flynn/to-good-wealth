import { useGame } from '../net/store'
import styles from './GoodNight.module.css'

/** In place of the ways into a game, for somebody who has just gone to bed. */
export function GoodNight({ code }: { code: string }) {
  const send = useGame((game) => game.send)
  return (
    <section className={styles.night} aria-label="Good night">
      <h2>Good night</h2>
      <p role="status">We are playing for you in game {code}, and your place is kept. You can close this page. To come back, open it again on this device while somebody is still up.</p>
      <button type="button" className="button button-primary" onClick={() => send({ type: 'rejoin', code, token: '' })}>I cannot sleep. Take me back</button>
      <button type="button" className="button" onClick={() => useGame.setState({ bed: null })}>Play something else</button>
    </section>
  )
}
