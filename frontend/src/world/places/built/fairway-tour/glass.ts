import { type Color, MeshStandardMaterial } from 'three'
import { finish, NOISE, POINTS } from '../../kit/finishes/patch'

/** Great plain panes that hold the evening sky, with a dim room behind and a little of its lamplight. Its frame is drawn with it. */
export const plate = (uLit: { value: number }) => finish('plate glass', new MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.08, envMapIntensity: 1 }), {
  uniforms: { uLit },
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nuniform float uLit;varying vec2 vM;${NOISE}float gDim;`,
    '#include <color_fragment>': '#include <color_fragment>\ngDim=smoothstep(0.,1.6,vM.y-1.)*vn(vM*vec2(1.3,.8));diffuseColor.rgb*=.3+.35*vn(vM*vec2(.9,.4)+3.);',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.47,.15)*uLit*(.34+.95*gDim);',
  },
})

/** Flat field stones in courses that wander, with old mortar between them, and moss where it is wet. */
export const fieldstone = () => finish('fieldstone', new MeshStandardMaterial({ vertexColors: true, roughness: 0.97 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>
      {vec2 q=vM*vec2(3.1,10.5)+(vec2(vn(vM*1.9),vn(vM*vec2(1.7,2.3)+9.))-.5)*vec2(.7,1.1);float a=max(length(dFdx(vM)),length(dFdy(vM)))*10.5;float row=floor(q.y);q.x=q.x*(.6+.9*h21(vec2(row,3.)))+h21(vec2(row,7.))*5.;vec2 i=floor(q),f=fract(q);float t=h21(vec2(i.x,row));
      vec2 d=min(f,1.-f);float joint=smoothstep(.17+a*.6,.04,min(d.x*2.4,d.y)+(vn(vM*17.)-.5)*.12)*clamp(1.25-a*.8,0.,1.);
      diffuseColor.rgb*=(.66+.56*t)*(.8+.36*vn(vM*6.3))*(1.-.5*joint);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.16,.055),smoothstep(.36,.66,vn(vM*1.15+4.)*.6+vn(vM*5.)*.4)*.75);}`,
  },
})

/** Single stones of the bridge, along which its pattern lies, worn by feet and weather: fine beds, grey and ochre lichen in round spots, and a little moss in the shade. */
export const worn = () => finish('worn', new MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vAt;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vAt=position;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vAt;${NOISE}
      float spots(vec2 q,float few){vec2 i=floor(q);float s=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 o=i+vec2(x,y);float h=h21(o+2.);s=max(s,step(few,h)*smoothstep(.42,.3,length(q-o-vec2(h21(o),h21(o+5.)))/(.35+h21(o+9.))+(vn(q*3.)-.5)*.22));}return s;}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 q=vec2(vAt.x*.62+vAt.z*.79,vAt.y*1.1+vAt.z*.62-vAt.x*.79);float soft=clamp(1.-fwidth(q.x)*12.,0.,1.);diffuseColor.rgb*=(.72+.3*vn(q*3.1)+.3*vn(q*11.)*soft)*(1.-.16*soft*vn(vec2(vAt.x*3.+vAt.z*3.,vAt.y*70.+vn(vAt.xz*2.)*4.)))*(.9+.2*vn(q*41.)*soft);
      float pale=spots(q*5.2,.6),gold=spots(q*7.7+31.,.86);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.56,.55,.47)*(.8+.35*vn(q*37.)),pale*.62*soft);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.33,.08),gold*.5*soft);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.16,.06),smoothstep(.6,.82,vn(q*2.3+8.))*.4);}`,
  },
})

/** The burn: clear and brown, its weed combed by the stream, with the whole evening sky on it where one looks across. */
export const burn = (uTime: { value: number }, uSky: { value: Color }) => finish('burn', new MeshStandardMaterial({ color: '#2a2a1c', roughness: 0.09, metalness: 0.12, envMapIntensity: 1.1 }), {
  uniforms: { uTime, uSky },
  vertex: { '#include <common>': `${POINTS['#include <common>']}attribute float edge;varying float vEdge;`, '#include <begin_vertex>': `${POINTS['#include <begin_vertex>']}vEdge=edge;` },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;varying float vEdge;uniform float uTime;uniform vec3 uSky;${NOISE}float gWeed;`,
    '#include <color_fragment>': `{vec2 p=vG.xz;float near=clamp(1.-fwidth(p.x)*6.,0.,1.),along=p.y*.9+p.x*.2;float beds=smoothstep(.5,.68,vn(vec2(vEdge*1.6+3.,along*.42))*.7+vn(vec2(vEdge*4.,along*1.3))*.3);
      float comb=vn(vec2(vEdge*17.+.5*sin(along*1.7+uTime*.6),along*1.9-uTime*.12));gWeed=beds*smoothstep(.35,.6,comb);
      vec3 bed=mix(vec3(.075,.062,.03),vec3(.2,.165,.09),smoothstep(.45,1.,abs(vEdge))*.8+.3*vn(p*3.))*(.7+.5*vn(p*9.)*near);diffuseColor.rgb=mix(bed,mix(vec3(.05,.1,.02),vec3(.17,.23,.06),comb),gWeed*.85);}`,
    '#include <normal_fragment_maps>': `{vec2 w=vG.xz*vec2(6.1,2.9);float t=uTime*.9,fine=clamp(1.-fwidth(vG.x)*5.,0.,1.);vec2 s=(vec2(vn(w+vec2(0.,t)),vn(w.yx*1.4-t*.6))-.5)*.5+fine*(vec2(vn(w*2.9+vec2(t,t*1.6)),vn(w.yx*3.7-t*1.3))-.5);normal=normalize(normal+(viewMatrix*vec4(s.x,0.,s.y,0.)).xyz*.13*(1.-.5*gWeed));}`,
    // the sky lies on it, gold low down and blue above, the more of it the flatter one looks; its banks darken it along both sides
    '#include <opaque_fragment>': `{vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),eye=normalize(vViewPosition);float gaze=clamp(dot(eye,normal),0.,1.),high=max(dot(reflect(-eye,normal),up),0.),open=smoothstep(1.,.5,abs(vEdge)+(vn(vG.xz*2.7)-.5)*.2);
      vec3 sky=mix(uSky*vec3(1.25,.98,.62),uSky*vec3(.4,.57,.86),smoothstep(.04,.42,high));outgoingLight=mix(outgoingLight,sky*(.22+.78*open),clamp(.07+.93*pow(1.-gaze,2.8),0.,.92)*(1.-.4*gWeed));}\n#include <opaque_fragment>`,
  },
})
