import { Color, DoubleSide, MeshStandardMaterial } from 'three'
import { finish } from '../../kit/finishes/patch'

const rgb = (hex: string) => `vec3(${new Color(hex).toArray().map((each) => each.toFixed(4)).join()})`

/** A cloth that stands out in a sea wind. */
const flying = (name: string, uTime: { value: number }, fast: number, wave: number, colour: string) => finish(name, new MeshStandardMaterial({ side: DoubleSide, roughness: 0.85 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;varying vec2 vF;varying float vFold;',
    '#include <begin_vertex>': `#include <begin_vertex>\n{float t=uv.x*7.-uTime*${fast.toFixed(1)};vF=uv;vFold=cos(t)*uv.x;transformed.z+=sin(t)*${wave.toFixed(2)}*uv.x;transformed.y+=sin(t*.7+1.)*${(wave * 0.3).toFixed(3)}*uv.x-uv.x*uv.x*${(wave * 0.5).toFixed(3)};}`,
  },
  fragment: { '#include <common>': '#include <common>\nvarying vec2 vF;varying float vFold;', '#include <color_fragment>': `{${colour}diffuseColor.rgb=c*(.88+.2*vFold);}` },
})

export const redFlag = (uTime: { value: number }) => flying('red flag', uTime, 8, 0.1, `vec3 c=${rgb('#b01d1c')};`)
/** The flag of Scotland: a white cross from corner to corner on blue. */
export const saltire = (uTime: { value: number }) => flying('saltire', uTime, 6, 0.3, `float d=min(abs(vF.x-vF.y),abs(vF.x-1.+vF.y))*.85;vec3 c=mix(${rgb('#e9e7df')},${rgb('#1f4f96')},smoothstep(.085,.085+fwidth(d)+.001,d));`)
/** A flag of one colour, which comes with it. */
export const plainFlag = (uTime: { value: number }) => flying('plain flag', uTime, 6, 0.16, 'vec3 c=diffuseColor.rgb;\n#ifdef USE_COLOR\nc*=vColor.rgb;\n#endif\n')
