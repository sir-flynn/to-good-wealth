import { DoubleSide, MeshStandardMaterial, Vector3, type DataTexture } from 'three'
import { BLOCKS } from '../weights'
import { SPAN } from './fromAbove'
import { patched } from './patched'
import { COLOUR, HELP, SHADE } from './surface'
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
  /** The corner after the last of the shared piece, and then of what is owned on each block and of its neighbours. */
  uEnds: { value: number[] }
}

const HEAD = `
varying vec4 vInk;varying vec3 vL;varying vec3 vNL;varying vec2 vQ;varying vec4 vD;`

/** The one material everything in a town is drawn with. `steps` is how far the light is followed for shade; none leaves only the soft shade. */
export function townMaterial({ map, paint, steps }: { map: DataTexture; paint: DataTexture; steps: number }) {
  const light: TownLight = { uMap: { value: map }, uPaint: { value: paint }, uWords: { value: wordSheet() }, uSun: { value: new Vector3(0.5, 0.6, 0.3).normalize() }, uClock: { value: 0 }, uLamps: { value: 1 }, uSunk: { value: Array<number>(BLOCKS).fill(0) }, uEnds: { value: Array<number>(1 + 2 * BLOCKS).fill(0) } }
  const material = new MeshStandardMaterial({ roughness: 0.9, side: DoubleSide })
  const metres = (map.image.width as number) / SPAN
  material.defines = {
    ...material.defines, STEPS: Math.round(steps),
    STRIDE: (71 ** (1 / Math.max(1, steps))).toFixed(3), GRAIN: (metres / 7.53).toFixed(3), LEVEL: Math.log2(metres / 7.53).toFixed(2),
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, light)
    shader.vertexShader = patched(shader.vertexShader, [
      ['#include <common>', `#include <common>
attribute vec4 info;attribute vec4 ink;uniform float uClock;uniform float uSunk[${BLOCKS}];uniform int uEnds[${1 + 2 * BLOCKS}];${HEAD}`],
      ['#include <begin_vertex>', `vec3 transformed=position;
vL=position/256.;vNL=normal;vQ=uv/128.;vD=vec4(info.xyz/256.,info.w/64.);vInk=vec4(ink.rgb*ink.rgb,ink.w);
float made=floor(ink.w*255.+.5);
if(made<.5&&vD.w>.5)vL.y+=sin(uClock*1.1+vD.z)*.09;
if(abs(made-12.)<.5&&vD.w>.5){float k=min(1.,vQ.x*.5);vL+=normal*sin(uClock*2.6-vQ.x*1.5+vD.z)*k*.3*vD.w;}
transformed=vL*256.;
if(gl_VertexID>=uEnds[0])for(int i=0;i<${2 * BLOCKS};i++)if(gl_VertexID<uEnds[i+1]){transformed.y-=uSunk[i%${BLOCKS}]*256.;break;}`],
    ])
    shader.fragmentShader = patched(shader.fragmentShader, [
      ['#include <common>', `#include <common>
uniform sampler2D uMap,uPaint,uWords;uniform vec3 uSun;uniform float uClock,uLamps;${HEAD}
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
  return { material, light }
}
