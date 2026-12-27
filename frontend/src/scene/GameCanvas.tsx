import { Canvas } from '@react-three/fiber'
import { Fragment, Suspense, useEffect, useState } from 'react'
import { AgXToneMapping } from 'three'
import { Environment } from '../environment/Environment'
import { drawsInSoftware } from '../settings/device'
import { AutoQuality, LostContext, LowResolution, useQuality } from '../settings/quality'
import { useSettings } from '../settings/store'
import { useCanvasRatio } from '../settings/useRatio'
import { Board } from './board/Board'
import { CameraRig } from './camera/CameraRig'
import { FOV } from './camera/framing'
import type { Screen } from './camera/insets'
import { Celebrations } from './celebrations/Celebrations'
import { Dice } from './dice/Dice'
import { Effects } from './effects/Effects'
import styles from './GameCanvas.module.css'
import { LabelLayer } from './labels/LabelLayer'
import { LevelGate } from './LevelGate'
import { Pieces } from './pieces/Pieces'
import { ShaderWarmth } from './ShaderWarmth'
import { shadowType } from './shadowType'
import { useBoard } from './store'

const GL = {
  // Every level above Low smooths its own finishing passes, so only a device that starts there needs the screen's own.
  antialias: useSettings.getState().activeQuality === 'low' && !drawsInSoftware(),
  powerPreference: 'high-performance',
  toneMapping: AgXToneMapping,
  toneMappingExposure: 1.8,
} as const
const CAMERA = { fov: FOV, near: 0.5, far: 3000, position: [-8, 10, 18] as [number, number, number] }

/** The living picture behind every screen, and the board itself once a game is on. */
export function GameCanvas({ screen }: { screen: Screen }) {
  const playing = screen === 'game' || screen === 'over'
  const quality = useQuality()
  const ratio = useCanvasRatio(quality)
  const renderScale = useSettings(s => s.renderScale)
  const [holding, setHolding] = useState(true)
  const jumps = useBoard(s => s.jumps)

  useEffect(() => { if (!holding) useBoard.setState({ picture: 'drawn' }) }, [holding])

  return (
    <div className={styles.scene}>
      <Canvas
        role="img"
        aria-label="The game board: a stone terrace on still water, with a globe at its centre and a modern house behind it"
        dpr={ratio * renderScale}
        shadows={shadowType(quality)}
        gl={GL}
        frameloop={holding ? 'never' : 'always'}
        camera={CAMERA}
      >
        <CameraRig screen={screen} />
        <Suspense fallback={null}>
          <Environment />
          <Board playing={playing} />
          {playing && <Fragment key={jumps}><Pieces /><Dice /></Fragment>}
          <Celebrations screen={screen} />
          <Effects />
          <ShaderWarmth onHold={setHolding} />
        </Suspense>
        <LevelGate />
        <AutoQuality />
        <LostContext />
        <LowResolution />
      </Canvas>
      <LabelLayer />
    </div>
  )
}
