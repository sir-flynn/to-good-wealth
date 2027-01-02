import { AdditiveBlending, DoubleSide, type Material, MeshStandardMaterial, type MeshStandardMaterialParameters, ShaderChunk, ShaderMaterial, type WebGLProgramParametersWithUniforms } from 'three'
import { ashlar, boards, canvas, painted } from '../../kit/finishes/more'
import { finish, loose, NOISE, patch, type Shared } from '../../kit/finishes/patch'
import { BOARD, DOORS, EAVES, FLOORS, LOWER, SCHOOL, UPPER, WING_MIDDLE } from './measures'

// What only this place is made of: brick with dark headers, lit rooms that one looks into, the price board, and ground that is wet from a
// shower and shows the lit fronts. `metres` run to the right and up, as seen from outside.

type Uniform = Shared[string]
interface Own { uLit: Uniform; uTime: Uniform; uSky: Uniform }

/** Adds to a finish of the kit, and keeps what it does. */
function also<T extends Material>(material: T, name: string, vertex: Record<string, string>, fragment: Record<string, string>): T {
  const before = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, gl) => {
    before(shader, gl)
    shader.vertexShader = patch(shader.vertexShader, vertex)
    shader.fragmentShader = patch(shader.fragmentShader, fragment)
  }
  material.customProgramCacheKey = () => `${key} ${name}`
  return material
}

/** The low sun reaches only what stands above the limes and the houses. Where no shadows are drawn, this keeps it off the rest. */
const SUNLESS = patch(ShaderChunk.lights_fragment_begin, {
  'getDirectionalLightInfo( directionalLight, directLight );': 'getDirectionalLightInfo( directionalLight, directLight );\n#ifndef USE_SHADOWMAP\ndirectLight.color*=smoothstep(5.,9.,vHigh);\n#endif',
})
const shaded = <T extends Material>(material: T) => also(material, 'sunless', {
  'void main() {': 'varying float vHigh;\nvoid main() {',
  '#include <project_vertex>': '{vec4 h=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nh=instanceMatrix*h;\n#endif\nvHigh=h.y;}\n#include <project_vertex>',
}, { 'void main() {': 'varying float vHigh;\nvoid main() {', '#include <lights_fragment_begin>': SUNLESS })

const standard = (roughness: number, more: MeshStandardMaterialParameters = {}) => new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness, ...more })
const METRES = { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' }
/** GLSL: the way from the eye to this spot, in the place's own axes, and seen from a wall: to the right, up and in. */
const EYE = 'vec3 e=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz,d=position-e;'

/** Flemish bond: a long brick and a short one by turns, the short ones burnt dark, with pale mortar and the soot of a century. */
const bond = () => finish('bond', standard(0.93), {
  vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 q=vM/vec2(.3375,.075);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q);float a=fwidth(q.y),near=clamp(1.35-a*1.2,0.,1.);float head=step(.667,c.x);vec2 id=vec2(floor(q.x)*2.+head,r);
      float side=min(min(c.x,1.-c.x),abs(c.x-.667))*4.5,line=min(c.y,1.-c.y);float j=max(smoothstep(.13+a*.5,.05,line),smoothstep(.13+a*.5,.05,side))*near;
      vec3 k=diffuseColor.rgb*mix(.9,mix(.84+.36*h21(id),.62+.2*h21(id+7.),head),near);k*=.84+.3*(vn(vec2(vM.x*.45,vM.y*.13))*.6+vn(vM*.8)*.4);
      diffuseColor.rgb=mix(k,vec3(dot(k,vec3(.33))*1.35+.035),j*.5);}`,
  },
})

/** Panes before rooms. A ray is followed into the room behind, so that its lamps, its blackboard and its pupils move as they should when one walks past. `room` is half its width, its height, a number of its own and its kind: nought a classroom, one the exchange hall. `pane` is the window's width and height, how many lights wide, and its sill over the floor. */
const rooms = ({ uLit, uSky }: Own) => finish('rooms', standard(0.08, { metalness: 0.2, envMapIntensity: 0.9, vertexColors: false }), {
  uniforms: { uLit, uSky },
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;attribute vec4 room,pane;varying vec2 vM;varying vec3 vIn;varying vec4 vRoom,vPane;',
    '#include <begin_vertex>': `#include <begin_vertex>\nvM=metres;vRoom=room;vPane=pane;{${EYE}vec3 r=normalize(cross(vec3(0.,1.,0.),normal));vIn=vec3(dot(d,r),d.y,-dot(d,normal));}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vIn;varying vec4 vRoom,vPane;uniform float uLit;uniform vec3 uSky;float gBar,gOn;vec3 gRoom;${NOISE}
      float bar(float x,float w,float a){return clamp((w+a*.5-abs(x))/a,0.,1.)*min(1.,w*2./a+.25);}float near0(float x,float n){return abs(fract(x/n+.5)-.5)*n;}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 a=fwidth(vM)+1e-4;float hall=step(.5,vRoom.w),own=floor(vRoom.z*64.+.5)/64.;gOn=max(hall,step(own,.8));
      vec2 p=vec2(vM.x+vPane.x*.5,vM.y-vPane.w);float light=vPane.x/vPane.z,cross_=vPane.y*mix(.62,.74,hall);
      gBar=max(max(bar(near0(p.x,light),.032,a.x),bar(p.y-cross_,.045,a.y)),max(bar(min(p.x,vPane.x-p.x),.07,a.x),bar(min(p.y,vPane.y-p.y),.07,a.y)));
      float small=step(cross_,p.y)*(1.-hall);gBar=max(gBar,small*max(bar(near0(p.x,light*.5),.016,a.x),bar(near0(p.y-cross_,(vPane.y-cross_)*.5),.016,a.y)));gBar=max(gBar,hall*bar(p.y-.55,.03,a.y));
      float deep=mix(6.2,11.,hall),H=vRoom.y,W=vRoom.x;vec3 d=vec3(vIn.xy,max(vIn.z,.02));d.x=abs(d.x)<1e-4?1e-4:d.x;d.y=abs(d.y)<1e-4?1e-4:d.y;
      float back=deep/d.z,lid=((d.y>0.?H:0.)-vM.y)/d.y,wall=((d.x>0.?W:-W)-vM.x)/d.x,t=min(back,min(lid,wall));vec3 q=vec3(vM,0.)+d*t;float soft=clamp(1.-fwidth(vM.x)*5.,0.,1.);vec3 col;
      vec3 paint=mix(vec3(.72,.5,.27),vec3(.6,.55,.36),step(.5,fract(own*7.3)));
      if(t==lid){col=d.y>0.?vec3(.78,.58,.36)*(.7+.5*exp(-abs(q.z-2.2))):vec3(.2,.11,.05);}
      else{col=paint*mix(.5,1.,smoothstep(0.,H,q.y));col=mix(col,vec3(.16,.13,.08),step(q.y,1.)*(1.-hall)*.75);float x=t==back?q.x:q.z;
        if(t==back){vec2 b=abs(vec2(x-.3,q.y-1.75));float slate_=step(b.x,1.7)*step(b.y,.62);float chalk=step(.62,vn(vec2(x*5.,floor(q.y*7.)*3.+own*50.)))*step(.3,fract(q.y*7.))*step(b.x,1.4);col=mix(col,mix(vec3(.03,.07,.055),vec3(.55,.56,.5),chalk*.6),slate_);}
        float sheet_=floor(x/.72);vec2 s=vec2(fract(x/.72)-.5,(q.y-1.8-.25*h21(vec2(sheet_,own)))/.95);if(t!=back&&max(abs(s.x),abs(s.y))<.37&&h21(vec2(sheet_,own+3.))>.3)col=mix(vec3(.62,.24,.16),mix(vec3(.2,.36,.42),vec3(.8,.66,.3),h21(vec2(sheet_,9.))),h21(vec2(sheet_,own+5.)));}
      for(int i=0;i<2;i++){float z=1.5+float(i)*mix(1.7,2.9,hall),tp=z/d.z;if(tp<t){float x=vM.x+d.x*tp+float(i)*.43,y=vM.y+d.y*tp;float n=floor(x/.82),r=h21(vec2(n,own*9.+float(i)));float tall=mix(1.24+.12*r,1.62+.14*r,hall);vec2 w=vec2(x-(n+.3+.4*r)*.82,y-tall);
        float who=max(step(length(w*vec2(1.2,1.)),.115),step(abs(w.x),.19-.1*smoothstep(-.3,-.12,w.y))*step(w.y,-.1));who*=step(r,mix(.62,.5,hall));col=mix(col,mix(vec3(.06,.03,.03),mix(vec3(.3,.1,.07),vec3(.1,.16,.2),step(.5,fract(r*9.))),.6),who*mix(.6,1.,soft));}}
      for(int i=0;i<2;i++){float z=2.+float(i)*2.6,tp=z/d.z;if(tp<t+.3){float x=vM.x+d.x*tp,y=vM.y+d.y*tp;vec2 g=vec2(near0(x-.9,2.1),(y-H+.75)*1.25);float l=length(g);col+=vec3(1.9,1.45,.85)*smoothstep(.2,.13,l)+vec3(.5,.32,.14)*exp(-l*4.5);if(y>H-.6)col*=1.-.6*step(abs(g.x),.012);}}
      gRoom=col*(.62+.5*fract(own*3.7));diffuseColor.rgb=mix(mix(vec3(.014,.018,.024),uSky*.14,.5*vM.y/H)+gRoom*.05,mix(vec3(.72,.69,.61),vec3(.05,.05,.055),hall),gBar);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.55,gBar);',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gRoom*vec3(1.,.66,.34)*uLit*gOn*.5*(1.-gBar*.95);',
  },
})

/** The price board: a row for each stall with its mark, four prices on plates that flip, and whether it rose or fell. `live` has the plates turn, now this one and now that. */
const prices = ({ uLit, uTime }: Own, live: boolean) => finish(live ? 'live prices' : 'prices', standard(0.55), {
  uniforms: { uLit, uTime }, vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit,uTime;vec3 gShines;${NOISE}
      const int DIGITS[10]=int[10](31599,11415,29671,29647,23497,31183,31215,29257,31727,31695);float in_(vec2 p,vec2 h,float a){vec2 d=abs(p)-h;return clamp(.5-max(d.x,d.y)/a,0.,1.);}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float a=max(fwidth(vM.x),fwidth(vM.y))+1e-4;gShines=vec3(0.);vec2 P=vM;float row=floor((P.y-.25)/.79),y=P.y-.25-(row+.5)*.79;if(row>=0.&&row<7.){
      float rule=clamp(.5+(abs(y)-.385)/a,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.09,.06,.1),rule*.8);
      vec3 mark=row<1.?vec3(.5,.12,.3):row<2.?vec3(.8,.5,.12):row<3.?vec3(.2,.36,.6):row<4.?vec3(.4,.56,.3):row<5.?vec3(.66,.26,.12):row<6.?vec3(.7,.66,.56):vec3(.2,.5,.5);
      float disc=clamp(.5-(length(vec2(P.x-.62,y))-.25)/a,0.,1.);gShines+=mark*disc*.35;diffuseColor.rgb=mix(diffuseColor.rgb,mark,disc);
      float trace=0.;{float x=(P.x-1.15)/1.5;if(x>0.&&x<1.){float h=(vn(vec2(x*6.,row*7.+3.))-.5)*.42+(x-.5)*.16;trace=clamp(.5-(abs(y-h)-.022)/a,0.,1.)*min(1.,.05/a);}}gShines+=vec3(.6,.5,.34)*trace;
      float X=P.x-3.1,col=floor(X/1.84),x=X-col*1.84;if(X>0.&&col<4.){float k=floor(x/.39);vec2 c=vec2(x-(k+.5)*.39,y);if(k<4.){float id=row*16.+col*4.+k,turn=0.,flip=1.;
        ${live ? 'float at=uTime/24.+h21(vec2(id,2.))*9.;turn=floor(at);flip=smoothstep(0.,.012,fract(at));' : ''}
        float plate=in_(c,vec2(.172,.29),a);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.033,.075)*(c.y>0.?1.25:.85),plate);diffuseColor.rgb*=1.-.6*plate*clamp(.5-(abs(c.y)-.008)/a,0.,1.)*min(1.,.02/a);
        vec2 g=vec2((c.x+.115)/.0767,(.2-c.y/max(.1,flip))/.08);int D=int(h21(vec2(id,turn+k))*9.99);if(g.x>=0.&&g.x<3.&&g.y>=0.&&g.y<5.){int bit=14-(int(g.y)*3+int(g.x));float on=float((DIGITS[D]>>bit)&1);on=mix(on,.58,clamp(a*16.-.6,0.,1.));
          gShines+=vec3(1.,.36,.035)*on*1.15;}}}
      float up=step(.34,h21(vec2(row,5.)));vec2 t=vec2(P.x-11.15,y*(up*2.-1.));float tri=clamp(.5-(max(abs(t.x)*1.5+t.y*.8-.16,-t.y-.17))/a,0.,1.);gShines+=mix(vec3(1.,.16,.07),vec3(.22,.85,.3),up)*tri;}
      diffuseColor.rgb*=.92+.1*vn(vM*1.3);}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gShines*(.1+.42*uLit);',
  },
})

/** GLSL: what a ray from wet ground meets of the lit fronts: the school, the two halls, or nothing but sky. `w` is how blurred it is there; the last number says how much of the sky is hidden. */
const MIRROR = `float soft_(float x,float h,float w){return smoothstep(-w,w,h-abs(x));}
  vec4 front_(vec3 p,vec3 r,float blur){vec4 got=vec4(0.);
    if(r.z<-.001){float t=(${SCHOOL.hall.toFixed(1)}-p.z)/r.z;vec2 q=p.xy+r.xy*t;float w=.12+t*blur;if(t>0.){
      float in_=soft_(q.x,${SCHOOL.end.toFixed(1)},w)*(1.-smoothstep(${EAVES.toFixed(1)}-w,${(EAVES + 3).toFixed(1)}+w,q.y));got=vec4(vec3(.05,.022,.014)*in_,in_);
      float rows=0.;${FLOORS.map((y) => `rows+=soft_(q.y-${(y + 2.3).toFixed(2)},1.3,w);`).join('')}
      float cols=soft_(abs(q.x)-${WING_MIDDLE.toFixed(2)},2.,w)*.8+soft_(abs(q.x)-${((SCHOOL.inner + SCHOOL.bay) / 2).toFixed(2)},1.7,w);got.rgb+=vec3(1.,.58,.24)*rows*cols*.34;
      got.rgb+=vec3(1.,.6,.26)*soft_(q.x,${(DOORS.wide / 2).toFixed(1)},w)*soft_(q.y-${(1 + DOORS.high / 2).toFixed(2)},${(DOORS.high / 2).toFixed(2)},w)*.62+vec3(1.,.55,.2)*soft_(q.x,${(BOARD.wide / 2).toFixed(1)},w)*soft_(q.y-${(BOARD.foot + BOARD.high / 2).toFixed(2)},${(BOARD.high / 2).toFixed(2)},w)*.1;}
      t=(${UPPER.v1.toFixed(1)}-p.z)/r.z;if(t>0.){q=p.xy+r.xy*t;w=.15+t*blur;float u=soft_(q.x-(${((UPPER.u0 + UPPER.u1) / 2).toFixed(1)}),${((UPPER.u1 - UPPER.u0) / 2).toFixed(1)},.5+w*3.),l=soft_(q.x-(${((LOWER.u0 + LOWER.u1) / 2).toFixed(1)}),${((LOWER.u1 - LOWER.u0) / 2).toFixed(1)},.5+w*3.);float fade=smoothstep(.0,.2,-r.z);u*=fade;l*=fade;float h=(u+l)*(1.-smoothstep(9.-w,13.+w,q.y));
        got=mix(got,vec4(.02,.03,.03,1.),h);got.rgb+=vec3(1.,.74,.45)*(u+l)*soft_(q.y-6.,2.8,w)*(.28+.1*sin(q.x*3.5)*exp(-w*2.));}}
    if(r.x>.001&&p.x<${UPPER.u0.toFixed(1)}){float t=(${UPPER.u0.toFixed(1)}-p.x)/r.x;vec2 q=vec2(p.z+r.z*t,p.y+r.y*t);float w=.15+t*blur;float l=soft_(q.x-(${((UPPER.v0 + UPPER.v1) / 2).toFixed(1)}),${((UPPER.v1 - UPPER.v0) / 2).toFixed(1)},w)*(1.-got.a);got=mix(got,vec4(vec3(1.,.74,.45)*soft_(q.y-6.,2.8,w)*.3,1.),l*(1.-smoothstep(9.-w,13.+w,q.y)));}
    return got;}`

type Ground = 'setts' | 'flags' | 'asphalt'
const PATTERN: Record<Ground, string> = {
  // small granite blocks in rows, each a little domed
  setts: 'vec2 q=vM/vec2(.22,.13);q.x+=.5*mod(floor(q.y),2.)+.15*h21(vec2(floor(q.y),3.));vec2 c=fract(q);float w=max(fwidth(vM.x)/.22,fwidth(vM.y)/.13),near=clamp(1.3-w*1.5,0.,1.);float line=min(min(c.x,1.-c.x)*1.7,min(c.y,1.-c.y));joint=smoothstep(.16+w*.5,.03,line)*near;tone=mix(1.,.74+.5*h21(floor(q)),near);',
  // York stone in courses of their own width
  flags: 'vec2 q=vM/vec2(.95,.64);q.x+=h21(vec2(floor(q.y),1.))*3.;vec2 c=fract(q);float w=max(fwidth(vM.x)/.95,fwidth(vM.y)/.64),near=clamp(1.2-w*2.,0.,1.);joint=smoothstep(.016+w,.0,min(c.x,1.-c.x))*near;joint=max(joint,smoothstep(.022+w,0.,min(c.y,1.-c.y))*near);tone=mix(1.,.82+.3*h21(floor(q)),near);',
  asphalt: 'float w=fwidth(vM.x);joint=0.;tone=.9+.18*vn(vM*vec2(.3,1.4))+.3*(vn(vM*31.)-.5)*clamp(1.-w*16.,0.,1.);',
}
/** Ground that a shower has just left: dark and shining in its hollows, half dry on its crowns. */
const wet = (kind: Ground, { uLit, uSky }: Own) => shaded(finish(kind, standard(0.6, { envMapIntensity: 0.55 }), {
  uniforms: { uLit, uSky },
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vWay,vPlace;',
    '#include <begin_vertex>': `#include <begin_vertex>\nvM=metres;vPlace=position;{${EYE}vWay=d;}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vWay,vPlace;uniform float uLit;uniform vec3 uSky;float gWet,gJoint;${NOISE}${MIRROR}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float joint,tone;${PATTERN[kind]}float far=clamp(1.-fwidth(vM.x)*2.,0.,1.);gJoint=joint;
      gWet=smoothstep(.36,.68,vn(vPlace.xz*.32+3.)*.62+vn(vPlace.xz*.95)*.38)*${kind === 'asphalt' ? '1.' : '.85'};gWet=mix(.5,gWet,far);diffuseColor.rgb*=tone*(.9+.16*vn(vPlace.xz*.55+9.))*(1.-.5*joint)*mix(1.02,.6,gWet);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(.74,.34,gWet)+.2*gJoint;',
    '#include <lights_fragment_end>': `#include <lights_fragment_end>\n{vec3 way=normalize(vWay);float near=clamp(16./length(vWay),0.,1.);vec2 rough=(vec2(vn(vPlace.xz*3.1),vn(vPlace.zx*3.3+5.))-.5)*.05+(vec2(vn(vPlace.xz*11.),vn(vPlace.zx*12.+5.))-.5)*.1*near*(1.-.6*gWet);
      vec3 up=normalize(vec3(rough.x,1.,rough.y)),r=reflect(way,up);r.y=abs(r.y)+.004;r.x+=(vn(vPlace.xz*2.3+20.)*.6+vn(vPlace.xz*6.7)*.4-.5)*.34*(1.-.5*gWet);vec4 seen=front_(vPlace,normalize(r),mix(.16,.06,gWet));float f=mix(.03,1.,pow(1.-clamp(-dot(way,up),0.,1.),3.2))*mix(.34,1.,gWet)*(1.-.7*gJoint);
      reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,vec3(0.),seen.a*.9);reflectedLight.indirectSpecular+=seen.rgb*f*mix(.12,1.15,uLit);}`,
  },
}))

/** Striped canvas with a lamp under it: paler where one looks up at it, and lit through from above. */
const awning = ({ uLit }: Own) => {
  const material = also(shaded(canvas()), 'awning', {}, { 'void main() {': 'uniform float uLit;\nvoid main() {', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.7,.42)*uLit*(gl_FrontFacing?.34:.9);' })
  const before = material.onBeforeCompile.bind(material)
  material.onBeforeCompile = (shader, gl) => {
    before(shader, gl)
    shader.uniforms.uLit = uLit
  }
  return material
}

/** Whatever has a lamp in it, as warm as its own colour says. */
const lit = ({ uLit }: Own) => finish('lit', standard(0.4, { side: DoubleSide }), {
  uniforms: { uLit },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*(.04+1.5*uLit);' },
})

/** The glass of a lamp, in the colour of its stand. */
const bulb = ({ uLit }: Own) => finish('bulb', new MeshStandardMaterial({ roughness: 0.3 }), {
  uniforms: { uLit },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*uLit*2.2;' },
})

/** The glazing of a market hall: slim iron bars, and behind them its far columns, its lamps in rows, and the people among the stalls. */
const hallglass = ({ uLit, uSky }: Own) => finish('hallglass', standard(0.1, { metalness: 0.2, envMapIntensity: 0.8 }), {
  uniforms: { uLit, uSky },
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vIn;',
    '#include <begin_vertex>': `#include <begin_vertex>\nvM=metres;{${EYE}vec3 r=normalize(cross(vec3(0.,1.,0.),normal));vIn=vec3(dot(d,r),d.y,-dot(d,normal));}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vIn;uniform float uLit;uniform vec3 uSky;float gBar;vec3 gRoom;${NOISE}float bar(float x,float w,float a){return clamp((w+a*.5-abs(x))/a,0.,1.)*min(1.,w*2./a+.2);}float near0(float x,float n){return abs(fract(x/n+.5)-.5)*n;}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 a=fwidth(vM)+1e-4;gBar=max(bar(near0(vM.x,.58),.022,a.x),bar(near0(vM.y-3.,1.42),.026,a.y));vec3 d=vec3(vIn.xy,max(vIn.z,.03));d.y=abs(d.y)<1e-4?1e-4:d.y;
      float soft=clamp(1.2-a.x*3.,0.,1.);float deep=22.,back=deep/d.z,roof=((d.y>0.?10.6:0.)-vM.y)/d.y,t=min(back,roof);vec3 q=vec3(vM,0.)+d*t;vec3 col;
      if(back<roof){col=mix(vec3(.5,.3,.14),vec3(.3,.2,.11),smoothstep(1.,9.,q.y));col*=mix(1.,.72+.28*step(.12,fract(q.x/3.5)),soft);}
      else if(d.y>0.){float rib=step(near0(q.z,3.4),.16),glow=.55+.45*cos(q.z*1.85);col=mix(vec3(.34,.23,.12)*(.45+.6*glow),vec3(.05,.07,.065),rib*soft*.8);}else col=vec3(.24,.16,.09);
      for(int i=0;i<3;i++){float z=3.4+float(i)*6.2,tp=z/d.z;if(tp<t){float x=vM.x+d.x*tp,y=vM.y+d.y*tp;float c=bar(near0(x,6.8),.12,.02+a.x);float arch_=step(y,9.)*step(abs(length(vec2(3.4-near0(x,6.8),max(y-5.4,0.)))-3.3),.1)*step(5.4,y);col=mix(col,mix(vec3(.05,.075,.07),col,float(i)*.24),max(c,arch_)*soft);
        vec2 g=vec2(near0(x+1.7,3.4),y-5.1);float l=length(g);col+=vec3(2.6,1.9,1.1)*smoothstep(.2,.13,l)+vec3(.62,.38,.16)*exp(-l*1.7);}}
      gRoom=col;diffuseColor.rgb=mix(vec3(.02,.026,.03)+uSky*.05+gRoom*.04,diffuseColor.rgb,gBar);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.5,gBar);',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gRoom*vec3(1.,.73,.43)*uLit*.5*(1.-gBar);',
  },
})

/** Grey iron sheets with strips of glass between them, lit from within. */
const marketroof = ({ uLit }: Own) => finish('marketroof', standard(0.55, { metalness: 0.15, side: DoubleSide }), {
  uniforms: { uLit }, vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;float gPane;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float a=fwidth(vM.x)+1e-4,x=fract(vM.x/3.9)*3.9;gPane=clamp(.5+(x-2.86)/a,0.,1.)*clamp(.5+(3.86-x)/a,0.,1.);float b=abs(fract(vM.x/.42)-.5)*.42,seam=clamp(.5-(b-.014)/a,0.,1.)*min(1.,.05/a);float cross_=clamp(.5-(abs(fract(vM.y/1.9)-.5)*1.9-.02)/(fwidth(vM.y)+1e-4),0.,1.)*min(1.,.05/a);
      diffuseColor.rgb*=(.84+.2*vn(vM*vec2(1.6,.2)))*(1.-.3*seam);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.06,.07),gPane);gPane*=(1.-max(seam,cross_)*.8);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.15,gPane);',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.6,.26)*uLit*.26*gPane*(.75+.5*vn(vM*.4));',
  },
})

/** The cut edge that hangs from a market's eaves: a row of round tongues, each with a hole. Drawn on a face half a metre high, `metres` from 0 at its foot. */
const fringe = () => shaded(loose(finish('fringe', standard(0.6, { side: DoubleSide, alphaTest: 0.5 }), {
  vertex: METRES,
  fragment: {
    '#include <common>': '#include <common>\nvarying vec2 vM;',
    '#include <color_fragment>': '#include <color_fragment>\n{vec2 c=vec2((fract(vM.x/.42)-.5)*.42,vM.y);float a=fwidth(vM.x);float d=max(length(c-vec2(0.,.2))-.19,0.)*step(c.y,.2);float hole=step(length(c-vec2(0.,.2)),.07);diffuseColor.a=mix(step(d,0.)*(1.-hole),step(.13,c.y),clamp(a*8.-.6,0.,1.));}',
  },
})))

/** A tall tower of glass: a line at each floor, upright fins, and here and there somebody at home. It holds the sky. */
const tower = ({ uLit, uSky }: Own) => finish('tower', standard(0.14, { metalness: 0.72, envMapIntensity: 1.1 }), {
  uniforms: { uLit, uSky }, vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;uniform vec3 uSky;float gOn;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 s=vec2(1.5,3.3),q=vM/s,a=fwidth(q)+1e-4;vec2 i=floor(q),c=fract(q);float near=clamp(1.5-max(a.x,a.y)*1.6,0.,1.);float band=clamp(.5-(c.y-.16)/a.y,0.,1.),fin=clamp(.5-(c.x-.07)/a.x,0.,1.);
      diffuseColor.rgb*=mix(1.,.9+.18*h21(i),near*.8)*(.88+.2*vn(vM*vec2(.1,.03)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.15,.17),mix(.16,band,near)*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.34,.36),fin*near*.5);
      float home=step(h21(vec2(floor(i.x/2.),i.y)),.15)*(1.-band)*(1.-fin);gOn=mix(.13,home,near)*(.45+.55*h21(i+3.));diffuseColor.rgb*=1.-.8*home*near*uLit;}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.5,.17)*uLit*gOn*.55;',
  },
})

/** A lit shop or the inside of a bus: falling light, shelves, and somebody in the way of it. `metres` from its left foot, colour the paint behind. */
const shop = ({ uLit }: Own) => finish('shop', standard(0.12, { metalness: 0.15 }), {
  uniforms: { uLit }, vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;vec3 gIn;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float a=fwidth(vM.x),soft=clamp(1.3-a*6.,0.,1.);vec3 wall=diffuseColor.rgb;float h=vM.y;gIn=wall*(.45+.75*smoothstep(0.,2.4,h));float shelf=step(.82,fract(h/.46));vec2 g=floor(vec2(vM.x/.17,h/.46));float thing=step(fract(h/.46),.25+.5*h21(g))*step(.18,fract(vM.x/.17));
      gIn=mix(gIn,wall*mix(vec3(.5,.24,.16),vec3(.25,.4,.42),h21(g+5.))*1.5,thing*soft*.65*step(h,1.9));gIn*=1.-.5*shelf*soft;float n=floor(vM.x/1.3),r=h21(vec2(n,floor(wall.r*32.+.5)));vec2 w=vec2(vM.x-(n+.3+.4*r)*1.3,h-1.58);float who=max(step(length(w*vec2(1.2,1.)),.12),step(abs(w.x),.2-.1*smoothstep(-.3,-.12,w.y))*step(w.y,-.1));gIn=mix(gIn,vec3(.05,.03,.03),who*step(r,.45)*.85);
      diffuseColor.rgb=vec3(.02,.022,.026)+gIn*.05;}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gIn*vec3(1.,.8,.55)*uLit*.8;',
  },
})

const glowing = { transparent: true, depthWrite: false, blending: AdditiveBlending }
/** Light from a lamp on whatever lies flat below it, in the colour its corners have. `across` runs from -1 to 1 either way. */
const spill = ({ uLit }: Own) => new ShaderMaterial({
  ...glowing, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { uLit },
  vertexShader: 'attribute vec2 across;attribute vec3 color;varying vec2 vQ;varying vec3 vC;void main(){vQ=across;vC=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 vQ;varying vec3 vC;uniform float uLit;void main(){float a=pow(max(0.,1.-length(vQ)),1.8)*uLit;gl_FragColor=vec4(vC*a,a);}',
})
/** The ball of light round a lamp, in its own colour; its size is that of its stand. */
const shine = ({ uLit }: Own) => new ShaderMaterial({
  ...glowing, uniforms: { uLit },
  vertexShader: 'varying vec2 vQ;varying vec3 vC;void main(){vQ=position.xy;vC=instanceColor;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(modelViewMatrix[0].xyz)*length(instanceMatrix[0].xyz);p.xy+=position.xy*s;p.z+=s*.3;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec2 vQ;varying vec3 vC;uniform float uLit;void main(){float a=pow(max(0.,1.-length(vQ)),3.)*uLit;gl_FragColor=vec4(vC*a,a);}',
})

/** Every finish of the place, by the name its parts give. Stone, paint, boards and canvas are the kit's, kept out of a sun that cannot reach them. */
export const finishes = {
  bond: () => shaded(bond()), ashlar: () => shaded(ashlar()), painted: () => shaded(painted()), boards: () => shaded(boards()),
  rooms, prices: (own: Own) => prices(own, false), 'live prices': (own: Own) => prices(own, true),
  setts: (own: Own) => wet('setts', own), flags: (own: Own) => wet('flags', own), asphalt: (own: Own) => wet('asphalt', own),
  awning, lit, bulb, hallglass, marketroof, fringe, tower, shop, spill, shine,
  folk: () => shaded(new MeshStandardMaterial({ name: 'folk', vertexColors: true, roughness: 0.86 })),
}
