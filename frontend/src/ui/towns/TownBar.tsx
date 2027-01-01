import { useEffect, useRef } from 'react'
import type { Player } from '../../net/protocol'
import { useGame, useMyMove } from '../../net/store'
import { useBoard } from '../../scene/store'
import { leaveTown, TOWN_BAR, useGuide, useRefusal, visitTown } from '../../scene/town/guide'
import { Button } from '../common/Button'
import { useLayout } from '../useLayout'
import { NoPicture } from '../world/NoPicture'
import styles from './TownBar.module.css'

const HAND = 'Drag to look round, and scroll or pinch to come closer. The arrow keys, + and − do the same.'
const FINGERS = 'Drag to look round. Pinch to come closer.'
const WHY = 'towns-refused'

/** The way to one's own town, and what is said while the camera is at anybody's. Without a picture there are no towns, and the board in lines stands in for it all. */
export function TownBar({ players, myId }: { players: Player[]; myId: string }) {
  const layout = useLayout()
  const { open, at, asked, hint, missed, toCome, wish, failed } = useGuide()
  const refused = useRefusal()
  const needed = useMyMove()
  const button = useRef<HTMLButtonElement>(null)
  // the strip and the button at rest are in two places, so a keyboard that went with one goes on with the other
  useEffect(() => {
    if (!asked) return
    if (document.activeElement === document.body) button.current?.focus({ preventScroll: true })
    return () => { setTimeout(() => { if (document.activeElement === document.body) document.querySelector<HTMLElement>(`#${TOWN_BAR} button`)?.focus({ preventScroll: true }) }) }
  }, [asked])
  const lost = useGame(({ status }) => status !== 'open')
  const blind = useBoard((board) => board.picture === 'failed')
  if (blind) return <NoPicture players={players} />
  if (!open && !toCome) return null
  const owner = players.find(({ id }) => id === at)
  const whose = owner && (owner.id === myId ? 'Your town' : `${owner.name}'s town`)
  const there = at !== null || hint
  if (lost && layout === 'landscape' && !there) return null // what is said of the line lies here, and nobody can go there without one
  const closed = !at && refused !== null
  /** Asked for before there were any. */
  const coming = !open && wish !== null
  /** They asked, and there are none to be had. */
  const without = !open && !coming && failed !== null
  const go = () => (without ? visitTown(failed.playerId, failed.block) : missed ? visitTown(missed.playerId, missed.block) : visitTown(myId))
  return (
    <aside id={TOWN_BAR} data-there={there || undefined} data-on={there ? 'paper' : undefined} className={styles.bar} aria-label="The towns">
      {whose && (
        <p role="status" className={styles.words}>
          <strong>{whose}{needed && (layout === 'laptop' ? '. It is your turn at the table.' : '. It is your turn.')}</strong>
          {asked && !(needed && layout === 'portrait') && <span className={styles.how}>{layout === 'laptop' ? HAND : FINGERS}</span>}
        </p>
      )}
      {hint && <p role="status" className={styles.words}>Pinch or scroll to look closer. This is your town.</p>}
      {closed && !hint && <p id={WHY} className={`${styles.words} ${styles.why}`}>{refused}</p>}
      {without && !closed && <p role="status" className={`${styles.words} ${styles.why}`}>The towns could not be fetched.</p>}
      <Button ref={button} primary={there} aria-disabled={closed || coming || undefined} aria-describedby={closed && !hint ? WHY : undefined} onClick={at ? leaveTown : go}>
        {at ? 'Back to the board' : coming ? <span role="status">It is on its way</span> : without ? 'Try again' : missed ? 'See what has changed' : 'Your town'}
      </Button>
    </aside>
  )
}
