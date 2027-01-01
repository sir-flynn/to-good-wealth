import type { GameState, Player } from '../../../net/protocol'
import styles from './Faces.module.css'
import type { Face } from './props'

const HIGHEST = 100

/** The next step that a name brings points at: as many of them as a step up in what somebody runs. */
function nextStep({ race }: GameState, { fame }: Player): { points: number; at: number } | null {
  if (!race || !fame) return null
  const { nameFrom, nameStep, name, rung } = race.worth
  const stride = nameStep * Math.max(1, Math.round(rung / name))
  const at = nameFrom + (Math.floor(Math.max(0, fame.reputation - nameFrom) / stride) + 1) * stride
  return at > HIGHEST ? null : { points: (stride / nameStep) * name, at }
}

export const plateFace: Face = {
  nameOf: (state, me) => {
    const next = nextStep(state, me)
    return `Reputation ${me.fame?.reputation ?? 0}${next ? `. At ${next.at} it gives you ${next.points} points` : ''}`
  },
  Shown: ({ state, me, lies }) => {
    const next = nextStep(state, me)
    return (
      <span className={`${styles.plate} ${lies === 'line' ? styles.line : lies === 'short' ? styles.short : ''}`}>
        <b className={styles.label}>Reputation</b>
        {lies === 'up' && next && <span className={`${styles.words} ${styles.next}`}>{next.points} points at {next.at}</span>}
        {lies !== 'low' && <span className={styles.figure}>{me.fame?.reputation ?? 0}</span>}
      </span>
    )
  },
}
