import { useMe, useMyMove } from '../../net/store'
import { Button } from '../../ui/common/Button'
import { Dialog } from '../../ui/common/Dialog'
import text from '../../ui/common/text.module.css'
import { Credits } from '../../world/credits/Credits'
import type { Destination, Stage } from '../../world'
import { director } from '../camera/director'
import { useBoard } from '../store'
import { type Away, choose, useAway, visit } from './away'
import { inOrder } from './order'
import { SeeWhere } from './SeeWhere'
import { useNeeded } from './useNeeded'
import styles from './WorldPanels.module.css'

const HAND = 'Drag to look round, and scroll or pinch to come closer.'
const said = (name: string, stage: Stage | null, waiting: boolean) => {
  if (stage === 'turning') return waiting ? `Finding ${name} on the map` : `Setting off for ${name}`
  if (stage === 'out') return `Flying to ${name}`
  if (stage === 'home' || stage === 'over') return 'Flying home to your game'
  return name
}

/** What the page says about the world beyond the board: where one can go, and how to come home. */
export function WorldPanels() {
  useNeeded()
  return <Panels {...useAway()} />
}

export function Panels({ destinations, choosing, place, stage, waiting, slow, problem, needed }: Away) {
  const viewed = useBoard(({ viewing }) => viewing?.dreamId)
  if (place) return <AwayBar place={place} stage={stage} waiting={waiting} slow={slow} />
  if (!destinations.length) return null
  return (
    <>
      <button type="button" className={styles.door} onClick={() => choose(true)}>Look round the world</button>
      {problem && !choosing && <p role="status" className={styles.problem}>{problem} <Button onClick={() => choose(false)}>Close</Button></p>}
      {viewed && !choosing && <SeeWhere placeId={viewed} className={styles.where} />}
      {choosing && <LookRound destinations={destinations} needed={needed} />}
    </>
  )
}

function LookRound({ destinations, needed }: { destinations: Destination[]; needed: boolean }) {
  const mine = useMe()?.dreamId
  const go = (placeId: string) => {
    choose(false)
    visit(placeId)
  }
  return (
    <Dialog title="Look round the world" onClose={() => choose(false)}>
      <p className={text.body}>Only you leave the table. Your seat is kept, and you are brought back if the others need you.</p>
      {needed && <p role="status" className={text.note}>The table is waiting for you, so answer that first.</p>}
      <ul className={styles.places}>
        {inOrder(destinations, mine).map(({ id, name, where, told }) => (
          <li key={id} className={styles.place}>
            <div className={styles.about}>
              <h3>{name}</h3>
              <p className={text.body}>{where}{id === mine && '. Your dream'}</p>
              <p className={text.quiet}>{told}</p>
            </div>
            <Button primary={id === mine || destinations.length === 1} cue="ui-confirm" aria-disabled={needed} aria-label={`Fly there, to ${name}`} onClick={() => go(id)}>Fly there</Button>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}

function AwayBar({ place: { name, where, told, credits, extracts }, stage, waiting, slow }: { place: Destination; stage: Stage | null; waiting: boolean; slow: boolean }) {
  const mine = useMyMove()
  const there = stage === 'there'
  const leaving = stage === 'home' || stage === 'over'
  return (
    <aside className={styles.away} aria-label="Away from the board">
      <div className={styles.bar}>
        <p role="status" className={styles.words}>
          <strong>{said(name, stage, waiting)}</strong>
          {there && <span>{where}. {HAND}</span>}
          {waiting && slow && <span>This is taking longer than it should. You can go back, and try again later.</span>}
          {mine && <span className={text.note}>It is your turn at the table.</span>}
        </p>
        {!leaving && <Button primary={there} onClick={() => director.leave('place')}>Back to the board</Button>}
      </div>
      {there && (
        <details className={styles.credits}>
          <summary>{told.split('. ')[0]}. Credits</summary>
          <p>{told}</p>
          <Credits credits={credits} extracts={extracts} />
        </details>
      )}
    </aside>
  )
}
