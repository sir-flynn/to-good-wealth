import { Canvas, type RootState } from '@react-three/fiber'
import { Fragment, lazy, Suspense, useCallback, useMemo, useRef } from 'react'
import { AgXToneMapping } from 'three'
import { PartBoundary } from '../PartBoundary'
import { Environment } from '../environment/Environment'
import { CHIP } from '../settings/chip'
import { drawsInSoftware } from '../settings/device'
import { AutoQuality, LostContext, LowResolution, useShownQuality } from '../settings/quality'
import { useSettings } from '../settings/store'
import { useCanvasRatio } from '../settings/useRatio'
import { Board } from './board/Board'
import { CameraRig } from './camera/CameraRig'
import { FOV } from './camera/framing'
import type { Screen } from './camera/insets'
import { board } from './cardDone'
import { Celebrations } from './celebrations/Celebrations'
import { shadowsFor } from './change/look'
import { deleteOnlyLinked } from './deleteLinked'
import { Dice } from './dice/Dice'
import styles from './GameCanvas.module.css'
import { Honours } from './honours/Honours'
import { LabelLayer } from './labels/LabelLayer'
import { LevelGate } from './LevelGate'
import { Pace } from './pace/Pace'
import { Pieces } from './pieces/Pieces'
import { reportOnlyFailures } from './shaderReports'
import { ShaderWarmth } from './ShaderWarmth'
import { Painter } from './stage/Painter'
import { useBoard } from './store'
import { LifeInTowns } from './town/LifeInTowns'
import { TownsOnBoard } from './town/TownsOnBoard'
import { useAway } from './world/away'
import { HAS_WORLD } from './world/useWay'

/** The way through the globe comes by itself, and only in a build with maps. If it cannot be had there are no journeys, as when the graphics card has given up. */
const World = lazy(() => import('./world/World').then(module => ({ default: module.World }), () => {
  useAway.setState({ lost: true })
  return { default: () => null }
}))

const Extras = lazy(() => import('./board/Extras').then(module => ({ default: module.Extras })))
const TurnKeys = lazy(() => import('./camera/TurnKeys').then(module => ({ default: module.TurnKeys })))

const GL = {
  // Every level above Low smooths its own finishing passes, so only a device that starts there needs the screen's own.
  antialias: useSettings.getState().activeQuality === 'low' && !drawsInSoftware(),
  powerPreference: CHIP,
  toneMapping: AgXToneMapping,
  toneMappingExposure: 1.8,
} as const
const CAMERA = { fov: FOV, near: 0.5, far: 3000, position: [-8, 10, 18] as [number, number, number] }

const meetCard = ({ gl }: RootState) => {
  reportOnlyFailures(gl)
  deleteOnlyLinked(gl)
  board.gl = gl
}

/** The living picture behind every screen, and the board itself once a game is on. */
export function GameCanvas({ screen }: { screen: Screen }) {
  const playing = screen === 'game' || screen === 'over'
  const quality = useShownQuality()
  const shadows = useMemo(() => shadowsFor(quality), [quality])
  const ratio = useCanvasRatio(quality)
  const shown = useSettings(s => s.shownQuality)
  const renderScale = useSettings(s => s.renderScale)
  const held = useRef(true)
  const away = useAway(s => s.place !== null)
  const jumps = useBoard(s => s.jumps)
  const alone = useBoard(s => s.alone)
  const stopped = useBoard(s => s.picture === 'failed')

  const hold = useCallback((holding: boolean) => {
    held.current = holding // read before every picture, so it stops the very next one
    if (!holding && !board.gl?.getContext().isContextLost()) useBoard.setState({ picture: 'drawn' }) // or LostContext says so, once the card is back
  }, [])

  return (
    <div className={styles.scene} data-level={shown} data-stopped={stopped || undefined}>
      <Canvas
        role="img"
        aria-label="The game board: a stone terrace on still water, with a globe at its centre and a modern house behind it"
        dpr={ratio * renderScale}
        shadows={shadows}
        gl={GL}
        frameloop="never" // Pace draws it
        camera={CAMERA}
        onCreated={meetCard}
      >
        <CameraRig screen={screen} />
        {alone && <PartBoundary><Suspense fallback={null}><TurnKeys /></Suspense></PartBoundary>}
        {HAS_WORLD && <Suspense fallback={null}><World screen={screen} /></Suspense>}
        <Painter />
        <Suspense fallback={null}>
          <Environment />
          <Board playing={playing} />
          {playing && <Fragment key={jumps}><Pieces /><Dice /></Fragment>}
          {playing && <PartBoundary><Suspense fallback={null}><Extras screen={screen} /></Suspense></PartBoundary>}
          {(playing || screen === 'lobby') && <TownsOnBoard playing={playing} />}
          {playing && <LifeInTowns />}
          {playing && <Honours />}
          <Celebrations screen={screen} />
          <ShaderWarmth onHold={hold} />
        </Suspense>
        <Pace held={held} />
        <LevelGate />
        <AutoQuality />
        <LostContext held={held} />
        <LowResolution />
      </Canvas>
      {!away && <LabelLayer />}
    </div>
  )
}
