import { Suspense, useEffect, useState } from 'react'
import { useGame } from '../../net/store'
import { PartBoundary } from '../../PartBoundary'
import { spare } from '../../spare'
import { director } from '../camera/director'

const Ceremony = spare('ceremony', () => import('./Ceremony'), 'default')

/** Whether the camera is at the board, or beside a piece that has just arrived there, from which it goes back by itself. */
const atBoard = () => ['board', 'piece'].includes(director.visit?.subject.kind ?? 'board')

/** Somebody has been honoured. The ceremony is fetched for the first of them, and left out for whoever is looking at something else. */
export function Honours() {
  const [honoured, setHonoured] = useState<{ playerId: string; seq: number } | null>(null)
  useEffect(() => useGame.subscribe(({ happened }, before) => {
    const news = happened !== before.happened && happened.findLast(({ kind }) => kind === 'honoured')
    if (news && atBoard()) setHonoured(news)
  }), [])
  return honoured && <PartBoundary><Suspense fallback={null}><Ceremony key={honoured.seq} playerId={honoured.playerId} onEnd={() => setHonoured(null)} /></Suspense></PartBoundary>
}
