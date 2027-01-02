import { useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import type { PerspectiveCamera } from 'three'
import { type Preset, useQuality, useShownQuality } from '../../settings/quality'
import { useOversampling } from '../../settings/useRatio'
import { useDots } from '../stage/thrift'
import { type Finish, fetched, finishes, finishing } from './finishing'

/** Kept from when a level is made ready until it has left the canvas. */
function useComposed() {
  const { gl, scene } = useThree()
  const camera = useThree(s => s.camera) as PerspectiveCamera
  const composed = useMemo(() => {
    const all = new Map<Preset, Finish | null>()
    return {
      for(quality: Preset) {
        if (!all.has(quality)) all.set(quality, finishes(quality) ? fetched.compose!(gl, scene, camera, quality) : null)
        return all.get(quality)!
      },
      keep(...wanted: Preset[]) {
        for (const [quality, finish] of all) if (!wanted.includes(quality)) {
          finish?.dispose()
          all.delete(quality)
        }
      },
    }
  }, [gl, scene, camera])
  useEffect(() => () => composed.keep(), [composed])
  return composed
}

/** The finishing passes over the scene, kept to the size of the canvas, or null on the lowest level, which has none. */
export function useFinish() {
  const made = useQuality()
  const quality = useShownQuality()
  const { width, height } = useThree(s => s.size)
  const dpr = useThree(s => s.viewport.dpr)
  const over = useOversampling(quality)
  const side = useDots(s => s.side)
  const kept = useDots(s => s.kept)
  const composed = useComposed()
  const next = composed.for(made)
  const finish = composed.for(quality)

  useLayoutEffect(() => {
    finishing.next = next
    return () => { finishing.next = null }
  }, [next])

  // before the next picture, which would otherwise be the first of its level and a single dot
  useLayoutEffect(() => {
    if (!finish) return
    finish.resize(width, height, dpr * side * kept, side < 1 ? 1 : over)
    finish.smooth(side === 1)
  }, [finish, width, height, dpr, over, side, kept])
  useEffect(() => composed.keep(made, quality), [composed, made, quality])
  return finish
}
