import { AdditiveBlending, type Color, DoubleSide, MeshPhysicalMaterial, MeshStandardMaterial, type MeshStandardMaterialParameters, ShaderMaterial } from 'three'
import { finish } from '../../kit/finishes/patch'
import { DOORS, NEAREST } from './measures'
import { hull, SPOTS } from './hull'

type Value<T> = { value: T }
interface Shared { uLit: Value<number>; uTime: Value<number>; uSky: Value<Color> }

const drawn = (name: string, about: MeshStandardMaterialParameters, { pixels = '', rough = '', light = '', extra = '', lit = '', uniforms = {} as Record<string, Value<unknown>> } = {}) => finish(`airfield ${name}`, new MeshStandardMaterial({ vertexColors: true, metalness: 0, ...about }), {
  uniforms, vertex: SPOTS.vertex,
  fragment: {
    '#include <common>': `${SPOTS.read}${extra}`, '#include <color_fragment>': `#include <color_fragment>\n${pixels}`,
    '#include <roughnessmap_fragment>': `#include <roughnessmap_fragment>\n${rough}`, '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n${light}`, '#include <lights_fragment_end>': `#include <lights_fragment_end>\n${lit}`,
  },
})

/** A lamp, or a lit room seen through a small window: its own colour, by day a little of it. */
const glow = ({ uLit }: Shared) => drawn('glow', { roughness: 0.35 }, { uniforms: { uLit }, extra: 'uniform float uLit;', light: 'totalEmissiveRadiance+=diffuseColor.rgb*(.12+1.15*uLit);' })
/**
 * What stands in a lit hall, where no lamp of ours reaches: the light of its ceiling is worked into it. In the first bay that light is warm, falls
 * from lamps in rows, and leaves the roof above them and every underside in the dark.
 */
const HALL = `vec3 hall(vec3 tone){vec3 n=normalize(vOwn);if(dot(n,vG-vEye)>0.)n=-n;if(vG.z>${(DOORS + 0.4).toFixed(2)}||vG.x>${NEAREST.toFixed(2)})return tone*vec3(1.,.9,.76)*(.1+.95*uLit)*(.72+.28*n.y);
  float fall=.34+.66*max(0.,n.y)+.3*(1.-abs(n.y)),up=smoothstep(17.,5.,vG.y);
  return .8*tone*mix(vec3(1.,.66,.36),vec3(1.,.8,.56),up)*fall*mix(.18,.82,up)*(.62+.38*smoothstep(0.,1.6,vG.y))*(.08+.9*uLit);}`
const indoors = (name: string, pixels = '') => ({ uLit }: Shared) => finish(`airfield ${name}`, new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: DoubleSide }), {
  uniforms: { uLit }, vertex: SPOTS.vertex,
  fragment: {
    '#include <common>': `${SPOTS.read}uniform float uLit;${HALL}`, '#include <color_fragment>': `#include <color_fragment>\n${pixels}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=hall(diffuseColor.rgb);', '#include <lights_fragment_end>': '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=.3;reflectedLight.indirectSpecular*=.3;',
  },
})
const inside = indoors('inside')
/** The cloth over a sleeping jet: it hangs in folds from her back, and straps hold it below. */
const cover = indoors('cover', `diffuseColor.rgb*=.82+.34*vn(vec2(vM.y*1.6+vn(vM*.45)*1.5,vM.x*.5));`)

/** The glow about a light of the field, which faces the camera and is never smaller than a dot or two. */
const halo = ({ uLit }: Shared) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uLit },
  vertexShader: 'varying vec2 vQ;varying vec3 vTone;void main(){vQ=position.xy;vTone=vec3(1.);\n#ifdef USE_INSTANCING_COLOR\nvTone=instanceColor;\n#endif\nvec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(modelViewMatrix[0].xyz)*length(instanceMatrix[0].xyz);p.xy+=position.xy*max(s,-p.z*.0045);p.z+=s*.3;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec2 vQ;varying vec3 vTone;uniform float uLit;void main(){float d=length(vQ);float a=pow(max(0.,1.-d),2.6)*uLit;gl_FragColor=vec4(mix(vTone,vec3(1.),.75*pow(max(0.,1.-d*1.5),3.))*a,a);}',
})
/** The light itself, in the colour it is set down with. */
const bulb = ({ uLit }: Shared) => finish('airfield bulb', new MeshStandardMaterial({ roughness: 0.4 }), { uniforms: { uLit }, fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(diffuseColor.rgb,vec3(1.),.35)*(.12+1.6*uLit);' } })
/** The cabin behind one of her windows: a lamp under the ceiling, the back of an armchair, and the sky in the pane. */
const cabin = ({ uLit }: Shared) => drawn('cabin', { roughness: 0.08, envMapIntensity: 1.1, side: DoubleSide }, {
  uniforms: { uLit }, extra: 'uniform float uLit;vec3 gRoom;',
  pixels: `{float id=floor(vM.x/4.+.5),t=h21(vec2(id,5.));vec2 q=vec2(vM.x-id*4.,vM.y*.62),f=fwidth(q)*1.5+.01;float d=length(vec2(q.x,vM.y));vec3 c=mix(vec3(.5,.26,.1),vec3(1.,.66,.33),smoothstep(-.6,.5,q.y));
    c=mix(c,vec3(1.,.9,.66),smoothstep(.55,.1,length((q-vec2(.3-.6*t,.42))*vec2(.8,1.7))));c=mix(c,vec3(.44,.28,.18),smoothstep(f.x,-f.x,max(abs(q.x-.55+t*.9)-.27,q.y+.1)));
    gRoom=c*mix(1.,.3,smoothstep(.72,1.,d));diffuseColor.rgb=gRoom*.05;}`,
  light: 'totalEmissiveRadiance+=gRoom*(.05+.8*uLit);',
})

/** The terminal's skin: small square shingles of aluminium laid as diamonds, each a shade of its own, which melt into a soft shine from afar. */
const shingles = () => drawn('shingles', { roughness: 0.36, metalness: 0.62, envMapIntensity: 1.25 }, {
  pixels: `{vec2 q=mat2(.7071,.7071,-.7071,.7071)*vM/.35;float a=max(fwidth(q.x),fwidth(q.y));vec2 c=fract(q);float near=clamp(1.3-a*1.5,0.,1.);float t=h21(floor(q));
    float edge=max(smoothstep(.07+a,.0,c.x),smoothstep(.07+a,.0,c.y));
    diffuseColor.rgb*=mix(1.,.86+.26*t,near)*(1.-.45*edge*near)*(.95+.09*vn(vM*.16));}`,
})
/** Where rain has run down a wall for years, what it washed out of the seams, and the splashes along its foot. */
const RUNS = `float h=vG.y,drip=vn(vec2(vM.x*2.1,h*.07+3.))*.6+vn(vec2(vM.x*6.3,h*.16))*.4,run=smoothstep(.52,.8,drip);diffuseColor.rgb*=1.-.4*run*(.45+.55*vn(vec2(vM.x*.3,h*.2)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.1,.065),.3*smoothstep(.72,.95,drip));diffuseColor.rgb*=1.-.45*exp(-h*1.5)*(.6+.4*vn(vec2(vM.x*1.9,2.)));`
/** Long sheets of aluminium with seams half a metre apart. */
const skin = () => drawn('skin', { roughness: 0.52, metalness: 0.5, envMapIntensity: 1.15, side: DoubleSide }, {
  pixels: `{float q=vM.x/.5,a=fwidth(q),c=fract(q);float j=smoothstep(.08+a,.0,min(c,1.-c))*clamp(1.2-a*1.6,0.,1.);diffuseColor.rgb*=(.93+.1*vn(vM*vec2(.35,.08)))*(1.-.3*j);}`,
})
/** The great doors: pale sheets with fine upright ribs. */
const ribbed = () => drawn('ribbed', { roughness: 0.5, metalness: 0.3 }, {
  pixels: `{float q=vM.x/.32,a=fwidth(q),c=fract(q);float near=clamp(1.2-a*1.4,0.,1.);diffuseColor.rgb*=(.95+.07*vn(vM*vec2(.5,.12)))*mix(1.,.86+.2*smoothstep(.1,.35,c)*smoothstep(1.,.75,c),near);${RUNS}}`,
})
/** Clear glass: one sees through it from in front and the sky in it from the side. It goes by the name of the kit's own, which is known to throw no shadow. */
const glass = () => finish('airfield glass', new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.04, metalness: 0, transparent: true, depthWrite: false, side: DoubleSide, envMapIntensity: 1.3 }), {
  fragment: { '#include <opaque_fragment>': '{float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);diffuseColor.a=.16+.72*f;}\n#include <opaque_fragment>' },
})
/** Dark glass with rooms behind it: a line of lamps under a ceiling, somebody's blind, and mullions a metre and a half apart. */
const slot = ({ uLit }: Shared) => drawn('slot', { roughness: 0.09, metalness: 0.3, envMapIntensity: 1.25 }, {
  uniforms: { uLit }, extra: 'uniform float uLit;float gBar,gCell;',
  pixels: '{float q=vM.x/1.5,a=fwidth(q),c=fract(q);gBar=smoothstep(.03+a,.0,min(c,1.-c))*clamp(1.2-a*1.5,0.,1.);gCell=h21(vec2(floor(q/2.),7.));diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*gCell),vec3(.42,.44,.45),gBar);}',
  light: '{float up=smoothstep(.0,1.3,vM.y);totalEmissiveRadiance+=vec3(1.,.66,.36)*uLit*(1.-gBar)*(.035+smoothstep(.25,.75,gCell)*(.3*up*up+.35*smoothstep(.09,.03,abs(vM.y-1.12))));}',
})
/** The world as a globe shows it: pale land that nobody can name, on a green sea. */
const globe = () => drawn('globe', { roughness: 0.35 }, { pixels: '{vec2 p=vM*vec2(7.,5.);float n=vn(p)*.6+vn(p*2.9+4.)*.4,a=fwidth(n)+.01;diffuseColor.rgb=mix(diffuseColor.rgb*.55,vec3(.6,.48,.27),smoothstep(.54-a,.54+a,n));}' })
/** What is so far off or so thin that it has no side of its own to the sun: the light of the sky, and a share of the sun's. */
const AFAR = (sun: number) => `\n#if NUM_DIR_LIGHTS>0\nreflectedLight.directDiffuse=vec3(0.);reflectedLight.directSpecular=vec3(0.);reflectedLight.indirectSpecular=vec3(0.);reflectedLight.indirectDiffuse=diffuseColor.rgb*.3183*(hemisphereLights[0].skyColor+directionalLights[0].color*${sun.toFixed(2)});\n#endif`
/** Crowns of trees far off, cut out of a plain band: each a round top of its own height, darker where one stands behind another. */
const treeline = () => drawn('treeline', { roughness: 1, side: DoubleSide, alphaTest: 0.5 }, {
  pixels: `{float x=vM.x/9.;float top=0.;for(int i=-1;i<2;i++){float n=floor(x)+float(i);float t=h21(vec2(n,3.)),d=(x-n-.5-.4*(t-.5))/(.72+.3*t);top=max(top,(.55+.4*t)*sqrt(max(0.,1.-d*d)));}
    float y=vM.y+(vn(vM*vec2(.9,26.))-.5)*.09;diffuseColor.a=step(y,max(top,.42));float f=vn(vM*vec2(.35,11.));diffuseColor.rgb*=mix(vec3(.085,.11,.06),vec3(.17,.21,.1),f*(.35+.65*vM.y))*(.8+.5*h21(vec2(floor(x),5.)));}`, lit: AFAR(0.2),
})
/** Mist that lies on the grass until the sun has reached it: thickest at its foot, and never of an even height. */
const mist = ({ uTime }: Shared) => drawn('mist', { roughness: 1, side: DoubleSide, transparent: true, depthWrite: false }, {
  uniforms: { uTime }, extra: 'uniform float uTime;',
  pixels: '{float n=vn(vec2(vM.x*.009+uTime*.01,1.))*.6+vn(vec2(vM.x*.031-uTime*.016,vM.y*1.6))*.4;diffuseColor=vec4(vec3(.93,.87,.82),.95*diffuseColor.r*smoothstep(.1,.6,n)*pow(max(0.,1.-vM.y),1.3)*smoothstep(0.,.14,vM.y));}', lit: AFAR(0.24),
})
/** Long grass, each tuft in a tone of its own. Both sides of a blade are lit as the field is, or half of them would stand there black. */
const blade = () => finish('airfield blade', new MeshStandardMaterial({ roughness: 1, side: DoubleSide, envMapIntensity: 0.6 }), { fragment: { '#include <normal_fragment_begin>': '#include <normal_fragment_begin>\nnormal=normalize(vNormal);' } })

export const finishes = { glow, inside, halo, shingles, skin, ribbed, glassroof: glass, slot, globe, treeline, mist, blade, cover, hull, bulb, cabin }
