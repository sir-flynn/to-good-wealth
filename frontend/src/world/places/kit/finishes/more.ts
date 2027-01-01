import { DoubleSide, MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three'
import { drawn as ofMetres } from './drawn'
import { finish } from './patch'

// What the other places are built of. Each takes its colour from the faces, as those of masonry.ts do, so one finish does for many countries.

const drawn = (name: string, about: MeshStandardMaterialParameters, pixels = '', rough = '') => ofMetres(name, about, { pixels, rough })

/** Stone or brick under many coats of paint: all but smooth, with the faintest trace of its courses. */
export const painted = () => drawn('painted', { roughness: 0.62 }, `{float a=fwidth(vM.y)/.38;float c=fract(vM.y/.38);float j=smoothstep(.03+a,0.,min(c,1.-c))*clamp(1.-a*3.2,0.,1.);
  diffuseColor.rgb*=(.955+.06*vn(vec2(vM.x*.7,vM.y*.25)))*(1.-.035*j);}`)

/** Clean dressed stone in large blocks with fine joints: temples, town halls, terraces. */
export const ashlar = () => drawn('ashlar', { roughness: 0.8 }, `{vec2 q=vec2(vM.x/1.15,vM.y/.46);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q);float a=fwidth(vM.y)/.46;
  float j=max(smoothstep(.022+a,.0,min(c.y,1.-c.y)),smoothstep(.009+a*.4,.0,min(c.x,1.-c.x)))*clamp(1.-a*2.2,0.,1.);
  diffuseColor.rgb*=(.9+.16*h21(vec2(floor(q.x),r)))*(.93+.12*vn(vM*vec2(.8,.3)))*(1.-.3*j);}`)

/** Blocks with deep grooves between them, as the ground floors of great houses have. */
export const rusticated = () => drawn('rusticated', { roughness: 0.7 }, `{vec2 q=vec2(vM.x/1.2,vM.y/.52);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q);float a=fwidth(vM.y)/.52;
  float j=max(smoothstep(.07+a,.02,min(c.y,1.-c.y)),smoothstep(.03+a*.5,.008,min(c.x,1.-c.x)))*clamp(1.2-a*1.8,0.,1.);float lip=smoothstep(.16,.07,1.-c.y)*clamp(1.-a*3.,0.,1.);
  diffuseColor.rgb*=(.95+.07*vn(vM*.8))*(1.-.42*j)*(1.+.05*lip);}`)

/** Lime render washed with colour, faded by sun and rain. */
export const stucco = () => drawn('stucco', { roughness: 0.94 }, `{float s=vn(vec2(vM.x*.9,vM.y*.18))*.6+vn(vM*.4)*.4;float g=vn(vM*7.)*clamp(1.-fwidth(vM.x)*5.,0.,1.);
  diffuseColor.rgb*=(.86+.2*s)*(1.-.08*g);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,.78,.76),smoothstep(1.1,0.,vM.y)*.3*vn(vM*vec2(2.,.8)));}`)

/** True bricks, 215 by 65 mm, with pale mortar. */
export const brick = () => drawn('brick', { roughness: 0.92 }, `{vec2 q=vM/vec2(.225,.075);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q);float a=fwidth(vM.y)/.075;float t=h21(vec2(floor(q.x),r));float near=clamp(1.3-a*1.4,0.,1.);
  float j=max(smoothstep(.14+a*.5,.06,min(c.y,1.-c.y)),smoothstep(.05+a*.2,.02,min(c.x,1.-c.x)))*near;vec3 k=diffuseColor.rgb*mix(1.,.72+.5*t,near)*(.86+.24*vn(vM*vec2(.5,.35)));
  diffuseColor.rgb=mix(k,vec3(dot(k,vec3(.33))*1.5+.05),j*.45);}`)

/** Boards laid side by side, along the wall. */
export const boards = () => drawn('boards', { roughness: 0.82 }, `{float q=vM.y/.19;float c=fract(q);float a=fwidth(q);float t=h21(vec2(floor(q),floor(vM.x/3.4+h21(vec2(floor(q),2.))*3.)));
  float g=vn(vec2(vM.x*1.7+t*30.,vM.y*46.))*clamp(1.-a*2.,0.,1.);diffuseColor.rgb*=(.76+.3*t+.2*g)*(1.-.5*smoothstep(.12+a,0.,c)*clamp(1.3-a,0.,1.));}`)

/** Whole logs, one on another. */
export const logs = () => drawn('logs', { roughness: 0.86 }, `{float q=vM.y/.32;float c=fract(q)*2.-1.;float a=fwidth(q);float round_=sqrt(max(0.,1.-c*c));float t=h21(vec2(floor(q),4.));
  diffuseColor.rgb*=(.74+.22*t+.22*vn(vec2(vM.x*1.2+t*9.,vM.y*22.)))*mix(.8,.36+.74*round_,clamp(1.4-a,0.,1.));}`)

/** Roman tiles of baked clay, in rows that run down the slope. */
export const pantile = () => drawn('pantile', { roughness: 0.9 }, `{vec2 q=vM/vec2(.24,.36);float a=fwidth(q.x);vec2 c=fract(q);float near=clamp(1.3-a*1.3,0.,1.);float t=h21(floor(q));float s=.5+.5*cos((c.x-.5)*6.2832);
  diffuseColor.rgb*=mix(1.,.72+.46*t,near)*mix(.82,.5+.6*s,near)*(1.-.28*near*smoothstep(.16,0.,c.y))*(.88+.2*vn(vM*.35));}`)

/** Reeds or palm leaf, thick and rough. */
export const thatch = () => drawn('thatch', { roughness: 1 }, `{float g=vn(vec2(vM.x*26.,vM.y*2.6))*.6+vn(vec2(vM.x*9.,vM.y*1.1))*.4;float r=fract(vM.y/.62);
  diffuseColor.rgb*=(.58+.66*g)*(1.-.2*smoothstep(.2,0.,r));}`)

/** Sheets of copper, zinc or lead with standing seams. */
export const seamed = () => drawn('seamed', { roughness: 0.5, metalness: 0.35 }, `{float q=vM.x/.52;float a=fwidth(q);float c=fract(q);float j=smoothstep(.07+a,.0,min(c,1.-c))*clamp(1.2-a*1.6,0.,1.);
  diffuseColor.rgb*=(.88+.18*vn(vM*vec2(1.3,.25)))*(1.-.34*j);}`)

export const concrete = () => drawn('concrete', { roughness: 0.88 }, `{vec2 c=fract(vM/vec2(2.4,1.2));float a=fwidth(vM.x);float j=max(smoothstep(.012+a,0.,min(c.x,1.-c.x)*2.4),smoothstep(.012+a,0.,min(c.y,1.-c.y)*1.2));
  diffuseColor.rgb*=(.87+.15*vn(vec2(vM.x*.6,vM.y*.2))+.05*vn(vM*6.))*(1.-.22*j*clamp(1.-a*7.,0.,1.));}`)

/** Polished stone or a paved square: large slabs that hold a little of the sky. */
export const paving = () => drawn('paving', { roughness: 0.55 }, `{vec2 q=vM/vec2(.9,.6);q.x+=.5*mod(floor(q.y),2.);vec2 c=fract(q);float a=max(fwidth(q.x),fwidth(q.y));float j=smoothstep(.03+a,.0,min(min(c.x,1.-c.x),min(c.y,1.-c.y)))*clamp(1.-a*2.,0.,1.);
  diffuseColor.rgb*=(.86+.2*h21(floor(q))*clamp(1.-a,0.,1.)+.08*vn(vM*.7))*(1.-.3*j);}`)

/** A floor of great pale slabs with hair-thin joints: a porch, a hall, a terrace. */
export const slabs = () => drawn('slabs', { roughness: 0.6 }, `{vec2 q=vM/vec2(1.5,1.5);vec2 c=fract(q);float a=max(fwidth(q.x),fwidth(q.y));float j=smoothstep(.008+a,.0,min(min(c.x,1.-c.x),min(c.y,1.-c.y)))*clamp(1.-a*3.,0.,1.);
  diffuseColor.rgb*=(.95+.05*h21(floor(q)))*(.96+.06*vn(vM*.9))*(1.-.22*j);}`)

/** Snow that lies: soft, bright, a little blue in its hollows. */
export const snow = () => drawn('snow', { roughness: 0.75 }, `{float n=vn(vM*.6)*.6+vn(vM*2.7)*.4;diffuseColor.rgb*=mix(vec3(.86,.9,1.),vec3(1.02),n);}`)

/** Gold leaf, brass and polished bronze. */
export const gilt = () => drawn('gilt', { roughness: 0.32, metalness: 0.75, envMapIntensity: 1.5 }, 'diffuseColor.rgb*=.9+.18*vn(vM*2.);')

/** Polished steel, for rails, jets and yachts. */
export const steel = () => drawn('steel', { roughness: 0.26, metalness: 0.6, envMapIntensity: 1.4 })

/** Smooth paint on metal or fibre glass: hulls, aircraft, cars. */
export const gloss = () => drawn('gloss', { roughness: 0.22, metalness: 0.08, envMapIntensity: 1.35, side: DoubleSide })

/** Canvas: tents, awnings, sails, parasols. A lamp behind it shines through a little at dusk. */
export const canvas = () => drawn('canvas', { roughness: 0.95, side: DoubleSide }, 'diffuseColor.rgb*=.92+.1*vn(vM*vec2(3.,.7));')

/** Panes from floor to roof, with fine bars: a glass front that holds the sky. */
export const curtain = () => drawn('curtain', { roughness: 0.08, metalness: 0.35, envMapIntensity: 1.6 }, `{vec2 q=vM/vec2(1.5,3.6);vec2 c=fract(q);float a=fwidth(vM.x);float j=max(smoothstep(.05+a,.03,min(c.x,1.-c.x)*1.5),smoothstep(.11+a,.08,min(c.y,1.-c.y)*3.6));
  diffuseColor.rgb=mix(diffuseColor.rgb*(.7+.5*h21(floor(q))),vec3(.32,.31,.3),j*clamp(1.-a*2.,0.2,1.));}`)

/** Upright iron bars between two rails, a metre high or as high as the face is. */
export const railing = () => drawn('railing', { roughness: 0.5, metalness: 0.3, side: DoubleSide, transparent: true, depthWrite: false }, `{float a=fwidth(vM.x)/.13;float c=abs(fract(vM.x/.13)-.5);float up=vM.y;float b=fwidth(up)+.004;
  float bar=smoothstep(.36-a*.5,.36+a*.5,c);float rail=max(max(smoothstep(.93-b,.93+b,up),smoothstep(b,0.,abs(up-.09)-.03)),smoothstep(b,0.,abs(up-.82)-.02));diffuseColor.a=max(rail,mix(bar,.28,clamp(a*1.6-.5,0.,1.)));}`)

/** A row of turned stone balusters, drawn on a face as high as they are, 0 to 0.78: a square foot and head, a round belly, a thin neck. Each is shaded as the round thing it is, and its edges stay soft far off. */
const TURNED = 0.3
export const turned = () => finish('turned', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.66, side: DoubleSide, alphaTest: 0.3, alphaToCoverage: true }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': '#include <common>\nvarying vec2 vM;float gRound;',
    '#include <color_fragment>': `#include <color_fragment>
      {float h=clamp(vM.y/.78,0.,1.),x=(fract(vM.x/${TURNED})-.5)*${TURNED},a=fwidth(vM.x);float belly=.036+.06*exp(-pow((h-.34)/.17,2.))+.014*smoothstep(.6,.84,h);
      float block=max(step(h,.11),step(.87,h)),ring=max(step(abs(h-.14),.022),step(abs(h-.84),.022));float w=mix(mix(belly,.07,ring),.084,block);
      diffuseColor.a=mix(clamp(.5+(w-abs(x))/a,0.,1.),.62,clamp(a*5.-1.2,0.,1.));gRound=(1.-block)*clamp(x/w,-1.,1.)*clamp(1.4-a*6.,0.,1.);diffuseColor.rgb*=1.-.3*gRound*gRound;}`,
    '#include <normal_fragment_maps>': `{vec3 along=normalize(cross((viewMatrix*vec4(0.,1.,0.,0.)).xyz,normal));float way=sign(dot(dFdx(-vViewPosition),along)*dFdx(vM.x)+dot(dFdy(-vViewPosition),along)*dFdy(vM.x));normal=normalize(normal+along*way*gRound*1.1);}`,
  },
})
