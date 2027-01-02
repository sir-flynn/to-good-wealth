import { useEffect, useState } from 'react'
import { fetchDream, isThere } from '../../models/dreams/load/useDreamGeometry'
import type { DreamId } from '../../net/protocol'
import { useGame } from '../../net/store'
import { useQuality } from '../../settings/quality'
import { AT_SEA, seatsIn } from '../seats'
import { hasCome, showable, useBoard } from '../store'

/** Aqualot is looked at where she lies. */
const sculptureOf = (dreamId: DreamId) => (dreamId === AT_SEA ? 'aqualot-at-sea' as const : dreamId)

/** Until the server has given a dream its plot nobody knows which one that will be. */
const hasPlot = (dreamId: DreamId) => seatsIn(useGame.getState().state).includes(dreamId)

/** Has the dream made that somebody asked to see, and says when there is something to go to: a picture, a plot, and a model for it. */
export function Coming() {
  const coming = useBoard(s => s.coming)
  const drawn = useBoard(s => s.picture === 'drawn')
  const { detail } = useQuality()
  const [made, setMade] = useState<DreamId | null>(null)
  const seated = useGame(({ state }) => coming !== null && seatsIn(state).includes(coming))

  useEffect(() => {
    showable.current = dreamId => useBoard.getState().picture === 'drawn' && hasPlot(dreamId) && isThere(sculptureOf(dreamId), detail)
    return () => { showable.current = null }
  }, [detail])

  useEffect(() => {
    if (!coming) return
    const stop = fetchDream(sculptureOf(coming), detail, () => setMade(coming))
    return () => {
      stop()
      setMade(null)
    }
  }, [coming, detail])

  useEffect(() => { if (coming && made === coming && seated && drawn) hasCome() }, [coming, made, seated, drawn])
  return null
}
