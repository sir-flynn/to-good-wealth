import { useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import type { PerspectiveCamera } from 'three'
import { useQuality } from '../../settings/quality'
import { useOversampling } from '../../settings/useRatio'
import { useDots } from '../stage/thrift'
import { composeFinish, finishes } from './composeFinish'
import { finishing } from './finishingShaders'

/** The finishing passes over the scene, kept to the size of the canvas, or null on the lowest level, which has none. */
export function useFinish() {
  const quality = useQuality()
  const { ao, bloom, antialias, oversample, lighting, samples } = quality
  const { gl, scene } = useThree()
  const camera = useThree(s => s.camera) as PerspectiveCamera
  const { width, height } = useThree(s => s.size)
  const dpr = useThree(s => s.viewport.dpr)
  const over = useOversampling(quality)
  const side = useDots(s => s.side)
  const finish = useMemo(() => {
    const wanted = { ao, bloom, antialias, oversample, lighting, samples }
    return finishes(wanted) ? composeFinish(gl, scene, camera, wanted) : null
  }, [gl, scene, camera, ao, bloom, antialias, oversample, lighting, samples])

  useLayoutEffect(() => {
    finishing.composer = finish?.composer ?? null
    return () => { finishing.composer = null }
  }, [finish])

  useEffect(() => {
    if (!finish) return
    finish.resize(width, height, dpr * side, side < 1 ? 1 : over)
    finish.smooth(side === 1)
  }, [finish, width, height, dpr, over, side])
  useEffect(() => finish?.dispose, [finish])
  return finish
}
