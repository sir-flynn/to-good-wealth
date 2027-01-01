import { MeshStandardMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'

/** Whoever wears it: skin and shoes as they are, and cloth with a few folds that run askew, lit as folds are. They fade before they are finer than a dot. */
export const dressed = () => finish('dressed', new MeshStandardMaterial({ roughness: 0.9, vertexColors: true, envMapIntensity: 0.8 }), {
  vertex: {
    '#include <common>': '#include <common>\nattribute float soft;varying float vSoft;varying vec3 vAt,vRight,vUp;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvSoft=soft;vAt=position;vRight=vec3(1.,0.,0.);\n#ifdef USE_INSTANCING\nvRight=mat3(instanceMatrix)*vRight;\n#endif\nvRight=normalize(normalMatrix*vRight);vUp=normalize(normalMatrix*vec3(0.,1.,0.));',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying float vSoft;varying vec3 vAt,vRight,vUp;${NOISE}float folds(vec3 p){vec2 q=vec2(p.x*3.+p.z*2.+p.y*2.5,p.y*9.+p.x*5.-p.z*3.);return vn(q)*.7+vn(q*vec2(1.9,2.1)+5.)*.3;}`,
    '#include <normal_fragment_maps>': `{float near=clamp(1.5-fwidth(vAt.y)*60.,0.,1.)*vSoft;if(near>0.){float h=folds(vAt);vec2 d=vec2(folds(vAt+vec3(.02,0.,0.)),folds(vAt+vec3(0.,.02,0.)))-h;normal=normalize(normal-(vRight*d.x+vUp*d.y)*1.5*near);}}`,
  },
})
