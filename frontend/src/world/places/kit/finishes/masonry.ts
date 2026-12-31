import { DoubleSide, MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three'
import { finish, NOISE } from './patch'

interface Drawn { extra?: string; pixels?: string }

const drawn = (name: string, about: MeshStandardMaterialParameters, { extra = '', pixels = '' }: Drawn = {}) =>
  finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, ...about }), {
    vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
    fragment: { '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}${extra}`, '#include <color_fragment>': `#include <color_fragment>\n${pixels}` },
  })

/** Roughcast: grey chips of stone thrown on lime, streaked under the sills by a century of rain. */
export const harl = () => drawn('harl', { roughness: 0.97 }, {
  pixels: `{float f=clamp(1.-fwidth(vM.x)*9.,0.,1.);float g=h21(floor(vM*42.));float s=vn(vec2(vM.x*1.7,vM.y*.22))*.6+vn(vM*.55)*.4;
    diffuseColor.rgb*=(.9+.2*s)*mix(1.,.82+.36*g,f);diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,.75);}`,
})

/** Dressed sandstone in courses, darkened here and there by soot. */
export const stone = () => drawn('stone', { roughness: 0.86 }, {
  pixels: `{vec2 q=vec2(vM.x/.82,vM.y/.36);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q);float a=fwidth(vM.y)/.36;
    float j=max(smoothstep(.035+a,.0,min(c.y,1.-c.y)),smoothstep(.018+a*.5,.0,min(c.x,1.-c.x)));j*=clamp(1.-a*2.2,0.,1.);float t=h21(vec2(floor(q.x),r));
    vec3 k=diffuseColor.rgb;k=mix(vec3(dot(k,vec3(.3,.55,.15))),k,.6);float soot=smoothstep(.42,.85,vn(vec2(vM.x*1.3,vM.y*.35))*.65+vn(vM*2.3)*.35);
    k=mix(k,k*vec3(.6,.62,.64),soot*.55);diffuseColor.rgb=k*(.8+.26*t)*(.9+.16*vn(vM*3.))*(1.-.34*j)*.92;}`,
})

export const rubble = () => drawn('rubble', { roughness: 0.95 }, {
  pixels: `{vec2 q=vM/vec2(.55,.27);q.x+=vn(vec2(floor(q.y)*7.,1.))*3.;vec2 c=fract(q);float t=h21(floor(q));float j=step(min(min(c.x,1.-c.x)*2.,min(c.y,1.-c.y)),.07);
    diffuseColor.rgb*=(.7+.55*t)*(1.-.4*j*clamp(1.-fwidth(q.y)*2.,0.,1.));}`,
})

/** Scots slate in fine, even courses, a little darker where rain runs. */
export const slate = () => drawn('slate', { roughness: 0.74 }, {
  pixels: `{vec2 q=vM/vec2(.3,.19);q.x+=.5*mod(floor(q.y),2.);vec2 c=fract(q);float a=fwidth(q.y);float t=h21(floor(q));
    float j=smoothstep(.2+a,0.,c.y)*clamp(1.15-a*1.3,0.,1.);float near=clamp(1.25-a*1.1,0.,1.);
    diffuseColor.rgb*=mix(1.,.84+.32*t,near)*mix(.84,1.-.4*j,near)*(.93+.12*vn(vec2(vM.x*1.1,vM.y*.16)));}`,
})

/** Bare rock and old brick: bands of colour laid down one on another, worn and pitted. */
export const rock = () => drawn('rock', { roughness: 0.96, side: DoubleSide }, {
  pixels: `{float w=vn(vM*vec2(.05,.11));float b=vn(vec2(w*5.,vM.y*.42+w*3.))*.55+vn(vec2(vM.x*.13,vM.y*1.9+w*7.))*.45;float g=vn(vM*vec2(1.1,2.3))*.6+vn(vM*5.)*.4*clamp(1.2-fwidth(vM.x)*5.,0.,1.);
    diffuseColor.rgb*=mix(vec3(.72,.62,.6),vec3(1.18,1.1,1.),b)*(.78+.42*g);}`,
})

export const white = () => drawn('white', { roughness: 0.5 }, { pixels: 'diffuseColor.rgb*=.94+.08*vn(vM*2.);' })
export const lead = () => drawn('lead', { roughness: 0.9 }, { pixels: 'diffuseColor.rgb*=.93+.1*vn(vM*.6);' })
export const iron = () => drawn('iron', { roughness: 0.42, metalness: 0.25, side: DoubleSide })

/** The canopy's end and sides: cast stems that branch like thistle and heather. */
export const lace = () => drawn('lace', { roughness: 0.42, metalness: 0.25, side: DoubleSide }, {
  extra: `float cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);
    vec2 o=vec2(h21(i+g),h21(i+g+17.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}`,
  pixels: '{float w=.085+fwidth(vM.x)*1.1;if(cell(vM*vec2(2.1,3.4))>w*1.6)discard;}',
})

export const glassroof = () => drawn('glassroof', { roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false }, {
  pixels: '{float b=smoothstep(.05,.03,abs(fract(vM.x/.62)-.5)*.62);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.1,.1),b);diffuseColor.a=mix(.5,1.,b);}',
})

/** Parapets pierced by a row of stone rings, as on every bay. */
export const pierced = () => drawn('pierced', { roughness: 0.9, side: DoubleSide }, {
  pixels: `{vec2 c=vec2((fract(vM.x/.6)-.5)*.6,vM.y-.36);float d=length(c);float run=fract(vM.x/3.6);bool slot=run>.12&&abs(c.y)<.25;if(slot&&!(d<.27&&d>.135))discard;
    diffuseColor.rgb*=(.8+.25*vn(vM*4.))*(slot?.8+.2*smoothstep(0.,.05,min(.27-d,d-.135)):1.-.35*smoothstep(.29,.25,abs(c.y))*step(.1,run));}`,
})

export const baluster = () => drawn('baluster', { roughness: 0.9, side: DoubleSide }, {
  pixels: `{float x=abs(fract(vM.x/.42)-.5)*.42;float w=.075+.045*sin(clamp(vM.y/.78,0.,1.)*3.1416);if(x>w&&vM.y>.02&&vM.y<.78)discard;
    diffuseColor.rgb*=(.8+.25*vn(vM*4.))*(1.-.45*smoothstep(w*.4,w,x));}`,
})
