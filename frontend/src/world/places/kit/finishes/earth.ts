import { MeshStandardMaterial, type Texture, Vector2, Vector3, Vector4 } from 'three'
import type { Lie } from '../../../maps/where'
import type { Square } from '../land/plan'
import { finish, NOISE, POINTS } from './patch'

/** The three nearest maps of the place, the widest first. */
export type Nearest = readonly [NearMap, NearMap, NearMap]
export interface NearMap { look: Texture; lie: Texture; /** Metres from its middle to an edge. */ half: number; /** Where it lies about the place. */ about: Pick<Lie, 'x' | 'z' | 'step'>; /** How steep a slope it can hold. */ steep: number }

export interface Painted {
  /** The gardens, painted finely. */
  near: Texture
  /** And what lies round them. */
  far: Texture
  nearSquare: Square
  farSquare: Square
  /** The painting gives way to the maps, which show the same outlines, about this spot. */
  middle: readonly [x: number, z: number]
}

/** Metres from the middle of the painting, where it starts to give way and where it has. */
const [WHOLE, GONE] = [520, 900]
const square = ({ x, z, span }: Square) => new Vector3(x, z, span)

/** The ground: painted lawns and drives by the building, and the maps of the planet beyond, so that the two are one place. `sun` is where the low light comes from on the maps, east and north, and how strongly it shows a slope. `uLit` is 1 at dusk, when water on the maps is violet under the sky, and 0 by day. */
export const createEarth = (maps: Nearest, { near, far, nearSquare, farSquare, middle }: Painted, uLit = { value: 1 }) => {
  const sun = { value: new Vector3() }
  const [wide, mid, close] = maps
  const material = finish('earth', new MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.7 }), {
    uniforms: {
      nearMap: { value: near }, farMap: { value: far }, nearAt: { value: square(nearSquare) }, farAt: { value: square(farSquare) }, middle: { value: new Vector2(...middle) },
      bA4: { value: wide.look }, bA5: { value: mid.look }, bA6: { value: close.look }, bB5: { value: mid.lie }, bB6: { value: close.lie },
      bHalf: { value: new Vector3(wide.half, mid.half, close.half) }, bSteep: { value: new Vector2(mid.steep, close.steep) }, bSun: sun, fades: { value: new Vector2(WHOLE, GONE) },
      uLit, at4: { value: new Vector2(wide.about.x, wide.about.z) }, at5: { value: new Vector2(mid.about.x, mid.about.z) }, at6: { value: new Vector2(close.about.x, close.about.z) },
      by4: { value: new Vector4(...wide.about.step) }, by5: { value: new Vector4(...mid.about.step) }, by6: { value: new Vector4(...close.about.step) },
    },
    vertex: POINTS,
    fragment: {
      '#include <common>': `#include <common>\nvarying vec3 vG;uniform sampler2D nearMap,farMap,bA4,bA5,bA6,bB5,bB6;uniform vec3 nearAt,farAt,bSun,bHalf;uniform float uLit;uniform vec2 bSteep,middle,fades,at4,at5,at6;uniform vec4 by4,by5,by6;${NOISE}
      vec2 onPicture(vec2 q,vec2 at,vec4 by){vec2 m=at+q.x*by.xy+q.y*by.zw;return vec2(m.x,-m.y);}`,
      '#include <color_fragment>': `vec2 q=vG.xz;vec3 col;float beyond=smoothstep(fades.x,fades.y,length(q-middle));
      { // the maps of the wider country
        vec2 g4=onPicture(q,at4,by4),g5=onPicture(q,at5,by5),g6=onPicture(q,at6,by6),a=g5/bHalf.y*.5+.5,b=g6/bHalf.z*.5+.5;float e5=1.-smoothstep(.84,.985,max(abs(g5.x),abs(g5.y))/bHalf.y),e6=1.-smoothstep(.84,.985,max(abs(g6.x),abs(g6.y))/bHalf.z);
        vec4 c5=texture2D(bA5,a),c6=texture2D(bA6,b);col=pow(mix(mix(texture2D(bA4,g4/bHalf.x*.5+.5).rgb,c5.rgb,e5),c6.rgb,e6),vec3(2.2));float wet=smoothstep(.62,.88,mix(c5.a*e5,c6.a,e6));
        col*=1.12+.24*vn(q*.045)+.40*vn(q*.21)*(1.-clamp(length(fwidth(q))*.16,0.,1.));col=mix(col,mix(vec3(.07,.105,.13),vec3(.27,.23,.36),uLit),wet);
        vec2 s=mix((texture2D(bB5,a).rg*2.-1.00392)/bSteep.x*e5,(texture2D(bB6,b).rg*2.-1.00392)/bSteep.y,e6);col*=clamp(1.-dot(s,vec2(bSun.x,-bSun.y))*bSun.z,.35,1.7)/max(.6,.8+.4*vn(q*.02));
        float fine=1.-clamp(length(fwidth(q))*.35,0.,1.);col*=1.+(vn(q*.37)*.5+vn(q*.83+7.)*.5-.5)*.75*fine*beyond;
      }
      vec2 f=(q-farAt.xy)/farAt.z;float b=smoothstep(0.,.03,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));vec4 painted=texture2D(farMap,f);float laid=b*(1.-beyond);col=col*(.8+.4*vn(q*.02))*(1.-laid*painted.a)+painted.rgb*laid;
      vec2 n=(q-nearAt.xy)/nearAt.z;float a=smoothstep(0.,.02,min(min(n.x,1.-n.x),min(n.y,1.-n.y)));painted=texture2D(nearMap,n);col=col*(1.-a*painted.a)+painted.rgb*a;
      // grass, gravel and dust, close to
      float soft=1.-clamp(fwidth(q.x)*2.,0.,1.);float dirt=.7*(1.-clamp(length(fwidth(q))*22.,0.,1.));float grass=smoothstep(.0,.05,col.g-max(col.r,col.b));col*=.84+.2*vn(q*.11)+.14*vn(q*.9);
      col*=mix(1.,mix(1.03+dirt*(vn(q*31.)*1.3-.65),.7+.4*vn(q*mat2(.8,.6,-.6,.8)*26.)+.24*vn(q*mat2(.28,.96,-.96,.28)*11.3),grass),soft*.8);
      if(grass<.5&&a*painted.a>.5&&painted.r>.1){ // dark soil has no gravel on it
      col*=.9+.2*mix(.5,h21(floor(q*16.)),clamp(1.-length(fwidth(q))*9.,0.,1.));col=mix(col,vec3(.52,.36,.32),dirt*.6*smoothstep(.68,.8,vn(q*27.+9.)));}
      diffuseColor.rgb=col;`,
    },
  })
  return { material, sun }
}
