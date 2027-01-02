import { AdditiveBlending, DoubleSide, type Material, MeshStandardMaterial, type MeshStandardMaterialParameters, ShaderMaterial } from 'three'
import { drawn as ofMetres } from '../../kit/finishes/drawn'
import { finish, loose, NOISE, type Shared } from '../../kit/finishes/patch'
import type { Shown } from '../kind'

// What only this school is made of. Patterns are worked out from the metres of each face, and melt away far off.

interface Relief { /** A height in metres at `m`, which gives it relief. */ bump?: string; /** What it gives off by itself, as GLSL. */ glows?: string; uniforms?: Shared; extra?: string }
const drawn = (name: string, about: MeshStandardMaterialParameters, pixels = '', { bump = '', glows = '', uniforms = {}, extra = '' }: Relief = {}) => ofMetres(`kigali ${name}`, about, {
  pixels, uniforms, extra: `${uniforms.uLit ? 'uniform float uLit;' : ''}${extra}${bump && `float rise(vec2 m){${bump}}`}`, glow: glows && `totalEmissiveRadiance+=${glows};`,
  ...(bump && { more: { '#include <normal_fragment_maps>': `{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 mx=dFdx(vM),my=dFdy(vM);float h=rise(vM),hx=rise(vM+mx)-h,hy=rise(vM+my)-h;
        vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);float fade=clamp(1.5-length(fwidth(vM))*22.,0.,1.);normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)*fade);}` } }),
})

/** Bricks made by hand, in two shades, with a dark burnt one here and there, and pale lime between them. */
const LAID = 'vec3 laid(vec2 m){vec2 q=m/vec2(.25,.083);float r=floor(q.y);q.x+=.5*mod(r,2.)+.06*(h21(vec2(r,3.))-.5);vec2 c=fract(q);float j=max(smoothstep(.12,.02,min(c.y,1.-c.y)),smoothstep(.045,.01,min(c.x,1.-c.x)));return vec3(j,h21(vec2(floor(q.x),r)),h21(vec2(r,floor(q.x)+.5)));}'
const handmade = () => drawn('brick', { roughness: 0.93 }, `{vec3 b=laid(vM);float a=fwidth(vM.y)/.083+fwidth(vM.x)/.25;float near=clamp(1.5-a*1.5,0.,1.);vec3 k=diffuseColor.rgb;
  k=mix(k*mix(vec3(.93,.9,.88),vec3(1.16,1.15,1.14),step(.5,b.y)),vec3(.19,.07,.05),step(.9,b.z)*.8);k*=.86+.3*fract(b.y*7.3);
  k=mix(k,vec3(.52,.42,.33),b.x*.62);diffuseColor.rgb=mix(diffuseColor.rgb*.99,k,near)*(.87+.24*vn(vM*vec2(.45,.3)+7.));}`, { extra: LAID, bump: 'vec3 b=laid(m);return -.007*b.x+.0025*b.y+.0015*vn(m*70.);' })

/** Grey-brown field stones, no two alike, in a wall without courses. */
const STONES = 'vec3 stones(vec2 p){p*=vec2(2.7,4.2);vec2 i=floor(p),f=fract(p);vec3 b=vec3(9.,9.,0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;vec2 o=g+.5+.7*(vec2(h21(c),h21(c+17.7))-.5)-f;float d=max(abs(o.x),abs(o.y))*.6+length(o)*.4;if(d<b.x)b=vec3(d,b.x,h21(c+5.3));else if(d<b.y)b.y=d;}return b;}'
const fieldstone = () => drawn('field stone', { roughness: 0.95 }, `{vec3 c=stones(vM);float a=length(fwidth(vM))*2.6;float near=clamp(1.5-a*1.7,0.,1.);float gap=smoothstep(.085+a*.2,.01,c.y-c.x);vec3 k=diffuseColor.rgb*(.78+.4*c.z)*mix(vec3(1.1,.97,.84),vec3(.9,1.,1.1),fract(c.z*9.));
  k*=.84+.3*vn(vM*9.);k=mix(k,vec3(.3,.26,.21),gap*.55);diffuseColor.rgb=mix(diffuseColor.rgb*.88,k,near)*(.86+.26*vn(vM*.5));}`, { extra: STONES, bump: 'vec3 c=stones(m);return .006*smoothstep(0.,.22,c.y-c.x)+.006*vn(m*14.);' })

/** Sheets of ribbed steel. The ribs are drawn as light and shade, and built as well where there is room. */
const ribbed = () => drawn('ribbed steel', { roughness: 0.5, metalness: 0.28 }, `{float q=vM.x/.3;float a=fwidth(q);float c=abs(fract(q)-.5)*2.;float near=clamp(1.3-a*1.5,0.,1.);
  diffuseColor.rgb*=mix(.96,.84+.34*smoothstep(.72,.95,c),near)*(.9+.16*vn(vM*vec2(.35,.9)));float lap=smoothstep(.03+fwidth(vM.y),0.,abs(fract(vM.y/2.6)-.5)*2.6);diffuseColor.rgb*=1.-.16*lap;}`,
{ bump: 'float c=abs(fract(m.x/.3)-.5)*2.;return .028*smoothstep(.68,.96,c);' })

/** Mats of split papyrus, over and under. */
const WEAVE = '{vec2 q=vM/.11;vec2 i=floor(q),c=fract(q);float over=mod(i.x+i.y,2.);float a=max(fwidth(q.x),fwidth(q.y));float near=clamp(1.2-a*1.4,0.,1.);float e=over>.5?abs(c.y-.5):abs(c.x-.5);float fine=.9+.14*sin((over>.5?c.y:c.x)*25.);diffuseColor.rgb*=mix(.84,(1.08-.95*e*e*2.)*fine*(.82+.3*h21(i)),near)*(.9+.2*vn(vM*.8));}'
const woven = (uLit: Shared[string], share: string) => drawn(`papyrus ${share}`, { roughness: 0.95, side: DoubleSide }, WEAVE, { uniforms: { uLit }, glows: `diffuseColor.rgb*vec3(1.,.66,.36)*uLit*${share}` })

/** Rooms with their lamps on: whatever is in them gives off some of their light, for no lamp is drawn there. */
const room = (uLit: Shared[string]) => drawn('room', { roughness: 0.9 }, 'diffuseColor.rgb*=.94+.1*vn(vM*.9);', { uniforms: { uLit }, glows: 'diffuseColor.rgb*vec3(1.,.64,.33)*(.05+.78*uLit)' })

/** Lamps, embers and screens. */
const glowing = (uLit: Shared[string]) => drawn('glow', { roughness: 0.6 }, '', { uniforms: { uLit }, glows: 'diffuseColor.rgb*(.25+1.25*uLit)' })

/** The band of glass between the two roofs, in its thin steel, with the room's light behind it and the sky in front. */
const crest = (uLit: Shared[string]) => drawn('crest', { roughness: 0.34, metalness: 0.1, envMapIntensity: 0.45 }, '{float q=vM.x/1.05;float a=fwidth(q);float bar=smoothstep(.035+a,.02,min(fract(q),1.-fract(q)))*clamp(1.3-a*2.,0.3,1.);diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*h21(vec2(floor(q),2.))),vec3(.06,.065,.07),bar);gBar=bar;}',
  { uniforms: { uLit }, extra: 'float gBar;', glows: 'vec3(.62,.19,.03)*uLit*(.12+.34*vn(vM*vec2(.5,1.5))+.3*smoothstep(.9,.0,fract(vM.y)))*(1.-gBar)' })

/** The rooms of a tall house behind their balconies: doors of glass in two leaves, curtains, and a lamp here and there. Its metres are bays and storeys. */
const suites = (uLit: Shared[string]) => drawn('suites', { roughness: 0.5, envMapIntensity: 1.1 }, `{vec2 i=floor(vM),p=fract(vM),a=fwidth(vM)+.0005;float far=clamp(max(a.x,a.y)*2.6-.5,0.,1.);float hole=clamp(.5+(.37-abs(p.x-.5))/a.x,0.,1.)*clamp(.5+(p.y-.015)/a.y,0.,1.)*clamp(.5+(.7-p.y)/a.y,0.,1.);
  float bar=max(clamp(.5+(.012-abs(p.x-.5))/a.x,0.,1.),clamp(.5+(abs(p.x-.5)-.352)/a.x,0.,1.));float own=h21(i+1.7),side=step(.5,h21(i+9.));float drape=step(.3,own)*step(mix(p.x,1.-p.x,side),.16+.34*own);
  vec3 glass=mix(vec3(.045,.06,.07),vec3(.13,.17,.2),p.y*(.5+own));glass=mix(glass,vec3(.52,.48,.41)*(.8+.2*sin(p.x*170.)*(1.-far)),drape*.8);glass=mix(glass,vec3(.3,.3,.29),bar*.8);hole=mix(hole,.5,far);diffuseColor.rgb=mix(diffuseColor.rgb*(.92+.1*vn(vM*3.)),glass,hole);gOn=hole*(1.-bar*.8)*step(.56,h21(i+4.3))*(.5+.5*own);}`,
{ uniforms: { uLit }, extra: 'float gOn;', glows: 'vec3(1.,.55,.22)*uLit*gOn*.62' })

/** Panes that one sees through. */
const clear = () => drawn('clear glass', { roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.5 })

/** A wall with every second brick left out, for screens on which the holes are not built: one looks a brick deep into each. */
const openwork = (uLit: Shared[string]) => drawn('open brick', { roughness: 0.93 }, `{vec2 q=vM/vec2(.42,.108);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q);vec2 a=fwidth(q);
  float hole=clamp(.5+(c.x-.63)/a.x,0.,1.)*clamp(.5+(1.-c.x)/a.x,0.,1.)*clamp(.5+(min(c.y,1.-c.y)-.06)/a.y,0.,1.);hole=mix(hole,.32,clamp(max(a.x,a.y)*1.6-.5,0.,1.));diffuseColor.rgb*=.8+.4*h21(vec2(floor(q.x),r));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.08,.05),hole);gHole=hole;}`,
{ uniforms: { uLit }, extra: 'float gHole;', glows: 'vec3(1.,.5,.18)*uLit*gHole*.62' })

/** Our own pattern in the manner of imigongo: ridges in black, white and clay that run in lozenges between bands of zigzag. */
const ZIGZAG = `vec3 zig(vec2 m){float tooth=abs(fract(m.x/1.)-.5)*2.;float d=m.y<.5||m.y>2.5?(m.y<.5?m.y:3.-m.y)+tooth*.34:abs(m.y-1.5)*.94+tooth*.94+.34;
  float t=d/.157;return vec3(floor(t),fract(t),0.);}`
const imigongo = () => drawn('imigongo', { roughness: 0.82 }, `{vec3 z=zig(vM);float n=mod(z.x,4.);vec3 k=n<.5?vec3(.018,.015,.014):n<1.5?vec3(.74,.7,.62):n<2.5?vec3(.36,.085,.04):vec3(.74,.7,.62);
  float a=fwidth(vM.x)*6.;k*=1.-.35*smoothstep(.16+a,.0,min(z.y,1.-z.y));diffuseColor.rgb=k*(.9+.16*vn(vM*5.));}`, { extra: ZIGZAG, bump: 'vec3 z=zig(m);return .022*sin(z.y*3.1416);' })

/** Printed cotton, as skirts and headscarves here are: large bright figures in rows, in the cloth's own colour and two beside it. */
const printed = () => drawn('print', { roughness: 0.88 }, '{vec2 q=vec2(vM.x*9.,vM.y*9.);q.x+=.5*mod(floor(q.y),2.);vec2 c=fract(q)-.5;float a=clamp(max(fwidth(q.x),fwidth(q.y))*1.4-.4,0.,1.),d=length(c),n=atan(c.y,c.x+.0001);float petal=.3+.11*cos(n*6.);float in_=smoothstep(petal+.04,petal-.04,d),eye=smoothstep(.15,.11,d),ring=smoothstep(.05,.02,abs(d-.46));vec3 k=diffuseColor.rgb;vec3 pale=mix(k,vec3(.78,.6,.24),.82),deep=k*.28;k=mix(k,pale,mix(in_*.9,.25,a));k=mix(k,deep,mix(max(eye,ring*.8),.15,a));diffuseColor.rgb=k*(.92+.1*vn(vM*4.));}')

/** Round baskets of cream sisal with dark zigzags: its metres run once round and once up. */
const basket = () => drawn('basket', { roughness: 0.9 }, '{float t=abs(fract(vM.x*7.)-.5)*.34;float y=fract(vM.y*2.4+t);float a=fwidth(vM.y)*2.4+fwidth(vM.x)*2.;float band=clamp(.5+(.16-abs(y-.5))/a,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.03,.028),band*.92);diffuseColor.rgb*=.86+.22*abs(sin(vM.y*95.))*clamp(1.-a*6.,0.,1.);}')

/** Cherries or beans spread out to dry. */
const beans = () => drawn('beans', { roughness: 0.7 }, '{vec2 q=vM*mat2(.8,.6,-.6,.8)*31.+vn(vM*9.)*3.;float a=fwidth(q.x)+fwidth(q.y);float n=h21(floor(q));vec2 c=fract(q)-.5;diffuseColor.rgb*=mix(1.,(.62+.7*n)*(1.25-1.6*dot(c,c)),clamp(1.3-a*1.5,0.,1.))*(.74+.4*vn(vM*2.6)+.12*vn(vM*11.));}', { bump: 'return .008*vn(m*31.)+.03*vn(m*2.6);' })

/** Kerbs painted black and white by turns, a metre of each. */
const kerb = () => drawn('kerb', { roughness: 0.8 }, '{float a=fwidth(vM.x);float on=clamp(.5+(abs(fract(vM.x*.5)-.5)-.25)*2./max(a,.001),0.,1.);on=mix(on,.5,clamp(a-.6,0.,1.));diffuseColor.rgb=mix(vec3(.03),vec3(.7,.69,.65),on)*(.9+.12*vn(vM*3.));}')

/** Great soft leaves: of a banana, torn from their edge to their rib by the wind, and feathers of a palm where `metres` lies above ten. They sway, and the low sun shines through them. */
const fronds = (uTime: Shared[string]) => finish('kigali fronds', new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: DoubleSide, envMapIntensity: 0.8 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;attribute vec2 metres;varying vec2 vM;varying float vOwn;',
    '#include <begin_vertex>': `#include <begin_vertex>\nvM=metres;vOwn=0.;
      #ifdef USE_INSTANCING
      {vec2 w=instanceMatrix[3].xz;vOwn=fract(w.x*.37+w.y*.73);float t=mod(metres.y,10.);float gust=sin(uTime*1.1+w.x*.3+position.x*2.)*.6+.4*sin(uTime*2.3+w.y*.5+position.z*3.);transformed+=vec3(.02,.035,.02)*gust*t*t;}
      #endif`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying float vOwn;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>
      {bool feather=vM.y>10.;float t=mod(vM.y,10.),s=abs(vM.x);if(vM.x!=0.){float side=sign(vM.x);float lean=t-s*(feather?.1:.05);float a=fwidth(lean);
        if(feather){float c=abs(fract(lean*26.)-.5)*2.;if(a*26.<.9&&s>.08&&c>.72)discard;diffuseColor.rgb*=.78+.4*(1.-c)+.1*side;}
        else{float n=h21(vec2(floor(lean*19.),side+vOwn*40.));float c=abs(fract(lean*19.)-.5)*2.;if(s>.16+.9*n&&c>.84-.2*s&&a*19.<1.2)discard;
          diffuseColor.rgb*=(.86+.24*abs(sin(lean*150.))*clamp(1.-a*40.,0.,1.))*(1.1-.16*side);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.24,.07),smoothstep(.84,1.,s)*.55);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.5,.16),smoothstep(.09,.03,s)*.7);}}}`,
    '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);if(!gl_FrontFacing)normal=normalize(normal*.25+normalize(vViewPosition)*.2);vec3 nonPerturbedNormal=normal;',
    '#include <lights_fragment_begin>': `#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{float behind=max(0.,dot(-geometryNormal,directLight.direction));reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.2,.5)*directLight.color*behind*.22*(vM.x==0.?0.:1.);}
#endif`,
  },
})

/** Smoke of wood from the ovens: thin and blue, wider and paler as it climbs. Its `across` runs from -1 to 1 over it and from 0 to 1 up it. */
const smoke = (uTime: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime },
  vertexShader: 'attribute vec2 across;varying vec2 vQ;uniform float uTime;void main(){vQ=across;vec3 p=position;p.x+=sin(across.y*5.-uTime*.5)*.5*across.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader: `varying vec2 vQ;uniform float uTime;${NOISE}void main(){float n=vn(vec2(vQ.x*1.6,vQ.y*3.-uTime*.35))*.6+vn(vec2(vQ.x*4.+3.,vQ.y*8.-uTime*.7))*.4;float e=1.-vQ.x*vQ.x;
    float a=smoothstep(.3,.8,n)*e*e*smoothstep(0.,.06,vQ.y)*pow(1.-vQ.y,1.4);gl_FragColor=vec4(.56,.6,.7,a*.34);}`,
})

/** The lamps of a city on its hills: each a point, never less than a dot or so across, gone by day. */
const points = (uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uLit },
  vertexShader: `varying vec2 vQ;varying vec3 vC;varying float vA;void main(){vQ=position.xy;vC=vec3(1.,.7,.4);
    #ifdef USE_INSTANCING_COLOR
    vC=instanceColor;
    #endif
    vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float unit=length(modelViewMatrix[0].xyz),far=-p.z/unit;float s=max(1.1,far*.0026);vA=clamp(1.25-far/9000.,.25,1.);p.xy+=position.xy*s*unit;p.z+=2.*unit;gl_Position=projectionMatrix*p;}`,
  fragmentShader: 'varying vec2 vQ;varying vec3 vC;varying float vA;uniform float uLit;void main(){float d=length(vQ);float a=(smoothstep(.45,.1,d)+.3*pow(max(0.,1.-d),2.))*uLit*vA;gl_FragColor=vec4(vC*a,a);}',
})

export const finishes: Record<string, (shared: Parameters<NonNullable<Shown['finishes']>[string]>[0]) => Material> = {
  suites: ({ uLit }) => suites(uLit), handmade, fieldstone, ribbed, imigongo, printed, basket, beans, kerb,
  woven: ({ uLit }) => woven(uLit, '.1'), wovenLit: ({ uLit }) => woven(uLit, '.62'), room: ({ uLit }) => room(uLit), glowing: ({ uLit }) => glowing(uLit), crest: ({ uLit }) => crest(uLit),
  glassroof: clear, openwork: ({ uLit }) => openwork(uLit), fronds: ({ uTime }) => loose(fronds(uTime)), smoke: ({ uTime }) => smoke(uTime), points: ({ uLit }) => points(uLit),
}
