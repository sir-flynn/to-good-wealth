import type { Reflection } from '../../light/mirror'
import { AdditiveBlending, DoubleSide, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE, POINTS, type Shared } from './patch'

export const cloth = () => new MeshStandardMaterial({ roughness: 0.85 })
export const skin = () => new MeshStandardMaterial({ roughness: 0.85, vertexColors: true })
export const paint = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25, envMapIntensity: 1.3 })

/** The colour of water, how clear of the sky it is, and how high its ripples stand. A turquoise lagoon is about { colour: '#1f9a9c', metal: 0.3, waves: 0.8 }. */
export interface WaterLook { colour?: string; metal?: number; rough?: number; waves?: number }

/** What a water needs to show the picture in a mirror, and how it lays it over what the screen shows already, for so the mirror was drawn. */
const MIRRORED = { ...POINTS, '#include <common>': `${POINTS['#include <common>']}varying vec4 vMirror;varying float vY;uniform mat4 uMirrorAt;`, '#include <begin_vertex>': `${POINTS['#include <begin_vertex>']}{vec4 w=modelMatrix*vec4(position,1.);vY=w.y;vMirror=uMirrorAt*w;}` }
const SEES = 'varying vec4 vMirror;varying float vY;uniform sampler2D uMirror;uniform float uMirrorY;'
const shows = (least: string) => `#include <colorspace_fragment>
{float near=1.-smoothstep(.06,.14,abs(vY-uMirrorY));vec2 sway=vec2(vn(vG.xz*1.7+uTime*.6)-.5,vn(vG.zx*2.3-uTime*.5)-.5)*.035*uWaves;vec3 seen=texture2D(uMirror,clamp(vMirror.xy/vMirror.w+sway,0.,1.)).rgb;
        float f=mix(mix(${least},.62,metalnessFactor),1.,pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.));gl_FragColor.rgb=mix(gl_FragColor.rgb,seen*mix(vec3(1.),vec3(.86,.9,.95),.7),near*f*.9);}`

/** The lochs: nearly a mirror, with small ripples close by. */
export const water = (uTime: Shared[string], { colour = '#6f7690', metal = 0.92, rough = 0.1, waves = 1 }: WaterLook = {}, mirror: Reflection | null = null) => finish(mirror ? 'water with a mirror' : 'water', new MeshStandardMaterial({ color: colour, roughness: rough, metalness: metal, envMapIntensity: 1.25 }), {
  uniforms: { uTime, uWaves: { value: waves }, ...mirror },
  vertex: mirror ? MIRRORED : POINTS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;uniform float uTime,uWaves;${NOISE}${mirror ? SEES : ''}`,
    '#include <normal_fragment_maps>': `vec2 w=vec2(vG.x,-vG.z)*.8;float t=uTime*.35;
      normal=normalize(normal+.022*uWaves*vec3(vn(w+t)-.5,0.,vn(w.yx*1.3-t)-.5)*clamp(60./length(vViewPosition),0.,1.));`,
    ...(mirror && { '#include <colorspace_fragment>': shows('.12') }),
  },
})

/** The still dark water of a basin or a garden pond: it shows the trees and the hedges round it low down, and the sky only where one looks into it from above. `POND` is how it looks unless a place says so. */
const POND = { colour: '#243a37', metal: 0.5, rough: 0.07, waves: 1 }
export const pond = ({ uTime, uHigh, uLow }: Pick<Shared, 'uTime' | 'uHigh' | 'uLow'>, look: WaterLook = {}, mirror: Reflection | null = null) => {
  const { colour, metal, rough, waves } = { ...POND, ...look }
  return finish(mirror ? 'pond with a mirror' : 'pond', new MeshStandardMaterial({ color: colour, roughness: rough, metalness: metal, envMapIntensity: 1.1 }), {
    uniforms: { uTime, uHigh, uLow, uWaves: { value: waves }, ...mirror },
    vertex: mirror ? MIRRORED : POINTS,
    fragment: {
      '#include <common>': `#include <common>\nvarying vec3 vG;uniform float uTime,uWaves;uniform vec3 uHigh,uLow;${NOISE}${mirror ? SEES : ''}float gUp;`,
      '#include <normal_fragment_maps>': `{float t=uTime*.9,fine=clamp(26./length(vViewPosition)*.1,0.,1.);vec2 a=vG.xz*2.1,b=vG.zx*5.3;
        vec2 slope=vec2(vn(a+t)-vn(a+vec2(.6,0.)+t),vn(a-t)-vn(a+vec2(0.,.6)-t))*.5+vec2(vn(b+t*1.7)-.5,vn(b.yx-t*1.3)-.5)*.3*fine;
        vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);normal=normalize(normal+(viewMatrix*vec4(slope.x,0.,slope.y,0.)).xyz*.2*uWaves);
        gUp=dot(reflect(-normalize(vViewPosition),normal),up);}`,
      // the sky, the more of it the flatter one looks; low down what stands round it, which no sky has in it
      '#include <opaque_fragment>': `{float gaze=clamp(dot(normalize(vViewPosition),normal),0.,1.),banks=smoothstep(.03,.2,gUp+(vn(vG.xz*.7)-.5)*.1);
        vec3 sky=mix(mix(uLow,uHigh,.45),uHigh*vec3(.72,.95,1.05),smoothstep(.08,.5,gUp))*.5;sky=mix(vec3(dot(sky,vec3(.3,.55,.15))),sky,.75);outgoingLight=mix(min(outgoingLight*.5,vec3(.05,.085,.1))+max(outgoingLight-.7,0.),mix(sky*vec3(.1,.17,.15),sky,banks),mix(.16,1.,pow(1.-gaze,3.2)));}\n#include <opaque_fragment>`,
      ...(mirror && { '#include <colorspace_fragment>': shows('.12') }),
    },
  })
}

/** Shallow water over sand, clear to the deep in patches and gone by the edge of its sheet, which lies just above the sea. */
export const lagoon = (uTime: Shared[string]) => finish('lagoon', new MeshStandardMaterial({
  color: '#2ba79f', roughness: 0.16, metalness: 0.25, envMapIntensity: 0.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
}), {
  uniforms: { uTime }, vertex: POINTS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;uniform float uTime;${NOISE}`,
    '#include <color_fragment>': `float n=vn(vG.xz*.009+7.)*.65+vn(vG.xz*.031)*.35;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.62,.52),smoothstep(.5,.85,n)*.6);
      diffuseColor.a=(.62+.3*n)*(1.-smoothstep(.35,1.,length(vG.xz)/1400.+(n-.5)*.3));`,
    '#include <normal_fragment_maps>': `vec2 w=vec2(vG.x,-vG.z)*.8;float t=uTime*.35;
      normal=normalize(normal+.022*vec3(vn(w+t)-.5,0.,vn(w.yx*1.3-t)-.5)*clamp(60./length(vViewPosition),0.,1.));`,
  },
})

/** The Saltire, moving in the wind. */
export const flag = (uTime: Shared[string]) => finish('flag', new MeshStandardMaterial({ side: DoubleSide, roughness: 0.8 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;varying vec2 vF;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvF=uv;transformed.z+=sin(uv.x*7.-uTime*5.)*.22*uv.x;transformed.y+=-uv.x*uv.x*.35+sin(uv.x*5.-uTime*4.)*.07*uv.x;',
  },
  fragment: {
    '#include <common>': '#include <common>\nvarying vec2 vF;',
    '#include <color_fragment>': 'float d=min(abs(vF.y-vF.x),abs(vF.y-1.+vF.x));diffuseColor.rgb=mix(vec3(.8),vec3(.003,.09,.42),smoothstep(.09,.11,d));',
  },
})

/** Water thrown up by a fountain: thin veils that rise and fall, brighter where the lamps under it are lit. Its `across` runs from -1 to 1 over the jet and from 0 to 1 up it. */
export const jet = (uTime: Shared[string], uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime, uLit },
  vertexShader: 'attribute vec2 across;varying vec2 vQ;void main(){vQ=across;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vQ;uniform float uTime,uLit;${NOISE}void main(){float n=vn(vec2(vQ.x*9.,vQ.y*7.-uTime*4.))*.6+vn(vec2(vQ.x*23.,vQ.y*19.-uTime*7.))*.4;
    float a=smoothstep(.32,.85,n+.25*(1.-vQ.y))*(1.-smoothstep(.55,1.,abs(vQ.x)))*(1.-smoothstep(.8,1.,vQ.y));vec3 c=mix(vec3(.62,.66,.78),vec3(1.,.86,.7),uLit*.55*(1.-vQ.y*.7));gl_FragColor=vec4(c,a*.72);}`,
})

/** The white rings a jet makes where it falls back, and the ripples that run out from them. Its `across` runs from -1 to 1 either way over a flat square. */
export const foam = (uTime: Shared[string], uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { uTime, uLit },
  vertexShader: 'attribute vec2 across;varying vec2 vQ,vAt;void main(){vQ=across;vAt=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vQ,vAt;uniform float uTime,uLit;${NOISE}void main(){float d=length(vQ);float n=vn(vAt*5.-uTime*.7)*.6+vn(vAt*13.+uTime*1.3)*.4;
    float froth=smoothstep(.52,.2,d)*smoothstep(.2,.62,n+.25*smoothstep(.5,.1,d));float rings=.34*smoothstep(.35,.95,sin((d-uTime*.16)*34.+n*2.))*smoothstep(1.,.45,d)*step(.2,d);
    gl_FragColor=vec4(mix(vec3(.66,.7,.8),vec3(.95,.84,.74),uLit*.6),max(froth*.85,rings));}`,
})

/** What a car has besides its paint: dark glass that shines, chrome, tyres, and lamps that burn when the others do. Its colours say which. */
export const fittings = (uLit: Shared[string]) => finish('fittings', new MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.5, envMapIntensity: 1.5 }), {
  uniforms: { uLit },
  fragment: {
    '#include <common>': '#include <common>\nuniform float uLit;',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\n{float tail=step(.1,vColor.r-vColor.g*2.),head=step(.8,vColor.b);totalEmissiveRadiance+=(vec3(1.9,1.5,.95)*head+vec3(.5,.008,.004)*tail)*uLit;}',
  },
})

export const lampGlass = () => new MeshStandardMaterial({ color: '#efe9da', roughness: 0.25, emissive: '#ffb869', emissiveIntensity: 0 })

/** A swimming pool, lit from below when the lamps are on. */
export const pool = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.2, emissive: '#2fb6c2', emissiveIntensity: 0 })

const glowing = { transparent: true, depthWrite: false, blending: AdditiveBlending }

/** A soft ball of light about each lamp, always facing the camera. */
export const lampGlow = (uLit: Shared[string]) => new ShaderMaterial({
  ...glowing, uniforms: { uLit },
  vertexShader: `varying vec2 vQ;void main(){vQ=position.xy;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(modelViewMatrix[0].xyz);
    p.xy+=position.xy*s*1.7;p.z+=s*.4;gl_Position=projectionMatrix*p;}`,
  fragmentShader: 'varying vec2 vQ;uniform float uLit;void main(){float d=length(vQ);float a=pow(max(0.,1.-d),3.)*.75*uLit;gl_FragColor=vec4(vec3(1.,.62,.3)*a,a);}',
})

/** And its light on the ground. */
export const lampLight = (uLit: Shared[string]) => new ShaderMaterial({
  ...glowing, uniforms: { uLit },
  vertexShader: 'attribute vec2 across;varying vec2 vQ;void main(){vQ=across;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 vQ;uniform float uLit;void main(){float a=pow(max(0.,1.-length(vQ)),2.)*.5*uLit;gl_FragColor=vec4(vec3(1.,.55,.24)*a,a);}',
})
