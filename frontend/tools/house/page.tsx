import { advance, createRoot, extend } from '@react-three/fiber'
import { Suspense, useLayoutEffect } from 'react'
import * as THREE from 'three'
import { DAY_MS, timeOfDay } from '../../src/environment/clock'
import { environmentSeed } from '../../src/environment/useEnvironment'
import { Environment } from '../../src/environment/Environment'
import { makingOf, roomsFor } from '../../src/models/house/rooms/roomsFor'
import { Board } from '../../src/scene/board/Board'
import { FOV } from '../../src/scene/camera/framing'
import { nextTask } from '../../src/scene/compile'
import { fetchFinish } from '../../src/scene/effects/finishing'
import { shadowType } from '../../src/scene/shadowType'
import { Painter } from '../../src/scene/stage/Painter'
import { useBoard } from '../../src/scene/store'
import type { Level } from '../../src/settings/levels'
import { PRESETS } from '../../src/settings/presets'
import { useSettings } from '../../src/settings/store'
import { standFor, VIEWS } from './views'

/** Long frames, so that the sky's light settles and the lamps finish easing. */
const SETTLING = 4
const FRAME_SECONDS = 2.5
/** Parts of the day. */
export const HOURS = { dawn: 0.06, morning: 0.12, day: 0.26, afternoon: 0.41, early: 0.52, dusk: 0.64, late: 0.9 }

export interface Wanted { view: string; level: Level; hour: keyof typeof HOURS; width: number; height: number; quality?: number }
export interface Drawn { picture: string; triangles: number; calls: number }
declare global { interface Window { house: (wanted: Wanted) => Promise<Drawn>; views: readonly string[] } }

extend(THREE as never)
// the hour is chosen by moving this page's clock, and nothing else in it changes
const realNow = Date.now
let hour = HOURS.dusk
Date.now = () => {
  const now = realNow()
  const offset = (hour - timeOfDay(0, environmentSeed()) + 2) % 1
  return Math.floor(now / DAY_MS) * DAY_MS + offset * DAY_MS
}

const canvas = document.body.appendChild(document.createElement('canvas'))
const root = createRoot(canvas)
let seconds = 0
let configured = ''

function Stage({ drawn }: { drawn: () => void }) {
  return (
    <>
      <Painter />
      <Suspense fallback={null}>
        <Environment />
        <Board playing={false} />
        <Drawn drawn={drawn} />
      </Suspense>
    </>
  )
}

function Drawn({ drawn }: { drawn: () => void }) {
  useLayoutEffect(drawn)
  return null
}

window.views = VIEWS
window.house = async ({ view, level, hour: when, width, height, quality = 0.9 }) => {
  hour = HOURS[when]
  await fetchFinish(PRESETS[level])
  useSettings.setState({ sky: 'cycle', weather: false, reducedMotion: false, drawnQuality: level, shownQuality: level })
  const near = !['play', 'wide'].includes(view)
  useBoard.setState({ house: near })
  const wanted = `${level} ${width} ${height}`
  if (configured !== wanted) {
    await root.configure({
      frameloop: 'never', dpr: 1, size: { width, height, top: 0, left: 0 }, shadows: shadowType(PRESETS[level]),
      gl: { antialias: true, toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.8, preserveDrawingBuffer: true },
    })
    configured = wanted
  }
  let store!: ReturnType<typeof root.render>
  await new Promise<void>((drawn) => { store = root.render(<Stage drawn={drawn} />) })
  const { camera, scene, gl } = store.getState()
  while (!scene.environment) await nextTask() // the sky's light map takes a few tasks to make
  const making = makingOf(PRESETS[level])
  await Promise.all([roomsFor(making, 'rooms'), near && roomsFor(making, 'close')])
  for (let i = 0; i < 3; i++) await nextTask() // until they have been given to the scene
  const { eye, at, shiftX, shiftY, fov = FOV } = standFor(view, width, height)
  const eyes = camera as THREE.PerspectiveCamera
  Object.assign(eyes, { fov, near: 0.1, far: 3000, aspect: width / height })
  eyes.position.copy(eye)
  eyes.lookAt(at)
  eyes.setViewOffset(width, height, (-shiftX * width) / 2, (shiftY * height) / 2, width, height)
  eyes.updateProjectionMatrix()
  eyes.updateMatrixWorld()
  for (let i = 0; i < SETTLING; i++) {
    gl.info.autoReset = false
    gl.info.reset()
    advance((seconds += FRAME_SECONDS))
    await nextTask()
  }
  const { triangles, calls } = gl.info.render
  return { picture: canvas.toDataURL('image/jpeg', quality), triangles, calls }
}
