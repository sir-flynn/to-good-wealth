import type { GameState } from '../../net/protocol'
import { audio } from '../../audio'
import { worldClock } from '../logic/world'
import type { OpenPanel } from '../panels'
import styles from './WorldLine.module.css'

/** From its headline until it ends, always in view: what is happening to everybody, and for how long. Tapping it says what it does. */
export function WorldLine({ state, open }: { state: GameState; open: OpenPanel }) {
  const { world } = state
  const clock = world && worldClock(world, state)
  if (!clock) return null
  return (
    <button
      type="button"
      className={`${styles.line} ${world.phase === 'on' ? styles.on : ''}`}
      aria-haspopup="dialog"
      onClick={() => {
        audio.play('ui-click')
        open('world')
      }}
    >
      <strong>{world.title}</strong>
      <span>{clock}</span>
    </button>
  )
}
