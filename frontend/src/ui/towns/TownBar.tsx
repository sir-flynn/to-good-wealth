import type { Player } from '../../net/protocol'
import { useMyMove } from '../../net/store'
import { useGuide } from '../../scene/town/guide'
import { useLayout } from '../useLayout'
import styles from './TownBar.module.css'

const HAND = 'Drag to look round, and scroll or pinch to come closer. The arrow keys, + and − do the same.'
const FINGERS = 'Drag to look round. Pinch to come closer.'

/** What is said on the edge of the table while the camera is at somebody's town. The ways to go there and back are in `Ways`. */
export function TownBar({ players, myId }: { players: Player[]; myId: string }) {
  const layout = useLayout()
  const { at, asked, hint } = useGuide()
  const needed = useMyMove()
  const owner = players.find(({ id }) => id === at)
  if (!owner && !hint) return null
  return (
    <aside data-on="paper" className={styles.bar} aria-label="The towns">
      {owner && (
        <p role="status" className={styles.words}>
          <strong>{owner.id === myId ? 'Your town' : `${owner.name}'s town`}{needed && (layout === 'laptop' ? '. It is your turn at the table.' : '. It is your turn.')}</strong>
          {asked && !(needed && layout === 'portrait') && <span className={styles.how}>{layout === 'laptop' ? HAND : FINGERS}</span>}
        </p>
      )}
      {hint && <p role="status" className={styles.words}>Pinch or scroll to look closer. This is your town.</p>}
    </aside>
  )
}
