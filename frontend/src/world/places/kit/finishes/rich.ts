import { type Material, ShaderChunk, Vector2, Vector3, Color, type Texture, type WebGLProgramParametersWithUniforms } from 'three'
import { patch, type Shared } from './patch'

/**
 * Light thrown up a wall by lamps that nobody sees, without the cost of a lamp for each: it falls on whatever stands within a box, weaker
 * with height. Metres in the building's own axes.
 */
export interface Wash {
  low: readonly [u: number, y: number, v: number]
  high: readonly [u: number, y: number, v: number]
  /** The way the light goes: [0, 0.6, -1] shines north and upwards. */
  way: readonly [u: number, y: number, v: number]
  colour: string
  strength: number
  /** Metres of height in which it fades to a third. */
  fades: number
}
export const WASHES = 4

/** What makes the materials of one place richer than the plain ones, the same for all of them. */
export interface Rich {
  uLit: Shared[string]
  washes: readonly Wash[]
  /** How dark each dot of the picture is in its corners, drawn before the picture itself. Null where the level has none. */
  corners: { shade: { value: Texture | null }; size: { value: Vector2 } } | null
  /** The share of the sun that reaches it, where no shadow holds any of it back. Null where there are shadows. */
  sunLeft?: Shared[string] | null
  /** Whether a low sun glares on it where it lies flat, which the shadows of trees and houses would hold back. */
  glares?: boolean
}

const SUN = 'getDirectionalLightInfo( directionalLight, directLight );'
/** Lets the sun down on ground and leaves, and no other light: a low one would reach through every tree, and turn grass brown and drives red. */
const lessSun = () => patch(ShaderChunk.lights_fragment_begin, { [SUN]: `${SUN}directLight.color*=uSunLeft;` })

/** Adds the washes and the shade of corners to a material, on top of whatever its finish does. */
export function enrich<T extends Material>(material: T, { uLit, washes, corners, sunLeft = null, glares = true }: Rich): T {
  const some = washes.slice(0, WASHES)
  if (!some.length && !corners && !sunLeft && glares) return material
  const n = some.length
  const uniforms: Shared = {
    ...(n && {
      uLit, wLow: { value: some.map(({ low }) => new Vector3(...low)) }, wHigh: { value: some.map(({ high }) => new Vector3(...high)) }, wWay: { value: some.map(({ way }) => new Vector3(...way).normalize().negate()) },
      wGlow: { value: some.map(({ colour, strength }) => new Color(colour).multiplyScalar(strength)) }, wFades: { value: some.map(({ fades }) => fades) },
    }),
    ...(corners && { cShade: corners.shade, cSize: corners.size }),
    ...(sunLeft && { uSunLeft: sunLeft }),
  }
  const before = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, gl) => {
    before(shader, gl)
    Object.assign(shader.uniforms, uniforms)
    if (n) {
      shader.vertexShader = patch(shader.vertexShader, {
        'void main() {': 'varying vec3 vWash,vWashN;\nvoid main() {',
        '#include <beginnormal_vertex>': '#include <beginnormal_vertex>\nvWashN=objectNormal;',
        '#include <project_vertex>': `vWash=transformed;\n#ifdef USE_INSTANCING\nvWash=(instanceMatrix*vec4(transformed,1.)).xyz;vWashN=mat3(instanceMatrix)*vWashN;\n#endif\n#include <project_vertex>`,
      })
    }
    const told = `${n ? `varying vec3 vWash,vWashN;${'uLit' in shader.uniforms && shader.fragmentShader.includes('uniform float uLit') ? '' : 'uniform float uLit;'}uniform vec3 wLow[${n}],wHigh[${n}],wWay[${n}],wGlow[${n}];uniform float wFades[${n}];` : ''}${corners ? 'uniform sampler2D cShade;uniform vec2 cSize;' : ''}${sunLeft ? 'uniform float uSunLeft;' : ''}`
    if (!glares) shader.fragmentShader = patch(shader.fragmentShader, {
      '#include <lights_fragment_end>': '#include <lights_fragment_end>\nreflectedLight.directSpecular*=mix(1.,.1,smoothstep(.6,.9,dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)));',
    })
    shader.fragmentShader = patch(shader.fragmentShader, {
      'void main() {': `${told}\nvoid main() {`,
      ...(sunLeft && { '#include <lights_fragment_begin>': lessSun() }),
      ...(n && {
        '#include <lights_fragment_end>': `#include <lights_fragment_end>\n{vec3 wn=normalize(vWashN);for(int i=0;i<${n};i++){vec3 a=smoothstep(wLow[i]-.4,wLow[i]+.4,vWash)*(1.-smoothstep(wHigh[i]-.4,wHigh[i]+.4,vWash));
          reflectedLight.directDiffuse+=diffuseColor.rgb*wGlow[i]*(a.x*a.y*a.z*uLit*max(0.,dot(wn,wWay[i])*.8+.2)*exp(-max(0.,vWash.y-wLow[i].y)/wFades[i]));}}`,
      }),
      ...(corners && {
        '#include <aomap_fragment>': '#include <aomap_fragment>\n{float shade=texture2D(cShade,gl_FragCoord.xy/cSize).r;reflectedLight.indirectDiffuse*=shade;reflectedLight.indirectSpecular*=shade;reflectedLight.directDiffuse*=mix(1.,shade,.35);}',
      }),
    })
  }
  material.customProgramCacheKey = () => `${key} rich ${n} ${corners ? 1 : 0}${sunLeft ? ' less sun' : ''}${glares ? '' : ' no glare'}`
  return material
}
