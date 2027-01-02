import { type Material, MeshStandardMaterial, ShaderChunk, type WebGLProgramParametersWithUniforms } from 'three'
import { finish, NOISE, patch } from '../../kit/finishes/patch'
import { facade, type FacadeStyle, styled } from '../../kit/finishes/facade'
import { EAVES, FIRST, HALF, PAVILION, REGISTER, STREET, TOWER } from './measures'

// The stone of the hotel and of the town round it, and the light that falls on it. Every face knows its height over the street, from `street` in rise.ts.

interface Shared { uLit: { value: number } }
const n = (value: number) => value.toFixed(2)
const DOME = HALF - PAVILION / 2

/** Passes on where a face lies, from the street before the door, and the way it faces. */
const PLACED = {
  '#include <common>': '#include <common>\nattribute vec2 metres;attribute float street;varying vec2 vM;varying vec3 vAt,vWay;',
  '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;',
  '#include <project_vertex>': 'vAt=transformed;vWay=objectNormal;\n#ifdef USE_INSTANCING\nvAt=(instanceMatrix*vec4(transformed,1.)).xyz;vWay=mat3(instanceMatrix)*vWay;\n#endif\nvAt.y-=street;\n#include <project_vertex>',
}
/**
 * Where no shadows are drawn, the houses over the way still keep the low sun off all that lies under a line, and the hotel keeps it off what is
 * behind it. The sun stands five degrees high in the west-north-west: by day, when no lamp is lit, this is left out.
 */
const SHADED = patch(ShaderChunk.lights_fragment_begin, {
  'getDirectionalLightInfo( directionalLight, directLight );': `getDirectionalLightInfo( directionalLight, directLight );\n#ifndef USE_SHADOWMAP
    {float far=max(0.,vAt.z-(${n(STREET.shops)}))/.56;float line=step(${n(STREET.shops)},vAt.z)*(vAt.y>-20.&&far<420.?22.-far*.0875:-99.);float over=vAt.z-.674*(vAt.x-${n(HALF)});
      if(vAt.x>${n(HALF + 1)}&&abs(over)<${n(HALF)})line=max(line,33.-(vAt.x-${n(HALF)})*.1);directLight.color*=mix(1.,smoothstep(line-1.,line+1.6,vAt.y),step(.01,uLit));}\n#endif`,
})
/** Floodlight: lamps on the first floor's balcony and on the great cornice shine up the walls, others stand at the feet of the domes and of the tower, and under its clocks. */
const FLOOD = `#include <lights_fragment_end>
  {vec3 way=normalize(vWay);float y=vAt.y,glow=0.;vec2 q=abs(vAt.xz);
  if(max(q.x,q.y)<${n(HALF + 3.5)}){
    float s=abs(way.x)>abs(way.z)?vAt.z:vAt.x;float up=max(0.,y-${n(FIRST + 0.4)}),beam=exp(-pow((fract(s/2.75)-.5)*2.75/(.34+.2*up),2.));
    glow+=step(${n(FIRST + 0.3)},y)*(.1+.9*beam)*exp(-up/4.2)*.85*step(y,18.5);
    up=max(0.,y-18.6);glow+=step(18.5,y)*exp(-up/3.4)*.34;
    vec2 d=abs(q-${n(DOME)});float dome=smoothstep(6.6,5.2,max(d.x,d.y));up=max(0.,y-${n(EAVES + 0.3)});glow+=dome*step(${n(EAVES)},y)*(.25+.75*exp(-up/3.6))*.95;
    vec2 t=abs(vAt.xz-vec2(${n(TOWER.at[0])},${n(TOWER.at[1])}));float shaft=smoothstep(${n(TOWER.half + 2.2)},${n(TOWER.half + 1.4)},max(t.x,t.y))*step(23.,y);
    glow=mix(glow,exp(-max(0.,y-23.4)/8.)*.95+step(${n(TOWER.stage - 0.6)},y)*exp(-max(0.,y-${n(TOWER.stage - 0.6)})/8.)*.72+step(${n(TOWER.wall)},y)*exp(-max(0.,y-${n(TOWER.wall)})/4.)*.42,shaft);
  }
  else if(vAt.z<${n(REGISTER.front + 2)}&&abs(vAt.x-${n(REGISTER.middle)})<${n(REGISTER.half + 1)}&&vAt.z>${n(REGISTER.front - REGISTER.deep)}){float s=abs(way.x)>abs(way.z)?vAt.z:vAt.x;glow=(.12+.88*exp(-pow((fract(s/4.)-.5)*4./(.4+.2*max(0.,y)),2.)))*exp(-max(0.,y-.8)/4.6)*.62*step(.6,y)+step(13.5,y)*exp(-(y-13.5)/5.)*.5;}
  reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.57,.235)*glow*uLit*(.35+.65*clamp(1.-way.y*1.4,0.,1.3))*1.35;}`

/** What streaks and blackens all of it: rain below every ledge, and a hundred and twenty years of smoke. */
const WEATHER = `float drop=10.,y=vAt.y;for(int i=0;i<7;i++){float ledge=i==0?5.1:i==1?9.8:i==2?14.:i==3?17.6:i==4?22.6:i==5?29.:37.;if(y<ledge)drop=min(drop,ledge-y);}
  float runs=vn(vec2(vM.x*2.3,y*.11))*.6+vn(vec2(vM.x*6.3,y*.24))*.4;float soot=smoothstep(2.9,.05,drop)*(.25+.75*smoothstep(.3,.7,runs))*.62;
  soot=max(soot,smoothstep(.46,.8,vn(vAt.xz*.21+y*.17)*.55+vn(vM*.9)*.45)*.5)+smoothstep(20.,44.,y)*.12+smoothstep(1.6,0.,y)*step(-.6,y)*.22;`

const stone = (name: string, pixels: string) => ({ uLit }: Shared) => {
  const made = finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.9 }), {
    uniforms: { uLit }, vertex: PLACED,
    fragment: {
      '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vAt,vWay;uniform float uLit;${NOISE}`, '#include <color_fragment>': `#include <color_fragment>\n{${WEATHER}${pixels}}`,
      '#include <lights_fragment_begin>': SHADED, '#include <lights_fragment_end>': FLOOD,
    },
  })
  return made as Material
}

/**
 * Honey-grey sandstone. Its courses are of five heights and its blocks of any length, each of its own tone; some are renewed and pale, some black.
 */
export const sandstone = stone('sandstone', `float m=vM.y*.5,f=fract(m)*2.,r=floor(m)*5.,foot=0.,high=.46;if(f>.46){foot=.46;high=.33;r+=1.;}if(f>.79){foot=.79;high=.42;r+=1.;}if(f>1.21){foot=1.21;high=.29;r+=1.;}if(f>1.5){foot=1.5;high=.5;r+=1.;}
  float wide=.62+.62*h21(vec2(r,3.)),x=vM.x/wide+h21(vec2(r,8.))*9.,i=floor(x),c=fract(x),cut=.3+.4*h21(vec2(i,r+.5));if(h21(vec2(i+4.,r))>.55){if(c<cut){c/=cut;wide*=cut;}else{c=(c-cut)/(1.-cut);wide*=1.-cut;i+=.37;}}
  float a=fwidth(vM.y),near=clamp(1.15-a*6.,0.,1.),e=min(min(f-foot,foot+high-f),min(c,1.-c)*wide);float joint=smoothstep(.014+a,.0,e)*near,worn=smoothstep(.07,.015,e)*near;
  float t=h21(vec2(i,r)),t2=h21(vec2(r,i+9.));vec3 k=diffuseColor.rgb;k*=mix(vec3(1.),mix(vec3(.8,.83,.9),vec3(1.17,1.08,.94),t),.3+.7*near);k=mix(k,k*vec3(.62,.63,.67),step(.9,t2)*near*.75);k=mix(k,k*vec3(1.24,1.2,1.12),step(t2,.07)*near);
  k*=(.9+.13*vn(vM*vec2(3.1,5.))+.08*vn(vM*17.)*near)*(1.+.1*worn);k=mix(k,k*vec3(.47,.48,.53),clamp(soot,0.,.8));diffuseColor.rgb=k*(1.-.42*joint);`)

/** The same stone rubbed smooth, for what frames a window or makes a ledge: long pieces with fine joints, paler where the rain washes it and black underneath. */
export const dressed = stone('dressed', `float a=fwidth(vM.x),near=clamp(1.1-a*9.,0.,1.);float x=vM.x/1.15+h21(vec2(floor(y*.5),2.)),e=min(fract(x),1.-fract(x))*1.15;vec3 way=normalize(vWay);
  vec3 k=diffuseColor.rgb*(.9+.14*vn(vM*vec2(1.3,4.)))*mix(1.,.93+.14*h21(vec2(floor(x),floor(y*.5))),near);k*=1.-.26*smoothstep(.009+a,0.,e)*near;
  float washed=clamp(way.y,0.,1.);k=mix(k,k*vec3(.5,.51,.56),clamp(soot*.55+.5*clamp(-way.y,0.,1.)-washed*.2,0.,.75));diffuseColor.rgb=k*(1.+.06*washed);`)

/** The kit's painted fronts, for our own rows of houses: with the same shade of the houses over the way where no shadows are drawn. */
export const fronts = (town: FacadeStyle) => ({ uLit, uSky }: Shared & { uSky: { value: unknown } }) => {
  const made = facade({ uLit, uSky, ...styled(town), uShare: { value: 0.34 } })
  const [before, key] = [made.onBeforeCompile.bind(made), made.customProgramCacheKey()]
  const { '#include <common>': _, '#include <begin_vertex>': __, ...rest } = PLACED
  made.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, gl) => {
    before(shader, gl)
    shader.vertexShader = patch(shader.vertexShader, { 'void main() {': 'attribute float street;varying vec3 vAt,vWay;\nvoid main() {', ...rest })
    shader.fragmentShader = patch(shader.fragmentShader, { 'void main() {': 'varying vec3 vAt,vWay;\nvoid main() {', '#include <lights_fragment_begin>': SHADED })
  }
  made.customProgramCacheKey = () => `${key} shaded`
  return made
}

/** Long black runs under a sill, on a plain face a little before the wall. Its `metres` run from nought to one both ways. */
export const stain = () => finish('stain', new MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying float vOwn;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vOwn=position.x*3.7+position.y;\n#ifdef USE_INSTANCING\nvOwn=instanceMatrix[3].x*3.7+instanceMatrix[3].y+instanceMatrix[3].z;\n#endif' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying float vOwn;${NOISE}`,
    '#include <color_fragment>': '#include <color_fragment>\n{float o=floor(vOwn*4.);float run=vn(vec2(vM.x*7.+o,vM.y*.9+o))*.65+vn(vec2(vM.x*19.+o,vM.y*1.7))*.35;float edge=smoothstep(0.,.08,vM.x)*smoothstep(1.,.92,vM.x);diffuseColor.a=smoothstep(1.-.95*run,1.,vM.y)*.62*edge*smoothstep(.2,.5,run);}',
  },
})
