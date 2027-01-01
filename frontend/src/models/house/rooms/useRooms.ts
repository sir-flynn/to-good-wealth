import { useEffect, useState } from 'react'
import { reloadIfReplaced } from '../../../newRelease'
import { persist, SUSPICIOUS } from '../../dreams/load/persist'
import type { RoomsGeometry } from './build'
import { roomsFor } from './roomsFor'
import type { Making, Part } from './setting'

/** What is wanted once it is there, and before that whatever was there last. Nothing while nothing is wanted. */
export function useRooms(making: Making, part: Part, wanted: boolean): RoomsGeometry | null {
  const [rooms, setRooms] = useState<RoomsGeometry | null>(null)
  useEffect(() => {
    if (!wanted) return
    const unwanted = new AbortController()
    const attempt = () => roomsFor(making, part, unwanted.signal).then((made) => { if (!unwanted.signal.aborted) setRooms(made) })
    const stop = persist(attempt, (failures) => { if (failures === SUSPICIOUS) void reloadIfReplaced() })
    return () => {
      stop()
      unwanted.abort()
    }
  }, [making, part, wanted])
  // the graphics card has its room back; what is kept can be drawn again
  useEffect(() => {
    if (wanted) return () => { for (const geometry of Object.values(rooms ?? {})) geometry?.dispose() }
  }, [rooms, wanted])
  return wanted ? rooms : null
}
