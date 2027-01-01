import { Color, DoubleSide, MeshStandardMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import { rooms } from './rooms'
import { dressed, fronts, sandstone, stain } from './stone'
import { flags, setts, tarmac, wetslabs } from './wet'

interface Shared { uLit: { value: number } }
const METRES = { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' }

/** Glass or a sign with a lamp behind it: as bright as its colour once the lamps are lit. */
const shine = ({ uLit }: Shared) => finish('shine', new MeshStandardMaterial({ vertexColors: true, roughness: 0.25 }), {
  uniforms: { uLit },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <color_fragment>': '#include <color_fragment>\nvec3 gLamp=diffuseColor.rgb;diffuseColor.rgb=gLamp*.1+.03;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gLamp*uLit*.9;' },
})

/** The white glass of the clock, lit from within: brighter than any window. */
const dial = ({ uLit }: Shared) => finish('dial', new MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }), {
  uniforms: { uLit, uGlow: { value: new Color('#ffdf9c') } },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;uniform vec3 uGlow;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uGlow*(.06+uLit*.9);' },
})

/** The ridges of a station's roof: white bars, and blue glass with the light of the platforms under it. */
const ridges = ({ uLit }: Shared) => finish('ridges', new MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.1, envMapIntensity: 0.5 }), {
  uniforms: { uLit }, vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;float gPane;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float a=fwidth(vM.x);float b=clamp(.5-(abs(fract(vM.x/.75)-.5)*.75-.33)/a*-1.,0.,1.);b=mix(b,.1,clamp(a*2.2-.4,0.,1.));gPane=1.-b;vec2 i=floor(vM/vec2(.75,1.9));
      diffuseColor.rgb=mix(diffuseColor.rgb*(.78+.4*h21(i)*clamp(1.-a,0.,1.)+.14*vn(vM*.13)),vec3(.5,.52,.52),b);}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.66,.34)*uLit*gPane*(.05+.22*smoothstep(.35,.8,vn(vM*vec2(.05,.16))));',
  },
})

/** Glass that holds the sky, with a little of the light of the rooms under it. */
const glow = ({ uLit }: Shared) => finish('glow', new MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.1, envMapIntensity: 0.8 }), {
  uniforms: { uLit }, vertex: METRES,
  fragment: { '#include <common>': '#include <common>\nvarying vec2 vM;uniform float uLit;float gBar;', '#include <color_fragment>': '#include <color_fragment>\n{vec2 c=abs(fract(vM/vec2(1.2,1.6))-.5);float a=fwidth(vM.x)/1.2;gBar=max(smoothstep(.47-a,.47,c.x),smoothstep(.475-a,.475,c.y));diffuseColor.rgb*=mix(1.,.3,gBar);}', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.72,.42)*uLit*.16*(1.-gBar);' },
})

/** The windows of a bus: dark glass, and behind it the glow of its lamps in the upper half. */
const cabin = ({ uLit }: Shared) => finish('cabin', new MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, envMapIntensity: 0.7 }), {
  uniforms: { uLit }, vertex: METRES,
  fragment: { '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;${NOISE}`, '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.68,.36)*uLit*(.1+.3*vn(vM*vec2(1.3,2.6)));' },
})

/** A shop window in the evening: shelves and what stands on them before a warm wall, brighter under the lamps along its top. */
const display = ({ uLit }: Shared) => finish('display', new MeshStandardMaterial({ vertexColors: true, roughness: 0.12 }), {
  uniforms: { uLit }, vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;vec3 gSeen;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float y=vM.y-.75;vec2 i=floor(vec2(vM.x/.34,y/.72));vec2 c=fract(vec2(vM.x/.34,y/.72));float t=h21(i+3.),soft=clamp(1.-fwidth(vM.x)*3.,0.,1.);
      float thing=step(abs(c.x-.5),.18+.26*t)*step(c.y,.3+.55*h21(i+11.))*step(.16,t);vec3 wares=mix(vec3(.16,.1,.08),mix(vec3(.5,.14,.1),vec3(.2,.3,.34),h21(i+5.)),h21(i+8.));
      vec3 back=diffuseColor.rgb*(.34+.5*smoothstep(0.,2.3,y));gSeen=mix(back*.72,mix(back,wares*(.5+.4*smoothstep(0.,2.3,y)),thing),soft)*(1.-.5*soft*step(c.y,.06));diffuseColor.rgb=gSeen*.4;}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gSeen*vec3(1.,.76,.48)*uLit*.85;',
  },
})

/** Petals and leaves, which let some of the light through and are seen from either side. */
const petal = () => new MeshStandardMaterial({ name: 'petal', vertexColors: true, roughness: 0.75, side: DoubleSide })

/** How the windows of the town look. */
export const TOWN = { trim: '#d9cfbd', shops: 0, dressed: true } as const

export const finishes = { petal, fronts: fronts(TOWN), wetslabs, display, glow, cabin, sandstone, dressed, stain, rooms, setts, tarmac, flags, shine, dial, ridges }
