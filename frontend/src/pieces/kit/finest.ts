import { type Color, MeshPhysicalMaterial } from 'three'
import { BRASS, DUSK, OWN_GLOW, shade, SMOKED, trimFor } from './colours'
import type { Finish } from './finishes'

const HEAD = /* glsl */ `
varying vec3 vPiece;
float speck(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
`

/** Flakes of metal lie at every angle under the lacquer and glint one at a time. They fade before they are finer than a pixel. */
const FLAKES = /* glsl */ `
vec3 flake = floor(vPiece * 420.);
float flakeSeen = 1. - smoothstep(.25, .8, length(fwidth(vPiece)) * 420.);
vec3 lean = vec3(speck(flake), speck(flake + 17.), speck(flake + 43.)) - .5;
normal = normalize(normal + lean * .2 * flakeSeen);
`

/** Under the midday sun a clear highlight would bloom and hide the colour of the piece. */
const TAMED = /* glsl */ `
reflectedLight.directSpecular /= 1. + max(reflectedLight.directSpecular.r, max(reflectedLight.directSpecular.g, reflectedLight.directSpecular.b));
clearcoatSpecularDirect /= 1. + .7 * max(clearcoatSpecularDirect.r, max(clearcoatSpecularDirect.g, clearcoatSpecularDirect.b));
`

interface Lacquer { roughness: number; metalness?: number; clearcoat: number; flakes?: boolean }

function lacquered(color: Color, { roughness, metalness = 0, clearcoat, flakes = false }: Lacquer): MeshPhysicalMaterial {
  const material = new MeshPhysicalMaterial({ color, roughness, metalness, clearcoat, clearcoatRoughness: 0.07 })
  material.customProgramCacheKey = () => `lacquered-${flakes}`
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPiece;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPiece = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}`)
      .replace('#include <normal_fragment_maps>', flakes ? FLAKES : '')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${TAMED}`)
  }
  return material
}

/** Pieces as a collector's models: metallic paint under deep lacquer, polished brass and dark glass. */
export function makeFinest(colour: string): Record<Finish, MeshPhysicalMaterial> {
  const paint = lacquered(shade(colour), { roughness: 0.42, metalness: 0.3, clearcoat: 1, flakes: true })
  paint.emissive.copy(paint.color)
  paint.emissiveIntensity = OWN_GLOW
  return {
    paint,
    dusk: lacquered(shade(DUSK), { roughness: 0.6, clearcoat: 0.35 }),
    plaster: lacquered(trimFor(colour), { roughness: 0.5, clearcoat: 0.6 }),
    metal: lacquered(shade(BRASS), { roughness: 0.2, metalness: 1, clearcoat: 0 }),
    glass: lacquered(shade(SMOKED), { roughness: 0.08, clearcoat: 1 }),
  }
}
