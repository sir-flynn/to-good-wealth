import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useMe, useMyMove } from '../../net/store'
import { Button } from '../../ui/common/Button'
import { Dialog } from '../../ui/common/Dialog'
import text from '../../ui/common/text.module.css'
import type { Destination, Stage } from '../../world'
import { MOVE_PANEL } from '../../ui/turn/movePanel'
import { director } from '../camera/director'
import { useBoard } from '../store'
import { type Away, choose, stayHere, useAway, visit, wishFor } from './away'
import { Credits } from './Credits'
import { inOrder } from './order'
import { SeeWhere } from './SeeWhere'
import { useNeeded } from './useNeeded'
import styles from './WorldPanels.module.css'

const HAND = 'Drag to look round, and scroll or pinch to come closer.'
const said = (name: string, stage: Stage | null) => {
  if (stage === 'turning') return `Setting off for ${name}`
  if (stage === 'out') return `Flying to ${name}`
  if (stage === 'home' || stage === 'over') return 'Flying home to your game'
  return name
}

const goHome = () => director.leave('place')
const hurryHome = () => {
  wishFor('hurry')
  goHome()
}

/** What the page says about the world beyond the board: where one can go, and how to come home. */
export function WorldPanels() {
  useNeeded()
  return <Panels {...useAway()} />
}

export function Panels({ destinations, choosing, getting, ready, place, stage, problem, needed }: Away) {
  const viewed = useBoard(({ viewing }) => viewing?.dreamId)
  if (!place && !destinations.length) return null
  return (
    <>
      <button type="button" className={styles.door} hidden={place !== null} onClick={() => choose(true)}>Look round the world</button>
      {place && <AwayBar place={place} stage={stage} />}
      {!place && getting && (
        <p role="status" className={styles.notice}>
          {ready ? `${getting.name} is ready. You set off when nothing here needs you.` : `Getting ${getting.name} ready. Play on meanwhile.`}
          <Button onClick={stayHere}>Stay here</Button>
        </p>
      )}
      {!place && problem && !choosing && <p role="status" className={styles.notice}>{problem} <Button onClick={() => choose(false)}>Close</Button></p>}
      {!place && viewed && !choosing && !getting && !problem && <SeeWhere placeId={viewed} className={styles.where} />}
      {!place && choosing && <LookRound destinations={destinations} needed={needed} />}
    </>
  )
}

function LookRound({ destinations, needed }: { destinations: Destination[]; needed: boolean }) {
  const mine = useMe()?.dreamId
  return (
    <Dialog title="Look round the world" onClose={() => choose(false)}>
      <p className={text.body}>Only you leave the table. Your seat is kept, and you are brought back if the others need you.</p>
      {needed && <p role="status" className={text.note}>The table is waiting for you, so answer that first.</p>}
      <ul className={styles.places}>
        {inOrder(destinations, mine).map((place) => (
          <li key={place.id} className={styles.place}>
            <div className={styles.about}>
              <h3>{place.name}</h3>
              <p className={text.body}>{place.where}{place.id === mine && '. Your dream'}</p>
              <p className={text.quiet}>{place.told}</p>
              <Credits credits={place.credits} extracts={place.extracts} />
            </div>
            <Button primary={place.id === mine || destinations.length === 1} cue="ui-confirm" aria-disabled={needed} aria-label={`Fly there, to ${place.name}`} onClick={() => visit(place.id)}>Fly there</Button>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}

/** Puts the keyboard on the way home, as the panels it was on have gone, and back where it was once they return. */
function useKeyboardHere(leaving: boolean) {
  const button = useRef<HTMLButtonElement>(null)
  const [before] = useState(() => (typeof document === 'undefined' ? null : document.activeElement as HTMLElement | null)) // before the panels go
  useLayoutEffect(() => () => {
    setTimeout(() => { // once the panels can be reached again
      const place = before?.isConnected && before !== document.body ? before : document.getElementById(MOVE_PANEL)
      place?.focus({ preventScroll: true })
    })
  }, [before])
  useEffect(() => button.current?.focus({ preventScroll: true }), [leaving])
  return button
}

function AwayBar({ place, stage }: { place: Destination; stage: Stage | null }) {
  const mine = useMyMove()
  const there = stage === 'there'
  const leaving = stage === 'home' || stage === 'over'
  const button = useKeyboardHere(leaving)
  return (
    <aside className={styles.away} aria-label="Away from the board">
      <div className={styles.bar}>
        <p role="status" className={styles.words}>
          <strong>{said(place.name, stage)}</strong>
          {there && <span>{place.where}. {HAND}</span>}
          {stage === 'out' && <span>Press the picture to be there at once.</span>}
          {mine && <span className={text.note}>It is your turn at the table.</span>}
        </p>
        <Button
          ref={button}
          primary={there}
          // the second half of a double click on the way home is not a wish to miss it
          onClick={({ detail }) => { if (!leaving) goHome(); else if (detail < 2) wishFor('arrive') }}
        >
          {leaving ? 'Skip to the board' : 'Back to the board'}
        </Button>
        {mine && !leaving && <Button onClick={hurryHome}>Take your turn</Button>}
      </div>
      {!leaving && <Credits {...place} />}
    </aside>
  )
}
