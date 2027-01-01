import { MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three'
import { finish, NOISE, type Shared } from './patch'

/** Hands on how far along and up its face a point lies, in metres, as `vM`. */
export const METRES = { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' }

/** What is added to it, as GLSL: to what comes before its own code, its colour, its roughness and its own light. `more` changes any other part. */
export interface Drawn { extra?: string; pixels?: string; rough?: string; glow?: string; more?: Record<string, string>; uniforms?: Shared }

/** A finish that takes its colour from its faces, and a pattern over their metres from a few lines of GLSL. */
export const drawn = (name: string, about: MeshStandardMaterialParameters, { extra = '', pixels = '', rough = '', glow = '', more = {}, uniforms = {} }: Drawn = {}) =>
  finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, ...about }), {
    uniforms, vertex: METRES,
    fragment: {
      '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}${extra}`, '#include <color_fragment>': `#include <color_fragment>\n${pixels}`,
      ...(rough && { '#include <roughnessmap_fragment>': `#include <roughnessmap_fragment>\n${rough}` }), ...(glow && { '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n${glow}` }),
      ...more,
    },
  })
