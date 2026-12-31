import { AdditiveBlending, DoubleSide, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE, POINTS, type Shared } from './patch'

export const cloth = () => new MeshStandardMaterial({ roughness: 0.85 })
export const skin = () => new MeshStandardMaterial({ roughness: 0.85, vertexColors: true })
export const paint = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25, envMapIntensity: 1.3 })

/** The lochs: nearly a mirror, with small ripples close by. */
export const water = (uTime: Shared[string]) => finish('water', new MeshStandardMaterial({ color: '#6f7690', roughness: 0.1, metalness: 0.92, envMapIntensity: 1.25 }), {
  uniforms: { uTime }, vertex: POINTS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;uniform float uTime;${NOISE}`,
    '#include <normal_fragment_maps>': `vec2 w=vec2(vG.x,-vG.z)*.8;float t=uTime*.35;
      normal=normalize(normal+.022*vec3(vn(w+t)-.5,0.,vn(w.yx*1.3-t)-.5)*clamp(60./length(vViewPosition),0.,1.));`,
  },
})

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
