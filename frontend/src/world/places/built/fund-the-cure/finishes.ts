import { DoubleSide, MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three'
import { finish, loose, NOISE, patch } from '../../kit/finishes/patch'
import type { Shown } from '../kind'
import { DEEP, ENDS, HEAD, HELIX, innerAt, LONG, POOL } from './measures'

type Uniform = { value: unknown }
type Lit = { uLit: Uniform }
const n = (value: number) => value.toFixed(3)
const AA = 'float lineAt(float d,float w,float a){return clamp(.5+(w-abs(d))/a,0.,1.)*clamp(w*2./a+.25,0.,1.);}'

/** What is added to a finish: to its colour, its roughness, how much of a metal it is, the light that falls on it, its own light, and last of all. */
interface Drawing { pixels?: string; rough?: string; metal?: string; light?: string; glow?: string; last?: string; uniforms?: Record<string, Uniform> }

/** A finish whose dots know where they are on their face, `vM`, and in the place's own axes, `vG`, and which way they look, `vN`. */
const drawn = (name: string, about: MeshStandardMaterialParameters, { pixels = '', rough = '', metal = '', light = '', glow = '', last = '', uniforms = {} }: Drawing = {}) =>
  finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, ...about }), {
    uniforms,
    vertex: {
      '#include <common>': '#include <common>\nvarying vec2 vM;varying vec3 vG,vN,vFrom;attribute vec2 metres;',
      '#include <begin_vertex>': `#include <begin_vertex>\nvM=metres;vG=position;vN=normal;vFrom=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;`,
    },
    fragment: {
      '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG,vN,vFrom;${'uLit' in uniforms ? 'uniform float uLit;' : ''}${'uTime' in uniforms ? 'uniform float uTime;' : ''}${'uSky' in uniforms ? 'uniform vec3 uSky;' : ''}${NOISE}${AA}float gA,gB;`,
      '#include <color_fragment>': `#include <color_fragment>\n${pixels}`, '#include <roughnessmap_fragment>': `#include <roughnessmap_fragment>\n${rough}`,
      '#include <metalnessmap_fragment>': `#include <metalnessmap_fragment>\n${metal}`, '#include <lights_fragment_end>': `#include <lights_fragment_end>\n${light}`,
      '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n${glow}`, '#include <opaque_fragment>': `${last}\n#include <opaque_fragment>`,
    },
  })

/** Rooms are lit by their own lamps, by day too, and neither the sun nor the sky finds the way in. */
const INDOORS = 'reflectedLight.directDiffuse*=.12;reflectedLight.directSpecular*=0.;reflectedLight.indirectDiffuse*=.3;reflectedLight.indirectSpecular*=.25;'
const COOL = 'vec3(1.,.87,.7)'
const WARM = 'vec3(1.,.66,.36)'
const ROOM = (lamp: string, power: number) => `totalEmissiveRadiance+=diffuseColor.rgb*${lamp}*(.74+.26*vN.y+.07*vN.x+.05*vN.z)*${n(power)}*mix(.62,1.,uLit);`

/** White benches, pale walls and whoever is at work, in the even light of a laboratory. */
const lab = (uLit: Uniform) => drawn('lab', { roughness: 0.6 }, { uniforms: { uLit }, light: INDOORS, glow: ROOM(COOL, 0.62) })
/** The same under the warmer lamps of the offices and the street. */
const hall = (uLit: Uniform) => drawn('hall', { roughness: 0.6 }, { uniforms: { uLit }, light: INDOORS, glow: ROOM(WARM, 0.62) })

/** The stone floor of the street, which holds the lamps over it a little. */
const streetfloor = (uLit: Uniform) => drawn('streetfloor', { roughness: 0.35 }, {
  uniforms: { uLit }, light: INDOORS, pixels: '{vec2 q=vG.xz/1.2,c=fract(q),a=fwidth(q)+.001;float j=max(lineAt(min(c.x,1.-c.x),.008,a.x),lineAt(min(c.y,1.-c.y),.008,a.y));diffuseColor.rgb*=(.92+.1*h21(floor(q)))*(1.-.3*j);}',
  glow: ROOM(WARM, 0.66),
})

/** A ceiling of pale panels with lines of light in it. */
const ceiling = (uLit: Uniform) => drawn('ceiling', { roughness: 0.8 }, {
  uniforms: { uLit }, light: INDOORS,
  pixels: `{float a=fwidth(vG.z)+.002,b=fwidth(vG.x)+.002;gA=lineAt(fract(vG.z/3.2)*3.2-1.6,.09,a)*clamp(.5+(abs(fract(vG.x/3.2)-.5)*3.2-.14)/b,0.,1.);float j=max(lineAt(fract(vG.x/1.6)*1.6-.8,.012,b),lineAt(fract(vG.z/1.6)*1.6-.8,.012,a));diffuseColor.rgb*=1.-.3*j;}`,
  glow: `${ROOM(COOL, 0.9)}totalEmissiveRadiance+=${COOL}*gA*mix(1.5,2.6,uLit);`,
})

/** The row of offices down the middle of an arm: glazed fronts with a warm lamp behind each, a door, a board with notes, somebody's coat. */
const offices = (uLit: Uniform) => drawn('offices', { roughness: 0.5 }, {
  uniforms: { uLit }, light: INDOORS,
  pixels: `{vec2 q=vec2(vM.x/3.2,mod(vG.y-.15,5.6));float i=floor(q.x),r=h21(vec2(i,floor(vG.y/5.6)+3.)),x=(fract(q.x)-.5)*3.2;vec2 a=fwidth(vM)+.002;
    float pane=clamp(.5+(1.5-abs(x))/a.x,0.,1.)*clamp(.5+(3.-q.y)/a.y,0.,1.)*clamp(.5+(q.y-.06)/a.y,0.,1.);float bars=max(lineAt(x-.5,.035,a.x),lineAt(q.y-2.2,.03,a.y));
    vec3 room=mix(vec3(.66,.47,.3),vec3(.95,.8,.6),smoothstep(0.,2.6,q.y))*(.75+.4*vn(vec2(x*1.3+r*9.,q.y*1.1)));
    float desk=step(q.y,.8)*step(-1.3,x)*step(x,.3);float shelf=step(.55,r)*step(1.3,q.y)*step(q.y,2.05)*step(abs(x+.55),.65);room=mix(room,vec3(.3,.2,.13),desk*.7);
    room=mix(room,mix(vec3(.5,.24,.16),vec3(.2,.27,.34),h21(vec2(floor(x*9.),floor(q.y*3.)+i)))*1.1,shelf*.8*clamp(1.3-a.x*6.,0.,1.));
    gA=pane*(1.-bars);diffuseColor.rgb=mix(diffuseColor.rgb*mix(.42,.3+.12*vn(vec2(vM.x*9.,q.y*.7)),step(q.y,3.06)),room,gA);gB=.55+.65*h21(vec2(r,i));}`,
  glow: `totalEmissiveRadiance+=diffuseColor.rgb*mix(${COOL}*.5,${WARM}*gB,gA)*mix(.6,1.,uLit);`,
})

/** What a microscope sees, as tall as a room, on the end of the offices towards the front: cells with their kernels, in the colours they are stained with. */
const micrograph = (uLit: Uniform) => drawn('micrograph', { roughness: 0.6 }, {
  uniforms: { uLit }, light: INDOORS,
  pixels: `{float floor_=mod(floor((vG.y-.15)/5.6)+step(0.,vG.x),3.);vec2 p=vec2(vG.x*1.2+sin(vG.y*.9)*.3,vG.y*1.45)+floor_*17.;vec2 i=floor(p),c=fract(p);float one=9.,two=9.;vec2 own=vec2(0.);for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){vec2 o=vec2(float(a),float(b));vec2 r=vec2(h21(i+o),h21(i+o+31.7));float d=length(o+.15+.7*r-c);if(d<one){two=one;one=d;own=r;}else two=min(two,d);}
    float w=fwidth(p.x)*1.5;float wall=smoothstep(.06+w,.0,two-one),kernel=smoothstep(.2+.08*own.x+w,.13,one);vec3 k=floor_<.5?vec3(.03,.13,.2):floor_<1.5?vec3(.17,.04,.16):vec3(.24,.08,.03);vec3 l=floor_<.5?vec3(.13,.42,.42):floor_<1.5?vec3(.55,.24,.4):vec3(.66,.36,.12);
    diffuseColor.rgb=mix(k*(.7+.6*own.y+.5*vn(p*6.)),l,wall*.7);diffuseColor.rgb=mix(diffuseColor.rgb,floor_<.5?vec3(.6,.5,.28):vec3(.1,.07,.26),kernel);}`,
  glow: 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.45,.62,uLit);',
})

/** Bottles and flasks on a shelf, each of its own colour and height, with the light behind them. */
const glassware = (uLit: Uniform) => drawn('glassware', { roughness: 0.2, alphaTest: 0.5, side: DoubleSide }, {
  uniforms: { uLit }, light: INDOORS,
  pixels: `{float w=.17,i=floor(vM.x/w),x=(fract(vM.x/w)-.5)*w,r=h21(vec2(i,floor(vG.y*.9)+7.)),r2=h21(vec2(i*1.7,3.)),h=.14+.17*r2,y=vM.y;float neck=step(.5,r2);
    float half_=mix(.062,mix(.075,.018,smoothstep(h*.3,h*.72,y)),neck);diffuseColor.a=step(y,h)*step(abs(x),half_)*step(.24,h21(vec2(i,5.)));
    vec3 c=r<.5?vec3(.5,.18,.03):r<.58?vec3(.17,.09,.34):r<.68?vec3(.07,.24,.12):vec3(.5,.58,.6);float full=step(y,h*.62);diffuseColor.rgb=mix(vec3(.5,.58,.6),c,full)*(1.1-.5*abs(x)/half_);float far=clamp(fwidth(vM.x)/w*2.2-.4,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.33,.25),far*.8);diffuseColor.a=mix(diffuseColor.a,step(y,.17),far);}`,
  glow: 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.5,.8,uLit);',
})

/** Panes from floor to ceiling: clear where one looks straight in, and the sky in them where one looks along them. A pane is 1 wide on the face. */
const clear = (name: string, least: number) => drawn(name, { roughness: 0.05, metalness: 1, envMapIntensity: 1.1, transparent: true, depthWrite: false, side: DoubleSide }, {
  pixels: `{vec2 a=fwidth(vM)+.0005;gA=max(lineAt(fract(vM.x+.5)-.5,.022,a.x),max(lineAt(vM.y,.07,a.y),0.));diffuseColor.rgb=mix(vec3(.78,.9,.9),vec3(.42,.43,.43),gA);}`,
  rough: 'roughnessFactor=mix(roughnessFactor,.5,gA);', metal: 'metalnessFactor=mix(1.,.2,gA);',
  last: `{float c=clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.);diffuseColor.a=mix(${n(least)}+${n(1 - least)}*pow(1.-c,4.),.92,gA);}`,
})

/** The deep service band over every laboratory: brushed steel in panels, its upper half louvred for the air. */
const band = (uLit: Uniform) => drawn('band', { roughness: 0.42, metalness: 0.3, envMapIntensity: 1.1 }, {
  uniforms: { uLit }, glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.6)*uLit*(.05+.3*max(0.,-vN.y));',
  pixels: `{vec2 a=fwidth(vM)+.001;float y=mod(vM.y-.15,5.6)-4.4;float panel=lineAt(fract(vM.x/3.2)*3.2-1.6,.014,a.x);float slat=step(.68,y)*step(y,1.08)*step(.1,abs(fract(vM.x/3.2)-.5));float c=fract(y/.08);
    diffuseColor.rgb*=(.93+.1*h21(vec2(floor(vM.x/3.2+.5),floor(vM.y/5.6))))*(.97+.05*vn(vec2(vM.x*.6,vM.y*60.))*clamp(1.-a.y*12.,0.,1.))*(1.-.55*panel)*(1.-slat*mix(.34,.75*smoothstep(.75,.2,c),clamp(1.-a.y*14.,0.,1.)));}`,
})

/** Silver shingles, each a lozenge laid over the two below it, so that their courses slant both ways. Each leans a little as it likes: one holds the sky and the next the ground. */
const shingles = () => drawn('shingles', { roughness: 0.3, metalness: 0.78, envMapIntensity: 1.5 }, {
  pixels: `{vec2 p=vM/vec2(.92,.64),q=vec2(p.x+p.y,p.y-p.x);vec2 c=fract(q),a=fwidth(q)+.001;float near=clamp(1.3-max(a.x,a.y)*1.3,0.,1.);gA=h21(floor(q));
    float lap=max(smoothstep(.1+a.x,.0,c.x),smoothstep(.1+a.y,.0,c.y));diffuseColor.rgb*=mix(1.,.86+.17*gA+.06*(c.x+c.y),near)*(1.-.34*lap*near);gB=near;}`,
  rough: 'roughnessFactor+=(gA-.5)*.34*gB;',
})

/** The dark louvres of the cowls. */
const louvres = () => drawn('louvres', { roughness: 0.6, metalness: 0.3 }, { pixels: '{float a=fwidth(vM.y)/.28;float c=fract(vM.y/.28);diffuseColor.rgb*=mix(.8,.35+1.1*smoothstep(.1,.9,c),clamp(1.2-a*1.6,0.,1.));}' })

/** What a mirror lying before the building would show: the lit floors of both arms, the warm street between them, and no more than the sky over them. */
const SEEN = `vec4 front(vec3 p,vec3 d,float soft){if(d.z>-.02)return vec4(0.);float t=(${n(LONG)}-p.z)/d.z;if(t<0.)return vec4(0.);vec3 h=p+d*t;float b=soft*(.25+t*.02),x=abs(h.x);
  float arm=smoothstep(${n(innerAt(LONG))}-b,${n(innerAt(LONG))}+b,x)*smoothstep(${n(innerAt(LONG) + DEEP)}+b,${n(innerAt(LONG) + DEEP)}-b,x),up=smoothstep(${n(HEAD)}+b,${n(HEAD)}-b,h.y);float y=mod(h.y-.15,5.6);
  float room=smoothstep(-b,b,y)*smoothstep(4.4+b,4.4-b,y);room=mix(room,.78,clamp(b*.5-.2,0.,1.));float bars=1.-.55*smoothstep(.2+b,.0,abs(fract(x/3.2)-.5)*3.2)*clamp(1.2-b,0.,1.);
  vec3 c=arm*mix(vec3(.1,.1,.12),vec3(.9,.72,.5)*bars,room)+smoothstep(${n(innerAt(ENDS))}+b,${n(innerAt(ENDS))}-b,x)*vec3(.8,.5,.28)*(1.-.5*smoothstep(.16+b,.0,abs(fract(x/1.7)-.5)*1.7))*(.7+.3*smoothstep(1.+b,0.,abs(h.y-5.3)));return vec4(c*up,up*max(arm,step(x,${n(innerAt(LONG))})));}`

/** The court: pale slabs, 0.9 by 0.6, worn smooth enough to hold a little of the lit front, and the light that falls out of it over them. */
const court = (uLit: Uniform) => withSeen(drawn('court', { roughness: 0.62, envMapIntensity: 0.7 }, {
  uniforms: { uLit },
  pixels: `{vec2 q=vG.xz/vec2(.9,.6);q.x+=.5*mod(floor(q.y),2.);vec2 c=fract(q);vec2 a=fwidth(vG.xz)/vec2(.9,.6)+.001;float j=max(smoothstep(.014+a.x,0.,min(c.x,1.-c.x)),smoothstep(.02+a.y,0.,min(c.y,1.-c.y)))*clamp(1.15-max(a.x,a.y)*1.4,0.,1.);
    gA=h21(floor(q));{float lane=floor((abs(vG.x)-12.6)/2.7),row=floor(vG.z/.6);float dark=step(0.,lane)*step(lane,4.5)*step(abs(fract((abs(vG.x)-12.6)/2.7)-.33),.334)*step(.7,h21(vec2(lane+step(vG.x,0.)*9.,row)))*step(30.,vG.z);
      float ring=length(vG.xz-vec2(${n(POOL.at[0])},${n(POOL.at[1])}));dark=max(dark*step(10.4,ring),.8*smoothstep(7.5,7.6,ring)*smoothstep(9.5,9.4,ring));diffuseColor.rgb*=1.-.34*dark*(.7+.5*gA);}
    diffuseColor.rgb*=(.9+.15*gA*clamp(1.2-max(a.x,a.y),0.,1.)+.1*(vn(vG.xz*.5)-.5)+.08*(vn(vG.xz*9.)-.5)*clamp(1.-a.x*4.,0.,1.))*(1.-.38*j);}`,
  glow: `{vec3 d=normalize(vG-vFrom);float far=max(0.,vG.z-${n(LONG)});float spill=1./(1.+far*far/120.)*smoothstep(44.,20.,abs(vG.x))*step(${n(LONG - 4)},vG.z);
    totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(1.,.8,.58),vec3(1.,.6,.3),smoothstep(12.,4.,abs(vG.x)))*spill*.55*uLit;
    d.y=abs(d.y);d.xz+=(vec2(gA,h21(vec2(gA,2.)))-.5)*.02;vec4 seen=front(vG,normalize(d),4.);totalEmissiveRadiance+=seen.rgb*uLit*.34*pow(1.-clamp(d.y,0.,1.),5.)*(.75+.5*gA);}`,
}))
/** Dark setts where the street crosses the way to the door, polished by wheels. */
const setts = (uLit: Uniform) => withSeen(drawn('setts', { roughness: 0.5, envMapIntensity: 0.8 }, {
  uniforms: { uLit },
  pixels: `{vec2 q=vG.zx/vec2(.22,.13);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q),a=fwidth(vG.zx)/vec2(.22,.13)+.001;float near=clamp(1.2-max(a.x,a.y)*1.3,0.,1.);gA=h21(vec2(floor(q.x),r));
    float j=max(smoothstep(.06+a.x,0.,min(c.x,1.-c.x)),smoothstep(.1+a.y,0.,min(c.y,1.-c.y)));diffuseColor.rgb*=mix(.86,(.68+.5*gA)*(1.-.5*j),near)*(.84+.32*vn(vG.xz*.6));}`,
  rough: 'roughnessFactor+=(gA-.5)*.25;',
  glow: 'vec3 d=normalize(vG-vFrom);d.y=abs(d.y);d.xz+=(vec2(gA,h21(vec2(gA,2.)))-.5)*.03;vec4 seen=front(vG,normalize(d),5.);totalEmissiveRadiance+=seen.rgb*uLit*.3*pow(1.-clamp(d.y,0.,1.),5.)*(.6+.8*gA);',
}))
const withSeen = (material: MeshStandardMaterial) => more(material, SEEN)
function more(material: MeshStandardMaterial, words: string) {
  const before = material.onBeforeCompile.bind(material)
  material.onBeforeCompile = (shader, gl) => {
    before(shader, gl)
    shader.fragmentShader = patch(shader.fragmentShader, { 'void main() {': `${words}\nvoid main() {` })
  }
  return material
}

/** Still dark water, with the lit front upside down in it, and the helix before that. */
const basin = (uLit: Uniform, uTime: Uniform, uSky: Uniform) => withSeen(drawn('basin', { roughness: 0.08, metalness: 0, envMapIntensity: 0.3 }, {
  uniforms: { uLit, uTime, uSky },
  pixels: 'diffuseColor.rgb=vec3(.045,.062,.066)*(.8+.4*vn(vG.xz*3.));',
  last: `{vec3 d=normalize(vG-vFrom);float near=clamp(30./length(vG-vFrom),0.,1.);vec2 w=vec2(vn(vG.xz*1.9+uTime*.35)-.5,vn(vG.zx*2.3-uTime*.3)-.5)*.05*near+vec2(vn(vG.xz*6.+uTime*.6)-.5,vn(vG.zx*7.-uTime*.5)-.5)*.018*near;
    float c=clamp(-d.y,0.,1.);vec3 r=normalize(vec3(d.x+w.x,c+abs(w.y)*.4,d.z+w.y));float f=.05+.82*pow(1.-c,5.);vec4 seen=front(vG,r,.6);vec3 sky=uSky*mix(.75,.4,clamp(r.y*1.6,0.,1.))*mix(.62,.4,uLit);
    vec3 all=mix(sky,seen.rgb*mix(.2,.26,uLit)+.01,seen.a);
    vec2 ahead=normalize(r.xz),aside=vec2(-ahead.y,ahead.x),to=vec2(${n(POOL.at[0])},${n(POOL.at[1])})-vG.xz;float t=dot(to,ahead)/max(.02,length(r.xz));
    if(t>0.){float y=vG.y+r.y*t-${n(HELIX.foot)},s=-dot(to,aside)+0.,b=.05+t*.006;float in_=smoothstep(-b,b,y)*smoothstep(${n(HELIX.high)}+b,${n(HELIX.high)}-b,y);
      for(int i=0;i<2;i++){float a=${n(HELIX.from)}+y/${n(HELIX.turn)}*6.2832+float(i)*${n(HELIX.apart)};vec2 at=vec2(sin(a),cos(a))*${n(HELIX.radius)};float e=dot(at,aside),slope=cos(a)*${n(HELIX.radius * 6.2832 / HELIX.turn)};
        float there=smoothstep(${n(HELIX.thick)}+b,${n(HELIX.thick)}-b,abs(s-e)/sqrt(1.+slope*slope))*in_;all=mix(all,(i==0?vec3(.72,.44,.17):vec3(.6,.58,.6))*mix(.5,1.05,uLit)*exp(-y*.09),there*.9);}}
    outgoingLight=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse+all*f;outgoingLight+=vec3(.55,.34,.15)*uLit*.5*exp(-max(0.,${n(POOL.radius)}-length(vG.xz-vec2(${n(POOL.at[0])},${n(POOL.at[1])})))*3.2);}`,
}))

/** The strands and rungs of the helix, lit from the rim of its pool. */
const strand = (uLit: Uniform) => drawn('strand', { roughness: 0.3, metalness: 0.55, envMapIntensity: 1.5 }, {
  uniforms: { uLit }, glow: `{float up=max(0.,vG.y-${n(HELIX.foot)});totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.48)*uLit*(.3+.55*max(0.,-vN.y)+.16*abs(vN.z))*(.35+.95*exp(-up*.16));}`,
})

/** Something that shines by itself once the lamps are on. */
const glowing = (uLit: Uniform) => drawn('glowing', { roughness: 0.5 }, { uniforms: { uLit }, glow: 'totalEmissiveRadiance+=diffuseColor.rgb*mix(.15,1.9,uLit);' })
/** White undersides and posts in the light of the rooms beside them. */
const eaves = (uLit: Uniform) => drawn('eaves', { roughness: 0.7 }, { uniforms: { uLit }, glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.5)*uLit*(.05+.3*max(0.,-vN.y));' })
/** Cloth over a table with a lamp beneath. */
const parasol = (uLit: Uniform) => drawn('parasol', { roughness: 0.95, side: DoubleSide }, { uniforms: { uLit }, glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.3)*uLit*.5;' })
/** Blades of grass and reeds: lit as the ground they stand on, and darker at their feet. */
const blades = () => drawn('blades', { roughness: 0.9, side: DoubleSide }, { pixels: 'diffuseColor.rgb*=.7+.8*smoothstep(0.,1.,vM.y);' })

/** Petals on their way down, each in a slow swing of its own, over and over. */
const petals = (uTime: Uniform) => finish('petals', new MeshStandardMaterial({ roughness: 0.9, side: DoubleSide, emissive: '#b58492', emissiveIntensity: 0.35 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;',
    '#include <begin_vertex>': '#include <begin_vertex>\n{float own=instanceMatrix[3].x*7.+instanceMatrix[3].z*3.,size=length(instanceMatrix[1].xyz),high=instanceMatrix[3].y-.35,t=uTime*.55;float c=cos(t*2.+own),s=sin(t*2.+own);transformed=vec3(transformed.x,transformed.y*c-transformed.z*s,transformed.y*s+transformed.z*c);transformed.y-=mod(t*.9+own,3.8)/size-(3.8-high)/size;transformed.x+=sin(t+own)*.35/size;}',
  },
})
/** Short grass on a bank of our own, in the tones of the lawns beside it. */
const turf = () => drawn('turf', { roughness: 0.95 }, { pixels: '{float near=clamp(1.-fwidth(vG.x)*9.,0.,1.);diffuseColor.rgb*=(.84+.3*vn(vG.xz*.8))*(.8+.4*mix(.5,vn(vG.xz*23.),near));}' })
const bark = () => drawn('bark', { roughness: 0.95 }, { pixels: 'diffuseColor.rgb*=.7+.6*vn(vec2(vM.x*2.,vM.y*9.));' })

/**
 * The houses of the campus, whose windows are painted: `cell` has the width of a bay, the height of a storey, how many there are, and ten
 * times its sort with a number of its own: 0 bands of glass between pale panels, 1 glass from floor to floor behind fins, 2 rows of single windows.
 */
const campus = (uLit: Uniform, uSky: Uniform) => finish('campus', new MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }), {
  uniforms: { uLit, uSky },
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;attribute vec4 cell;varying vec2 vM;varying vec4 vC;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vC=cell;' },
  fragment: {
    '#include <common>': `#include <common>\nuniform float uLit;uniform vec3 uSky;varying vec2 vM;varying vec4 vC;${NOISE}${AA}float gW,gOn,gT;`,
    '#include <color_fragment>': `#include <color_fragment>
      {gW=gOn=gT=0.;diffuseColor.rgb*=.94+.1*vn(vM*vec2(.3,.15));if(vC.z>.5&&vM.y>0.&&vM.y<vC.y*vC.z){float told=floor(vC.w*8.+.5)/8.,sort=floor(told/10.+.01),own=told-sort*10.;vec2 c=vM/vC.xy,i=floor(c),p=fract(c)*vC.xy,a=fwidth(vM)+.002;float far=clamp(a.x/vC.x*2.2-.5,0.,1.);
        float low=sort<.5?.95:sort<1.5?.35:.9,high=vC.y-(sort<.5?.55:sort<1.5?.2:.8);float w=clamp(.5+(p.y-low)/a.y,0.,1.)*clamp(.5+(high-p.y)/a.y,0.,1.);float side=min(p.x,vC.x-p.x);
        float post=sort>1.5?clamp(.5+(side-vC.x*.24)/a.x,0.,1.):clamp(.5+(side-.07)/a.x,0.,1.);gW=w*mix(post,sort>1.5?.52:.95,far);gT=h21(vec2(i.y+own,floor(i.x/3.)+own));
        float share=sort>1.5?.4:.52;gOn=mix(step(h21(vec2(floor(i.x/(sort>1.5?1.:3.)),i.y*1.3+own)),share),share,clamp(far*1.4-.2,0.,1.))*(.55+.6*h21(i+own));
        vec3 glass=mix(vec3(.05,.06,.07),uSky*.5,.35+.5*h21(i+own));float blind=step(.7,h21(i*1.3+own))*step(mix(low,high,.45),p.y)*(1.-far);glass=mix(glass,vec3(.42,.42,.4),blind*.6);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.14*clamp(.5-(abs(p.y-low+.05)-.05)/a.y,0.,1.)),glass,gW);}}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.16,gW);',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(vec3(1.,.56,.26),vec3(.95,.74,.48),step(.45,gT))*gW*(.05+gOn*.33)*uLit;',
  },
})

/** What shown.ts hands on. */
export const finishes: Shown['finishes'] = {
  lab: ({ uLit }: Lit) => lab(uLit), hall: ({ uLit }) => hall(uLit), streetfloor: ({ uLit }) => streetfloor(uLit), ceiling: ({ uLit }) => ceiling(uLit), offices: ({ uLit }) => offices(uLit), glassware: ({ uLit }) => loose(glassware(uLit)), micrograph: ({ uLit }) => micrograph(uLit),
  panes: () => clear('panes', 0.13), roofglass: () => clear('roofglass', 0.16), band: ({ uLit }) => band(uLit), shingles, louvres, court: ({ uLit }) => court(uLit), setts: ({ uLit }) => setts(uLit), basin: ({ uLit, uTime, uSky }) => basin(uLit, uTime, uSky),
  strand: ({ uLit }) => strand(uLit), glowing: ({ uLit }) => glowing(uLit), eaves: ({ uLit }) => eaves(uLit), parasol: ({ uLit }) => parasol(uLit), petals: ({ uTime }) => petals(uTime), blades, turf, bark, campus: ({ uLit, uSky }) => campus(uLit, uSky),
}
