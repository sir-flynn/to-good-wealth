import { AdditiveBlending, DoubleSide, MeshStandardMaterial, type MeshStandardMaterialParameters, ShaderMaterial } from 'three'
import { finish, NOISE, type Shared } from '../../kit/finishes/patch'

// What only this park is made of: brick that has stood a hundred and fifty years, green copper, setts, ballast, and a swing that moves.

const drawn = (name: string, about: MeshStandardMaterialParameters, pixels: string, glow?: { uLit: Shared[string]; text: string }) => finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, ...about }), {
  ...(glow && { uniforms: { uLit: glow.uLit } }),
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;varying vec3 vP;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vP=position;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vP;${glow ? 'uniform float uLit;' : ''}${NOISE}`, '#include <color_fragment>': `#include <color_fragment>\n${pixels}`,
    ...(glow && { '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n${glow.text}` }),
  },
})

/** Brick laid in rows of stretchers and headers, its faces gone here and there, with soot from above, damp from below and lime that has run. */
const oldbrick = () => drawn('oldbrick', { roughness: 0.94 }, `{float row=floor(vM.y/.075);float wide=mod(row,2.)<.5?.225:.1125;vec2 q=vec2(vM.x/wide+.5*mod(row,2.),vM.y/.075);vec2 c=fract(q);float a=fwidth(vM.y)/.075;float t=h21(vec2(floor(q.x),row));float near=clamp(1.25-a*1.3,0.,1.);
  float j=max(smoothstep(.15+a*.5,.06,min(c.y,1.-c.y)),smoothstep(.014+a*.02,.006,min(c.x,1.-c.x)*wide))*near;vec3 k=diffuseColor.rgb*mix(1.,.66+.62*t,near);
  k=mix(k,vec3(.13,.07,.06),near*step(.9,t)*.5);float big=vn(vP.xy*.33+3.)*.6+vn(vP.xy*1.1)*.4;k*=.8+.42*big;
  float run=vn(vec2(vP.x*2.6+vP.z,vP.y*.22));k=mix(k,k*vec3(.44,.42,.44),smoothstep(.56,.86,run*.7+big*.3+smoothstep(3.,11.,vP.y)*.16)*.75);
  k=mix(k,vec3(.42,.36,.31),smoothstep(.72,.93,vn(vec2(vP.x*1.3+9.,vP.y*.5)))*.38);k=mix(k,vec3(.1,.13,.06),smoothstep(1.5,0.,vM.y)*smoothstep(.35,.8,vn(vP.xy*1.9))*.5);
  diffuseColor.rgb=mix(k,vec3(.34,.29,.25)*(.7+.5*big),j*.55);}`)

/** Copper gone green, in sheets with rolls between them, darker where the rain runs and paler under each ledge. */
const copper = () => drawn('copper', { roughness: 0.66, metalness: 0.18 }, `{float q=vM.x/.44;float a=fwidth(q);float c=fract(q);float j=smoothstep(.09+a,0.,min(c,1.-c))*clamp(1.2-a*1.6,0.,1.);
  float run=vn(vec2(vM.x*5.,vM.y*.7));diffuseColor.rgb*=(.84+.28*vn(vM*vec2(1.1,2.)))*(1.-.32*j);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.15,.11),smoothstep(.58,.9,run)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.6,.5),smoothstep(.62,.95,vn(vec2(vM.x*3.+7.,vM.y*.5)))*.35);}`)

/** Iron that rusts: paint in flakes over red brown. */
const rusty = () => drawn('rusty', { roughness: 0.88, metalness: 0.1, side: DoubleSide }, '{float n=vn(vP.xy*9.+vP.z*7.)*.6+vn(vP.zy*23.)*.4;diffuseColor.rgb*=.66+.66*n;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.075,.03),smoothstep(.55,.8,n)*.55);}')

/** Old gloss paint on iron, and round timber with its grain. */
const enamel = () => drawn('enamel', { roughness: 0.42, side: DoubleSide }, 'diffuseColor.rgb*=.93+.1*vn(vP.xy*3.+vP.z);')
const timber = () => drawn('timber', { roughness: 0.8 }, '{float g=vn(vec2(vM.x*34.,vM.y*2.1))*.6+vn(vec2(vM.x*90.,vM.y*5.))*.4*clamp(1.4-fwidth(vM.x)*60.,0.,1.);diffuseColor.rgb*=.72+.46*g;}')
/** Floorboards, worn pale. */
const planks = () => drawn('planks', { roughness: 0.78, side: DoubleSide }, `{float q=vM.x/.14;float a=fwidth(q);float c=fract(q);float t=h21(vec2(floor(q),floor(vM.y/2.3+h21(vec2(floor(q),3.))*2.)));
  diffuseColor.rgb*=(.8+.26*t*clamp(1.4-a,0.,1.)+.12*vn(vec2(vM.x*40.,vM.y*3.))*clamp(1.-a*2.,0.,1.))*(1.-.5*smoothstep(.07+a,0.,min(c,1.-c))*clamp(1.2-a*1.5,0.,1.));}`)
const rubber = () => drawn('rubber', { roughness: 0.7 }, 'diffuseColor.rgb*=.94+.08*vn(vM*9.);')

/** Small blocks of granite and whin, laid in rows and polished by a century of wheels. */
const setts = () => drawn('setts', { roughness: 0.62 }, `{vec2 q=vM/vec2(.24,.13);q.x+=.5*mod(floor(q.y),2.)+.16*h21(vec2(floor(q.y),5.));vec2 c=fract(q);float a=max(fwidth(q.x),fwidth(q.y));float t=h21(floor(q));float near=clamp(1.3-a*1.3,0.,1.);
  float j=smoothstep(.13+a*.6,.03,min(min(c.x,1.-c.x)*1.8,min(c.y,1.-c.y)))*near;diffuseColor.rgb*=mix(1.,.74+.5*t,near)*(1.-.5*j)*(.84+.26*vn(vM*.35))*(1.-.14*smoothstep(.6,.1,abs(fract(vM.y/3.2)-.5)*2.));}`)

/** Flagstones of many lengths, with thin joints, a stain here and there and a bloom of lichen. */
const flags = () => drawn('flags', { roughness: 0.82 }, `{float row=floor(vM.y/.62);float w=.72+.34*h21(vec2(row,2.));vec2 q=vec2(vM.x/w+h21(vec2(row,7.)),vM.y/.62);vec2 c=fract(q);float a=max(fwidth(vM.x),fwidth(vM.y));float t=h21(floor(q));
  float j=smoothstep(.011+a,.004,min(min(c.x,1.-c.x)*w,min(c.y,1.-c.y)*.62))*clamp(.02/a,0.,1.);diffuseColor.rgb*=(.84+.2*t)*(.9+.16*vn(vM*1.3))*(.95+.1*vn(vM*19.)*clamp(1.-a*18.,0.,1.))*(1.-.55*j);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.72,.7),smoothstep(.66,.9,vn(vM*.45+4.))*.5);}`)

/** White paint on a street, worn through to the stone by wheels. */
const worn = () => drawn('worn', { roughness: 0.75 }, '{float n=vn(vP.xz*vec2(1.7,.9))*.5+vn(vP.xz*6.)*.3+vn(vP.xz*23.)*.2;float row=smoothstep(.1,.02,abs(fract(vP.z/.13)-.5)*-1.+.5)*clamp(1.-fwidth(vP.z)*9.,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb*(.84+.2*n),vec3(.16,.145,.135),max(smoothstep(.56,.72,n)*.8,row*.4));}')

/** Broken stone, and the same with a row of sleepers across it. `metres` runs along the line and across it. */
const STONES = 'float soft=clamp(1.-fwidth(vM.x)*6.,0.,1.);diffuseColor.rgb*=(.84+.24*vn(vM*.7))*mix(1.,.6+.8*h21(floor(vM*14.)),soft*.7);'
const ballast = () => drawn('ballast', { roughness: 1 }, `{${STONES}}`)
const track = () => drawn('track', { roughness: 1 }, `{${STONES}float q=vM.x/.65;float a=fwidth(q);float s=smoothstep(.2+a,.2-a,abs(fract(q)-.5))*clamp(1.3-a*1.4,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.2*clamp(a-.5,0.,.5)),vec3(.3,.28,.26),s*.85);}`)

/** Cut iron, and blades of grass, seen from both sides. A blade is lit as the lawn it stands on. */
const lace = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })
const blade = () => finish('blade', new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide }), {
  vertex: { '#include <common>': '#include <common>\nvarying float vUp;', '#include <begin_vertex>': '#include <begin_vertex>\nvUp=position.y*8.;' },
  fragment: { '#include <common>': '#include <common>\nvarying float vUp;', '#include <color_fragment>': '#include <color_fragment>\ndiffuseColor.rgb*=.55+.6*vUp;', '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);vec3 nonPerturbedNormal=normal;' },
})

/** Glass with a lamp in it: pale by day, and bright once it is lit. */
const glow = (uLit: Shared[string]) => drawn('glow', { roughness: 0.35 }, '', { uLit, text: 'totalEmissiveRadiance+=vColor.rgb*vec3(1.,.66,.34)*uLit*1.5;' })
/** Window panes: dark by day with a little of the sky, and those with a warm colour are lit at dusk. */
const panes = ({ uLit, uSky }: { uLit: Shared[string]; uSky: Shared[string] }) => finish('panes', new MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.1, envMapIntensity: 1.1 }), {
  uniforms: { uLit, uSky },
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': '#include <common>\nvarying vec2 vM;uniform float uLit;uniform vec3 uSky;',
    '#include <color_fragment>': '#include <color_fragment>\nfloat warm=smoothstep(.12,.3,vColor.r-vColor.b);{float a=fwidth(vM.x)/1.1;float c=fract(vM.x/1.1);float bar=smoothstep(.05+a,.03,min(c,1.-c))*clamp(1.-a*2.,0.,1.);diffuseColor.rgb=mix(mix(vColor.rgb*.2,uSky*.2,.5),vec3(.1),bar);}',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vec3(1.,.64,.32)*warm*uLit*.75;',
  },
})

/** A soft ball of light about a small lamp, as large as it is set down. */
const glint = (uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uLit },
  vertexShader: 'varying vec2 vQ;void main(){vQ=position.xy;float s=length(modelViewMatrix[0].xyz);float size=length(instanceMatrix[0].xyz);vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*s*size;p.z+=s*.15;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec2 vQ;uniform float uLit;void main(){float a=pow(max(0.,1.-length(vQ)),3.)*.7*uLit;gl_FragColor=vec4(vec3(1.,.6,.28)*a,a);}',
})

/** Turned about the beam it hangs from, to and fro, and held at its highest while nothing moves. */
const swinging = (uTime: Shared[string]) => finish('swinging', new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: DoubleSide }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;vec3 swung(vec3 p){float a=-.08-.68*cos(uTime*1.62);float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}',
    '#include <beginnormal_vertex>': '#include <beginnormal_vertex>\nobjectNormal=swung(objectNormal);', '#include <begin_vertex>': '#include <begin_vertex>\ntransformed=swung(transformed);',
  },
})

type Shares = { uLit: Shared[string]; uTime: Shared[string]; uSky: Shared[string] }
export const own = {
  oldbrick, copper, rusty, enamel, timber, planks, rubber, setts, flags, worn, ballast, track, lace, blade,
  glow: ({ uLit }: Shares) => glow(uLit), panes, glint: ({ uLit }: Shares) => glint(uLit), swinging: ({ uTime }: Shares) => swinging(uTime),
}
