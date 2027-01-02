import { Suspense, useState } from 'react'
import { createPortal } from 'react-dom'
import { useGame } from '../../net/store'
import { PartBoundary } from '../../PartBoundary'
import { isAwayAtDinner, leaveDinner, useEvening } from '../../scene/skyDinner/evening'
import { AtDinner, OnTheWay } from './later'

/** Whoever has never been asked to dinner fetches nothing of it. Once they have, it looks after them until the game is over. */
export function Dinner() {
  const news = useGame(({ mine }) => Boolean(mine?.dinner))
  const away = useEvening(isAwayAtDinner)
  const [asked, setAsked] = useState(news)
  if (news && !asked) setAsked(true)
  if (!asked) return null
  return (
    <>
      <PartBoundary><Suspense><OnTheWay /></Suspense></PartBoundary>
      {/* beside the table and not in it, which is out of reach until they are back */}
      {away && createPortal(<PartBoundary problem="The words of the dinner did not load. The game goes on without them." onLeave={leaveDinner}><Suspense><AtDinner /></Suspense></PartBoundary>, document.body)}
    </>
  )
}
