import { useThree } from '@react-three/fiber'
import { useCallback, useEffect, useRef } from 'react'
import { useQuality } from '../../settings/quality'
import type { BoardSide, Outing } from '../../world'
import { boardGlobe, type GlobeParts } from '../globe/boardGlobe'
import { holdJudgement } from '../pace/FrameTimes'
import { thrift } from '../stage/thrift'
import { freeMaps, theWorld } from './theWorld'

/** A place is kept this long after it was last wanted, so that going again is quick, and then the graphics card has its room back. */
const KEPT_MS = 120_000

interface Kept { id: string; level: string; parts: GlobeParts; stop: AbortController; made: Promise<Outing>; outing: Outing | null }

/** Makes places ready, one at a time, and keeps the last for a while. */
export function useOuting(boardSide: () => BoardSide | null) {
  const gl = useThree(s => s.gl)
  const { maps, place: level } = useQuality()
  const kept = useRef<Kept | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const putAway = useCallback(() => {
    clearTimeout(timer.current)
    const old = kept.current
    kept.current = null
    old?.stop.abort(new Error('Nobody is going there any more'))
    old?.outing?.dispose()
  }, [])
  /** Lets go of the place and of its maps at once. */
  const drop = useCallback(() => {
    putAway()
    freeMaps()
  }, [putAway])

  /** The place, as soon as it can be drawn. It is not made twice for the same level and the same globe. */
  const get = useCallback((id: string): Promise<Outing> => {
    clearTimeout(timer.current)
    const { parts } = boardGlobe
    const board = boardSide()
    if (!parts || !board) return Promise.reject(new Error('There is no globe to go through'))
    const now = kept.current
    if (now?.id === id && now.level === level && now.parts === parts) return now.made.then(async outing => {
      if (!outing.awake()) await (await theWorld(gl, maps)).wake(outing, { board, signal: now.stop.signal })
      return outing
    })
    putAway()
    const stop = new AbortController()
    const { signal } = stop
    thrift.busy = true
    const judgeAgain = holdJudgement() // heavy for a while, which says nothing of how the machine copes with the board
    const made = theWorld(gl, maps).then(world => {
      world.maps.trim(0, [id]) // the last place has gone, and its maps with it, but for those the two share
      return world.prepare(id, { board, detail: level, signal })
    }).then(outing => {
      if (signal.aborted) {
        outing.dispose()
        signal.throwIfAborted()
      }
      mine.outing = outing
      return outing
    }).finally(() => {
      judgeAgain()
      if (kept.current === mine || !kept.current) thrift.busy = false
    })
    const mine: Kept = { id, level, parts, stop, made, outing: null }
    kept.current = mine
    made.catch(() => { if (kept.current === mine) kept.current = null }) // whoever asks next tries again
    return made
  }, [gl, maps, level, boardSide, putAway])

  /** Nobody is there or on the way. */
  const leave = useCallback(() => {
    clearTimeout(timer.current)
    timer.current = setTimeout(drop, KEPT_MS)
  }, [drop])

  useEffect(() => drop, [drop])
  /** Whether it has been made already, so that there is hardly anything to wait for. */
  const has = useCallback((id: string) => Boolean(kept.current?.outing) && kept.current?.id === id, [])
  return { get, has, leave, drop }
}
