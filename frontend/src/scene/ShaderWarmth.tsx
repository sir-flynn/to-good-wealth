import { useThree } from '@react-three/fiber'
import { useLayoutEffect } from 'react'
import { Mesh, type Object3D, Texture, type WebGLRenderer } from 'three'
import { dreamStandIn } from '../models/dreams/load/standIn'
import { useQuality } from '../settings/quality'
import { useSettings } from '../settings/store'
import { compileFor, elsewhere, nextTask } from './compile'
import { finishes } from './effects/composeFinish'
import { compileFinishing } from './effects/finishingShaders'
import { shadowsMatch } from './shadowType'

function texturesIn(scene: Object3D): Set<Texture> {
  const found = new Set<Texture>()
  scene.traverse(object => {
    if (!(object instanceof Mesh)) return
    for (const material of [object.material].flat()) {
      for (const value of Object.values(material)) if (value instanceof Texture && value.image) found.add(value)
    }
  })
  return found
}

/** Has three look up what each shader takes, for which it waits on the graphics card, here rather than all in the first frame. */
async function meetShaders(gl: WebGLRenderer, wanted: () => boolean) {
  for (const program of [...(gl.info.programs ?? [])]) {
    if (!wanted()) return
    program.getUniforms()
    await nextTask()
  }
}

/** One at a time, so that no single task holds up the page. */
async function upload(gl: WebGLRenderer, scene: Object3D, wanted: () => boolean) {
  for (const texture of texturesIn(scene)) {
    if (!wanted()) return
    gl.initTexture(texture)
    await nextTask()
  }
}

/**
 * Holds the last picture while the graphics card prepares the shaders and textures of a new scene or level. Drawing before
 * they are ready would freeze the whole page, panels included.
 */
export function ShaderWarmth({ onHold }: { onHold: (holding: boolean) => void }) {
  const level = useSettings(s => s.drawnQuality)
  const quality = useQuality()
  const offScreen = finishes(quality)
  const gl = useThree(s => s.gl)
  const scene = useThree(s => s.scene)
  const camera = useThree(s => s.camera)

  useLayoutEffect(() => {
    let wanted = true
    const dreams = dreamStandIn(quality)
    const target = offScreen ? elsewhere : null
    onHold(true)
    const prepare = async () => {
      try {
        // Every material's shader depends on the sky's light map, and on the kind of shadow, which the canvas changes a little later.
        while (wanted && (!scene.environment || !shadowsMatch(gl, quality))) await nextTask()
        await Promise.all([compileFor(target, gl, scene, camera), compileFor(target, gl, dreams.models, camera, scene), compileFinishing(gl, camera, elsewhere)])
        await meetShaders(gl, () => wanted)
        await upload(gl, scene, () => wanted)
      } finally {
        if (wanted) onHold(false)
      }
    }
    void prepare()
    return () => {
      wanted = false
      dreams.dispose()
    }
  }, [level, offScreen, quality, gl, scene, camera, onHold])

  return null
}
