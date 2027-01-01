import { advance, createRoot, extend } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import * as THREE from 'three'
import { Environment } from '../../src/environment/Environment'
import { loadDream } from '../../src/models/dreams/load/loadDream'
import { modelGeometry } from '../../src/models/sculpt/model'
import { Fire } from '../../src/models/fire/Fire'
import { Sculpted } from '../../src/models/Sculpture'
import type { DreamId } from '../../src/net/protocol'
import { nextTask } from '../../src/scene/compile'
import { fetchFinish } from '../../src/scene/effects/finishing'
import { Painter } from '../../src/scene/stage/Painter'
import { qualityOf } from '../../src/settings/quality'
import { useSettings } from '../../src/settings/store'
import { frame } from './frame'

const WIDTH = 640
const HEIGHT = 400
const LARGEST = 25_000
const SCALE = 1.15
const GRAIN = 3
/** Long frames, so that the sky's light settles and the lamps finish easing. */
const SETTLING = 14
const FRAME_SECONDS = 1.5

declare global { interface Window { picture: (dreamId: DreamId) => Promise<string> } }

extend(THREE as never)
useSettings.setState({ sky: 'dusk', weather: false, reducedMotion: true, drawnQuality: 'high', shownQuality: 'high' })

const canvas = document.body.appendChild(document.createElement('canvas'))
const root = createRoot(canvas)
const ready = root.configure({
  frameloop: 'never', dpr: 2, size: { width: WIDTH, height: HEIGHT, top: 0, left: 0 }, shadows: 'percentage',
  gl: { antialias: false, toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.8 },
})
let seconds = 0

function Stage({ dreamId, geometry, drawn }: { dreamId: DreamId; geometry: ReturnType<typeof modelGeometry>; drawn: () => void }) {
  useLayoutEffect(drawn)
  return (
    <>
      <Environment />
      <Painter />
      <group scale={SCALE}>
        <Sculpted geometry={geometry} detail="high" lamps={1} grain={GRAIN} />
        <Fire sculpture={dreamId} geometry={geometry} lamps={1} />
      </group>
    </>
  )
}

/** The best WebP that stays within the size limit, as a data URL. */
function encode(picture: HTMLCanvasElement): string {
  for (let quality = 0.86; ; quality -= 0.04) {
    const url = picture.toDataURL('image/webp', quality)
    if (url.length * 0.75 < LARGEST || quality < 0.4) return url
  }
}

window.picture = async (dreamId) => {
  await ready
  await fetchFinish(qualityOf('high')) // the painter takes it as there
  const geometry = modelGeometry(dreamId, 'high', await loadDream(dreamId))
  let store!: ReturnType<typeof root.render>
  await new Promise<void>((drawn) => { store = root.render(<Stage dreamId={dreamId} geometry={geometry} drawn={drawn} />) })
  const { camera, scene } = store.getState()
  while (!scene.environment) await nextTask() // the sky's light map takes a few tasks to make
  frame(camera as THREE.PerspectiveCamera, geometry.solid, SCALE)
  for (let i = 0; i < SETTLING; i++) advance((seconds += FRAME_SECONDS))
  const picture = Object.assign(document.createElement('canvas'), { width: WIDTH, height: HEIGHT })
  const context = picture.getContext('2d')!
  context.imageSmoothingQuality = 'high'
  context.drawImage(canvas, 0, 0, WIDTH, HEIGHT)
  return encode(picture)
}
