import { useFrame } from '@react-three/fiber'
import { use, useEffect, useMemo } from 'react'
import { AdditiveBlending, CanvasTexture, MeshBasicMaterial } from 'three'
import { getEnvironment } from '../../environment/useEnvironment'
import { Sculpted } from '../../models/Sculpture'
import { type Preset, useShownQuality } from '../../settings/quality'
import { finishes } from '../effects/finishing'
import { useLamps } from '../useLamps'
import { bronzeFor } from './bronze'
import { causewaysFor } from './causewaysFor'
import type { BoardMaterials } from './materials'

const GRAIN = 2
/** How strongly it is added to a picture that is still to be finished, and to one drawn straight on the screen, where it counts for more. */
const LAMPLIGHT = { finished: 0.55, straight: 0.2 }

/** The soft round light under a lamp, only ever added to the stone. */
function lampMaterial(): MeshBasicMaterial {
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 })
  const pen = canvas.getContext('2d')
  if (pen) {
    const fade = pen.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (const [at, light] of [[0, 1], [0.2, 0.62], [0.5, 0.2], [0.8, 0.04], [1, 0]]) fade.addColorStop(at, `rgb(${255 * light},${166 * light},${88 * light})`)
    pen.fillStyle = fade
    pen.fillRect(0, 0, 128, 128)
  }
  return new MeshBasicMaterial({ map: new CanvasTexture(canvas), transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3 })
}

interface Props { materials: BoardMaterials; detail: Preset['detail']; surface: Preset['surface'] }

/** The six ways from the board to the dreams, with their lamps, and the steps up to the house. The whole board waits for them, as it does for its pictures, so that nothing is seen without them. */
export function Causeways({ materials, detail, surface }: Props) {
  const lamps = useLamps()
  const strength = finishes(useShownQuality()) ? LAMPLIGHT.finished : LAMPLIGHT.straight
  const { stone, seam, fittings, light } = use(causewaysFor({ detail, surface }))
  const glow = useMemo(lampMaterial, [])
  const sculpture = useMemo(() => ({ solid: fittings, glass: null }), [fittings])
  // the graphics card has its room back; what is kept can be drawn again
  useEffect(() => () => [seam, fittings, light, ...stone.map(([, geometry]) => geometry)].forEach(geometry => geometry.dispose()), [stone, seam, fittings, light])
  useEffect(() => () => {
    glow.map?.dispose()
    glow.dispose()
  }, [glow])

  useFrame(() => { glow.opacity = strength * getEnvironment().lamps })

  return (
    <group>
      {stone.map(([finish, geometry]) => <mesh key={finish} geometry={geometry} material={materials.paving[finish]} castShadow receiveShadow />)}
      <mesh geometry={seam} material={bronzeFor(surface)} receiveShadow />
      <Sculpted geometry={sculpture} detail={detail} lamps={lamps} grain={GRAIN} />
      <mesh geometry={light} material={glow} renderOrder={2} />
    </group>
  )
}
