import type { Given } from '../../kit/finishes'
import { Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, loose, NOISE, under } from '../../kit/finishes/patch'
import { createMirror, mirrors } from '../../light/mirror'
import { BACK, DRIFT, EAVES, FLOAT, FLOOR, FRONT, HALF, LAKE, SHOAL, TROUT } from './measures'

// The finishes that only the cabin on the lake has. Where a colour is for the morning and for the day, uLit says which: the lamps burn in the morning.

type Lit = { uLit: { value: number } }
type Time = { uTime: { value: number } }
type Keeps = Pick<Given, 'keep'>
const f = (value: number) => (value < 0 ? `(${value.toFixed(3)})` : value.toFixed(3))
const vec = (hex: string) => `vec3(${new Color(hex).toArray().map(f)})`

/** The sky of the morning, from its foot up. shown.ts hangs the same one. */
export const SKY = { low: '#f8bb98', mid: '#c0a8cc', top: '#6c7cb0', dawn: '#ffb27c' }

const METRES = { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' }
/** Hands on where a point lies in the place's own axes, and where the eye is. */
const PLACED = {
  '#include <common>': '#include <common>\nvarying vec3 vG,vEye;varying vec2 vM;attribute vec2 metres;',
  '#include <begin_vertex>': '#include <begin_vertex>\nvG=transformed;vM=metres;vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;',
}
const SEEN = 'varying vec3 vG,vEye;varying vec2 vM;'

/** Flat round stones of the beach, each in a cell of its own: colour, and how high it stands. Far off, their colours melt into one. */
const PEBBLES = `float shoreAt(float u){return 24.+1.5*sin(u*.09)+.8*sin(u*.23+1.);}
  float shoalAt(vec2 q){vec2 d=(q-vec2(${f(SHOAL[0])},${f(SHOAL[1])}))*vec2(.5,.8);return .45+.16*dot(d,d)*(.35+1.5*vn(q*.55));}
  vec4 stoneAt(vec2 p){vec2 i=floor(p),g=fract(p);float near=9.,n=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=vec2(x,y);float a=h21(i+c);
      vec2 d=c+.5+.38*(vec2(h21(i+c+3.7),h21(i+c+9.1))-.5)*2.-g;float t=a*6.283;d=vec2(d.x*cos(t)+d.y*sin(t),(d.y*cos(t)-d.x*sin(t))*1.35)/(.42+.34*a);float l=dot(d,d);if(l<near){near=l;n=h21(i+c+21.);}}
    vec3 k=n<.3?vec3(.27,.275,.296):n<.55?vec3(.3,.12,.085):n<.78?vec3(.17,.24,.19):vec3(.42,.3,.16);k*=.7+.6*fract(n*17.3);float h=clamp(1.-near,0.,1.);return vec4(k*(.3+.7*sqrt(h)),h);}
  vec3 pebbles(vec2 q,float dots){if(dots>.14)return vec3(.2,.155,.12)*(.8+.4*vn(q*.6));vec4 a=stoneAt(q*11.),b=stoneAt(q*4.3+7.);float big=step(.62,vn(q*1.3))*step(.05,b.a);vec3 k=mix(a.rgb,b.rgb,big);
    return mix(vec3(.2,.155,.12),k,clamp(1.3-dots*9.,0.,1.))*(.8+.4*vn(q*.6));}`

/** Peeled logs, boards and shakes: fibres along them, fine cracks, a knot here and there; and on a sawn end its rings. */
export const wood = () => finish('wood', new MeshStandardMaterial({ vertexColors: true, roughness: 0.84 }), {
  vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>
      {float a=max(fwidth(vM.x),fwidth(vM.y));if(vM.y>50.){float r=length(vM-vec2(0.,100.))+.006*vn(vM*30.);float k=.5+.5*sin(r*210.);diffuseColor.rgb*=mix(.9,.78+.24*k,clamp(1.2-a*90.,0.,1.))*(1.-.3*smoothstep(.13,.2,r));}
      else{float g=vn(vec2(vM.x*1.6,vM.y*34.))*.5+vn(vec2(vM.x*.7+9.,vM.y*9.))*.5,near=clamp(1.3-a*24.,0.,1.);float crack=smoothstep(.1,.02,abs(vn(vec2(vM.x*.55+3.,vM.y*13.))-.5))*smoothstep(.45,.7,vn(vM*vec2(.5,3.)+5.));
      vec2 w=vM*vec2(1.1,3.1);float knot=step(.8,h21(floor(w)))*smoothstep(.16,.05,length((fract(w)-.5)*vec2(1.,.36)*1.5));
      diffuseColor.rgb*=mix(.93,.7+.46*g,near)*(1.-.42*crack*near)*(1.-.45*knot*near);diffuseColor.rgb*=.9+.2*vn(vM*vec2(.25,1.3)+17.);}}`,
  },
})

/** The beach: dry above, dark and bright where the water has been. */
export const shingle = () => under(finish('shingle', new MeshStandardMaterial({ roughness: 0.92 }), {
  vertex: PLACED,
  fragment: {
    '#include <common>': `#include <common>\n${SEEN}${NOISE}${PEBBLES}float gWet;`,
    '#include <color_fragment>': `{vec2 q=vG.xz;float a=max(fwidth(q.x),fwidth(q.y)),in_=shoreAt(q.x)-q.y,n=vn(q*1.7),wide=vn(q*vec2(.32,.9)+11.);gWet=smoothstep(1.7,.35,in_+.9*n);
      // the lake has sorted them: bands of larger and darker stones, and of small pale ones
      float band=smoothstep(.42,.66,wide*.7+.3*n+.14*sin(in_*2.4+wide*5.));vec3 k=pebbles(q,a)*mix(vec3(1.3,1.24,1.16),vec3(.66,.69,.74),band);k=mix(k,k*(.45+1.3*stoneAt(q*vec2(1.5,2.6)).a),band*.8);
      float wrack=smoothstep(.55,.0,abs(in_-2.9-.9*sin(q.x*.31)-.5*n))*smoothstep(.35,.6,vn(q*vec2(1.3,4.)));float litter=max(wrack*.9,smoothstep(.6,.78,vn(q*2.1+4.)*.6+vn(q*9.)*.4)*smoothstep(3.,7.,in_)*.8);k=mix(k,vec3(.13,.095,.06),litter);
      float under=0.;${DRIFT.map(([u0, x0, u1, x1, r]) => `{vec2 o=vec2(q.x,-in_),d=vec2(${f(u1 - u0)},${f(x1 - x0)}),e=o-vec2(${f(u0)},${f(x0)});under=max(under,smoothstep(${f(r * 3.6)},${f(r * 0.6)},length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.))));}`).join('')}
      diffuseColor.rgb=k*mix(1.,.4,gWet)*(1.-.68*under);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(.92,.3,gWet);',
    '#include <normal_fragment_maps>': `{vec2 q=vG.xz;float near=clamp(1.3-fwidth(q.x)*30.,0.,1.);if(near>0.){float e=.012;float h=stoneAt(q*11.).a;vec3 b=vec3(h-stoneAt((q+vec2(e,0.))*11.).a,0.,h-stoneAt((q+vec2(0.,e))*11.).a);normal=normalize(normal+(viewMatrix*vec4(b,0.)).xyz*.9*near);}}`,
  },
}))

/** The ground about the cabin: needles and cones, moss, dry grass pressed flat, and earth where people walk. It frays out at its edges. */
export const duff = () => under(finish('duff', new MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.7 }), {
  vertex: PLACED,
  fragment: {
    '#include <common>': `#include <common>\n${SEEN}${NOISE}${PEBBLES}
      float line(vec2 q,vec2 a,vec2 b){vec2 d=b-a;return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.));}`,
    '#include <color_fragment>': `{vec2 q=vG.xz;if(vM.x<.02+.98*(vn(q*.9)*.6+vn(q*3.7)*.4)*step(vM.x,.999))discard;float a=max(fwidth(q.x),fwidth(q.y)),fine=clamp(1.3-a*16.,0.,1.),mid_=clamp(1.3-a*3.,0.,1.);
      float wide=vn(q*.17+3.)*.55+vn(q*.5)*.45,small=vn(q*2.3+9.);float wood=smoothstep(.35,.62,wide*.75+.25*small+.16*smoothstep(8.,20.,length(q*vec2(.8,.5)+vec2(0.,4.)))-.06);
      vec3 grass=mix(vec3(.15,.155,.05),vec3(.31,.27,.115),vn(q*.9+20.))*(.75+.5*small),needles=mix(vec3(.11,.085,.035),vec3(.18,.143,.062),small);vec3 k=mix(grass,needles,wood);
      k=mix(k,vec3(.085,.115,.03)*(.8+.5*small),smoothstep(.62,.74,vn(q*.7+40.))*.8);
      float way=min(min(line(q,vec2(5.4,6.2),vec2(0.,6.8)),line(q,vec2(0.,6.8),vec2(-1.6,7.6))),line(q,vec2(-1.6,7.6),vec2(-4.9,20.)))+.5*(small-.5);k=mix(k,vec3(.235,.17,.115)*(.8+.4*small),smoothstep(1.25,.55,way)*.85);
      // needles one by one, and blades, two ways across
      if(fine>0.){float n=abs(vn(q*mat2(.8,.6,-.6,.8)*vec2(95.,13.))-.5)+abs(vn(q*mat2(.35,.94,-.94,.35)*vec2(88.,12.)+5.)-.5)+.5*vn(q*31.);k*=mix(1.,.55+.62*n+.25*smoothstep(.16,.0,abs(vn(q*mat2(-.5,.87,-.87,-.5)*vec2(60.,8.))-.5)),fine);}
      if(mid_>0.)k*=mix(1.,.82+.36*vn(q*11.),mid_);
      vec2 c=q*5.;float cone=step(.975,h21(floor(c)))*smoothstep(.3,.18,length(fract(c)-.5))*wood;k=mix(k,vec3(.09,.05,.03),cone*fine);
      float near=max(max(abs(q.x)-4.2,0.),max(-4.2-q.y,q.y-4.9));k*=.55+.45*smoothstep(-.1,1.3,near);diffuseColor.rgb=k;}`,
  },
}))

/** Rounded stones out of the lake, laid in lime. */
export const cobbles = () => finish('cobbles', new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), {
  vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}${PEBBLES}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 q=vM*vec2(3.3,4.3);float a=fwidth(vM.x)*5.;vec4 s=stoneAt(q);float in_=smoothstep(.02,.3,s.a);vec3 k=diffuseColor.rgb*mix(vec3(1.),s.rgb/vec3(.22),.3)*(.4+.85*s.a);
      diffuseColor.rgb=mix(mix(diffuseColor.rgb*1.15,k,in_),diffuseColor.rgb*.86,clamp(a-.4,0.,1.))*(.9+.2*vn(vM*3.));}`,
  },
})

/** Boulders at the water's edge: pitted, with a little lichen, and dark to where the water reaches. */
export const boulder = () => finish('boulder', new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), {
  vertex: { ...METRES, '#include <common>': `${METRES['#include <common>']}varying float vUp;`, '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vUp=(instanceMatrix*vec4(position,1.)).y;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying float vUp;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float n=vn(vM*3.)*.6+vn(vM*9.)*.4;diffuseColor.rgb*=.66+.62*n;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.33,.2),smoothstep(.6,.74,vn(vM*2.3+7.))*.5);diffuseColor.rgb*=mix(.42,1.,smoothstep(${f(LAKE + 0.06)},${f(LAKE + 0.2)},vUp+.06*n));}`,
  },
})

/** Wool, canvas and whatever else has a colour and no shine. */
export const coat = () => finish('coat', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), {})

/** Fire, and the glass of the lanterns. */
export const ember = ({ uLit, uTime }: Lit & Time) => finish('ember', new MeshBasicMaterial({ vertexColors: true }), {
  uniforms: { uLit, uTime },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;uniform float uTime;', '#include <color_fragment>': '#include <color_fragment>\ndiffuseColor.rgb*=mix(.55,2.1+.25*sin(uTime*7.)*sin(uTime*3.1),uLit);' },
})

/** Long grass, bracken and reeds, moving a little. By its name, like that of the far woods, the kit knows that soft corners are lost on it. Its metres say how far up a blade a point is. */
export const blades = ({ uTime }: Time) => loose(finish('leaves of grass', new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;uniform float uTime;',
    '#include <begin_vertex>': `#include <begin_vertex>\n{float a=0.;\n#ifdef USE_INSTANCING\na=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4;\n#endif\ntransformed.xz+=vec2(sin(uTime*1.1+a),cos(uTime*.8+a*1.3))*.035*metres.y*metres.y;}`,
  },
  fragment: { '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;' },
}))

/** The woods on the mountains, tree behind tree up the slope, with rock where it is steep and high. Its metres run along the slope and up it. */
export const forest = ({ uLit }: Lit) => loose(finish('leaves of the far woods', new MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.6 }), {
  uniforms: { uLit }, vertex: { ...METRES, '#include <common>': `${METRES['#include <common>']}varying vec3 vP,vTop;`, '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vP=transformed;vTop=normalMatrix*vec3(0.,1.,0.);' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vP,vTop;uniform float uLit;${NOISE}${PEBBLES}float gHaze;vec3 gSun;`,
    '#include <color_fragment>': `#include <color_fragment>
      { // vM says the direction and how far off; each tree stands upright in a sector of its own
      float sector=floor(vM.x*9.),away=vM.y,vUp=vP.y-${f(LAKE)};vec2 p=vec2((vM.x*9.-sector-.5)/9.*away+sector*977.,vUp*.8+away*.24);float a=max(fwidth(vM.x)*away,fwidth(vUp));const float W=8.,R=10.;float shade=.3,own=.5;float row=floor(p.y/R);
      for(int k=2;k>=0;k--){float r=row-float(k)+0.;float x=p.x/W+h21(vec2(r,3.))*7.;float i=floor(x),n=h21(vec2(i,r));float high=17.+17.*n,y=p.y-r*R-4.*h21(vec2(r,i));float t=y/high;
        float half_=.62*(1.-t)*(.9+.35*sin(y*1.9+n*9.)*.5);float d=abs(fract(x)-.5+.24*(n-.5));if(t>0.&&t<1.&&d<half_){shade=.42+.72*t+.18*(.5-fract(x));own=n;break;}}
      float over=smoothstep(.06,.24,dot(normalize(vViewPosition),normalize(vTop)));over=max(over,smoothstep(1100.,600.,away));if(over>0.)shade=mix(shade,.3+.75*stoneAt(vP.xz*.15).a+.3*(vn(vP.xz*.6)-.5),over); // near by and from the air one sees crowns
      float fine=clamp(1.5-a*.28,0.,1.);float wide=vn(p*vec2(.0042,.0075)+2.),patch_=vn(p*vec2(.013,.02));
      vec3 k=diffuseColor.rgb*mix(.8,shade*(.8+.4*own),fine);k=mix(k,k*vec3(1.55,1.5,.85),smoothstep(.55,.75,patch_)*step(.45,own)*.75);k*=.72+.56*wide;
      float rock=smoothstep(.6,.72,vn(p*vec2(.011,.006)+11.)*.7+vn(p*.05)*.3)*smoothstep(330.,520.,vUp);k=mix(k,vec3(.2,.19,.19)*(.7+.5*vn(p*vec2(.05,.02))),rock*.85);
      diffuseColor.rgb=k;gHaze=uLit*(.5*exp(-max(0.,vUp-20.)/80.)*(.5+1.*vn(p*vec2(.0035,.012)))+.04)*smoothstep(35.,110.,length(vViewPosition));
      // the first sun comes over the crest, and reaches down the folds in rose
      vec2 o=vec2(vP.x+vP.z*.6,vP.z-vP.x*.6);float line=vUp+60.+90.*(vn(o*.0021+5.)-.5)+50.*(vn(o*.009+vUp*.004)-.5);float first=uLit*smoothstep(330.,520.,line)*smoothstep(900.,1500.,away);gSun=min(mix(k,vec3(dot(k,vec3(.33))),.75),vec3(.075))*mix(vec3(12.,3.9,3.),vec3(17.,7.2,2.6),smoothstep(430.,620.,line))*first;}`,
    '#include <opaque_fragment>': 'outgoingLight=mix(outgoingLight+gSun,vec3(.44,.42,.56),clamp(gHaze,0.,.8));\n#include <opaque_fragment>',
  },
}))

/** A window into the one room behind all of them: its log walls, its hearth, its table and the lamp over that. Dark frames are built before it. */
export const hearth = ({ uLit }: Lit) => finish('hearth', new MeshBasicMaterial(), {
  uniforms: { uLit }, vertex: PLACED,
  fragment: {
    '#include <common>': `#include <common>\n${SEEN}uniform float uLit;${NOISE}`,
    '#include <color_fragment>': `{vec3 d=normalize(vG-vEye),o=vG,lo=vec3(${f(-HALF + 0.2)},${f(FLOOR)},${f(BACK + 0.2)}),hi=vec3(${f(HALF - 0.2)},${f(EAVES + 2.6)},${f(FRONT - 0.2)});o=clamp(o,lo+.01,hi-.01);
      vec3 t=max((lo-o)/d,(hi-o)/d);float far=min(t.x,min(t.y,t.z));vec3 p=o+d*far;vec3 lamp=vec3(.4,${f(FLOOR + 1.95)},-1.2);
      vec3 k=vec3(.36,.19,.09);if(far==t.y)k=p.y<${f(FLOOR + 1)}?vec3(.2,.1,.05):vec3(.26,.14,.07);else{float c=fract((p.y-${f(FLOOR)})/.39)*2.-1.;k*=.45+.6*sqrt(max(0.,1.-c*c));}
      if(far==t.x&&p.x>0.&&abs(p.z+1.)<1.1&&p.y<${f(FLOOR + 3)})k=vec3(.2,.17,.15)*(.7+.5*vn(p.zy*6.));
      if(far==t.z&&p.z<0.&&abs(p.x+2.)<1.1&&p.y>${f(FLOOR + 1.1)}&&p.y<${f(FLOOR + 2.3)})k=fract((p.y-${f(FLOOR)})*2.5)<.12?vec3(.09,.05,.03):mix(vec3(.4,.13,.07),vec3(.1,.17,.2),step(.5,h21(floor(p.xy*vec2(16.,2.5)))));
      // what stands in the room: a table with its cloth, and a chair's back
      vec3 a=(vec3(-.5,${f(FLOOR)},-1.9)-o)/d,b=(vec3(1.5,${f(FLOOR + 0.78)},-.6)-o)/d;vec3 m=min(a,b),n=max(a,b);float in_=max(m.x,max(m.y,m.z)),out_=min(n.x,min(n.y,n.z));if(in_>0.&&in_<out_&&in_<far){p=o+d*in_;far=in_;k=vec3(.42,.12,.08)*(step(.5,fract(p.x*3.+p.z*3.))*.3+.7);}
      vec3 w=lamp-p;float warm=1.6/(1.+dot(w,w)*.42);float globe=smoothstep(.17,.13,length(cross(lamp-o,d)))*step(0.,dot(lamp-o,d)),halo=.05/(.03+pow(length(cross(lamp-o,d)),2.)*3.);
      vec3 fire=vec3(3.5,${f(FLOOR + 0.5)},-1.);warm+=.9/(1.+dot(fire-p,fire-p)*1.3);
      diffuseColor.rgb=mix(k*.16+vec3(.01,.014,.018),k*vec3(3.4,1.75,.72)*warm+vec3(1.,.5,.16)*(.1+halo*.12)+globe*vec3(3.,2.,1.),uLit);
      vec3 flat_=normalize(cross(dFdx(vG),dFdy(vG)));float glass=pow(1.-abs(dot(d,flat_)),4.);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.45,.55,.68),vec3(.5,.45,.55),uLit),.06+.6*glass);}`,
  },
})

/**
 * The lake: a true mirror, which still.ts draws, broken by slow ripples and drawn out downwards; and where one looks into it, by the shore,
 * the stones on its bed. Those are worked out only where they can be seen.
 */
export const lake = (side: number) => ({ uLit, uTime, keep }: Lit & Time & Keeps) => {
  const mirror = keep(createMirror(side, LAKE / 10, { lake: true }))
  const { uMirror, uMirrorAt } = mirror.reflection
  return loose(under(mirrors(finish(`lake ${side}`, new MeshBasicMaterial(), {
    uniforms: { uLit, uTime, uMirror, uMirrorAt, uMirrorNear: mirror.near },
    vertex: { ...PLACED, '#include <common>': `${PLACED['#include <common>']}varying vec4 vMirror;uniform mat4 uMirrorAt;`, '#include <begin_vertex>': `${PLACED['#include <begin_vertex>']}vMirror=uMirrorAt*modelMatrix*vec4(position,1.);` },
    fragment: {
      '#include <common>': `#include <common>\n${SEEN}varying vec4 vMirror;uniform sampler2D uMirror;uniform float uLit,uTime,uMirrorNear;${NOISE}${PEBBLES}
        float gMirror,gRough,gTilt;vec2 gSway;
        float ring(vec2 q,vec2 at,float wide){float r=length(q-at);return sin(r*9.-uTime*3.)*smoothstep(wide,wide*.3,r)*smoothstep(.1,.35,r);}
        vec3 seen(vec2 p){vec3 k=texture2D(uMirror,clamp(p,.002,.998)).rgb;return k*k;}`,
      '#include <color_fragment>': `{vec2 q=vG.xz;vec3 l=normalize(vG-vEye);float away=length(vG-vEye),c=-l.y,dots=max(length(dFdx(q)),length(dFdy(q))),fine=clamp(1.2-dots*2.5,0.,1.);
        // long slow ripples, and patches where a breath of air roughens the water
        float t=uTime*.4;gRough=smoothstep(.55,.8,vn(q*vec2(.018,.06)+3.)*.6+vn(q*vec2(.05,.21)+uTime*.03)*.4);
        gSway=vec2(vn(q*vec2(.5,1.3)+t)-.5,vn(q*vec2(.42,1.7)-t)-.5)*(.5+gRough)+(vec2(vn(q*3.7-t*2.)-.5,vn(q*vec2(2.6,4.9)+t*2.)-.5)*fine)*(.35+gRough);
        if(away<90.)gSway.y+=.9*fine*(ring(q,vec2(${f(TROUT[0])},${f(TROUT[1])}),2.6)+.5*ring(q,vec2(${f(FLOAT[0])},${f(FLOAT[1])}),.8));
        gSway*=clamp(1.6-dots*1.2,0.,1.)*clamp(c*25.,.12,1.);
        // the near sides of ripples lean back, and show the sky over the trees
        gTilt=smoothstep(.5,.85,vn(q*vec2(.38,1.5)+vec2(t*.5,-t))*.72+vn(q*vec2(1.3,4.1)-t)*.28)*smoothstep(.07,.2,c)*smoothstep(.75,.4,c);gMirror=.03+.97*pow(1.-clamp(c-gSway.y*.012,0.,1.),mix(4.2,1.8,uLit));
        float x=q.y-shoreAt(q.x),shelf=smoothstep(110.,70.,abs(q.x));vec3 body=mix(vec3(.012,.07,.085),vec3(.03,.045,.06),uLit);
        vec3 bent=refract(l,normalize(vec3(gSway.x*.03,1.,gSway.y*.03)),.752);float deep=clamp(x*.17,0.,6.);vec2 b=q+bent.xz/max(.3,-bent.y)*deep*.8;
        deep=min(mix(6.,clamp((b.y-shoreAt(b.x))*.17,0.,6.),shelf),shoalAt(b));
        if(deep<5.&&gMirror<.93){vec3 bed=mix(pebbles(b,dots)*mix(1.3,1.,smoothstep(0.,.4,deep)),vec3(.05,.07,.045),smoothstep(1.2,4.5,deep)*.7);
          float net=uLit>.5?0.:pow(1.-min(1.,abs(vn(b*2.1+t*1.2)+.5*vn(b.yx*3.7-t*1.4)-.75)*4.),3.)*smoothstep(.05,.4,deep)*fine;
          body=mix(body,bed*(1.+net*.7)*mix(1.,.72,uLit),exp(-deep*(1.+1./max(.3,-bent.y))*.6*vec3(.5,.26,.3))*smoothstep(5.,4.,deep));}
        diffuseColor.rgb=body;}`,
      // the mirror was drawn like the screen, and so it is laid over what the screen shows
      '#include <colorspace_fragment>': `#include <colorspace_fragment>
        {vec2 p=vMirror.xy/vMirror.w,way=vec2(gSway.x*.006,gSway.y*.024);float long_=.0045+.014*gRough;vec3 k=seen(p+way)*.3;k+=seen(p+way+vec2(way.x,long_))*.25+seen(p+way-vec2(way.x,long_*.7))*.2+seen(p+way*1.6+vec2(0.,long_*2.2))*.15+seen(p+way*.4-vec2(0.,long_*1.8))*.1;
        k=sqrt(mix(k,seen(vec2(p.x+way.x*3.,.94+way.y))*.8,gTilt*.5))*vec3(.9,.94,.96);if(uMirrorNear<1.)k=mix(sqrt(seen(vec2(.5,.94))),k,uMirrorNear);// from far off, the sky of the last picture alone
        gl_FragColor.rgb=mix(gl_FragColor.rgb,k,gMirror);}`,
    },
  }), mirror)))
}

/**
 * Mist on the water in the morning: soft banks that always face whoever looks, and end in nothing on every side; by day there is next to
 * none. What is marked by a height under nought is smoke, with the first sun on its edge.
 */
export const mist = ({ uLit, uTime }: Lit & Time) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true, uniforms: { uLit, uTime },
  vertexShader: `attribute vec4 about;attribute vec2 reach;varying vec4 vQ;varying vec2 vS;varying float vAway;void main(){vQ=about;vS=reach;vec3 o=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;
    vec4 p=modelViewMatrix*vec4(position+normalize(vec3(o.z,0.,-o.x))*about.x*reach.x,1.);vAway=-p.z;if(vQ.z>0.)vQ.w*=smoothstep(.42,.12,o.y/length(o));gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec4 vQ;varying vec2 vS;varying float vAway;uniform float uLit,uTime;${NOISE}void main(){float a;vec3 k;
    if(vQ.z>0.){float x=vQ.x,y=vQ.y/vQ.z;vec2 p=vec2(x*vS.x+uTime*.2+vS.y*97.,vQ.y);float n=vn(p*vec2(.13,.55)+uTime*.03)*.62+vn(p*vec2(.47,1.7)-uTime*.04)*.38;
      float round_=max(0.,1.-x*x);a=round_*round_*smoothstep(0.,.3,y+.12)*smoothstep(1.,.12,y+.55*(1.-n)*(1.-round_*.4))*smoothstep(.12,.62,n+.12*round_);
      a*=smoothstep(.5,2.5,vAway)*mix(.03,.8,uLit);k=mix(vec3(.72,.78,.84),mix(vec3(.56,.55,.68),vec3(.86,.68,.64),y*.9+.25*n),uLit);}
    else{float t=vQ.y,n=vn(vec2(vQ.x*1.3+sin(t*6.+uTime*.4)*.5,t*-vQ.z*.42-uTime*.5))*.6+vn(vec2(vQ.x*3.1,t*-vQ.z*1.1-uTime*.9))*.4;a=smoothstep(.2,.8,n)*(1.-smoothstep(.2,1.,abs(vQ.x)))*smoothstep(0.,.05,t)*pow(1.-t,1.2);
      k=mix(vec3(.8,.82,.84),mix(vec3(.5,.5,.62),vec3(1.5,.98,.66),smoothstep(-.3,.8,vQ.x+.7*(n-.5))*smoothstep(.1,.5,t)),uLit);}
    gl_FragColor=vec4(k,a*vQ.w);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})

/** The sun on its way up behind the mountain: a warm light over the ridge, which the sky of the kit has only where its sun stands. */
export const dawn = ({ uLit }: Lit) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true, uniforms: { uLit },
  vertexShader: 'attribute vec2 across;varying vec2 vQ;void main(){vQ=across;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vQ;uniform float uLit;void main(){float a=exp(-dot(vQ,vQ)*3.6);gl_FragColor=vec4(${vec(SKY.dawn)}*1.45,a*uLit*smoothstep(1.,.6,length(vQ)));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})
