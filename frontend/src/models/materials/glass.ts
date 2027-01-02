import { type IUniform, MeshStandardMaterial, ShaderChunk } from 'three'
import { wetGlass } from '../../environment/rainwater/wetProp'
import { wetten } from '../../environment/rainwater/wetten'
import type { Preset } from '../../settings/quality'

const CLEAR = /* glsl */ `
float facing = abs(dot(normal, normalize(vViewPosition)));
diffuseColor.a = mix(diffuseColor.a * (1. - .8 * uByDay), .62 - .2 * uByDay, pow(1. - facing, 3. + uByDay));
#include <opaque_fragment>
`

/** Float glass is never quite flat, so what it mirrors bends a little from place to place. */
const BENT = /* glsl */ `
vec2 pane = vec2(vPane.x + vPane.z, vPane.y) * 5.;
vec2 bend = vec2(sin(pane.y * 2.3 + sin(pane.x * 1.7) * 1.4), sin(pane.x * 2.9 + sin(pane.y * 1.3) * 1.7)) * .012;
normal = normalize(normal + (viewMatrix * vec4(bend.x, bend.y, bend.x, 0.)).xyz);
`

// Both faces of a pane reflect, a twelfth of the light head on and nearly all of it along the surface. The rest passes through, so
// the pane covers what is behind it by just as much as it reflects.
const MIRRORING = /* glsl */ `
float facing = saturate(abs(dot(normal, normalize(vViewPosition))));
float mirrored = mix((diffuseColor.a - .01) * (1. - .6 * uByDay), 1., pow(1. - facing, 5.)); // rain running down it adds to how solid it is
#ifdef USE_ENVMAP
vec3 seen = getIBLRadiance(normalize(vViewPosition), faceDirection * normal, .05);
#else
vec3 seen = vec3(0.); // the sky has not been drawn yet
#endif
float tinted = (.05 + .05 * (1. - facing)) * (1. - .8 * uByDay);
diffuseColor.a = mirrored + tinted * (1. - mirrored);
vec3 glint = reflectedLight.directSpecular / (1. + max(reflectedLight.directSpecular.r, reflectedLight.directSpecular.b));
outgoingLight = (seen * mirrored + diffuseColor.rgb * .05 * tinted + glint * .6) / diffuseColor.a;
#include <opaque_fragment>
`

/** The live lamps of the house stand close before its glass, where each would be seen as a spark that hangs in the air. */
export const WITHOUT_LAMPS = ShaderChunk.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )', '0')

/** How far the day is up, 0 to 1, for the walls of glass: then they are clear, and show the sky only along their surface. The house says so. */
export const wallsByDay: IUniform<number> = { value: 0 }
const NEVER: IUniform<number> = { value: 0 }
const BY_DAY = '#include <common>\nuniform float uByDay;'

/** `film` is how much of the sky it lays over what is seen straight through it. */
const pane = (film: number) => new MeshStandardMaterial({ color: '#cbb6d6', roughness: 0.04, transparent: true, opacity: film, depthWrite: false })

function createClear(film: number, byDay: IUniform<number>): MeshStandardMaterial {
  const glass = pane(film)
  glass.customProgramCacheKey = () => 'model-glass'
  glass.onBeforeCompile = (shader) => {
    shader.uniforms.uByDay = byDay
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', BY_DAY).replace('#include <lights_fragment_begin>', WITHOUT_LAMPS).replace('#include <opaque_fragment>', CLEAR)
  }
  return glass
}

function createMirroring(film: number, byDay: IUniform<number>): MeshStandardMaterial {
  const glass = pane(film)
  glass.customProgramCacheKey = () => 'model-glass-finest'
  glass.onBeforeCompile = (shader) => {
    shader.uniforms.uByDay = byDay
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPane;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane = position;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `${BY_DAY}\nvarying vec3 vPane;`)
      .replace('#include <lights_fragment_begin>', WITHOUT_LAMPS)
      .replace('#include <normal_fragment_maps>', BENT)
      .replace('#include <opaque_fragment>', MIRRORING)
  }
  return glass
}

const both = (film: number, byDay: IUniform<number>) => ({ clear: wetten(createClear(film, byDay), wetGlass), mirroring: wetten(createMirroring(film, byDay), wetGlass) })
/** Windows with nothing much behind them, and the walls of glass that rooms are looked into through, where the same film would hide them by day, and what is of glass within them. */
const GLASS = { windows: both(0.09, NEVER), walls: both(0.045, wallsByDay), rooms: both(0.09, wallsByDay) }

/** Clear when looked through, reflective when seen along its surface. Shared by every model. */
export const glassFor = (surface: Preset['surface'], use: keyof typeof GLASS = 'windows'): MeshStandardMaterial => GLASS[use][surface === 'finest' ? 'mirroring' : 'clear']
