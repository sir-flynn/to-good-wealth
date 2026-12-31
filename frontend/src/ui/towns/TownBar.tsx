import type { Player } from '../../net/protocol'
import { leaveTown, useGuide, visitTown } from '../../scene/town/guide'
import { Button } from '../common/Button'
import { useLayout } from '../useLayout'
import styles from './TownBar.module.css'

const HAND = 'Drag to look round, and scroll or pinch to come closer.'

/** The way to one's own town, and what is said while the camera is at anybody's. */
export function TownBar({ players, myId }: { players: Player[]; myId: string }) {
  const layout = useLayout()
  const { open, at, asked, hint, missed, toCome, wish } = useGuide()
  if (!open && !toCome) return null
  const owner = players.find(({ id }) => id === at)
  const whose = owner && (owner.id === myId ? 'Your town' : `${owner.name}'s town`)
  return (
    <aside className={`${styles.bar} ${styles[layout]}`} aria-label="The towns">
      {whose && (
        <p role="status" className={styles.words}>
          <strong>{whose}</strong>
          {asked && layout !== 'landscape' && <span>{HAND}</span>}
        </p>
      )}
      {!open && wish && <p role="status" className={styles.words}>{wish.playerId === myId ? 'Your town' : 'The town'} is on its way.</p>}
      {hint && <p role="status" className={styles.words}>Pinch or scroll to look closer. This is your town.</p>}
      {asked && <Button primary onClick={leaveTown}>Back to the board</Button>}
      {!whose && !hint && (missed
        ? <Button primary onClick={() => visitTown(missed.playerId, missed.block)}>See what has changed</Button>
        : <Button onClick={() => visitTown(myId)}>Your town</Button>)}
    </aside>
  )
}
