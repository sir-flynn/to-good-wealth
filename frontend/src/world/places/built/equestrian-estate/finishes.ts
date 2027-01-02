import { type Material, DoubleSide, MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three'
import { drawn as ofMetres, type Drawn } from '../../kit/finishes/drawn'
import { finish, NOISE } from '../../kit/finishes/patch'

// What only this place is made of. Each takes its colour from the faces.

type Shared = { uLit: { value: number }; uTime: { value: number } }
const drawn = (name: string, about: MeshStandardMaterialParameters, pixels: string, { more = '', bump = '', ...rest }: Omit<Drawn, 'extra' | 'pixels' | 'more'> & { more?: string; bump?: string } = {}) =>
  ofMetres(name, about, { pixels, extra: more, ...rest, ...(bump && { more: { '#include <normal_fragment_maps>': bump } }) })

/** Rough stones laid in courses 12 to 18 cm high: how far a spot is from the nearest joint, and a number for its stone. */
const COURSES = `float gEdge,gStone;
  void course(vec2 m){float k=floor(m.y/.9),y=fract(m.y/.9)*.9,a=.13+.05*h21(vec2(k,1.)),b=a+.12+.05*h21(vec2(k,2.)),c=b+.14+.05*h21(vec2(k,3.)),d=c+.12+.05*h21(vec2(k,4.));
    float n=y<a?0.:y<b?1.:y<c?2.:y<d?3.:4.,lo=y<a?0.:y<b?a:y<c?b:y<d?c:d,hi=y<a?a:y<b?b:y<c?c:y<d?d:.9,r=k*5.+n;
    float w=.2+.2*h21(vec2(r,7.)),x=m.x/w+h21(vec2(r,9.))*9.+.3*vn(vec2(m.x*2.,r)),i=floor(x);gStone=h21(vec2(i,r+.5));float wob=.012*(vn(m*vec2(14.,11.))-.5);
    gEdge=min(min(y-lo,hi-y),min(fract(x),1.-fract(x))*w)+wob;}`
const bumped = (deep: number) => `{float s=smoothstep(0.,.035,gEdge)+.3*gStone+.3*vn(vM*17.);vec2 g=vec2(dFdx(s),dFdy(s));vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);vec3 a=cross(Y,normal),b=cross(normal,X);float det=dot(X,a);
  float near=clamp(1.2-max(fwidth(vM.x),fwidth(vM.y))*55.,0.,1.);normal=normalize(abs(det)*normal-sign(det)*${deep}*near*(g.x*a+g.y*b));}`

/** The walls of the north Cotswolds: coursed rubble from honey to straw, in pale mortar. */
const cotswold = () => drawn('cotswold', { roughness: 0.94 }, `{course(vM*1.25);float a=max(fwidth(vM.x),fwidth(vM.y)),near=clamp(1.35-a*9.,0.,1.);float j=smoothstep(.012+a,.001,gEdge);
  vec3 k=diffuseColor.rgb;vec3 t=mix(vec3(.7,.63,.54),vec3(1.2,1.2,1.25),gStone);t=mix(t,vec3(.86,.92,1.02),step(.84,h21(vec2(gStone,3.))));k*=mix(vec3(.97),t,near*.85);
  k*=.87+.24*vn(vM*vec2(.8,.6))+.1*(vn(vM*9.)-.5)*near;k*=1.-.16*smoothstep(.55,.9,vn(vec2(vM.x*.9,vM.y*.25)+4.));k=mix(k,k*vec3(.78,.8,.74),smoothstep(.55,0.,vM.y)*.55);
  diffuseColor.rgb=mix(k,vec3(.50,.41,.27)*(.85+.2*vn(vM*6.)),j*near*.5);}`, { more: COURSES, bump: bumped(0.002) })

/** The same stone laid dry in a field wall, grey with lichen, and dark between its stones. */
const drystone = () => drawn('drystone', { roughness: 0.98 }, `{course(vM*vec2(.9,1.25));float a=max(fwidth(vM.x),fwidth(vM.y)),near=clamp(1.35-a*8.,0.,1.);float j=smoothstep(.02+a,.0,gEdge);
  vec3 k=diffuseColor.rgb*mix(1.,.66+.62*gStone,near);float g=vn(vM*vec2(1.3,2.1)),f=vn(vM*7.);k=mix(k,vec3(.50,.50,.42),smoothstep(.55,.8,g*.6+f*.4)*.6);k=mix(k,vec3(.62,.60,.50),step(.74,f)*near*.35);
  diffuseColor.rgb=k*(1.-.5*j*near)*mix(.84,1.,near);}`, { more: COURSES, bump: bumped(0.007) })

/** Stones cut square and rubbed smooth, each drawn as a block of its own. */
const dressing = () => drawn('dressing', { roughness: 0.84 }, '{float n=vn(vM*vec2(3.,2.));float f=vn(vM*19.)*clamp(1.-fwidth(vM.x)*8.,0.,1.);diffuseColor.rgb*=.92+.12*n+.07*f;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.8,.82,.78),smoothstep(.62,.9,vn(vM*.9+7.))*.5);}')

/** Slates of split limestone. Across, a whole number is a joint; up, each course has its own. */
const limeslate = () => drawn('limeslate', { roughness: 0.93 }, `{vec2 c=vec2(fract(vM.x),fract(vM.y)),i=floor(vM+vec2(0.,.001));float a=fwidth(vM.x),near=clamp(1.3-a*1.5,0.,1.);float t=h21(i+.5),j=smoothstep(.035+a,0.,min(c.x,1.-c.x));
  vec2 m=vec2(vM.x*.37,vM.y*.3);float l=vn(m*5.)*.55+vn(m*17.)*.45,w=vn(m*.7+3.);vec3 k=diffuseColor.rgb*mix(1.,.8+.36*t,near)*(.86+.26*w);
  k=mix(k,vec3(.40,.37,.25),smoothstep(.58,.84,l)*.45);k=mix(k,vec3(.13,.12,.075),smoothstep(.64,.8,vn(m*3.+19.))*.5);diffuseColor.rgb=k*(1.-.55*j*near)*mix(.93,1.,near);}`)

/** Setts worn round by hooves, with the sky in the puddles between them. */
const cobbles = () => drawn('cobbles', { roughness: 0.9 }, `{vec2 q=vM/vec2(.19,.135);float r=floor(q.y);q.x+=.5*mod(r,2.)+.2*h21(vec2(r,3.));vec2 i=floor(q),c=fract(q)-.5;float a=max(fwidth(q.x),fwidth(q.y));float near=clamp(1.3-a*1.2,0.,1.);
  float d=length(pow(abs(c)*2.,vec2(2.6)));gDome=smoothstep(1.15,.35,d);float t=h21(i+.3);float low=vn(vM*.42+5.)*.7+vn(vM*1.7)*.3;gWet=smoothstep(.74,.86,low);
  diffuseColor.rgb*=mix(.86,(.8+.3*t)*(.6+.42*gDome),near)*(.86+.24*vn(vM*.6));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.4,.24),smoothstep(.72,.9,vn(vM*3.1+40.))*.3*(1.-gWet));diffuseColor.rgb*=1.-.5*gWet;}`,
  { more: 'float gDome,gWet;', rough: 'roughnessFactor=mix(roughnessFactor,.34,gWet);', bump: `{float s=gDome*(1.-gWet);vec2 g=vec2(dFdx(s),dFdy(s));vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition);vec3 a=cross(Y,normal),b=cross(normal,X);float det=dot(X,a);float near=clamp(1.3-max(fwidth(vM.x),fwidth(vM.y))*22.,0.,1.);normal=normalize(abs(det)*normal-sign(det)*.005*near*(g.x*a+g.y*b));}` })

/** Pale sand, harrowed up and down in bands as wide as the harrow, with the marks of the day's work in it. */
const sand = () => drawn('sand', { roughness: 0.98 }, `{float b=vM.y/1.8,i=floor(b),c=fract(b);float a=fwidth(vM.y),near=clamp(1.2-a*9.,0.,1.);float tine=.5+.5*cos(vM.y*6.2832/.15+1.2*vn(vec2(vM.x*.7,i)));
  float track=smoothstep(.16,.02,abs(length((vM-vec2(20.,10.))/vec2(1.95,.86))-8.6)*.35+.1*vn(vM*2.));float hoof=smoothstep(.64,.78,vn(vM*3.4))*(.25+.75*track);
  diffuseColor.rgb*=(.95+.1*mod(i,2.))*(.93+.12*vn(vM*.35))*(1.-.16*smoothstep(.1,0.,min(c,1.-c)))*mix(1.,.95+.07*tine*vn(vM*vec2(.6,2.)),near*(1.-.8*track))*(1.-.16*hoof*clamp(1.3-a*5.,0.,1.))*(1.-.07*track)*(.95+.1*vn(vM*6.))*mix(1.,.9+.2*h21(floor(vM*70.)),clamp(1.-a*40.,0.,1.));}`)

/** What a lamp lights from within: a loose box, a clock, a window of a lorry. Never brighter than its own colour. */
const lit = (name: string, strength: number, pixels = '') => ({ uLit }: Shared) => drawn(name, { roughness: 0.85, side: DoubleSide }, pixels, { more: 'uniform float uLit;', glow: `totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.44)*uLit*${strength};`, uniforms: { uLit } })

/** The coats of horses, and the clothes of those who look after them. */
const coat = () => drawn('coat', { roughness: 0.68, side: DoubleSide, envMapIntensity: 0.8 }, 'diffuseColor.rgb*=(.86+.24*vn(vM*2.3))*(.95+.1*vn(vM*13.));')

/** A gilt horse that looks for the wind. */
const vane = ({ uTime }: Shared) => finish('vane', new MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.7, envMapIntensity: 1.5, side: DoubleSide }), {
  uniforms: { uTime },
  vertex: { '#include <common>': '#include <common>\nuniform float uTime;', '#include <begin_vertex>': '#include <begin_vertex>\n{float a=.3*sin(uTime*.31)+.12*sin(uTime*.83);transformed.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*transformed.xz;}' },
})

/** Long grass: lit as the ground it stands on, and moved a little by the air. */
const blades = ({ uTime }: Shared) => finish('blades', new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide, envMapIntensity: 0.8 }), {
  uniforms: { uTime },
  vertex: { '#include <common>': '#include <common>\nuniform float uTime;', '#include <begin_vertex>': '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.x+=sin(uTime*1.3+instanceMatrix[3].x*.4+instanceMatrix[3].z*.27)*.1*position.y*position.y;\n#endif' },
  fragment: { '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;' },
})

/** Mist that lies in the hollows, soft at every edge. From above its sheets would be seen for what they are, so there they fade. */
const mist = ({ uTime }: Shared) => finish('mist', new MeshStandardMaterial({ color: '#d9dcd8', roughness: 1, transparent: true, depthWrite: false, side: DoubleSide, envMapIntensity: 1.1 }), {
  uniforms: { uTime },
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;varying vec3 vAt;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vAt=position;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vAt;uniform float uTime;${NOISE}`,
    '#include <color_fragment>': `{float up=vM.y,x=abs(vM.x);float n=vn(vec2(vAt.x*.021+vAt.z*.017+uTime*.02,up*1.3+vAt.x*.01))*.6+vn(vec2(vAt.x*.06-uTime*.03,vAt.z*.05+up*3.))*.4;
      diffuseColor.a=.5*smoothstep(1.,.25,up+.5*(n-.5))*smoothstep(0.,.4,up)*smoothstep(1.,.55,x)*smoothstep(.2,.7,n+.25)*smoothstep(.2,.05,abs(dot(normalize(vViewPosition),(viewMatrix*vec4(0.,1.,0.,0.)).xyz)));}`,
  },
})

export const finishes: Record<string, (shared: Shared) => Material> = {
  cotswold, drystone, dressing, limeslate, cobbles, sand, coat, vane, blades, mist,
  boxlight: lit('boxlight', 0.55, '{float q=vM.y/.16;float c=fract(q);diffuseColor.rgb*=(.8+.3*h21(vec2(floor(q),2.)))*(1.-.4*smoothstep(.1,0.,c));}'), dial: lit('dial', 0.22),
}
