import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three'
import type { Own } from '../../kit/finishes'
import { ashlar, canvas, concrete, gloss, stucco } from '../../kit/finishes/more'
import { finish, loose, NOISE } from '../../kit/finishes/patch'
import { bead, blocks, cliff, grove, hillside } from './ashore'
import { byDay } from './day'
import { tide } from './tide'

type Shared = Parameters<NonNullable<Own['finishes']>[string]>[0]
const METRES = { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' }

/** Satin paint and steel: her hull and her house. */
const hull = ({ uLit, uTime }: Shared) => finish('hull', new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.02, envMapIntensity: 1.15 }), {
  uniforms: { uLit, uTime },
  vertex: { '#include <common>': '#include <common>\nvarying vec3 vP;', '#include <begin_vertex>': '#include <begin_vertex>\nvP=position;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vP;uniform float uLit,uTime;${NOISE}`,
    // the lamps under the water shine up her side, one beside another; by day the ripples throw threads of light on it
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{float lamp=.55+.45*cos((vP.x+46.)/11.5*6.2832);totalEmissiveRadiance+=vColor.rgb*vec3(.02,.34,.36)*exp(-max(0.,vP.y-.3)*.75)*lamp*step(-60.,vP.x)*step(vP.x,42.)*uLit;
      vec2 q=vec2(vP.x*.55,vP.y*1.1);float n=vn(q+vn(q*1.3+uTime*.35)*1.6+uTime*.12),k=1.-abs(n*2.-1.);totalEmissiveRadiance+=vColor.rgb*vec3(.9,.97,1.)*.07*k*k*k*exp(-max(0.,vP.y-.5)*.3)*(1.-uLit);}`,
  },
})
/** What needs no more than a name and how it shines. */
const plain = (name: string, about: MeshStandardMaterialParameters) => () => Object.assign(new MeshStandardMaterial({ vertexColors: true, ...about }), { name })
const house = plain('house', { roughness: 0.42, side: DoubleSide })
const linen = plain('linen', { roughness: 0.9 })

/** Narrow planks with dark seams, which run along her. */
const teak = () => finish('teak', new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }), {
  vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float q=vM.y/.12,a=fwidth(q),c=fract(q),r=floor(q),n=clamp(1.3-a*1.3,0.,1.);float t=h21(vec2(r,floor(vM.x/2.6+h21(vec2(r,3.))*2.6)));
      diffuseColor.rgb*=mix(1.,.82+.32*t,n)*(.92+.14*vn(vM*vec2(1.3,9.))*n)*(1.-.62*n*smoothstep(.13+a*.5,.05,min(c,1.-c)))*(1.-.1*(1.-n));}`,
  },
})

/** What shines once the others burn: lamps in strips, portholes, and the undersides of her roofs, warm from the lamps along their edges. */
const glows = (name: string, roughness: number, glow: string) => ({ uLit }: Shared) => finish(name, new MeshStandardMaterial({ vertexColors: true, roughness }), {
  uniforms: { uLit },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*${glow}*uLit;` },
})
const strip = glows('strip', 0.4, 'vColor.rgb*vec3(1.5,1.23,.87)')
const ceiling = glows('ceiling', 0.7, 'vec3(.62,.4,.2)')

/** Rooms with depth behind dark glass: from the way one looks it is worked out which wall, floor or ceiling of a room lies behind each dot. In it stand a sofa or a table, and a lamp. */
const rooms = ({ uLit, uSky }: Shared) => finish('rooms', new MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.3 }), {
  uniforms: { uLit, uSky },
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vP,vE,vF;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vP=position;vF=normal;vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;',
  },
  fragment: {
    '#include <common>': `#include <common>\nuniform float uLit;uniform vec3 uSky;varying vec2 vM;varying vec3 vP,vE,vF;${NOISE}vec3 gRoom;float gBar;`,
    '#include <color_fragment>': `{vec3 n=normalize(vF),d=normalize(vP-vE),t=normalize(vec3(-n.z,0.,n.x));vec3 r=vec3(dot(d,t),d.y,max(.02,-dot(d,n)));
      float H=(vColor.g+vColor.b)*4.,W=5.2,D=4.6;float id=floor(vM.x/W);vec3 o=vec3(vM.x-id*W,clamp(vM.y,0.,H),0.);float own=h21(vec2(id,3.7)),lit=vColor.r*mix(.55,1.,own)*step(.12+.5*(1.-vColor.r),h21(vec2(id,9.1))+.25*vColor.r);
      vec3 far=vec3((r.x>0.?W-o.x:-o.x)/(abs(r.x)<1e-4?1e-4:r.x),(r.y>0.?H-o.y:-o.y)/(abs(r.y)<1e-4?1e-4:r.y),D/r.z);float m=min(far.x,min(far.y,far.z));vec3 p=o+r*m;
      vec3 c;float glow=exp(-distance(p,vec3(W*.5,H*.95,D*.55))*.36);
      if(m==far.z){c=mix(vec3(.62,.42,.25),vec3(.78,.7,.58),step(.45,own));c*=.8+.25*step(.5,fract(p.x*1.3));vec2 a=abs(p.xy-vec2(W*(.35+.3*own),H*.55));if(a.x<.75&&a.y<.42)c=mix(vec3(.16,.26,.33),vec3(.5,.24,.14),h21(vec2(id,5.)));}
      else if(m==far.y)c=r.y>0.?vec3(.95,.84,.66)*(1.+1.6*smoothstep(.22,.1,abs(abs(p.x-W*.5)-1.5))):vec3(.42,.28,.16);
      else c=vec3(.7,.58,.43);
      {float z=1.7+own;vec2 q=(o+r*(z/r.z)).xy;float w=.9+.8*own,x=abs(q.x-W*.5);if(z/r.z<m){if(x<w&&q.y<.45+.35*smoothstep(w-.35,w-.3,x))c=vec3(.5,.44,.36)*(.6+.5*q.y);
        vec2 l=q-vec2(W*.5+w+.45,1.25);if(abs(l.x)<.02&&l.y<0.&&q.y>0.)c=vec3(.1);if(abs(l.x)<.2-.18*l.y&&abs(l.y)<.2)c=vec3(2.6,1.9,1.1);}}
      gRoom=c*(.35+1.1*glow)*lit;float a=fwidth(vM.x);gBar=clamp((.035+a*.5-abs(fract(vM.x/2.6+.5)-.5)*2.6)/a,0.,1.)*clamp(1.5-a*3.,0.,1.);
      diffuseColor.rgb=mix(vec3(.022,.03,.037)+c*.09,vec3(.05),gBar);}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gRoom*vec3(1.,.72,.42)*uLit*(1.-gBar*.9)*1.15+uSky*.04*(1.-uLit);',
  },
})

/** Guards of clear glass, which hold a little of the sky. It takes the place of the kit's glass roof, so that it throws no shade either. */
const guard = plain('railing of glass', { roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.3, side: DoubleSide, depthWrite: false, envMapIntensity: 1.6 })

/** The water on board: still in the pool and on the steps, in white threads where it falls, and lit from below. */
const runnel = ({ uLit, uTime }: Shared) => finish('pool on board', new MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.1 }), {
  uniforms: { uLit, uTime },
  vertex: { '#include <common>': `${METRES['#include <common>']}varying float vFalls;varying vec3 vG;`, '#include <begin_vertex>': `${METRES['#include <begin_vertex>']}vFalls=1.-abs(normal.y);vG=position;` },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG;varying float vFalls;uniform float uLit,uTime;${NOISE}float gNet;`,
    '#include <color_fragment>': `#include <color_fragment>\n{float falls=step(.5,vFalls),t=uTime;vec2 p=vG.xz*1.6;float n=vn(p+vn(p*1.7+t*.3)*1.2+t*.2),k=1.-abs(n*2.-1.);gNet=mix(.5*pow(k,5.)*clamp(1.2-fwidth(p.x)*3.,0.,1.),0.,falls);
      float s=vn(vec2(vM.x*11.,vM.y*2.+t*3.2))*.6+vn(vec2(vM.x*27.,vM.y*3.+t*4.6))*.4;diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.3*n)+gNet*.16,mix(vec3(.3,.58,.62),vec3(.86,.93,.93),smoothstep(.32,.68,s)),falls);gNet+=falls*s;}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(.06,.42,.46),vec3(.34,.5,.48),vFalls)*(.42+.5*gNet)*uLit;',
  },
})

/** The kit's sheet of water lies under the sea of this place and is never seen, so it asks nothing of the card. */
const under = () => new MeshBasicMaterial({ color: '#0c2336' })

/** What is lifted out of the shade by day: how much, and in which light. */
const day = (make: (shared: Shared) => MeshStandardMaterial, share: number, tone?: string) => (shared: Shared) => byDay(make(shared), shared.uLit, share, tone)
const OFF_THE_SEA = '.93,.98,1.'

export const finishes: Own['finishes'] = {
  hull: day(hull, 0.34, OFF_THE_SEA), house: day(house, 0.36, OFF_THE_SEA), linen: day(linen, 0.2), teak: day(teak, 0.2), strip, ceiling: day(ceiling, 0.3), rooms,
  glassroof: guard, pool: runnel, tide: (shared) => loose(tide(shared)), water: under, bead,
  blocks: day(blocks, 0.55), grove: day(grove, 0.4), cliff: day(cliff, 0.32), ashlar: day(ashlar, 0.42), stucco: day(stucco, 0.42), concrete: day(concrete, 0.3), gloss: day(gloss, 0.45, OFF_THE_SEA), canvas: day(canvas, 0.3), hillside,
}
