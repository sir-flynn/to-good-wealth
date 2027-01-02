import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial, Vector3, Vector4, type DataTexture } from 'three'
import { K, OPENING } from '../kit/inks'
import type { Lot } from '../plans/plan'
import { BLOCKS } from '../weights'
import { SPAN } from './fromAbove'
import { patched } from './patched'
import { COLOUR, HELP, HOLED, SHADE } from './surface'
import { wordSheet } from './words'

export interface TownLight {
  uMap: { value: DataTexture }
  uPaint: { value: DataTexture }
  uWords: { value: DataTexture }
  /** Where the light comes from, as the town sees it. */
  uSun: { value: Vector3 }
  /** Seconds, for boats, flags and washing. */
  uClock: { value: number }
  /** Evening light in the windows and streets, 0 to 1. */
  uLamps: { value: number }
  /** Metres that each of the twelve blocks is lowered into the ground, for one that is arriving or going. */
  uSunk: { value: number[] }
  /** How many blocks are lowered at all, and of each: the middle of its ground and the way it is turned, and half its width, half its depth and the metres. */
  uPits: { value: number }
  uPit: { value: Vector4[] }
  uPitOf: { value: Vector3[] }
  /** The corner after the last of the shared piece, and then of what is owned on each block and of its neighbours. */
  uEnds: { value: number[] }
}

const HEAD = `
varying vec4 vInk;varying vec3 vL;varying vec3 vNL;varying vec2 vQ;varying vec4 vD;`
const CORNERS = `
attribute vec4 info;attribute vec4 ink;uniform float uClock;uniform float uSunk[${BLOCKS}];uniform int uEnds[${1 + 2 * BLOCKS}];invariant gl_Position;`
/** Where a corner is, with boats, flags and washing moving, and lowered blocks out of sight. Both materials must work it out in the same words, or they would not agree on what is in front. */
const PLACE = `vec3 transformed=position;
vL=position/256.;vQ=uv/128.;vD=vec4(info.xyz/256.,info.w/64.);
float made=floor(ink.w*255.+.5);
if(made<.5&&vD.w>.5)vL.y+=sin(uClock*1.1+vD.z)*.09;
if(abs(made-12.)<.5&&vD.w>.5){float k=min(1.,vQ.x*.5);vL+=normal*sin(uClock*2.6-vQ.x*1.5+vD.z)*k*.3*vD.w;}
transformed=vL*256.;
if(gl_VertexID>=uEnds[0])for(int i=0;i<${2 * BLOCKS};i++)if(gl_VertexID<uEnds[i+1]){transformed.y-=uSunk[i%${BLOCKS}]*256.;break;}`

/**
 * Lays down how far away a town is, before it is painted. Paint is dear and a town stands three or four deep, so painting only what is in front
 * saves time and gives the same picture. What has holes in it is left out. How much it saves depends on the view and the card: see README.md.
 */
function firstMaterial({ uClock, uSunk, uEnds }: TownLight) {
  const material = new MeshBasicMaterial({ side: DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uClock, uSunk, uEnds })
    shader.vertexShader = patched(shader.vertexShader, [
      ['#include <common>', `#include <common>${CORNERS}`],
      ['#include <begin_vertex>', `vec3 vL;vec2 vQ;vec4 vD;${PLACE}`],
      ['#include <fog_vertex>', `#include <fog_vertex>
float opening=mod(floor(vD.w+.5),128.);
if(${HOLED.kinds.map((name) => `made==${K[name]}.`).join('||')}||made==${K.window}.&&(${HOLED.openings.map((name) => `opening==${OPENING[name]}.`).join('||')}))gl_Position=vec4(2.,2.,2.,1.);`],
    ])
    shader.fragmentShader = 'void main(){gl_FragColor=vec4(0.);}'
  }
  material.customProgramCacheKey = () => 'town first'
  return material
}

/** The one material everything in a town is painted with, and the one that goes `first`: see inTwoCalls in handOver.ts. `steps` is how far the light is followed for shade; none leaves only the soft shade. */
export function townMaterial({ map, paint, steps }: { map: DataTexture; paint: DataTexture; steps: number }) {
  const light: TownLight = { uMap: { value: map }, uPaint: { value: paint }, uWords: { value: wordSheet() }, uSun: { value: new Vector3(0.5, 0.6, 0.3).normalize() }, uClock: { value: 0 }, uLamps: { value: 1 }, uSunk: { value: Array<number>(BLOCKS).fill(0) }, uPits: { value: 0 }, uPit: { value: Array.from({ length: BLOCKS }, () => new Vector4()) }, uPitOf: { value: Array.from({ length: BLOCKS }, () => new Vector3()) }, uEnds: { value: Array<number>(1 + 2 * BLOCKS).fill(0) } }
  const material = new MeshStandardMaterial({ roughness: 0.9, side: DoubleSide })
  const metres = (map.image.width as number) / SPAN
  material.defines = {
    ...material.defines, STEPS: Math.round(steps),
    STRIDE: (71 ** (1 / Math.max(1, steps))).toFixed(3), GRAIN: (metres / 7.53).toFixed(3), LEVEL: Math.log2(metres / 7.53).toFixed(2),
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light)
    shader.vertexShader = patched(shader.vertexShader, [
      ['#include <common>', `#include <common>${CORNERS}${HEAD}`],
      ['#include <begin_vertex>', `${PLACE}
vNL=normal;vInk=vec4(ink.rgb*ink.rgb,ink.w);`],
    ])
    shader.fragmentShader = patched(shader.fragmentShader, [
      ['#include <common>', `#include <common>
uniform sampler2D uMap,uPaint,uWords;uniform vec3 uSun;uniform float uClock,uLamps;uniform int uPits;uniform vec4 uPit[${BLOCKS}];uniform vec3 uPitOf[${BLOCKS}];${HEAD}
vec3 tGlow;float tRough;float tShade;float tAo;float tFar;float tPane=0.;${HELP}`],
      ['#include <color_fragment>', COLOUR],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor=tRough;'],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
${SHADE}
reflectedLight.directDiffuse*=mix(.16,1.,tShade);reflectedLight.directSpecular*=tShade;reflectedLight.indirectDiffuse*=tAo;reflectedLight.indirectSpecular*=tAo*tAo;`],
      ['vec3 totalSpecular', 'totalEmissiveRadiance+=tGlow;\nvec3 totalSpecular'],
    ])
  }
  material.customProgramCacheKey = () => 'town'
  return { material, first: firstMaterial(light), light }
}

/**
 * Takes the shade and the lamplight of lowered blocks off the ground. Both are in the pictures of the whole town, which know nothing of a block that is
 * out of sight. `metres` is how far each is down.
 */
export function dig({ uPits, uPit, uPitOf }: Pick<TownLight, 'uPits' | 'uPit' | 'uPitOf'>, lots: readonly Pick<Lot, 'at' | 'turn' | 'wide' | 'deep'>[], metres: readonly number[]) {
  uPits.value = 0
  lots.forEach(({ at: [x, z], turn, wide, deep }, i) => {
    if (!(metres[i] > 0)) return
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)]
    uPit.value[uPits.value].set(x - (sin * deep) / 2, z - (cos * deep) / 2, cos, sin)
    uPitOf.value[uPits.value++].set(wide / 2, deep / 2, metres[i])
  })
}
