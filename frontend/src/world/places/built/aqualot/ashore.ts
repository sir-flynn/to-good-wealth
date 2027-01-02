import { AdditiveBlending, MeshStandardMaterial, ShaderMaterial } from 'three'
import type { Own } from '../../kit/finishes'
import { finish, NOISE, POINTS } from '../../kit/finishes/patch'

type Shared = Parameters<NonNullable<Own['finishes']>[string]>[0]

/**
 * A block of the town: a dark band and a pale balcony on every storey along its broad sides, windows in its ends, and a third of them lit. Each is
 * one box drawn to its size, so its metres are worked out here. Along the street are shops and arcades, in the shade. What is too small to be told apart melts into the colour it has from afar.
 */
export const blocks = ({ uLit, uSky }: Shared) => finish('blocks', new MeshStandardMaterial({ roughness: 0.85 }), {
  uniforms: { uLit, uSky },
  vertex: {
    '#include <common>': '#include <common>\nvarying vec3 vP,vF;varying float vOwn;',
    '#include <begin_vertex>': `#include <begin_vertex>\n{vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vP=position*size;vF=normal;vOwn=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vP,vF;varying float vOwn;uniform float uLit;uniform vec3 uSky;${NOISE}vec3 gGlow;`,
    '#include <color_fragment>': `#include <color_fragment>\n{gGlow=vec3(0.);float own=floor(vOwn*512.+.5)/512.;if(vF.y>.3){float tiled=step(vF.y,.9);vec3 clay=mix(vec3(.40,.155,.075),vec3(.5,.22,.12),own);float a=fwidth(vP.x)+fwidth(vP.z);
        diffuseColor.rgb=mix(mix(vec3(.42,.38,.33),clay,step(.66,own))*(.8+.4*vn(vP.xz*.35+own*90.)),clay*(.8+.3*vn(vP.xz*.8+own*50.)),tiled);}
      else{bool broad=abs(vF.z)>.5;vec2 p=vec2(broad?vP.x:vP.z,vP.y);float S=2.95+.4*fract(own*7.3),B=broad?3.4+2.4*fract(own*13.7):3.4;vec2 c=vec2(p.x/B+.5,p.y/S),id=floor(c),f=fract(c);vec2 a=fwidth(c)+1e-4;float far=clamp(max(a.x*1.4,a.y*1.9)-.45,0.,1.);
        float kind=step(.45,own);vec2 half_=broad?mix(vec2(.25,.31),vec2(.46,.24),kind):vec2(.17,.27);vec2 mid=vec2(.5,broad?.62:.55);vec2 d=abs(f-mid)-half_;
        float hole=clamp(.5-d.x/a.x,0.,1.)*clamp(.5-d.y/a.y,0.,1.)*step(.5,id.y);float rail=broad?clamp(.5-(abs(f.y-.17)-.12)/a.y,0.,1.)*step(.5,id.y):0.;float all=4.*half_.x*half_.y;
        float shade=mix(hole,all*.92,far);diffuseColor.rgb*=(.9+.16*vn(p*vec2(.3,.07)+own*40.))*(1.+.14*rail*(1.-far));vec3 glass=mix(vec3(.07,.072,.08),uSky*.24,.3+.5*h21(id+own));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(glass,diffuseColor.rgb*.62,broad?.66:.15),shade*mix(.8,.42,far));
        {float awning=broad?step(.74,fract(own*41.))*step(.35,h21(id+own*2.))*clamp(.5-(abs(f.y-mid.y-half_.y+.05)-.075)/a.y,0.,1.)*clamp(.5-d.x/a.x,0.,1.)*(1.-far):0.;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.16,.08),vec3(.5,.4,.22),step(.5,fract(own*17.))),awning*.85);}
        {float street=smoothstep(5.4,4.9,vP.y)*step(2.,vP.y)*(1.-far*.5),arch=smoothstep(.42,.36,abs(fract(p.x/3.8)-.5));diffuseColor.rgb*=mix(1.,mix(.95,.62,arch),street);}
        diffuseColor.rgb*=mix(vec3(1.04,1.,.95),vec3(.9,.93,.98),fract(own*53.));
        float on=h21(id*vec2(1.7,3.1)+own*7.);float share=.1+.24*fract(own*29.);float lit=mix(step(on,share),share*.8,far);gGlow=mix(vec3(1.,.5,.2),vec3(1.,.72,.42),h21(id+own*3.))*lit*shade*(.35+.75*h21(id.yx+own))*uLit;}}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gGlow;',
  },
})

/**
 * The slopes over the town: dark scrub and woods in the gullies, pale limestone on the spurs and along the top, in beds with scrub on the ledge
 * between two. Among the houses garden walls, yards and roads run along the hill, with green between.
 */
export const hillside = ({ uLit, uSky }: Shared) => finish('hillside', new MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.7 }), {
  uniforms: { uLit, uSky },
  vertex: { '#include <common>': `${POINTS['#include <common>']}attribute vec2 bare;varying vec2 vBare;varying vec3 vF;`, '#include <begin_vertex>': `${POINTS['#include <begin_vertex>']}vF=normal;vBare=bare;` },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vF;varying vec2 vBare;uniform float uLit;uniform vec3 uSky;${NOISE}`,
    // the air between, blue and warm by turns, lifts the far slopes out of the dark at dusk
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uSky*vec3(.17,.135,.2)*smoothstep(700.,3600.,length(vG.xz))*uLit+diffuseColor.rgb*.1*(1.-uLit);',
    '#include <color_fragment>': `{vec2 q=vG.xz;float n=vn(q*.006)*.6+vn(q*.019)*.4,g=vn(q*.06)*.55+vn(q*.17)*.45,fine=clamp(1.4-length(fwidth(q))*.05,0.,1.);
      float steep=1.-normalize(vF).y,bare=vBare.x+steep*.5+(n-.5)*.62;
      float bed=vG.y*.055+n*2.4,ledge=abs(fract(bed)-.5)*2.,cut=smoothstep(.2,.46,bare-(1.-ledge)*.12+(g-.5)*.34*fine);
      vec3 scrub=mix(vec3(.03,.05,.019),vec3(.115,.125,.05),smoothstep(.3,.75,n*.6+g*.4));scrub*=mix(1.,.5+.9*smoothstep(.3,.6,vn(q*.085+40.)),fine*.8);
      vec3 rock=mix(vec3(.2,.18,.145),vec3(.4,.37,.3),h21(vec2(floor(bed),3.))*.4+g*.6)*(.55+.45*smoothstep(0.,.35,ledge))*(.7+.5*vn(vec2(q.x*.05,q.y*.05+vG.y*.02)));
      float lived=vBare.y*smoothstep(240.,130.,vG.y),line=smoothstep(.4,.56,vn(vec2((q.x+q.y)*.014,vG.y*.3+n*2.)));scrub=mix(scrub*mix(1.,1.3,lived),vec3(.36,.31,.24)*(.75+.4*g),lived*line*.55);
      diffuseColor.rgb=mix(scrub,rock,cut*(1.-lived));}`,
  },
})

/** Crowns of trees far off: light above, dark between them and below. */
export const grove = () => finish('grove', new MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.8 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec3 vP,vG;', '#include <begin_vertex>': '#include <begin_vertex>\nvP=position;vG=(instanceMatrix*vec4(position,1.)).xyz;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vP,vG;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float a=clamp(1.3-length(fwidth(vG))*.5,0.,1.),n=vn(vec2(vG.x+vG.z*.6,vG.y*1.1+vG.z*.5)*.9);diffuseColor.rgb*=mix(.6,1.1,smoothstep(.0,.8,vP.y))*mix(1.,.7+.55*n,a);}`,
  },
})

/** The Rock: grey and cream limestone in rough beds, streaked with rust where water runs, with scrub on its ledges and at its foot. */
export const cliff = () => finish('cliff', new MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }), {
  vertex: { '#include <common>': `${POINTS['#include <common>']}varying vec3 vF;`, '#include <begin_vertex>': `${POINTS['#include <begin_vertex>']}vF=normal;` },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vF;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float run=vG.x*.8+vG.z*1.1,y=vG.y;float beds=vn(vec2(run*.012,y*.24+vn(vec2(run*.03,2.))*4.)),ribs=vn(vec2(run*.11,y*.02)),chips=vn(vec2(run*.3,y*.5))*.6+vn(vec2(run*.9,y*1.1))*.4,rust=smoothstep(.55,.85,vn(vec2(run*.07+20.,y*.018))*.75+ribs*.3);
      diffuseColor.rgb*=(.66+.34*beds)*(.72+.36*ribs)*(.74+.42*chips);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.02,.74,.5),rust*.6);
      float green=smoothstep(.5,.66,vn(vec2(run*.05,y*.09+7.))*.5+chips*.35+smoothstep(20.,2.,y)*.34+max(0.,vF.y)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.095,.04)*(.6+.8*chips),green*.85);diffuseColor.rgb*=mix(.45,1.,smoothstep(.2,2.2,y));}`,
  },
})

/** A lamp far off: a small soft ball of light, never smaller than a dot or two. */
export const bead = ({ uLit }: Shared) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uLit },
  vertexShader: 'varying vec2 vQ;void main(){vQ=position.xy;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=max(length(modelViewMatrix[0].xyz)*1.5,-p.z*.0026);p.xy+=position.xy*s;p.z+=s;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec2 vQ;uniform float uLit;void main(){float d=length(vQ);float a=(pow(max(0.,1.-d),3.)*.7+smoothstep(.3,.1,d)*.8)*uLit;gl_FragColor=vec4(vec3(1.,.66,.34)*a,a);}',
})
