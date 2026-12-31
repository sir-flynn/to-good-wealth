import type { Player } from '../../net/protocol'
import { leaveTown, TOWN_BAR, useGuide, useRefusal, visitTown } from '../../scene/town/guide'
import { Button } from '../common/Button'
import { useLayout } from '../useLayout'
import styles from './TownBar.module.css'

const HAND = 'Drag to look round, and scroll or pinch to come closer.'
const KEYS = 'The arrow keys, + and − do the same.'
const WHY = 'towns-refused'

/** The way to one's own town, and what is said while the camera is at anybody's. */
export function TownBar({ players, myId }: { players: Player[]; myId: string }) {
  const layout = useLayout()
  const { open, at, asked, hint, missed, toCome, wish, failed } = useGuide()
  const refused = useRefusal()
  if (!open && !toCome) return null
  const owner = players.find(({ id }) => id === at)
  const whose = owner && (owner.id === myId ? 'Your town' : `${owner.name}'s town`)
  const closed = !at && refused !== null
  /** Asked for before there were any. */
  const coming = !open && wish !== null
  /** They asked, and there are none to be had. */
  const without = !open && !coming && failed !== null
  const go = () => (without ? visitTown(failed.playerId, failed.block) : missed ? visitTown(missed.playerId, missed.block) : visitTown(myId))
  return (
    <aside id={TOWN_BAR} data-there={at !== null || hint || undefined} className={`${styles.bar} ${styles[layout]}`} aria-label="The towns">
      {whose && (
        <p role="status" className={styles.words}>
          <strong>{whose}</strong>
          {asked && layout !== 'landscape' && <span>{HAND}{layout === 'laptop' && ` ${KEYS}`}</span>}
        </p>
      )}
      {hint && <p role="status" className={styles.words}>Pinch or scroll to look closer. This is your town.</p>}
      {closed && !hint && <p id={WHY} className={`${styles.words} ${styles.why}`}>{refused}</p>}
      {without && !closed && <p role="status" className={`${styles.words} ${styles.why}`}>The towns could not be fetched.</p>}
      {/* always the same button, so that a keyboard does not lose its place when the way there becomes the way back */}
      <Button primary={asked || (!at && missed !== null)} aria-disabled={closed || coming || undefined} aria-describedby={closed && !hint ? WHY : undefined} onClick={at ? leaveTown : go}>
        {at ? 'Back to the board' : coming ? <span role="status">It is on its way</span> : without ? 'Try again' : missed ? 'See what has changed' : 'Your town'}
      </Button>
    </aside>
  )
}
