import type { GameState, Player } from '../../net/protocol'
import { audio } from '../../audio'
import { nextInLine } from '../logic/relying'
import { useOpenPanel } from '../panels'
import styles from './NextInLine.module.css'
import { Size } from './Size'

/** Whose problem comes next, and when. Pressing it shows everybody who counts on this player. */
export function NextInLine({ state, me }: { state: GameState; me: Player }) {
  const open = useOpenPanel()
  const next = nextInLine(state, me)
  if (!next || !me.next) return null
  return (
    <button
      type="button"
      className={styles.next}
      aria-haspopup="dialog"
      onClick={() => {
        audio.play('ui-click')
        open('counting')
      }}
    >
      <span>{next.when}</span>
      <span className={styles.who}><Size size={me.next.size} />{next.who}</span>
    </button>
  )
}
