import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo } from 'react'
import { HalfFloatType, type PerspectiveCamera, Vector2, WebGLRenderTarget } from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { type Preset, useQuality } from '../../settings/quality'
import { finishing } from './finishingShaders'
import { gradeFor } from './gradeShader'
import { LightPass } from './light/LightPass'
import { OcclusionPass } from './OcclusionPass'
import { ScenePass } from './ScenePass'

const BLOOM = { strength: 0.18, radius: 0.55, threshold: 1 }
const TAKES_OVER = 1

export const finishes = ({ ao, bloom, antialias }: Preset) => ao || bloom || antialias !== 'none'

/** Finishing passes over the scene. The lowest level draws straight to the screen and mounts none of this. */
export function Effects() {
  const quality = useQuality()
  if (!finishes(quality)) return null
  const { ao, bloom, antialias, lighting } = quality
  return <Finish key={`${ao} ${bloom} ${antialias} ${lighting}`} ao={ao} bloom={bloom} antialias={antialias} lighting={lighting} />
}

function Finish({ ao, bloom, antialias, lighting }: Pick<Preset, 'ao' | 'bloom' | 'antialias' | 'lighting'>) {
  const { gl, scene } = useThree()
  const camera = useThree(s => s.camera) as PerspectiveCamera
  const { width, height } = useThree(s => s.size)
  const dpr = useThree(s => s.viewport.dpr)

  const composer = useMemo(() => {
    const chain = new EffectComposer(gl, new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }))
    const picture = new ScenePass(scene, camera, ao)
    const steps = [
      ao && new OcclusionPass(camera),
      ao && lighting === 'cinematic' && new LightPass(camera, picture.target),
      bloom && new UnrealBloomPass(new Vector2(1, 1), BLOOM.strength, BLOOM.radius, BLOOM.threshold),
      new OutputPass(),
      antialias === 'smaa' && new SMAAPass(),
      new ShaderPass(gradeFor(lighting)),
    ].filter(pass => pass !== false)
    chain.addPass(picture)
    steps.forEach((pass, i) => chain.addPass(i === 0 ? picture.feed(pass) : pass))
    return chain
  }, [gl, scene, camera, ao, bloom, antialias, lighting])

  useLayoutEffect(() => {
    finishing.composer = composer
    return () => { finishing.composer = null }
  }, [composer])

  useEffect(() => {
    composer.setPixelRatio(dpr)
    composer.setSize(width, height)
  }, [composer, width, height, dpr])
  useEffect(() => () => {
    composer.passes.forEach(pass => pass.dispose())
    composer.dispose()
  }, [composer])

  useFrame((_, delta) => composer.render(delta), TAKES_OVER)
  return null
}
