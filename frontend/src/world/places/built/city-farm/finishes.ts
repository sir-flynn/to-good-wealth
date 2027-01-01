import { AdditiveBlending, DoubleSide, type Material, MeshStandardMaterial, type MeshStandardMaterialParameters, ShaderMaterial } from 'three'
import { drawn as plainly } from '../../kit/finishes/drawn'
import { finish, loose, NOISE, POINTS, type Shared } from '../../kit/finishes/patch'
import type { Shown } from '../kind'
import { BARN, DUCKS, ISLAND, LOOSE, POND } from './measures'

// What only a farm is made of: upright boards, ribbed sheet, straw, wool, leaves with the low sun in them, and the film of the tunnel.

/** The sun that stands behind a thing and shines through it, less where no shadow holds it back. */
const through = (share: string, wide = '.35') => `#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{float behind=max(0.,dot(-geometryNormal,directLight.direction)+${wide})/(1.+${wide});float toward=pow(max(0.,dot(-geometryViewDir,directLight.direction)),3.);float much=1.;
#ifndef USE_SHADOWMAP
much=.45;
#endif
reflectedLight.directDiffuse+=diffuseColor.rgb*directLight.color*(${share})*much*(behind*.35+toward*.9);}
#endif`

/** Cloth, skin and hair throw back no gloss, which is what made them look like toys. */
const matt = (left: number) => ({ '#include <lights_fragment_end>': `#include <lights_fragment_end>\nreflectedLight.directSpecular*=${left.toFixed(2)};reflectedLight.indirectSpecular*=${left.toFixed(2)};` })
/** Leans the light of a surface by the height `h` of a spot and how much higher those beside it are, and less so the farther off it is. */
const tilted = (fade: string) => `vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1)*(gl_FrontFacing?1.:-1.);normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)*clamp(1.5-length(fwidth(${fade}.,0.,1.));}`

interface Drawn { /** A height in metres at `m`, which gives it relief, and the metres to a dot past which that is lost. */ bump?: string; fine?: number; extra?: string; more?: Record<string, string>; uniforms?: Shared }

/** What is drawn from its own colours and a pattern over its metres. */
const drawn = (name: string, about: MeshStandardMaterialParameters, pixels: string, { bump = '', fine = 28, extra = '', more = {}, uniforms }: Drawn = {}) => plainly(`farm ${name}`, about, {
  pixels, uniforms, extra: `${extra}${bump && `float rise(vec2 m){${bump}}`}`,
  more: { ...(bump && { '#include <normal_fragment_maps>': `{float h=rise(vM),hx=rise(vM+dFdx(vM))-h,hy=rise(vM+dFdy(vM))-h;${tilted(`vM))*${fine}`)}` }), ...more },
})

/** Upright boards, painted long ago: each has faded in its own way, the paint is thin at the foot, and there is dark between them. */
const planks = () => drawn('planks', { roughness: 0.86 }, `{float q=vM.x/.18,c=fract(q),a=fwidth(q),t=h21(vec2(floor(q),3.7)),near=clamp(1.4-a*1.4,0.,1.);
float grain=vn(vec2(vM.x*61.,vM.y*1.6+t*40.))*clamp(1.5-fwidth(vM.x)*40.,0.,1.);float worn=vn(vec2(vM.x*2.3+t*3.,vM.y*.5))*.6+vn(vM*.45)*.4;
diffuseColor.rgb*=mix(.96,.8+.34*t,near)*(.86+.2*grain)*(.84+.3*worn);float thin=smoothstep(1.7,.3,vM.y)*smoothstep(.35,.8,vn(vec2(vM.x*9.,vM.y*1.3)));
float grey=dot(diffuseColor.rgb,vec3(.4,.4,.2));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey*1.15+.02,grey*.98+.016,grey*.85+.012),thin*.5+.12*worn);
diffuseColor.rgb*=1.-.62*smoothstep(.07+a*.6,.015,min(c,1.-c))*near;}`, { bump: 'float c=fract(m.x/.18);return .006*smoothstep(0.,.07,min(c,1.-c))+.0012*vn(vec2(m.x*61.,m.y*1.6));', fine: 40 })

/** Sawn timber with its grain along it, grey where rain has been at it. */
const wood = () => drawn('wood', { roughness: 0.95 }, `{float f=clamp(1.5-length(fwidth(vM))*30.,0.,1.);vec2 m=vec2(vM.x,vM.y+vn(vM*vec2(1.1,5.))*.05);float g=vn(m*vec2(.9,64.))*.6+vn(m*vec2(2.3,190.))*.4;
diffuseColor.rgb*=mix(.94,.66+.56*g,f)*(.82+.34*vn(vM*vec2(.9,3.)))*(1.-.5*smoothstep(.8,.9,vn(m*vec2(1.7,88.)))*f);float grey=dot(diffuseColor.rgb,vec3(.35,.45,.2));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey*1.04),.28+.5*vn(vM*vec2(.6,2.)+9.));}`, { bump: 'm.y+=vn(m*vec2(1.1,5.))*.05;return .0013*vn(m*vec2(.9,64.))-.0022*smoothstep(.78,.9,vn(m*vec2(1.7,88.)));', fine: 60, more: matt(0.4) })

/** Ribbed sheet in lengths of two and a half metres, a little rust at every lap. */
const sheet = () => drawn('sheet', { roughness: 0.5, metalness: 0.3, side: DoubleSide }, `{float a=fwidth(vM.x)/.15,near=clamp(1.3-a*1.5,0.,1.);float s=.5+.5*cos(vM.x/.15*6.2832);vec2 p=vec2(floor(vM.x/.9),floor(vM.y/2.4));
float lap=fract(vM.y/2.4);diffuseColor.rgb*=(.84+.2*h21(p))*mix(.9,.74+.3*s,near)*(.88+.2*vn(vM*vec2(.8,.25)));
float rust=smoothstep(.52,.8,vn(vec2(vM.x*2.6,vM.y*.42))*.7+vn(vM*3.1)*.3+.16*smoothstep(.2,0.,lap));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.125,.06),rust*.55);diffuseColor.rgb*=1.-.3*smoothstep(.02+fwidth(lap),0.,lap);}`, { bump: 'return .012*cos(m.x/.15*6.2832);', fine: 14 })

/** Straw: short gold stalks every way, dark between them. */
const straw = () => drawn('straw', { roughness: 1, side: DoubleSide }, `{float f=clamp(1.6-length(fwidth(vM))*34.,0.,1.);float n=vn(vec2(vM.x*8.+vn(vM*6.)*2.,vM.y*74.))*.55+vn(vec2(vM.x*62.,vM.y*9.))*.3+vn(vM*5.)*.15;diffuseColor.rgb*=mix(.92,.42+1.02*n,f)*(.84+.26*vn(vM*2.2));}`,
  { bump: 'return .007*vn(vec2(m.x*8.,m.y*74.));' })

/** Hair of beasts, in strands that lie along them. */
const coat = () => drawn('coat', { roughness: 1, side: DoubleSide }, '{float f=clamp(1.6-length(fwidth(vM))*70.,0.,1.);float n=vn(vec2(vM.x*190.+vn(vM*14.)*1.4,vM.y*17.));diffuseColor.rgb*=mix(1.,.82+.35*n,f)*(.92+.14*vn(vM*6.));}',
  { bump: 'return .001*vn(vec2(m.x*130.+vn(m*14.)*1.2,m.y*15.));', fine: 70, more: { '#include <lights_fragment_begin>': through('.12'), ...matt(0.3) } })
/** Hair on a head: strands that run from the crown, in locks, a little sleek. */
const hair = () => drawn('hair', { roughness: 0.62, side: DoubleSide }, `{float f=clamp(1.6-length(fwidth(vM))*130.,0.,1.);float n=vn(vec2(vM.x*190.+vn(vM*30.)*3.,vM.y*9.));diffuseColor.rgb*=mix(1.,.66+.7*n,f);}`,
  { bump: 'return .0011*vn(vec2(m.x*150.+vn(m*30.)*3.,m.y*7.));', fine: 110, more: matt(0.5) })
const wool = () => drawn('wool', { roughness: 1 }, '{float n=vn(vM*11.)*.5+vn(vM*27.)*.5;diffuseColor.rgb*=.86+.22*n;}', { bump: 'return .005*vn(m*11.)+.002*vn(m*31.);', fine: 20 })

/** Whatever has a plain colour of its own. */
const plain = () => drawn('plain', { roughness: 0.9 }, 'diffuseColor.rgb*=.93+.12*vn(vM*vec2(23.,23.));', { more: matt(0.5) })
/** Woven cloth: small creases across it, threads, and where it has been sat and knelt in. */
const CREASED = 'return .0026*vn(vec2(m.x*9.+vn(m*13.)*1.6,m.y*30.))+.0018*vn(vec2(m.x*31.,m.y*17.));'
const cloth = () => drawn('cloth', { roughness: 1, side: DoubleSide }, `{float f=clamp(1.6-length(fwidth(vM))*260.,0.,1.);diffuseColor.rgb*=(.84+.26*vn(vM*vec2(11.,7.)))*mix(1.,.86+.28*vn(vM*vec2(620.,620.)),f);}`, { bump: CREASED, fine: 60, more: matt(0.15) })
/** And knitted, in ribs. */
const knit = () => drawn('knit', { roughness: 1, side: DoubleSide }, `{float f=clamp(1.5-fwidth(vM.x)*190.,0.,1.);float rib=abs(fract(vM.x*95.)-.5)*2.;diffuseColor.rgb*=(.84+.26*vn(vM*vec2(11.,7.)))*mix(.94,.74+.4*rib*(.75+.25*abs(sin(vM.y*520.+rib*2.))),f);}`, { bump: CREASED, fine: 60, more: matt(0.12) })
const skin = () => drawn('skin', { roughness: 0.72 }, 'diffuseColor.rgb*=.95+.09*vn(vM*41.);', { more: matt(0.45) })
/** A face, drawn from where each dot lies on it: brow, eyes and mouth, in shares of its height. Four to the side it looks down, and eight to the side it laughs. */
const face = () => drawn('face', { roughness: 0.72 }, `{float kind=floor(vM.x/4.+.5);vec2 m=vec2(vM.x-kind*4.,vM.y);float a=max(fwidth(m.y),.004);vec3 bare=diffuseColor.rgb;
if(kind>-.5&&kind<2.5){float down=step(.5,kind)*step(kind,1.5),laugh=step(1.5,kind);vec2 e=vec2(abs(m.x)-.165,m.y-.455);
float blush=exp(-pow(length(e-vec2(.035,-.185))*11.,2.));bare=mix(bare,bare*vec3(1.1,.72,.66),.5*blush+.35*exp(-pow(length(m-vec2(0.,.31))*18.,2.)));
bare*=1.-.2*exp(-length(e)*14.);
float open=mix(mix(.034,.008,down),.021,laugh),top=open*(1.-pow(abs(e.x)/.062,2.)),low=-mix(.026,.03,down)*(1.-pow(abs(e.x)/.062,2.));
float white=smoothstep(-a,a,top-e.y)*smoothstep(-a,a,e.y-low)*step(abs(e.x),.062);vec2 g=vec2(m.x-sign(m.x)*.165,e.y+.004+down*.014);float far=length(g),iris=smoothstep(.0285+a,.0285-a,far);
vec3 ball=mix(vec3(.62,.58,.53),mix(vec3(.05,.024,.012),vec3(.004),smoothstep(.014+a,.014-a,far)),iris);ball=mix(ball,vec3(.9),smoothstep(.007+a*.5,.007-a*.5,length(g-vec2(-.009,.011)))*.8);ball*=.8;
bare=mix(bare,ball,white);float lid=smoothstep(.0085+a,.0085-a*.5,abs(e.y-top))*smoothstep(.078,.062,abs(e.x));bare=mix(bare,vec3(.025,.013,.01),lid*.85);
float arch=m.y-.555+1.8*pow(abs(m.x)-.16,2.);bare=mix(bare,bare*vec3(.3,.25,.24),smoothstep(.014+a,.006,abs(arch))*smoothstep(.095,.06,abs(abs(m.x)-.165))*.8);
float smile=.55+laugh*1.6,curve=.183+smile*m.x*m.x*1.5,wide=.082+.022*laugh,ends=smoothstep(wide,wide-.03,abs(m.x));
float up=m.y-curve;float lips=smoothstep(.022+a,.01,up)*smoothstep(-.032-a,-.014,up)*ends;bare=mix(bare,bare*vec3(.86,.5,.48),lips*.85);
float gap=(.004+.024*laugh)*(1.-pow(min(1.,abs(m.x)/wide),2.));float mouth=smoothstep(a,-a*.5,abs(up+gap*.6)-gap)*smoothstep(wide+.01,wide-.012,abs(m.x));bare=mix(bare,mix(vec3(.07,.016,.014),vec3(.62,.57,.5),laugh*smoothstep(-.004,.006,up)),mouth*.9);
bare*=1.-.55*smoothstep(.015+a,.006,length((vec2(abs(m.x)-.024,m.y-.272))*vec2(1.,1.7)));}
diffuseColor.rgb=bare;}`, { more: matt(0.45) })
/** Rubber boots: a soft shine, and scuffs. */
const rubber = () => drawn('rubber', { roughness: 0.5, side: DoubleSide }, 'diffuseColor.rgb*=.84+.24*vn(vM*vec2(14.,9.));', { more: { ...matt(0.55) } })
/** Checked cloth, blue and white. */
const gingham = () => drawn('gingham', { roughness: 0.9, side: DoubleSide }, `{vec2 q=vM/.11;vec2 a=fwidth(q);vec2 on=clamp(.5+(abs(fract(q)-.5)-.25)/max(a,.02),0.,1.);float f=clamp(1.6-max(a.x,a.y)*1.5,0.,1.);float n=mix(1.,on.x+on.y,f)*.5;diffuseColor.rgb*=mix(vec3(1.),vec3(.2,.34,.6),n*.95);}`)
const shiny = () => drawn('shiny', { roughness: 0.3, metalness: 0.35, envMapIntensity: 1.2, side: DoubleSide }, 'diffuseColor.rgb*=.9+.14*vn(vM*vec2(5.,2.));')

/** Leaves and blades are lit from above whichever side is seen, and the sun comes through them. */
const FLAT = 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'
const WIND = `#include <begin_vertex>
#ifdef USE_INSTANCING
{vec2 w=instanceMatrix[3].xz;float tall=transformed.y*length(instanceMatrix[1].xyz);float gust=sin(uTime*1.1+w.x*.21+w.y*.13)*.6+.4*sin(uTime*2.7+w.x*.9-w.y*.6);transformed.x+=min(.4,tall*tall)*.035*gust/length(instanceMatrix[0].xyz);}
#endif`
const leafy = (uTime: Shared[string]) => finish('leaves of the farm', new MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: DoubleSide, envMapIntensity: 0.8 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;',
    '#include <begin_vertex>': WIND,
  },
  fragment: { '#include <normal_fragment_begin>': FLAT, '#include <lights_fragment_begin>': through('.6', '.7') },
})

/**
 * Uncut grass, drawn blade by blade on a card: short and tall, some in seed, some bent. In it flower buttercups, clover or daisies, as the card says.
 * A blade is never thinner than a dot of the picture, so that a meadow far off is not a flicker.
 */
const sward = (uTime: Shared[string]) => finish('leaves of the meadow', new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide, envMapIntensity: 0.75, alphaTest: 0.3, alphaToCoverage: true }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;varying vec2 vM;attribute vec2 metres;',
    '#include <begin_vertex>': `${WIND}\nvM=metres;`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>
{float kind=floor(vM.x/40.),x=mod(vM.x,10.)-1.,y=vM.y,own=floor(vM.x/10.),a=max(fwidth(vM.x),.0004),cover=0.;vec3 seen=vec3(.1,.13,.03);float ends=smoothstep(-.02,.2,x)*smoothstep(1.17,.95,x);
for(float fl=0.;fl<3.&&cover<.97;fl++){float cell=.024+.007*fl;for(int n=-1;n<2;n++){float i=floor(x/cell)+float(n);vec2 id=vec2(i+fl*37.,own+3.);float r=h21(id),s=h21(id+7.3),q=h21(id+15.1);
float h=(.14+.3*r*r+.2*step(.82,s))*(.35+.65*ends)*(1.-.13*fl),t=y/h;if(t>1.06||y<.1*r)continue;float at=(i+.2+.6*q)*cell+(s-.5)*.2*t*t*h*2.;float stalk=step(.82,s);
float w=mix(.0042*(1.-t*.85),.0016+.0052*smoothstep(.68,.8,t)*smoothstep(1.02,.9,t),stalk);float d=abs(x-at);float c=smoothstep(max(w,a*.55)+a*.5,max(w,a*.55)-a*.5,d)*step(t,1.)*min(1.,.45+w/a);
vec3 blade=mix(vec3(.05,.085,.018),mix(vec3(.12,.2,.04),vec3(.25,.27,.075),q*q),t*.8+.15);blade=mix(blade,vec3(.29,.25,.11),stalk*smoothstep(.4,.8,t));
if(c>.25){seen=mix(seen,blade*(.8+.4*r),c);cover=max(cover,c);}
if(kind>.5&&s<.24&&fl<2.5){vec2 f=vec2(x-at,(y-h*.985)*1.5);float e=length(f),big=max(.014,a*.8),head=smoothstep(big+a*.5,big-a*.5,e);
vec3 petal=kind<1.5?vec3(.85,.6,.02):kind<2.5?vec3(.66,.5,.48):mix(vec3(.8,.5,.05),vec3(.82,.8,.74),step(.005,e));
head*=min(1.,.3+.014/a);if(head>.3){seen=mix(seen,petal,head);cover=max(cover,head);}}}}
diffuseColor.rgb*=seen*mix(.78,1.15,smoothstep(0.,.3,y));diffuseColor.a=cover;}`,
    '#include <normal_fragment_begin>': FLAT, '#include <lights_fragment_begin>': through('.5', '.7'), ...matt(0.1),
  },
})

/** Trodden earth, whose prints are only worked out `near` enough to be larger than a dot of the picture. Its colour is no colour: it says how bare a spot is, how wet, how much straw lies there and how much gravel, and its metres how far off the cart's track runs and where chips of wood were strewn. */
const TROD = `vec2 spun(vec2 q,float a){a*=6.28;return vec2(q.x*cos(a)+q.y*sin(a),q.y*cos(a)-q.x*sin(a));}
float print(vec2 p){vec2 i=floor(p/.23);float r=h21(i+.7),s=h21(i+5.3);vec2 q=spun(p-(i+.3+.4*vec2(s,r))*.23,r);q.x=abs(q.x)-.017;return step(.3,s)*smoothstep(1.,.35,length(q/vec2(.0175,.037)));}
vec2 stone(vec2 p,float size,float many){p/=size;p+=.5*vec2(vn(p*.37),vn(p.yx*.41+3.));vec2 i=floor(p);float r=h21(i+2.1),s=h21(i+9.4);vec2 q=spun(p-i-.5-.42*(vec2(r,s)-.5),r)*vec2(1.,1.35)/(.13+.3*s*s);return vec2(step(fract(r*7.3),many)*max(0.,1.-dot(q,q)),s);}
vec3 stalk(vec2 p,float size,float l,vec2 wide){p=p/size+l*.43;vec2 i=floor(p);float h=h21(i+l*13.),k=h21(i+6.+l);vec2 q=abs(spun(p-i-.5-.2*(vec2(h,fract(k*9.))-.5),h)*size);return vec3(step(q.x,wide.x)*smoothstep(wide.y*1.4,wide.y*.8,q.y),h,k);}
float rut(float d){float r=abs(abs(d)-.74);return smoothstep(.2,.07,r);}
float ruts(vec2 m,float l){return (rut(m.x)+rut(l)*.7)*(1.-m.y);}
float near;float deep(vec2 p,vec4 w,vec2 m,float l){if(near<=0.)return 0.;float field=smoothstep(.3,.5,w.y);return .008*vn(p*5.)+.0016*vn(p*17.)-.009*print(p)*(.25+.75*field)*(1.-w.w)-.022*ruts(m,l)+.0025*stone(p,.085,.1+.75*w.w).x+.006*m.y*vn(p*41.);}`
const trodden = () => finish('farm trodden', new MeshStandardMaterial({ roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, envMapIntensity: 0.8 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec3 vG;varying vec2 vM;varying vec4 vW;varying float vL;attribute vec2 metres;attribute vec4 color;attribute float lane;', '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vM=metres;vW=color;vL=lane;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;varying vec2 vM;varying vec4 vW;varying float vL;${NOISE}${TROD}float gWet;`,
    '#include <color_fragment>': `{vec2 p=vG.xz;float a=length(fwidth(p)),mid=clamp(1.5-a*6.,0.,1.);near=clamp(1.5-a*24.,0.,1.);float n=vn(p*.42),n2=vn(p*1.9+4.),n3=vn(p*7.3);
float wet=smoothstep(.3,.95,vW.y+(n2-.5)*.5+(n-.5)*.3),field=smoothstep(.2,.5,vW.y+(n2-.5)*.1);gWet=wet;
vec3 c=mix(vec3(.25,.19,.082),vec3(.325,.255,.118),smoothstep(.25,.75,n*.6+n2*.4));c=mix(c,vec3(.165,.122,.055),field*.75);c=mix(c,vec3(.08,.056,.028),wet*.85);c*=.93+.16*n3;
c*=1.-.2*ruts(vM,vL);
vec2 s=stone(p,.085,.1+.75*vW.w);c=mix(c,vec3(.29,.245,.135)*(.8+.4*n3),vW.w*.6);
c=mix(c,vec3(.38,.33,.21)*(.5+.5*s.y),smoothstep(.0,.25,s.x)*mid*.9);
c*=1.-.34*print(p)*near*(.2+.8*field)*(1.-vW.w);
if(vM.y>.02){vec3 chip=vec3(.17,.12,.045);for(float l=0.;l<3.;l++){vec3 k=stalk(p,.07,l,vec2(.034,.011));chip=mix(chip,vec3(.44,.345,.14)*(.45+.55*k.z),k.x*mid);}
c=mix(c,mix(vec3(.27,.2,.08)*(.85+.3*n3),chip,mid),smoothstep(.3,.6,vM.y+(n3-.5)*.4));}
float strewn=clamp(vW.z*.8+(n2-.45)*.45*step(.02,vW.z),0.,1.);c=mix(c,vec3(.39,.29,.11)*(.8+.4*n3),strewn*mix(.55,.22,near));
if(strewn*mid>0.)for(float l=0.;l<4.;l++){vec3 k=stalk(p,.19,l,vec2(.045,max(.0018,a*.4)));if(k.z<strewn*.55)c=mix(c,vec3(.66,.52,.25)*(.68+.32*k.y),k.x*mid*(.4+.6*near));}
float edge=vW.x+(n2-.5)*.42+(n3-.5)*.34+(vn(p*23.)-.5)*.2*near;diffuseColor=vec4(c,smoothstep(.3,.56,edge));}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=1.-.6*gWet*gWet;',
    '#include <normal_fragment_maps>': `{vec2 p=vG.xz;float h=deep(p,vW,vM,vL),hx=deep(p+dFdx(p),vW,vM+dFdx(vM),vL+dFdx(vL))-h,hy=deep(p+dFdy(p),vW,vM+dFdy(vM),vL+dFdy(vL))-h;${tilted('p))*42')}`,
    ...matt(0.8),
  },
})

/** The film of the tunnel: milky, a little dirty along its foot, and lit from within when the lamps are on. */
const film = (uLit: Shared[string]) => drawn('film', { roughness: 0.34, side: DoubleSide, transparent: true, depthWrite: false }, `{float fold=vn(vM*vec2(2.2,.5));diffuseColor.rgb*=.86+.18*fold;diffuseColor.a=.34+.16*fold;}`,
  { extra: 'uniform float uLit;', uniforms: { uLit }, more: { '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.66,.34)*uLit*.13;' } })

/**
 * The pond. The kit's mirror, which only Ultra has, breaks into marbling this near to the lens, so what stands about it is worked out here from where a ray from the lens goes on to:
 * the hut and the ducks upon it, the reeds on the far bank, the trees and the barn beyond, and the warm sky over them, all broken up by small ripples.
 */
const num = (value: number) => value.toFixed(2)
const [PU, PV] = POND.at
const DUCK = ['.34,.3,.25', '.17,.1,.05', '.74,.68,.56']
const duckpond = (uTime: Shared[string], uLit: Shared[string], uSky: Shared[string]) => finish('pond of the ducks', new MeshStandardMaterial({ color: '#39483a', roughness: 0.3, envMapIntensity: 0.4 }), {
  uniforms: { uTime, uLit, uSky }, vertex: POINTS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;uniform float uTime,uLit;uniform vec3 uSky;${NOISE}vec3 gO,gR,gSeen;
float ball(vec3 at,vec3 r){vec3 o=(gO-at)/r,d=gR/r;float b=dot(o,d),a=dot(d,d);return b>0.?0.:smoothstep(1.12,.82,dot(o,o)-b*b/a);}
void duck(vec2 p,vec2 f,vec3 c){gSeen=mix(gSeen,c,ball(vec3(p.x,.08,p.y),vec3(.17,.12,.17)));p+=f;gSeen=mix(gSeen,c*.6,ball(vec3(p.x,.2,p.y),vec3(.05,.13,.05)));}
float gable(vec2 at,float wide,float ridge,float slope,float soft){return smoothstep(0.,soft,ridge-abs(at.x)*slope-at.y)*smoothstep(wide+soft,wide,abs(at.x));}`,
    '#include <opaque_fragment>': `{vec3 eye=(vec4(vViewPosition,0.)*viewMatrix).xyz,from=normalize(-eye);float t=uTime*.5;vec2 p=vG.xz;
vec2 a=p*vec2(1.1,.5)+t*.6,b=p*vec2(4.3,1.7)+vec2(t*1.4,-t);vec2 slope=(vec2(vn(a),vn(a+19.))-.5)*.016+(vec2(vn(b),vn(b+7.))-.5)*.034;
vec3 ray=reflect(from,normalize(vec3(slope.x,1.,slope.y)));ray.y=max(.004,abs(ray.y));float h=ray.y,round=atan(ray.z,ray.x);
vec3 warm=mix(vec3(.95,.47,.2),vec3(.86,.43,.34),smoothstep(.04,.2,h));warm=mix(warm,vec3(.56,.34,.47),smoothstep(.2,.55,h));vec3 noon=mix(vec3(.6,1.,1.2),vec3(1.),uLit),sky=mix(uSky,warm,uLit);
sky*=1.+.3*smoothstep(.45,.75,vn(vec2(round*3.,h*13.)));
float tops=.075+.1*vn(vec2(round*5.+3.,1.))+.035*vn(vec2(round*23.,5.));sky=mix(vec3(.15,.115,.035)*noon*(.6+.8*h/tops),sky,smoothstep(tops-.025,tops+.025,h));
float go=(${num(BARN.west)}-vG.x)/max(.05,ray.x);vec2 at=vec2(vG.z+ray.z*go-(${num(BARN.middle)}),vG.y+h*go);vec3 red=mix(vec3(.8,.66,.52),vec3(.6,.085,.035),gable(at,4.8,7.8,.76,.1));red=mix(red,vec3(.62,.36,.14),smoothstep(2.4,2.2,abs(at.x))*smoothstep(3.7,3.5,at.y)*(.25+.75*uLit));sky=mix(sky,red*noon,gable(at,5.1,8.2,.76,.25)*step(0.,ray.x)*.95);
vec2 size=vec2(${num(POND.wide)},${num(POND.deep)}),o=(p-vec2(${num(PU)},${num(PV)}))/size,d=ray.xz/size;float dd=dot(d,d),od=dot(o,d),go2=(-od+sqrt(max(0.,od*od-dd*(dot(o,o)-1.))))/dd;vec2 e=o+d*go2;float turn=atan(e.y,e.x),up=h*go2;
float high=mix(1.55,.5,smoothstep(.78,.66,abs(e.y)))*(.45+.75*vn(vec2(turn*19.,2.)));float stem=vn(vec2(turn*90.,up));vec3 reed=vec3(.24,.19,.075)*noon*(.45+1.1*stem);
sky=mix(sky,reed,smoothstep(high,high*.45,up+stem*.5*high)*.94);
gO=vec3(p.x-(${num(PU)}),0.,p.y-(${num(PV)}));gR=ray;gSeen=sky;vec3 isle=vec3(${num(ISLAND[0])},0.,${num(ISLAND[1])});gSeen=mix(gSeen,vec3(.14,.125,.045)*noon,ball(isle,vec3(1.5,.34,1.1)));
{vec3 q=gO-isle;vec2 f=normalize(ray.xz);float s=-dot(q.xz,f);vec2 w=vec2(q.x*f.y-q.z*f.x,s*h/length(ray.xz));gSeen=mix(gSeen,mix(vec3(.44,.2,.07)*noon,vec3(.34,.27,.28),smoothstep(.76,.84,w.y)),gable(w,.6,1.22,.6,.05)*step(0.,s));}
${DUCKS.map(([x, z, turn, look]) => `duck(vec2(${x},${z}),vec2(${num(Math.sin(turn * Math.PI / 180) * 0.17)},${num(Math.cos(turn * Math.PI / 180) * 0.17)}),vec3(${DUCK[look]}));`).join('')}
float rim=smoothstep(.72,1.,length(o)+(vn(p*1.3)-.5)*.08),gaze=clamp(-from.y,0.,1.);vec3 deep=vec3(.045,.038,.02)*noon+outgoingLight*.18;
outgoingLight=mix(deep,gSeen*.86,mix(.22,.9,pow(1.-gaze,2.2)))*(1.-.55*rim);}\n#include <opaque_fragment>`,
  },
})

/** A lamp's glass, and panes with a lamp behind them. What is pale burns, what is dark stays so. */
const lit = (uLit: Shared[string]) => drawn('lit', { roughness: 0.4 }, '', { extra: 'uniform float uLit;', uniforms: { uLit }, more: { '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*diffuseColor.rgb*vec3(1.,.55,.2)*(.1+1.55*uLit);' } })

/**
 * Towers of glass two kilometres off: floors and bays too fine to count. In the evening the side that looks to the sun burns with it, the other is in lilac shade with a lamp here and there,
 * and haze lies about their feet.
 */
const tower = (uLit: Shared[string]) => drawn('tower', { roughness: 0.3, metalness: 0.4, envMapIntensity: 1.1 }, '', { extra: 'uniform float uLit;', uniforms: { uLit }, more: { '#include <opaque_fragment>': `{vec2 c=vM/3.9;float floors=mix(.5,smoothstep(.12,.3,fract(c.y)),clamp(1.5-fwidth(c.y)*1.3,0.,1.));
float lum=dot(diffuseColor.rgb,vec3(.3,.55,.15));float sun=0.;
#if NUM_DIR_LIGHTS > 0
sun=smoothstep(.5,.84,dot(normal,directionalLights[0].direction));
#endif
vec3 evening=mix(vec3(.19,.145,.2),vec3(.56,.235,.093)*1.05,sun)*(.38+1.2*lum+.55*diffuseColor.rgb)*(.78+.34*floors);vec2 i=floor(vec2(vM.x/9.,vM.y/7.8));float on=step(mix(.93,.975,sun),h21(i+.5))*smoothstep(.1,.2,fract(vM.x/9.))*smoothstep(.1,.25,fract(vM.y/7.8));evening+=vec3(1.,.56,.2)*on*mix(.55,.25,sun);
evening=mix(evening,vec3(.68,.35,.25),.08+.5*exp(-max(0.,vM.y)/55.));outgoingLight=mix(outgoingLight*(.7+.5*floors),evening,uLit);}\n#include <opaque_fragment>` } })
/** The soft light about a lamp, as large as it was set down: those on the string, and the white one on the tip of the tallest tower, which comes and goes. */
const bulb = (uTime: Shared[string], uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime, uLit },
  vertexShader: 'varying vec3 vQ;void main(){float s=length(modelViewMatrix[0].xyz),big=length(instanceMatrix[0].xyz);vQ=vec3(position.xy,step(5.,big));vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*s*big;p.z+=s*.1;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec3 vQ;uniform float uTime,uLit;void main(){float d=max(0.,1.-length(vQ.xy));gl_FragColor=vec4(mix(vec3(.42,.26,.13)*d,vec3(1.)*smoothstep(-.4,.3,sin(uTime*2.5)),vQ.z)*d*d*d*uLit,1.);}',
})

/** Dust and pollen over the yard, each a speck with the sun in it. */
const dust = (uTime: Shared[string], uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime, uLit },
  vertexShader: `varying vec2 vQ;varying float vA;uniform float uTime;void main(){vQ=position.xy;vec3 at=instanceMatrix[3].xyz;float n=at.x*3.7+at.z*1.9;at+=sin(uTime*vec3(.21,.17,.19)+n)*.5;
vec4 p=modelViewMatrix*vec4(at,1.);float s=length(modelViewMatrix[0].xyz);p.xy+=position.xy*s*length(instanceMatrix[0].xyz);vA=.5+.5*sin(uTime*.7+n*5.);vA*=smoothstep(3.,9.,-p.z/s);gl_Position=projectionMatrix*p;}`,
  fragmentShader: 'varying vec2 vQ;varying float vA;uniform float uLit;void main(){float d=max(0.,1.-length(vQ));gl_FragColor=vec4(vec3(1.,.74,.42)*d*d*vA*.5*uLit,1.);}',
})

export const finishes: NonNullable<Shown['finishes']> = {
  planks, wood, sheet, gingham, coat, hair, wool, plain, cloth, knit, skin, face, rubber, shiny, straw, lit: ({ uLit }) => lit(uLit),
  tower: ({ uLit }) => tower(uLit), duckpond: ({ uTime, uLit, uSky }) => duckpond(uTime, uLit, uSky), bulb: ({ uTime, uLit }) => bulb(uTime, uLit),
  trodden, [LOOSE.sward]: ({ uTime }): Material => loose(sward(uTime)),
  [LOOSE.leaf]: ({ uTime }): Material => loose(leafy(uTime)), [LOOSE.film]: ({ uLit }) => film(uLit), [LOOSE.dust]: ({ uTime, uLit }) => dust(uTime, uLit),
}
