import { type CSSProperties, type ReactNode, Suspense, useState } from 'react'
import { PartBoundary } from '../../PartBoundary'
import { useGame } from '../../net/store'
import { isAwayAtDinner, useEvening } from '../../scene/skyDinner/evening'
import { useBoard } from '../../scene/store'
import { useFocusBack } from '../../scene/world/focus'
import { turnLeft } from '../../scene/world/when'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { type Layout, useLayout } from '../useLayout'
import { PictureOfDinner } from './later'
import styles from './OnTheWay.module.css'
import { stayHere, useOuting } from './outing'
import { useDinner } from './useDinner'

const GAP = 8
/** How much of an upright phone's board there has to be for a line on it. */
const LEAST = 136

/** Over the board, where nothing of the table is: at its foot, or on an upright phone at its top. Null where a card has all of it. */
function useSpot(): CSSProperties | null | undefined {
  const cover = useBoard((board) => board.cover)
  const layout: Layout = useLayout()
  if (!cover) return undefined
  const { top, right, bottom, left } = cover
  const margin = layout === 'laptop' ? 32 : 12
  const beside = { left: left + margin, maxWidth: Math.min(440, innerWidth - left - right - 2 * margin) }
  if (layout !== 'portrait') return { ...beside, bottom: bottom + GAP }
  return innerHeight - top - bottom < LEAST ? null : { ...beside, top: top + GAP }
}

function Line({ children, action }: { children: ReactNode; action: ReactNode }) {
  const at = useSpot()
  if (at === null) return <p role="status" className={text.hidden}>{children}</p>
  return <div role="status" className={styles.line} data-on="paper" style={at}><p>{children}</p>{action}</div>
}

/** What the page says of a table in the sky while this player is at their own: whether the car is coming, what they missed, and the picture for whom nothing is to move. */
export function OnTheWay() {
  useDinner()
  const stage = useEvening((evening) => evening.stage)
  const away = useEvening(isAwayAtDinner)
  useFocusBack(away)
  const { waits, picture } = useOuting()
  const reply = useGame(({ mine }) => mine?.dinner?.reply)
  const busy = useGame(({ state, myId }) => Boolean(state && myId && turnLeft(state, myId) !== null))
  const [read, setRead] = useState('')
  const missed = reply && (reply.kind === 'lapsed' || reply.kind === 'missed') && read !== reply.id // it ran out as they rolled, and is gone before they roll again
  return (
    <>
      {stage === 'making' && <Line action={<Button onClick={stayHere}>Stay here</Button>}>Your car is on its way.</Line>}
      {!stage && waits && busy && <Line action={<Button onClick={stayHere}>Stay here</Button>}>Your car comes when your turn is over.</Line>}
      {!stage && missed && <Line action={<Button onClick={() => setRead(reply.id)}>Close</Button>}>{reply.text}</Line>}
      {picture && <PartBoundary><Suspense><PictureOfDinner id={picture} /></Suspense></PartBoundary>}
    </>
  )
}
