import { AdditiveBlending, DoubleSide, type Material, MeshStandardMaterial, ShaderChunk, ShaderMaterial, Vector3, type WebGLProgramParametersWithUniforms } from 'three'
import { iron, lead, slate } from '../../kit/finishes/masonry'
import { ashlar, brick, canvas, painted, paving, rusticated, stucco } from '../../kit/finishes/more'
import { finish, NOISE, patch, type Shared } from '../../kit/finishes/patch'
import { facade, styled } from '../../kit/finishes/facade'
import { windowGlass } from '../../kit/finishes/window'
import type { Shown } from '../kind'
import { BROOK, CANTED, CORNER, DAVIES, DOOR, MIDDLE, NORTH, OUTER, TOWER, WEST } from './measures'

// What only this place is made of: brick with a lamp under every bay window, wrought iron, a street that is wet from a shower, and awnings
// with the light of the dining room under them.

type Uniform = Shared[string]
interface Own { uLit: Uniform; uTime: Uniform; uSky: Uniform }

/** Adds to a finish of the kit, and keeps what it does. */
function also<T extends Material>(material: T, name: string, { vertex = {}, fragment = {}, uniforms = {} }: { vertex?: Record<string, string>; fragment?: Record<string, string>; uniforms?: Shared }): T {
  const before = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, gl) => {
    before(shader, gl)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = patch(shader.vertexShader, vertex)
    shader.fragmentShader = patch(shader.fragmentShader, fragment)
  }
  material.customProgramCacheKey = () => `${key} ${name}`
  return material
}

const PLACE = {
  'void main() {': 'varying vec3 vSpot,vTurned;\nvoid main() {',
  '#include <project_vertex>': 'vSpot=transformed;vTurned=objectNormal;\n#ifdef USE_INSTANCING\nvSpot=(instanceMatrix*vec4(transformed,1.)).xyz;vTurned=mat3(instanceMatrix)*vTurned;\n#endif\n#include <project_vertex>',
}
/** The low sun is so orange that red brick in it glows like a coal. `calm` is how much of its colour a thing does not take, and its shadows have soft edges. */
const sunlight = (calm: number, more = '') => patch(ShaderChunk.lights_fragment_begin, {
  'getDirectionalLightInfo( directionalLight, directLight );': `getDirectionalLightInfo( directionalLight, directLight );\ndirectLight.color=mix(directLight.color,vec3(dot(directLight.color,vec3(.3,.5,.2)))*vec3(1.06,1.,.86),${calm.toFixed(2)});${more}`,
  'directionalLightShadow.shadowRadius,': 'directionalLightShadow.shadowRadius*2.4,',
})
/** The houses opposite keep the last sun off everything below their eaves. Where no shadows are drawn, this does it for them. */
const SUNLESS = '\n#ifndef USE_SHADOWMAP\ndirectLight.color*=smoothstep(15.2,18.,vSpot.y);\n#endif'
const shaded = <T extends Material>(material: T, calm = 0.3) => also(material, `sunless ${calm}`, { vertex: PLACE, fragment: { 'void main() {': 'varying vec3 vSpot,vTurned;\nvoid main() {', '#include <lights_fragment_begin>': sunlight(calm, SUNLESS) } })
const RED = 0.62
/** What brick looks like from across a street, where its courses are too fine to see: darker and paler patches, and soot run down from every ledge. */
const weathered = <T extends Material>(material: T) => also(material, 'weathered', { fragment: { '#include <color_fragment>': `#include <color_fragment>
  {vec2 w=vM*vec2(.9,1.6);float cloud=vn(w*.42+3.)*.5+vn(w*1.3)*.3+vn(w*4.1)*.2,run=vn(vec2(vM.x*2.6,vM.y*.16));diffuseColor.rgb*=(.74+.5*cloud)*(1.-.3*smoothstep(.55,.9,run));}` } })

/** Where a small lamp shines up the wall, under each bay of the first floor. */
const LAMPS = [...CANTED.map((u) => [u, NORTH - 1.25]), [DOOR - 3.3, NORTH - MIDDLE.out - 0.7], [DOOR + 3.3, NORTH - MIDDLE.out - 0.7], [OUTER + 3.4, NORTH - 1.25], [TOWER.middle[0], NORTH - 2.3], [WEST - 2.3, TOWER.middle[1]], [WEST - 1.3, -1.6], [WEST - 1.3, 3.4]]
const uLamps = { value: LAMPS.map(([u, v]) => new Vector3(u, 5.1, v)) }
/** The light of those lamps. The balcony over each keeps it off the wall further up, but for what comes past its edge. */
const uplit = <T extends Material>(material: T, uLit: Uniform) => also(shaded(material, RED), 'uplit', {
  uniforms: { uLit, uLamps },
  fragment: {
    'void main() {': `uniform float uLit;uniform vec3 uLamps[${LAMPS.length}];\nvoid main() {`,
    '#include <lights_fragment_end>': `#include <lights_fragment_end>\n{float glow=0.;vec3 face=normalize(vTurned);for(int i=0;i<${LAMPS.length};i++){vec3 to=uLamps[i]-vSpot;float far=dot(to,to);if(far<190.){float up=-to.y,past=length(to.xz)*clamp(2.9/max(up,.1),0.,1.);glow+=max(0.,dot(face,to/sqrt(far))+.12)*smoothstep(-.5,.3,up)*mix(1.,smoothstep(.5,1.9,past),smoothstep(2.8,3.3,up))/(1.+far*.34);}}
      reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.66,.36)*glow*uLit*2.1;}`,
  },
})

/** Wrought iron: thin bars, a row of rings under the rail, and a pair of scrolls in every panel. Drawn on a face a metre high, `metres` from 0 to 1 up it. */
const scrolls = () => finish('scrolls', new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide, transparent: true, depthWrite: false }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': '#include <common>\nvarying vec2 vM;float line(float d,float w,float a){return clamp(.5+(w-abs(d))/a,0.,1.);}',
    '#include <color_fragment>': `#include <color_fragment>
      {float a=max(fwidth(vM.x),fwidth(vM.y))+.0004,y=vM.y,x=vM.x;float bar=line((fract(x/.12)-.5)*.12,.0085,a)*step(y,.8);float cell=(fract(x/.6)-.5)*.6;vec2 p=vec2(abs(cell),y);
      float h=fwidth(y)+.0004;float rails=max(max(line(y-.97,.03,h),line(y-.80,.013,h)),max(line(y-.045,.02,h),line(y-.2,.01,h)));
      float rings=line(length(vec2((fract(x/.15)-.5)*.15,y-.885))-.055,.0095,a);
      float turn=max(line(length(p-vec2(.105,.61))-.088,.014,a),max(line(length(p-vec2(.095,.37))-.07,.013,a),max(line(length(p-vec2(.1,.6))-.035,.012,a),line(p.x-.012-.17*pow(abs(y-.5)*1.7,2.),.012,a)*step(.22,y)*step(y,.78))));
      float all=max(rings,max(turn,bar*step(.19,p.x)));diffuseColor.a=max(mix(all,.23,clamp(a*26.-.35,0.,1.)),rails*mix(1.,.55,clamp(h*18.-.35,0.,1.)));}`,
  },
})

/** The railings on the street: round bars with gilt spears, between two flat rails. `metres` is true metres up from their foot. */
const fence = () => finish('fence', new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.35, side: DoubleSide, transparent: true, depthWrite: false }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': '#include <common>\nvarying vec2 vM;float line(float d,float w,float a){return clamp(.5+(w-abs(d))/a,0.,1.);}',
    '#include <color_fragment>': `#include <color_fragment>
      {float a=max(fwidth(vM.x),fwidth(vM.y))+.0004,y=vM.y,x=(fract(vM.x/.137)-.5)*.137;float bar=line(x,.0105,a)*step(y,1.05);float tip=line(x,max(0.,.03*(1.-abs(y-1.1)/.11)),a)*step(.99,y)*step(y,1.215);
      float rails=max(line(y-.07,.022,a),line(y-.93,.022,a));diffuseColor.a=mix(max(max(bar,rails),tip),mix(.2,.1,step(1.,y)),clamp(a*26.-.35,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.32,.09),step(1.,y));}`,
  },
})

/** Canvas with lamps under it. Its faces are paler by night where they look down, as the light comes through and under them. */
const awning = (uLit: Uniform) => also(shaded(canvas()), 'awning', {
  uniforms: { uLit },
  fragment: { 'void main() {': 'uniform float uLit;\nvoid main() {', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.53,.2)*uLit*(gl_FrontFacing?.46:1.2);' },
})

/** Whatever has a lamp behind it or in it, as warm as its own colour says. */
const lit = (uLit: Uniform) => finish('lit', new MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), {
  uniforms: { uLit },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vColor.rgb*uLit*1.25;' },
})

/** Light that lies on the street, before a door or under an awning. Its `across` runs from -1 to 1 either way. */
const spill = (uLit: Uniform) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uLit },
  vertexShader: 'attribute vec2 across;attribute vec3 color;varying vec2 vQ;varying vec3 vC;void main(){vQ=across;vC=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 vQ;varying vec3 vC;uniform float uLit;void main(){float a=pow(max(0.,1.-length(vQ)),1.6)*uLit;gl_FragColor=vec4(vC*a,a);}',
})

/** A plain cloth on a slanting pole, moving a little. */
const banner = (uTime: Uniform) => also(shaded(new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.85 })), 'banner', {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;attribute float hang;varying float vFold;',
    '#include <begin_vertex>': '#include <begin_vertex>\nfloat sway=position.x*.9+position.y*1.7+uTime*1.6;vFold=cos(sway*2.);transformed.x+=sin(sway*2.)*.07*hang;transformed.z+=cos(sway*1.3)*.08*hang;',
  },
  fragment: { '#include <common>': '#include <common>\nvarying float vFold;', '#include <color_fragment>': '#include <color_fragment>\ndiffuseColor.rgb*=.88+.14*vFold;' },
})

const n = (value: number) => value.toFixed(3)
/**
 * The streets after a shower: worn asphalt, mended here and there, two yellow lines along every kerb and white ones where Davies Street gives
 * way. Where it is still wet it shows the lit ground floor of the hotel, found where the way that the light comes back from meets its two fronts.
 */
const asphalt = (uLit: Uniform) => also(shaded(finish('asphalt', new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, envMapIntensity: 0.38 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec3 vG;', '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;float gWet;${NOISE}float stripe(float d,float w,float a){return clamp(.5+(w-abs(d))/a,0.,1.);}`,
    '#include <color_fragment>': `#include <color_fragment>
      {vec2 q=vG.xz;float a=max(fwidth(q.x),fwidth(q.y))+.001,near=clamp(1.-a*14.,0.,1.);float b=abs(q.y-(${n(BROOK.middle)}))-${n(BROOK.half)},d=abs(q.x-(${n(DAVIES.middle)}))-${n(DAVIES.half)};
      float kerb=b<${n(CORNER)}&&d<${n(CORNER)}?length(vec2(${n(CORNER)}-b,${n(CORNER)}-d))-${n(CORNER)}:-min(b,d);if(b<0.&&d<0.)kerb=9.;
      vec3 k=diffuseColor.rgb*(.8+.26*vn(q*.35)+.2*vn(q*vec2(1.4,1.9)))*mix(1.,.72+.56*h21(floor(q*44.)),near);
      float mend=step(.64,vn(floor(q*vec2(.23,.31))*7.3))*.9;k*=1.-.16*mend;float crack=smoothstep(.03,.0,abs(vn(q*.9+4.)-.5))*near;k*=1.-.35*crack;
      float worn=.62+.38*smoothstep(.25,.6,vn(q*6.));vec3 yellow=vec3(.62,.42,.06),white=vec3(.66,.65,.61);
      k=mix(k,yellow,max(stripe(kerb-.32,.045,a),stripe(kerb-.52,.045,a))*worn*.85);k*=1.-.35*smoothstep(.28,.02,kerb);
      float give=max(stripe(b-.55,.08,a),stripe(b-.95,.08,a))*step(.5,fract(q.x*.9))*step(d,-.2);
      float mid=max(stripe(d+${n(DAVIES.half)},.05,a)*step(3.5,b),stripe(b+${n(BROOK.half)},.05,a)*step(4.5,d))*step(.45,fract((b>0.?q.y:q.x)/5.));k=mix(k,white,max(give,mid)*worn*.9);
      {vec2 m=mod(q+vec2(3.,7.),vec2(19.,23.))-9.5;float r=length(m);k*=1.-.45*stripe(r-.36,.03,a)-.2*step(r,.36)*(.5+.5*step(.5,fract(m.x*9.)));}
      gWet=.2+.8*smoothstep(.42,.72,vn(q*.22+3.)*.65+vn(q*.9)*.25+.16*smoothstep(1.2,.1,kerb));diffuseColor.rgb=k*(1.-.34*gWet);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(.86,.3,gWet);',
    '#include <normal_fragment_maps>': `{vec2 w=vec2(vn(vG.xz*7.)-.5,vn(vG.zx*7.+9.)-.5)*clamp(10./length(vViewPosition),0.,1.)*.05;normal=normalize(normal+(viewMatrix*vec4(w.x,0.,w.y,0.)).xyz);}`,
  },
})), 'wet', {
  uniforms: { uLit },
  fragment: {
    'void main() {': 'uniform float uLit;uniform mat4 modelMatrix;\nvoid main() {',
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>
      {vec3 away=normalize((vec4(normalize(-vViewPosition),0.)*viewMatrix).xyz);vec3 go=normalize((vec4(away,0.)*modelMatrix).xyz);go.xz+=(vec2(vn(vG.xz*9.),vn(vG.zx*11.+5.))-.5)*.1*clamp(8./length(vViewPosition),0.,1.);go.y=abs(go.y);
      float far=1e3,along=0.;if(go.z>.02){far=(${n(NORTH - 0.6)}-vG.z)/go.z;along=vG.x+go.x*far;if(far<0.||along<${n(WEST - 1)})far=1e3;}
      if(go.x>.02){float t=(${n(WEST - 0.6)}-vG.x)/go.x;float s=vG.z+go.z*t;if(t>0.&&t<far&&s>${n(NORTH - 1)}){far=t;along=s*.97+4.;}}
      if(far<90.){float high=vG.y+go.y*far,blur=.7+far*.03;float shop=smoothstep(-blur,1.2+blur,high)*smoothstep(4.+blur,3.2-blur,high);float bay=abs(fract((along+${n(30)})/3.6)-.375)*3.6;
        float pane=smoothstep(1.25+blur,.85-blur*.5,bay);float up=smoothstep(5.,7.,high)*smoothstep(22.,16.,high);
        vec3 seen=vec3(1.,.55,.22)*shop*(.35+.65*pane)*.8+vec3(.22,.09,.05)*up*.4;float flat_=pow(1.-clamp(go.y,0.,1.),4.);totalEmissiveRadiance+=seen*uLit*gWet*gWet*(.03+.42*flat_);}}`,
  },
})

/** The windows of the town beyond. */
export const TOWN = { trim: '#dcd7cb', shops: 0.4 }

/** Drawn iron is a face that is mostly holes: seen along it, it would shine like a pane with the sky in it. */
const dull = <T extends Material>(material: T) => also(shaded(material), 'dull', { fragment: { '#include <aomap_fragment>': '#include <aomap_fragment>\nreflectedLight.directSpecular*=.15;reflectedLight.indirectSpecular*=.05;' } })

/** What shown.ts hands on. */
export const finishes: Shown['finishes'] = {
  brick: ({ uLit }) => uplit(weathered(brick()), uLit), rubbed: ({ uLit }) => uplit(painted(), uLit),
  painted: () => shaded(painted()), ashlar: () => shaded(ashlar()), stucco: () => shaded(stucco()), slate: () => shaded(slate(), RED), paving: () => shaded(paving()), lead: () => shaded(lead(), RED), iron: () => shaded(iron()),
  window: ({ uLit, uSky }: Own) => also(shaded(windowGlass('window', { uLit, uSky, uShare: { value: 0.46 } })), 'rooms', { fragment: { 'step(vOwn.z,uShare)': 'step(vOwn.z,vKind.y<.5?1.:uShare)',
    // on the street the lamps hang from the ceiling, and dark shapes of chairs, flowers and goods stand before them
    'totalEmissiveRadiance+=warm*on*up': 'if(vKind.y<.5){vec2 q=vQ*vPane.xy,own=floor(vOwn.xy*97.+.5)/97.;float seat=floor(q.x/.62+own.x*9.),c=abs(fract(q.x/.62+own.x*9.)-.5)*.62,tall=.34+.2*h21(vec2(seat,own.y*50.));float goods=smoothstep(.03,0.,length(max(vec2(c-.13,q.y-tall+.1),0.))-.1)*step(.25,h21(vec2(seat,7.)));up=(.45+.75*smoothstep(0.,.9,vQ.y))*(.82+.3*vn(q*1.7+own.y*30.))*(1.-.62*goods);}\ntotalEmissiveRadiance+=warm*on*up' } }),
  facade: ({ uLit, uSky }: Own) => also(facade({ uLit, uSky, ...styled(TOWN), uShare: { value: 0.3 } }), 'calm', { fragment: { '#include <lights_fragment_begin>': sunlight(RED) } }),
  scrolls: () => dull(scrolls()), fence: () => dull(fence()), rusticated: () => shaded(rusticated()), awning: ({ uLit }) => awning(uLit), lit: ({ uLit }) => lit(uLit), spill: ({ uLit }) => spill(uLit), banner: ({ uTime }) => banner(uTime), asphalt: ({ uLit }) => asphalt(uLit),
}
