import { DoubleSide, MeshStandardMaterial } from 'three'
import type { BufferGeometry, IUniform } from 'three'
import type { Preset } from '../../settings/quality'
import { FINEST_COLOUR, FINEST_HEAD, FINEST_LIGHT, FINEST_NORMAL, FINEST_ROUGHNESS } from './finest.glsl'
import {
  FRAGMENT_COLOUR, FRAGMENT_EMISSIVE, FRAGMENT_HEAD, FRAGMENT_LIGHT, FRAGMENT_METALNESS, FRAGMENT_NORMAL, FRAGMENT_ROUGHNESS, VERTEX_BODY, VERTEX_HEAD,
} from './solid.glsl'
import { type Shade, shaded } from './shade'
import { wetModel } from './wetModel'

export type Detail = 'low' | 'high'

export interface SolidMaterial {
  material: MeshStandardMaterial
  /** 0 to 1: how brightly every lamp in the model burns. */
  lamps: IUniform<number>
  /** Where its light comes from, if it finds its own shade. */
  lightFrom: Shade['from'] | null
  /** Tells the rain and the shade which model this is, for what its roofs keep dry and dark. */
  shelter: (geometry: BufferGeometry) => void
}

/** Seconds, shared by the pools of every model. */
export const waterTime: IUniform<number> = { value: 0 }

/**
 * One material draws every opaque part of a model: colour, roughness, metalness, glow and pattern come from its vertices.
 * Instances share a compiled program and differ only in their lamps. The finest surface adds relief to the same patterns. `grain` sets the texture scale, larger for smaller models.
 * `shade` is the number of steps in which it finds its own shade, for a model beyond the reach of the shadow map.
 */
export function createSolidMaterial(detail: Detail, surface: Preset['surface'], grain: number, shade = 0): SolidMaterial {
  const finest = surface === 'finest'
  const also = (extra: string) => (finest ? extra : '')
  const lamps: IUniform<number> = { value: 0 }
  const material = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide })
  if (detail === 'high') material.defines = { ...material.defines, FINE_GRAIN: '' }
  material.customProgramCacheKey = () => `model-solid-${detail}-${finest}`
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLamps = lamps
    shader.uniforms.uTime = waterTime
    shader.uniforms.uGrain = { value: grain }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_BODY}`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_HEAD}${also(FINEST_HEAD)}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAGMENT_COLOUR}${also(FINEST_COLOUR)}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${FRAGMENT_ROUGHNESS}${also(FINEST_ROUGHNESS)}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\n${FRAGMENT_METALNESS}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${FRAGMENT_NORMAL}${also(FINEST_NORMAL)}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${FRAGMENT_LIGHT}${also(FINEST_LIGHT)}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAGMENT_EMISSIVE}`)
  }
  const own = shade > 0 ? shaded(material, shade) : null
  const wet = wetModel(material, grain)
  const shelter = (geometry: BufferGeometry) => {
    wet(geometry)
    own?.cast(geometry)
  }
  return { material, lamps, lightFrom: own?.from ?? null, shelter }
}
