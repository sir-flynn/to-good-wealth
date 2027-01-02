import { Color, DoubleSide, MeshStandardMaterial } from 'three'
import { finish, NOISE, POINTS } from '../../kit/finishes/patch'
import { BRIDGE, GREEN, NEXT, NEXT_PIN, PIN, PRACTICE, TEE, WYND } from './measures'

const rgb = (hex: string) => `vec3(${new Color(hex).toArray().map((each) => each.toFixed(4)).join()})`
const pair = (...at: readonly number[]) => `vec${at.length}(${at.map((each) => each.toFixed(2)).join()})`

/** Which way the evening sun stands on the plan, as grass shows it: every blade stands up and has a side for it, however low it is. */
const SUN = 'vec3(-.88,0.,-.47)'
const [BP, BQ] = [Math.sin(BRIDGE.way * Math.PI / 180), -Math.cos(BRIDGE.way * Math.PI / 180)]

/** Links turf: short, dry and straw-coloured on its crests, mown in bands, trodden where everybody crosses the bridge, the greens paler and finer. Sand lies bare between the marram of the dunes. It is worked out from where a spot lies, so its edges are sharp from as near as anybody comes. */
export const turf = (uTime: { value: number }) => finish('turf', new MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), {
  uniforms: { uTime },
  vertex: { '#include <common>': `${POINTS['#include <common>']}attribute vec2 rim;varying vec2 vRim;`, '#include <begin_vertex>': `${POINTS['#include <begin_vertex>']}vRim=rim;` },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;varying vec2 vRim;uniform float uTime;${NOISE}float gRough,gBand,gGreen,gSand,gWorn;
      /* how trodden it is: two paths that lead away from the feet of the bridge and fade */
      float trodden(vec2 p){vec2 d=p-${pair(...BRIDGE.at)};float s=dot(d,${`vec2(${BP.toFixed(4)},${BQ.toFixed(4)})`}),t=dot(d,${`vec2(${(-BQ).toFixed(4)},${BP.toFixed(4)})`}),m=max(abs(s)-4.,0.);
        float mid=sign(s)*(s>0.?-.018:-.022)*m*m/(1.+m*.03)+.35*(vn(vec2(m*.35,s>0.?1.:5.))-.5)*min(m*.3,1.),wide=.62+m*.055;
        return smoothstep(wide,wide*.25,abs(t-mid))*smoothstep(3.6,4.4,abs(s))*smoothstep(s>0.?40.:26.,3.,m);}`,
    '#include <color_fragment>': `{vec2 p=vG.xz;float a=max(length(dFdx(p)),length(dFdy(p))),near=clamp(1.-a*9.,0.,1.),mid=clamp(1.-a*1.6,0.,1.);
      if(vRim.x<5.&&vn(p*1.7)*.7+h21(floor(p*7.))*.3>vRim.x*.2)discard;
      float wide=vn(p*.052),some=vn(p*.23+5.),small=vn(p*1.1+9.),fleck=vn(p*4.3+2.);
      float dune=smoothstep(-44.,-54.,p.y+6.*(wide-.5)),wild=dune+smoothstep(-338.,-352.,p.x+14.*(wide-.5))+smoothstep(-196.,-214.,p.x)*smoothstep(78.,86.,p.y+5.*(some-.5));gRough=clamp(wild,0.,1.);
      vec2 q=(p-${pair(...GREEN.middle)})/${pair(GREEN.wide, GREEN.deep)};float r=length(vec2(q.x*(1.-q.y*.13),q.y)),edge=a/20.+.004;
      vec2 s=(p-${pair(...PRACTICE.middle)})/${pair(PRACTICE.wide, PRACTICE.deep)},n=(p-${pair(...NEXT.middle)})/${pair(NEXT.wide, NEXT.deep)};float t=min(length(s),length(n));
      float collar=max(smoothstep(1.09+edge,1.09,r),smoothstep(1.1+edge,1.1,t));gGreen=max(smoothstep(1.+edge,1.,r),smoothstep(1.+edge,1.,t));
      vec3 fair=mix(${rgb('#71883c')},${rgb('#8d9a4a')},some*.6+small*.4),col=mix(fair,${rgb('#b9a863')},smoothstep(.34,.8,wide*.3+some*.24+small*.2+vRim.y*.26+.08)*.62);
      col=mix(col,${rgb('#c9b87c')},smoothstep(.62,.86,fleck*.6+small*.4)*.34*mid);
      /* bands as wide as a mower, along the hole: grass that leans away is pale, and towards, dark */
      float c=(p.y*.987+p.x*.158)/2.1,ew=fwidth(c)+.05;gBand=smoothstep(-ew,ew,abs(fract(c*.5)-.5)-.25)*2.-1.;gBand*=(1.-gRough)*(1.-gGreen)*clamp(1.4-ew*1.1,0.,1.)*(.55+.45*some);
      col*=1.+.13*gBand;
      float wave=vn(p*.16-vec2(uTime*.55,uTime*.18));vec3 tall=mix(${rgb('#7f7f42')},${rgb('#bdab6c')},vn(p*vec2(.9,.5))*.6+wave*.4)*(.74+.42*vn(p*vec2(2.6,1.9)));
      /* marram in ragged tufts, grey-green and combed by the wind, and bare sand between them */
      float clump=vn(p*.21+20.)*.42+vn(p*.83+4.)*.33+vn(p*2.7+8.)*.25,tuft=smoothstep(.43,.55,clump);gSand=dune*(1.-tuft);
      tall=mix(tall,mix(${rgb('#77804a')},${rgb('#b7ad72')},vn(vec2(p.x*1.1+p.y*.5,p.y*4.2-p.x*2.))*.7+wave*.3)*(.62+.5*smoothstep(.5,.72,clump)),dune*.85);
      vec3 sand=mix(${rgb('#cdb98c')},${rgb('#e2d2a8')},vn(p*.6)*.6+fleck*.4)*(.9+.14*vn(p*vec2(3.1,9.)));
      tall=mix(tall,sand*(1.-.3*smoothstep(.36,.45,clump)),gSand);col=mix(col,tall,gRough);
      col=mix(col,mix(${rgb('#7c9744')},${rgb('#8fa352')},some),collar*.85);vec3 fine=mix(${rgb('#8dae58')},${rgb('#a2b866')},wide*.6+small*.4);
      fine*=1.+.075*(smoothstep(-.3,.3,sin((p.x*.8+p.y*.6)*3.1416))*2.-1.)*mid;col=mix(col,fine,gGreen);
      vec4 tee=${pair(TEE[0], TEE[1], TEE[2], TEE[3])};vec2 e=max(tee.xy-p,p-tee.zw);col=mix(col,mix(${rgb('#86a552')},${rgb('#9dae60')},small*.5)*(1.+.06*sign(sin(p.y*3.1416))*mid),smoothstep(.2+a,0.,max(e.x,e.y)));
      float road=abs(p.x-(${WYND.u.toFixed(1)})-p.y*(${WYND.lean.toFixed(2)}))-${(WYND.wide / 2).toFixed(2)};col=mix(col,${rgb('#8d8a82')}*(.86+.2*small),smoothstep(.12+a,-.12,road+.14*(vn(p*3.)-.5)));
      gWorn=clamp(trodden(p)*(.55+.9*fleck),0.,1.);col=mix(col,mix(${rgb('#a8935f')},${rgb('#8f7a50')},vn(p*2.1)),gWorn*.8);
      /* divots, filled with sand and seed, where balls are played from */
      vec2 dc=floor(p/1.9),dp=(fract(p/1.9)-.5)*1.9-(vec2(h21(dc+1.),h21(dc+2.))-.5)*1.3;float dh=h21(dc+5.);float divot=step(.74,dh)*smoothstep(1.+a*6.,.6,length(dp*vec2(5.2,12.)*(.8+.5*h21(dc+8.)))+(vn(p*31.)-.5)*.5)*(1.-gGreen)*(1.-gRough)*clamp(1.-a*14.,0.,1.);
      col=mix(col,mix(${rgb('#6a5334')},${rgb('#cdb98a')},step(.87,dh)*.8),divot*.85);
      float hole=min(length(p-${pair(...PIN)}),length(p-${pair(...NEXT_PIN)}));col=mix(col,vec3(.01),smoothstep(.07+a,.05,hole)*clamp(1.-a*6.,0.,1.));
      float blade=vn(p*mat2(.8,.6,-.6,.8)*31.)*.55+vn(p*mat2(.28,.96,-.96,.28)*14.)*.45;col*=1.+(blade-.5)*mix(.62,.2,gGreen)*near*(1.-gSand*.8);col*=1.+(fleck-.5)*.2*mid*(1.-gGreen*.7);
      /* daisies, in drifts */
      vec2 yc=floor(p/.27),yp=(fract(p/.27)-.5)*.27-(vec2(h21(yc+11.),h21(yc+12.))-.5)*.2;float daisy=step(.9,h21(yc+13.))*smoothstep(.45,.62,vn(p*.31+33.))*smoothstep(.014+a*.6,.008,length(yp))*(1.-gGreen)*(1.-gRough)*(1.-gWorn)*clamp(1.-a*26.,0.,1.);
      col=mix(col,vec3(.9,.88,.8),daisy);
      /* where it droops over the burn one sees blades, and dark earth below */
      float over=clamp(vRim.x-100.,0.,1.);col*=mix(1.,(.42+.5*vn(vec2(p.y*26.,vG.y*7.))+.45*vn(vec2(p.y*71.,vG.y*11.)))*(1.-.5*over),step(100.,vRim.x)*smoothstep(0.,.25,over));
      diffuseColor.rgb=col;}`,
    // grass has no sheen, however low the sun stands behind it
    '#include <lights_physical_fragment>': '#include <lights_physical_fragment>\nmaterial.specularF90=.12;material.specularColorBlended*=.3;',
    '#include <normal_fragment_maps>': `{vec2 p=vG.xz;float near=clamp(1.-max(length(dFdx(p)),length(dFdy(p)))*9.,0.,1.);vec2 b=vec2(vn(p*8.)-.5,vn(p*8.+31.)-.5)*.34*near*(1.-gGreen*.7)+vec2(vn(p*1.3)-.5,vn(p*1.3+17.)-.5)*(.1+.3*gRough)*(1.-gGreen)+vec2(vn(p*.45+3.)-.5,vn(p*.45+40.)-.5)*.19*(1.-gGreen*.8);
      normal=normalize(normal+(viewMatrix*vec4(vec3(b.x,0.,b.y)+${SUN}*(.12+.05*gBand)*(1.-gSand*.2),0.)).xyz);}`,
  },
})

/** Blades of long grass, lit as the ground they stand on, that lean in the wind. */
export const blades = (uTime: { value: number }) => finish('blades', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide, envMapIntensity: 0.7 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;',
    '#include <begin_vertex>': '#include <begin_vertex>\n{vec3 o=vec3(0.);\n#ifdef USE_INSTANCING\no=instanceMatrix[3].xyz;\n#endif\nfloat s=position.y*position.y;transformed.x+=s*(.22+.13*sin(uTime*2.1+o.x*.35+position.x*3.));transformed.z+=s*.08*sin(uTime*1.7+o.z*.4);}',
  },
  fragment: { '#include <normal_fragment_begin>': `float faceDirection=1.;vec3 normal=normalize(normalize(vNormal)+(viewMatrix*vec4(${SUN}*.34,0.)).xyz);vec3 nonPerturbedNormal=normal;` },
})
