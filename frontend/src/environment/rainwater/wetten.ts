import type { IUniform, Material } from 'three'
import { lastPicture } from './lastPicture'
import { waterMirror } from './shaders/mirror'
import { waterHead, waterSurface, waterVertexBody, waterVertexHead } from './shaders/surface'
import { followWaterGrade, waterGrade } from './waterGrade'
import { waterUniforms } from './waterUniforms'

/** A kind of surface: `waterGround(place, face, rise)` in GLSL, from a point and normal of the model and how far it faces up. */
export interface Ground {
  name: string
  glsl: string
  /** Anything more to do to the surface once the water is on it. */
  after?: string
  uniforms?: Record<string, IUniform>
}

const AFTER_NORMALS = '#include <lights_physical_fragment>'
const AFTER_LIGHTS = '#include <lights_fragment_end>'

/**
 * Makes a standard material take rain, on top of whatever its shader already does, so call it last. It costs one test of a
 * number while everything is dry, and holds only the water that the level draws.
 */
export function wetten<M extends Material>(material: M, { name, glsl, after = '', uniforms }: Ground): M {
  const before = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => `${key} wet ${name} ${waterGrade()}`
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    Object.assign(shader.uniforms, waterUniforms, lastPicture, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n#define WATER_GRADE ${waterGrade()}\n${waterVertexHead}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${waterVertexBody}`)
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `#define WATER_GRADE ${waterGrade()}\n${waterHead}\n${glsl}\nvoid main() {`)
      .replace(AFTER_NORMALS, `${waterSurface}\n${after}\n${AFTER_NORMALS}`)
      .replace(AFTER_LIGHTS, `${AFTER_LIGHTS}\n${waterMirror}`)
  }
  followWaterGrade(material)
  return material
}
