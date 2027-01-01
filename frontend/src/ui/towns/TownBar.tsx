import type { Player } from '../../net/protocol'
import { useMyMove } from '../../net/store'
import { useGuide } from '../../scene/town/guide'
import { useLayout } from '../useLayout'
import styles from '../table/Edge.module.css'

const HAND = 'Drag to look round, and scroll or pinch to come closer. The arrow keys, + and − do the same.'
const FINGERS = 'Drag to look round. Pinch to come closer.'

/** What is said on the edge of the table while the camera is at somebody's town. The ways to go there and back are in `Ways`. */
export function TownBar({ players, myId }: { players: Player[]; myId: string }) {
  const layout = useLayout()
  const { at, asked, hint } = useGuide()
  const needed = useMyMove()
  const owner = players.find(({ id }) => id === at)
  if (!owner) return hint && <>Pinch or scroll to look closer. This is your town.</>
  return (
    <>
      {owner.id === myId ? 'Your town' : `${owner.name}'s town`}{needed && (layout === 'laptop' ? '. It is your turn at the table.' : '. It is your turn.')}
      {asked && !(needed && layout === 'portrait') && <span className={styles.how}>{layout === 'laptop' ? HAND : FINGERS}</span>}
    </>
  )
}
