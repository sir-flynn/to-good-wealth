import { BackSide, DoubleSide, MeshStandardMaterial } from 'three'
import { finish } from '../../kit/finishes/patch'
import { ARCH, DOORS, JET, NEAREST, NEXT, TERMINAL } from './measures'
import { LIGHTS, SPOTS } from './hull'

// Concrete after a shower. What stands round it is mirrored in it at every level, worked out from a few round and flat shapes that stand for
// the jets, the hangars and the terminal: the further from where it stands a thing is seen in the ground, the softer it gets, until it is gone.

const f = (value: number) => value.toFixed(4)
const vec = (...values: number[]) => `vec${values.length}(${values.map(f).join()})`
const RAD = Math.PI / 180
const way = (bearing: number) => vec(Math.cos((bearing - 35) * RAD), Math.sin((bearing - 35) * RAD))

/**
 * GLSL. `rod` says how much of a ray a rounded rod hides, and how its light side faces; `vane` the same of a wing, which lies flat with straight edges from
 * root to tip. `aircraft` is one with its wheels on the ground: its body follows the true one, with lit windows, wings, engines, tail and tyres. `under` is
 * the dark below her, which the sky does not reach: without it she would float where no shadows are drawn.
 */
const MIRROR = `
float soft(float d,float r,float b){return smoothstep(r+b,r-b,d);}
vec3 rod(vec3 o,vec3 r,vec3 a,vec3 b,float w){vec3 e=b-a,p=o-a;float B=dot(r,e),D=dot(r,p),s=clamp((dot(e,p)-B*D)/max(.001,dot(e,e)-B*B),0.,1.),t=max(0.,B*s-D);vec3 n=p+r*t-e*s;float d=length(n);
return vec3(soft(d,w,.03+.022*t),n.y/w,n.x/w);}
float vane(vec3 o,vec3 r,float y,float rise,float span,vec2 front,vec2 back){float t=(y-o.y)/max(.001,r.y-rise*abs(r.x));vec3 p=o+r*t;t=(y+rise*abs(p.x)-o.y)/max(.001,r.y);p=o+r*t;float b=.05+.02*t,u=clamp(abs(p.x)/span,0.,1.);
return step(0.,t)*soft(abs(p.x),span,b)*soft(p.z,mix(front.x,front.y,u),b)*soft(-p.z,-mix(back.x,back.y,u),b);}
float arches(float x){float q=mod(x+${f(ARCH.between / 2)},${f(ARCH.wide + ARCH.between)})-${f(ARCH.between / 2)};float t=q/${f(ARCH.wide)}*2.-1.;return ${f(ARCH.spring + 0.6)}+${f(ARCH.crown - ARCH.spring)}*max(0.,1.-t*t);}
vec4 over(vec4 under,vec3 colour,float a){return vec4(mix(under.rgb,colour,a),1.-(1.-under.a)*(1.-a));}
vec4 aircraft(vec4 seen,vec3 o,vec3 r,vec3 sun,vec3 warm,vec3 cool,vec2 at,vec2 turn,float size,vec3 fin,bool own){vec2 d=(o.xz-at)/size;if(dot(d,d)>2600.)return seen;
vec2 X=vec2(turn.x,-turn.y),Z=vec2(turn.y,turn.x);o=vec3(dot(d,X),o.y/size,dot(d,Z));r=vec3(dot(r.xz,X),r.y,dot(r.xz,Z));sun=vec3(dot(sun.xz,X),sun.y,dot(sun.xz,Z));
vec3 white=vec3(.78),low=cool*.8+warm*.09;float side=o.x<0.?-1.:1.;
seen=over(seen,low*white+warm*.1,vane(o,r,7.5,0.,5.5,vec2(-10.2,-13.7),vec2(-13.8,-15.2)));
{float t=-o.x/(abs(r.x)<.001?.001:r.x);vec3 p=o+r*t;float b=.03+.014*t,u=clamp((p.y-3.5)/4.,0.,1.);seen=over(seen,fin*(cool*1.1+warm*(.12+.8*max(0.,sign(-r.x)*sun.x))),step(0.,t)*soft(p.y,7.6,b)*soft(-p.y,-3.3,b)*soft(p.z,mix(-5.4,-10.3,u),b)*soft(-p.z,mix(12.3,13.8,u),b));}
for(int i=0;i<2;i++){float s=i==0?-side*2.5:side*2.5;vec3 k=rod(o,r,vec3(s,3.35,-9.9),vec3(s,3.35,-4.6),.94);seen=over(seen,white*(low+warm*clamp(k.z*sun.x*.9+.05,0.,1.)),k.x);}
{float t=0.,yc=2.6,R=1.35,z=0.,aft=0.;for(int i=0;i<3;i++){t=max(0.,-(o.x*r.x+(o.y-yc)*r.y)/max(.0004,r.x*r.x+r.y*r.y));z=o.z+r.z*t;aft=clamp(15.2-z,0.,28.4);float n=max(0.,1.-aft/4.4),w=max(0.,(aft-19.)/9.4);
float belly=1.25+.85*n*n+2.05*pow(w,1.7),crown=3.95-1.81*pow(n,1.7)-.45*w*w;yc=(belly+crown)*.5;R=(crown-belly)*.5;}
vec3 p=o+r*t;vec2 n=vec2(p.x,p.y-yc);float h=length(n),b=.018+.011*t,a=soft(h,R,b)*soft(z,15.2,b)*soft(-z,13.2,b);vec2 m=normalize(n-normalize(r.xy)*sqrt(max(.01,R*R-h*h)));
vec3 c=white*(low*(.75+.35*m.y)+warm*(.9*max(0.,m.x*sun.x+m.y*sun.y)+.3*pow(clamp(h/R,0.,1.),8.)));
float tx=(side*1.33-o.x)/(abs(r.x)<.001?.001:r.x);vec3 q=o+r*tx;float back=15.2-q.z,g=.014+.007*tx,row=clamp(floor((back-6.2)/1.5),0.,7.);
vec2 e=vec2(back-6.95-row*1.5,(q.y-2.96)*1.35)/.37;c=mix(c,fin*(cool+.1*warm),.8*soft(abs(q.y-2.17),.045,g)*soft(abs(back-14.),12.5,.2));
c=mix(c,vec3(.02),soft(abs(back-2.9),.95,g+.1)*soft(abs(q.y-3.06),.28,g+.05));
c=mix(c,vec3(1.15,.78,.42)*(.15+uLit),step(0.,tx)*soft(length(e),1.,g*3.));
if(own&&side>0.)c=mix(c,vec3(1.1,.72,.38)*(.15+uLit),soft(abs(back-4.75),.46,g)*soft(abs(q.y-2.8),.82,g));seen=over(seen,c,a);}
seen=over(seen,white*low*.9,vane(o,r,1.75,.066,14.6,vec2(5.3,-5.3),vec2(-2.8,-6.9)));
for(int i=0;i<3;i++){float w=i==0?.36:.52,x=i==0?0.:i==1?-2.1:2.1,z=i==0?11.8:-1.2;seen=over(seen,vec3(.012),rod(o,r,vec3(x-w*.5,w,z),vec3(x+w*.5,w,z),w).x);}
return seen;}
vec4 mirrored(vec3 o,vec3 r,vec3 sun,vec3 warm,vec3 cool){vec4 seen=vec4(0.);
if(r.z<-.001){float t=(${f(DOORS)}-o.z)/r.z;if(t>0.){vec3 p=o+r*t;float x=${f(NEAREST)}-p.x,h=arches(x),b=.15+.055*t;float a=soft(p.y,h,b)*soft(-x,0.,b)*soft(x,307.,b);
float girder=soft(abs(p.y-h+2.),1.5,b),open=soft(abs(x-28.5),25.,b)*soft(p.y,min(16.,h-4.),b);vec3 c=(cool+warm*max(0.,sun.z))*mix(vec3(.34,.35,.37),vec3(.06,.06,.07),girder*.8);seen=over(seen,mix(c,vec3(.95,.66,.38)*(.1+.62*uLit),open),a);}}
for(int i=0;i<3;i++){vec2 n=i==0?${way(TERMINAL.west)}:i==1?${way(TERMINAL.east)}:${way((TERMINAL.west + TERMINAL.east) / 2)},m=${vec(...TERMINAL.middle)}+n*(i==2?5.6:2.);float q=dot(r.xz,n);if(q<-.001){float t=dot(m-o.xz,n)/q;if(t>0.){vec3 p=o+r*t;vec2 e=p.xz-m;float s=dot(e,vec2(n.y,-n.x))*(i==0?-1.:1.),b=.1+.05*t;
float a=soft(p.y,i==2?14.-s*s*.03:13.,b)*(i==2?soft(abs(s),11.,1.5):soft(-s,0.,.3)*soft(s,55.,b));float lounge=soft(p.y,3.9,b);vec3 c=(cool+warm*max(0.,dot(sun.xz,n)))*.55;c*=1.-.6*max(soft(abs(p.y-6.6),.7,b),soft(abs(p.y-10.2),.7,b));seen=over(seen,mix(c,vec3(.9,.72,.5)*(.06+.24*uLit),lounge),a);}}}
seen=aircraft(seen,o,r,sun,warm,cool,${vec(...JET.at)},${vec(Math.cos(JET.turn), Math.sin(JET.turn))},1.,vec3(.105,.045,.15),true);
seen=aircraft(seen,o,r,sun,warm,cool,${vec(...NEXT.at)},${vec(Math.cos(NEXT.turn), Math.sin(NEXT.turn))},${f(NEXT.size)},vec3(.03,.07,.1),false);
return seen;}
float under(vec2 p){vec2 d=p-${vec(...JET.at)};const vec2 X=${vec(Math.cos(JET.turn), -Math.sin(JET.turn))},Z=${vec(Math.sin(JET.turn), Math.cos(JET.turn))};vec2 q=vec2(abs(dot(d,X)),dot(d,Z));
float body=exp(-q.x*q.x*.32)*smoothstep(15.5,10.,q.y)*smoothstep(-13.,-6.,q.y);
vec2 main=q-vec2(2.1,-1.2),nose=q-vec2(0.,11.8);float wheels=exp(-2.2*min(dot(main,main),dot(nose,nose)));
return 1.-max(body*.5,wheels*.75);}`

/** Slabs of several pourings, joints of tar, patches, mended cracks, what tyres leave, and puddles of every size. Gives how much of a puddle stands there. */
const SLABS = `{vec2 q=vG.xz/6.,c=fract(q),a=fwidth(q),id=floor(q);vec2 p=vG.xz;float near=clamp(1.-length(fwidth(p))*5.,0.,1.);
vec2 l=vec2(h21(vec2(floor(q.x+.5),3.)),h21(vec2(floor(q.y+.5),8.)));vec2 w=mix(vec2(.006),.013+.007*vec2(vn(p.yy*1.7),vn(p.xx*1.7)),step(.66,l));vec2 j=smoothstep(w+a,w*.6,min(c,1.-c))*clamp(1.2-a*5.,0.,1.);float joint=max(j.x,j.y);
float tone=h21(id);tone+=(step(.9,tone)-step(tone,.1))*.8;float stain=vn(p*.21)*.55+vn(p*.9+3.)*.3+vn(p*3.1)*.15;
diffuseColor.rgb*=(.84+.2*tone)*(.72+.44*stain);
vec2 cell=floor(p/17.),o=p-cell*17.-vec2(3.)-8.*vec2(h21(cell+2.),h21(cell+5.)),s=vec2(1.1)+vec2(3.4,2.1)*vec2(h21(cell+7.),h21(cell+11.));vec2 e=abs(o)-s;float inn=max(e.x,e.y),patchy=step(.38,h21(cell+1.));
float fw=length(fwidth(p))*.7,lay=smoothstep(fw,-fw,inn)*patchy,rim=smoothstep(.07+fw,.02,abs(inn))*patchy*clamp(1.2-fw*3.,0.,1.);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13+.4*step(.5,h21(cell+13.)))*(.8+.35*vn(p*2.3)),lay*.8);joint=max(joint*(1.-lay),rim);
float rubber=max(smoothstep(.34,.1,abs(abs(length(p-vec2(-30.,70.))-41.)-1.1)),smoothstep(.34,.1,abs(abs(length(p-vec2(-8.,96.))-66.)-1.1)));diffuseColor.rgb*=1.-.28*rubber*vn(p*.3);
diffuseColor.rgb*=1.+(vn(p*23.)-.5)*.16*near;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.027,.027),joint*.66);gJoint=joint;}`
const TAR = '{vec2 p=vG.xz;diffuseColor.rgb*=.82+.2*vn(p*.13)+.16*vn(p*1.7);gJoint=-1.2;}'

/** The sky round the sun lies on the wet as one long streak towards whoever looks, and the light of the lounge and of the open bay falls out over it. `line` is for paint on the ground, whose edge stays soft from afar: its metres run from -1 to 1 across it. */
const ground = (name: string, pattern: string, line = false) => ({ uLit }: { uLit: { value: number } }) => finish(`airfield ${name}`, new MeshStandardMaterial({
  vertexColors: true, roughness: 0.8, envMapIntensity: 1, ...(line && { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), side: DoubleSide, shadowSide: BackSide,
}), {
  uniforms: { uLit },
  vertex: SPOTS.vertex,
  fragment: {
    '#include <common>': `${SPOTS.read}uniform float uLit;float gWet,gJoint,gUnder,gPool;${MIRROR}`,
    '#include <color_fragment>': `#include <color_fragment>\n${pattern}
{vec2 p=vG.xz;float n=vn(p*.055+4.)*.55+vn(p*.17)*.3+vn(p*.6+9.)*.15,fw=length(fwidth(p));gWet=smoothstep(.34,.6,n+gJoint*.08);
float e=vn(p*.9+2.)*.1+vn(p*2.7)*.025,pools=max(vn(p*.085+31.)*.9+.04,max(vn(p*.21+7.)*.83,vn(p*.55+3.)*.76))+e+.05*clamp(n-.45,-.5,.5);pools=max(pools,.86+e*.6-.16*length((p-vec2(5.,41.))/vec2(5.5,3.4)));gPool=smoothstep(.735,.765+fw*.12,pools)*step(-.5,gJoint);
gWet=max(gWet,max(smoothstep(.6,.735,pools)*.8,gPool));gUnder=under(p);gWet*=.45+.55*smoothstep(.45,1.,gUnder);diffuseColor.rgb*=mix(1.,.56,gWet)*mix(1.,.62,gPool)*gUnder;}
${line ? 'float fw=fwidth(vM.x);diffuseColor.a=clamp((1.-abs(vM.x))/fw+.5,0.,1.)*min(1.,2./fw)*(.72+.28*vn(vG.xz*4.));' : ''}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(.7,.16,gWet);',
    '#include <lights_fragment_end>': `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS>0
{${LIGHTS}vec2 m0=${vec(...TERMINAL.middle)};
vec2 sway=vec2(vn(vG.xz*2.2)-.5,vn(vG.zx*2.7+5.)-.5)*mix(mix(.07,.015,gWet),.003,gPool);vec3 ray=normalize(vec3(eye.x+sway.x,max(.002,-eye.y),eye.z+sway.y));
vec4 seen=mirrored(vec3(vG.x,0.,vG.z),ray,sun,gold,cool);float shine=(.03+.97*pow(1.-max(0.,-eye.y),5.))*mix(.14,1.,gWet);
vec2 s=normalize(sun.xz+1e-5);float aside=dot(ray.xz,vec2(-s.y,s.x)),up=ray.y-sun.y;aside*=aside;up*=up;
float streak=step(0.,dot(ray.xz,s))*smoothstep(.6,.25,sun.y)*(1.1*exp(-aside*mix(60.,160.,gWet)-up*mix(16.,40.,gPool))+.22*exp(-aside*7.-up*9.));
float bay=max(0.,vG.z-(${f(DOORS)})),front=max(0.,dot(vG.xz-m0,${way((TERMINAL.west + TERMINAL.east) / 2)})),
spill=smoothstep(-80.,-66.,vG.x)*smoothstep(-14.,-26.,vG.x)*exp(-bay*.11)*.34+exp(-front*.2)*smoothstep(66.,44.,length(vG.xz-m0))*step(-19.,vG.x)*.3;
reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.66,.36)*spill*uLit;
reflectedLight.directSpecular*=.12;reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular+gold*streak*shine*mix(.5,1.,open),seen.rgb*shine,seen.a);}
#endif`,
  },
})

export const wet = { apron: ground('apron', SLABS), tarmac: ground('tarmac', TAR), marking: ground('marking', 'gJoint=0.;', true) }
