import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { CircleGeometry } from 'three'
import { useQuality } from '../settings/quality'
import { useOversampling } from '../settings/useRatio'
import { thrift, useDots } from '../scene/stage/thrift'
import { createMirrorWater, createSkyWater, type MirrorFinish } from './waterMaterial'

const RADIUS = 1400
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0]

/**
 * `share` is the size of the mirror beside that of the picture. The finest is never drawn smaller than the canvas, whatever its share. `most` are its dots along a
 * point of the page: the taps that soften it lie further apart than that, so on a dense screen more cannot be seen, and each of them costs a whole scene.
 */
const FINE = { samples: 4, taps: 3, fine: false, share: 0.85, least: 0, most: 0.85 }
const FINEST = { samples: 4, taps: 4, fine: true, share: 0.5, least: 1, most: Infinity }

function MirrorWater({ finish }: { finish: MirrorFinish & { share: number; least: number; most: number } }) {
  const { width, height } = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const over = useOversampling(useQuality())
  const kept = useDots(s => s.kept)
  const water = useMemo(() => createMirrorWater(new CircleGeometry(RADIUS, 96), finish), [finish])

  useEffect(() => {
    const scale = Math.min(finish.most, dpr * kept * Math.max(finish.least, over * finish.share))
    const target = water.mirror.getRenderTarget()
    const samples = kept < 1 && !finish.fine ? 0 : finish.samples // a card that is behind has no time for smooth edges under ripples
    if (target.samples !== samples) target.dispose()
    target.samples = samples
    target.setSize(Math.round(width * scale), Math.round(height * scale))
  }, [water, width, height, dpr, over, kept, finish])
  useEffect(() => water.dispose, [water])
  useFrame(() => { if (thrift.reflection) water.refresh() })

  return <primitive object={water.mirror} rotation={FLAT} />
}

function SkyWater({ ripples }: { ripples: boolean }) {
  const material = useMemo(() => createSkyWater(ripples), [ripples])
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh material={material} rotation={FLAT}>
      <circleGeometry args={[RADIUS, 96]} />
    </mesh>
  )
}

export function Water() {
  const { reflections, surface } = useQuality()
  if (reflections === 'planar') return <MirrorWater finish={surface === 'finest' ? FINEST : FINE} />
  return <SkyWater ripples={reflections === 'simple'} />
}
