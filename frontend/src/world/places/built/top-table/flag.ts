import { DoubleSide, MeshStandardMaterial, PlaneGeometry } from 'three'
import { finish } from '../../kit/finishes/patch'
import { fromGeometry, type Shape } from '../../kit/shape'

export const WIDE = 3.6
/** The flag of the United States, tied to its pole along one side. */
export const cloth = (): Shape => fromGeometry(new PlaneGeometry(WIDE, WIDE / 1.9, 16, 6).translate(WIDE / 2 + 0.1, 0, 0))

/** Thirteen stripes, and fifty stars in nine rows of six and five by turns, moving in the wind. */
export const starsAndStripes = (uTime: { value: number }) => finish('stars and stripes', new MeshStandardMaterial({ side: DoubleSide, roughness: 0.8 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;varying vec2 vF;varying float vFold;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvF=uv;vFold=cos(uv.x*8.-uTime*5.);transformed.z+=sin(uv.x*8.-uTime*5.)*.3*uv.x;transformed.y+=-uv.x*uv.x*.5+sin(uv.x*5.-uTime*4.)*.08*uv.x;',
  },
  fragment: {
    '#include <common>': '#include <common>\nvarying vec2 vF;varying float vFold;',
    '#include <color_fragment>': `{vec3 red=vec3(.45,.012,.03),white=vec3(.86),blue=vec3(.012,.025,.13);vec3 c=mod(floor(vF.y*13.),2.)<.5?red:white;
      if(vF.x<.4&&vF.y>.4615){c=blue;vec2 g=vec2(vF.x/.4*12.,(vF.y-.4615)/.5385*10.);vec2 i=floor(g+.5);vec2 d=(g-i)*vec2(.4*1.9/12.,.5385/10.);
        if(mod(i.x+i.y,2.)<.5&&i.x>.5&&i.x<11.5&&i.y>.5&&i.y<9.5&&length(d)<.0205*1.0)c=white;}
      diffuseColor.rgb=c*(.86+.14*vFold);}`,
  },
})
