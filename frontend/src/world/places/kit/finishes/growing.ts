import { DoubleSide, MeshStandardMaterial, type Texture } from 'three'
import { SHEET } from '../plants/leafSheet'
import { finish, NOISE, POINTS } from './patch'

/** Everything that grows. A leaf is lit as the crown it belongs to, from whichever side it is seen. */
export const leaves = (map: Texture) => finish('leaves', new MeshStandardMaterial({
  map, alphaTest: 0.42, alphaToCoverage: true, vertexColors: true, roughness: 0.82, side: DoubleSide, envMapIntensity: 0.85,
}), {
  fragment: {
    // far off, small leaves would melt away; their edges are kept, and the empty part of the sheet never darkens them
    '#include <map_fragment>': `vec4 leafy=texture2D(map,vMapUv);vec2 dots=vMapUv*vec2(${SHEET.width}.,${SHEET.height}.);float lod=max(0.,log2(max(length(dFdx(dots)),length(dFdy(dots)))));
      leafy.rgb/=max(leafy.a,.05);leafy.a=min(1.,leafy.a*(1.+lod*.24));diffuseColor*=leafy;`,
    '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
  },
})

export const hedge = () => finish('hedge', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), {
  vertex: POINTS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;${NOISE}`,
    '#include <color_fragment>': '#include <color_fragment>\n{vec2 q=vec2(vG.x+vG.z,vG.y*1.3+vG.z*.4);diffuseColor.rgb*=.55+.5*vn(q*3.)+.45*vn(q*11.);}',
  },
})

export const trunk = () => new MeshStandardMaterial({ color: '#6a5c4b', roughness: 0.9 })
