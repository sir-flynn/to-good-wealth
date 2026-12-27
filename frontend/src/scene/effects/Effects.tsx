import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import type { PerspectiveCamera } from 'three'
import { useQuality } from '../../settings/quality'
import { useOversampling } from '../../settings/useRatio'
import { composeFinish, type Finishes, finishes } from './composeFinish'
import { finishing } from './finishingShaders'

const TAKES_OVER = 1

/** Finishing passes over the scene. The lowest level draws straight to the screen and mounts none of this. */
export function Effects() {
  const quality = useQuality()
  if (!finishes(quality)) return null
  const { ao, bloom, antialias, oversample, lighting } = quality
  return <Finish key={`${ao} ${bloom} ${antialias} ${oversample} ${lighting}`} ao={ao} bloom={bloom} antialias={antialias} oversample={oversample} lighting={lighting} />
}

function Finish({ ao, bloom, antialias, oversample, lighting }: Finishes) {
  const { gl, scene } = useThree()
  const camera = useThree(s => s.camera) as PerspectiveCamera
  const { width, height } = useThree(s => s.size)
  const dpr = useThree(s => s.viewport.dpr)
  const over = useOversampling(useQuality())
  const finish = useMemo(() => composeFinish(gl, scene, camera, { ao, bloom, antialias, oversample, lighting }), [gl, scene, camera, ao, bloom, antialias, oversample, lighting])

  useLayoutEffect(() => {
    finishing.composer = finish.composer
    return () => { finishing.composer = null }
  }, [finish])

  useEffect(() => finish.resize(width, height, dpr, over), [finish, width, height, dpr, over])
  useEffect(() => finish.dispose, [finish])

  useFrame((_, delta) => finish.composer.render(delta), TAKES_OVER)
  return null
}
