import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import type { PerspectiveCamera } from 'three'
import { uniforms } from '../../environment/atmosphere'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { useLayout } from '../../ui/useLayout'
import { insetsFor, type Screen } from '../camera/insets'
import { displayInsets } from '../camera/shot'
import { useBoard } from '../store'
import { budgetFor, needsReflection } from './budget'
import { host } from './celebrate'
import { watch } from './events/watch'
import { perform } from './shows/perform'
import { still } from './shows/still'
import { Stage } from './stage/Stage'

const LONGEST_STEP = 0.1

/** Fireworks and smaller lights for the moments worth them. Mounted before any game, so that everything is ready for the first. */
export function Celebrations({ screen }: { screen: Screen }) {
  const camera = useThree(s => s.camera) as PerspectiveCamera
  const { width, height } = useThree(s => s.size)
  const layout = useLayout()
  const closeUp = useBoard(s => s.viewing !== null)
  const covered = useBoard(s => s.covered)
  const shot = useBoard(s => s.shot)
  const level = useSettings(s => s.drawnQuality)
  const quality = useQuality()
  const stage = useMemo(
    () => new Stage(camera, budgetFor(level), { bloom: Boolean(quality.bloom), reflection: needsReflection(quality), detail: quality.detail, surface: quality.surface }, uniforms),
    [camera, level, quality],
  )

  useEffect(() => {
    const insets = displayInsets(shot, insetsFor(screen, layout, width, height, closeUp, covered))
    Object.assign(stage.outlook, { layout, width, height, insets })
  }, [stage, screen, layout, width, height, closeUp, covered, shot])

  useEffect(() => {
    host.current = {
      play(celebration) {
        const { reducedMotion } = useSettings.getState()
        stage.still = reducedMotion
        if (reducedMotion) still(stage, celebration)
        else perform(stage, celebration)
      },
      clear: () => stage.clear(),
    }
    return () => {
      host.current = null
      stage.dispose()
    }
  }, [stage])

  useEffect(watch, [])
  useFrame((_, delta) => stage.advance(Math.min(delta, LONGEST_STEP)))

  return <primitive object={stage.group} />
}
