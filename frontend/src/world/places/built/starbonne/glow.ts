import { AdditiveBlending, DoubleSide, type Material, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import type { Shown } from '../kind'

// The finishes that only this house has. `built` draws everything solid: each corner brings the light of the house's own lamps with it,
// which bake.ts has worked out, how much of the sky reaches it, and by a number what it is made of.

type Shared = Parameters<NonNullable<Shown['finishes']>[string]>[0]
const glowing = { transparent: true, depthWrite: false, blending: AdditiveBlending }

/** GLSL: what each number of STUFF in bake.ts looks like. `c` is the colour, `r` how rough it is, `l` how much it shines by itself. */
const STUFFS = `
  float wide=max(fwidth(vM.x),fwidth(vM.y)),near=clamp(1.3-wide*9.,0.,1.);int s=int(vStuff+.5);r=.8;l=0.;
  if(s==0)c*=.95+.07*vn(vM*.8);
  else if(s==1){float a=fwidth(vM.x)/.08,f=fract(vM.x/.08),gap=smoothstep(.62-a*.5,.62+a*.5,f)*(1.-smoothstep(1.-a*.5,1.+a*.1,f));float t=h21(vec2(floor(vM.x/.08),3.));
    float seen=clamp(1.5-a*1.1,0.,1.);c*=(.8+.34*mix(.5,t,seen)+.14*vn(vec2(vM.x*30.,vM.y*.9))*near)*mix(.8,1.-.62*gap,seen)*mix(1.,.86+.24*vn(vec2(floor(vM.x/.96)*7.,2.)),.8);r=.7;}
  else if(s==2){vec2 q=vM/vec2(1.2,.6);vec2 e=fract(q);vec2 a=fwidth(q);float j=max(smoothstep(.006+a.x,0.,min(e.x,1.-e.x)),smoothstep(.012+a.y,0.,min(e.y,1.-e.y)))*clamp(1.-max(a.x,a.y)*2.2,0.,1.);
    c*=(.91+.1*h21(floor(q)))*(.95+.09*vn(vM*2.3))*(1.-.34*j);r=.55;}
  else if(s==3){float q=vM.y/.14,a=fwidth(q),f=fract(q),t=h21(vec2(floor(q),floor(vM.x/3.1+h21(vec2(floor(q),2.))*3.)));c*=(.78+.34*mix(.5,t,clamp(1.5-a,0.,1.))+.14*vn(vec2(vM.x*1.3+t*20.,vM.y*50.))*near)*(1.-.5*smoothstep(.1+a,0.,f)*clamp(1.2-a,0.,1.));r=.6;}
  else if(s==4){float q=vM.x/1.15,a=fwidth(q),f=fract(q),t=h21(vec2(floor(q),7.));c*=(.72+.4*t+.3*vn(vec2(vM.x*16.+t*40.,vM.y*.7+t*9.))*near)*(1.-.6*smoothstep(.014+a,0.,min(f,1.-f)));r=.45;}
  else if(s==5){vec2 q=vM/vec2(.5,.21),i=floor(q),f=fract(q);float one=9.,two=9.,t=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);float n=h21(i+g);vec2 o=g+vec2(.5+(n-.5)*.72+.25*mod(i.y+g.y,2.),.5+(fract(n*57.3)-.5)*.5)-f;
      float d=max(abs(o.x)*.92,abs(o.y))+.22*length(o);if(d<one){two=one;one=d;t=n;}else if(d<two)two=d;}
    float a=fwidth(vM.y)/.21,n=vn(vM*vec2(6.,9.)),joint=(1.-smoothstep(.02,.12+a*.5,two-one+(n-.5)*.05))*clamp(1.3-a*1.3,0.,1.);
    c*=mix(vec3(.9,.95,1.03),vec3(1.1,1.,.86),fract(t*13.7))*(.74+.42*mix(.5,t,clamp(1.5-a,0.,1.))+.2*(n-.5)*near+.14*vn(vM*.5))*(1.-.4*joint)*(1.+.12*smoothstep(.5,.1,one)*near);r=.95;}
  else if(s==6){vec2 q=vM/vec2(.9,.3);q.x+=.5*mod(floor(q.y),2.);vec2 e=fract(q);float a=fwidth(vM.y)/.3;c*=(.75+.5*h21(floor(q)))*(1.-.3*smoothstep(.04+a,0.,min(e.y,1.-e.y))*clamp(1.2-a*2.,0.,1.));r=.4;}
  else if(s==7){c*=.93+.1*vn(vM*6.)+.06*(h21(floor(vM*160.))-.5)*near;r=.95;}
  else if(s==8){r=.36;}
  else if(s==9||s==16){float n=vn(vM*.7)*.5+vn(vM*3.1)*.3+vn(vM*13.)*.2,g=vn(vM*mat2(.8,.6,-.6,.8)*34.);c*=(.7+.5*n)*mix(1.,.62+.72*g,near);if(s==16)c=mix(c,c*vec3(1.5,1.,.72),smoothstep(.35,.95,vn(vM*2.1+4.)*.6+vn(vM*6.)*.4));r=1.;}
  else if(s==10){c*=(.84+.2*vn(vM*.9))*mix(1.,.72+.5*h21(floor(vM*38.)),near*.8);r=.95;}
  else if(s==11){c*=(.7+.45*vn(vM*1.3))*mix(1.,.55+.8*vn(vM*19.),near);r=1.;}
  else if(s==12){l=1.;}
  else if(s==13||s==14){vec2 cell=s==13?vec2(2.6,3.2):vec2(7.,4.);vec2 q=vM/cell,e=abs(fract(q)-.5),a=fwidth(q);vec2 h=s==13?vec2(.45,.34):vec2(.34,.26);
    float w=clamp(.5+(h.x-e.x)/a.x,0.,1.)*clamp(.5+(h.y-e.y)/a.y,0.,1.);w=mix(w,4.*h.x*h.y,clamp(max(a.x,a.y)*1.6-.5,0.,1.));float t=h21(floor(q)+floor(vM.y*.01)+3.),far=clamp(max(a.x,a.y)*2.2-.4,0.,1.);
    c=mix(c,vec3(.03,.035,.04)+uSky*.07,w*.94);r=mix(.85,.3,w);l=w*(s==13?step(.42,t)*(.3+.5*fract(t*7.)):mix(step(.66,t),.3+.25*smoothstep(.3,.9,vn(vM*vec2(.05,.03))),far)*.34);}
  else if(s==15){vec2 q=vM/vec2(.2,.11);q.x+=.5*mod(floor(q.y),2.);vec2 e=fract(q);float a=max(fwidth(q.x),fwidth(q.y));c*=mix(1.,(.7+.5*h21(floor(q)))*(1.-.5*smoothstep(.16,.04,min(e.x*1.6,min((1.-e.x)*1.6,min(e.y,1.-e.y))))),clamp(1.5-a*1.6,0.,1.))*(.88+.2*vn(vM*.6));r=.75;}
  else if(s==17){vec2 e=abs(fract(vM/vec2(.9,.3))-.5);c*=.86+.18*step(.44,max(e.x,e.y))+.08*vn(vM*30.)*near;r=1.;}
  else if(s==18){float t=h21(vec2(floor(vP.x*.5),floor(vP.y/3.4)));c=vec3(.025,.03,.035)+uSky*.1*vM.y;r=.12;l=(.16+.5*t)*(.35+.65*smoothstep(0.,.9,vM.y))*(.8+.4*vn(vP.xy*vec2(5.,.8)));}`

const built = ({ uLit, uTime, uSky }: Shared): Material => finish('starbonne built', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.8, envMapIntensity: 0.9 }), {
  uniforms: { uLit, uTime, uSky },
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;attribute vec4 glow;attribute float stuff;varying vec2 vM;varying vec3 vP;varying vec4 vGlow;varying float vStuff;varying float vDown;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vP=position;vGlow=glow;vStuff=stuff;vDown=-normal.y;',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vP;varying vec4 vGlow;varying float vStuff;varying float vDown;uniform float uLit,uTime;uniform vec3 uSky;${NOISE}float gRough,gShine;`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec3 c=diffuseColor.rgb;float r,l;${STUFFS}diffuseColor.rgb=c;gRough=r;gShine=l;}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=gRough;',
    '#include <metalnessmap_fragment>': '#include <metalnessmap_fragment>\nmetalnessFactor=abs(vStuff-8.)<.4?.55:0.;',
    // the light of the pool moves under the floors and the roof
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{vec3 g=vGlow.rgb;if(vDown>.5&&vP.y>1.){float t=uTime*.5;vec2 p=vP.xz*1.1;float w=abs(vn(p+t)-vn(p*1.3+4.-t*.8));g*=1.+smoothstep(.0,.9,g.b-g.r*.55+.12)*(smoothstep(.12,0.,w)*1.5-.35);}
      totalEmissiveRadiance+=diffuseColor.rgb*g*uLit;if(abs(vStuff-12.)<.4)totalEmissiveRadiance+=diffuseColor.rgb*(.1+uLit*2.5);else totalEmissiveRadiance+=vec3(1.,.55,.24)*gShine*uLit*1.5;}`,
    '#include <aomap_fragment>': '#include <aomap_fragment>\nfloat gOpen=mix(pow(vGlow.a,.45),vGlow.a,uLit);reflectedLight.indirectDiffuse*=gOpen;reflectedLight.indirectSpecular*=vGlow.a*mix(vGlow.a,1.,.3);reflectedLight.directDiffuse*=mix(.3,1.,vGlow.a);',
  },
})

/** Clear glass: nothing but what it mirrors, the more the flatter one looks along it. */
const clear = (): Material => finish('starbonne clear', new MeshStandardMaterial({ color: '#0a1211', roughness: 0.04, metalness: 0, transparent: true, depthWrite: false, side: DoubleSide, envMapIntensity: 1 }), {
  fragment: {
    '#include <opaque_fragment>': `#include <opaque_fragment>\n{float flatly=1.-abs(dot(normalize(vViewPosition),normal));float a=.05+.72*pow(flatly,4.);gl_FragColor=vec4(totalSpecular*1.3/a+vec3(.004,.007,.006),a);}`,
  },
})

/** GLSL: the front of the house as the pool sees it, for a way `d` from a spot `p` of the water, or nothing in `a` where there is only sky. */
const FRONT = `
  float band(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
  vec4 front(vec3 p,vec3 d,float s){vec4 o=vec4(0.);if(d.z>-.02)return o;
    vec3 h=p+d*((-2.-p.z)/d.z);
    float up=band(h.y,-9.,10.6,s);
    vec3 room=h.y<3.06?vec3(.9,.5,.22)*(.3+.3*smoothstep(0.,2.6,h.y))*(.75+.5*vn(h.xy*vec2(.9,1.6))):h.y<6.46?vec3(.5,.24,.11)*.6:vec3(.95,.58,.28)*.7;room*=uLit;room+=vec3(.05,.05,.045)*(1.-uLit);
    float bar=step(.94,fract((h.x+12.3)/3.03));room*=1.-.8*bar;
    vec3 wall=vec3(.3,.29,.27)*(.35+.65*(1.-uLit))+vec3(.3,.18,.09)*uLit;
    float slab=max(band(h.y,3.06,3.5,s),band(h.y,6.46,6.9,s));vec3 c=mix(room,wall,slab);
    float in_=band(h.x,-12.,12.,s+.5)*up;o=vec4(c,in_);
    vec3 e=p+d*((-1.1-p.z)/d.z);float roof=band(e.x,-15.,15.8,s)*band(e.y,10.6,11.1,s);o=mix(o,vec4(wall*1.1,1.),roof);
    h=p+d*((.7-p.z)/d.z);float outer=band(h.x,-6.8,4.2,s)*band(h.y,3.3,12.1,s),inner=band(h.x,-6.3,3.7,s)*band(h.y,3.8,11.6,s);
    vec3 wood=vec3(.13,.07,.04);float line=outer*(1.-band(h.x,-6.62,4.02,s)*band(h.y,3.48,11.92,s));
    o=mix(o,vec4(wood*(.4+uLit*.6),1.),outer*(1.-inner));o=mix(o,vec4(mix(vec3(.5,.42,.33),vec3(1.9,1.35,.8),uLit),1.),line);
    float fire=inner*band(h.x,-5.8,3.2,.2)*(1.-smoothstep(3.9,4.6,h.y))*uLit;o.rgb+=vec3(1.9,.62,.12)*fire*(.7+.6*vn(vec2(h.x*2.,uTime*2.)));
    return o;}`

/** The water of the pool: clear teal over dark mosaic, lit from under its edge, and the house upside down in it. */
const swim = ({ uLit, uTime }: Shared): Material => finish('starbonne swim', new MeshStandardMaterial({ color: '#3f8f9c', roughness: 0.05, metalness: 0, envMapIntensity: 1 }), {
  uniforms: { uLit, uTime },
  vertex: {
    '#include <common>': '#include <common>\nvarying vec3 vG,vEye,vX,vZ;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vX=normalMatrix*vec3(1.,0.,0.);vZ=normalMatrix*vec3(0.,0.,1.);',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vEye,vX,vZ;uniform float uLit,uTime;${NOISE}${FRONT}vec2 gSlope;`,
    '#include <normal_fragment_maps>': `{float t=uTime*.5,far=length(vViewPosition)*10.,fine=clamp(1.6-far*.02,.25,1.);vec2 a=vG.xz*.9,b=vG.zx*2.7,q=vG.xz-vec2(3.2,6.);
      gSlope=(vec2(vn(a+t)-.5,vn(a.yx-t)-.5)*.035+vec2(vn(b+t*1.9)-.5,vn(b.yx-t*1.7)-.5)*.045*fine);
      float wake=step(-.4,q.x)*exp(-max(0.,q.x)*.35)*exp(-pow((abs(q.y)-.25-q.x*.34)*3.2,2.))*step(-1.,vG.y);gSlope+=vec2(.15,.28*sign(q.y))*wake*sin(q.x*9.-uTime*3.);
      normal=normalize(normal-vX*gSlope.x-vZ*gSlope.y);}`,
    '#include <opaque_fragment>': `{vec3 n=normalize(vec3(-gSlope.x,1.,-gSlope.y)),e=normalize(vG-vEye);float c=clamp(-dot(e,n),0.,1.);vec3 d=reflect(e,n);d.y=max(d.y,.004);
      float f=.02+.98*pow(1.-c,5.),s=.03+.012*length(vG-vEye)*.3;
      // what lies under the water: small tiles, bent by the ripples, and the lamps along the side of the house
      vec2 m=vG.xz+gSlope*9.+e.xz/max(.25,-e.y)*.5;float far=clamp(1.4-length(fwidth(m))*5.,0.,1.);float tile=mix(.9,.84+.14*h21(floor(m*7.)),far);
      float w=abs(vn(m*1.4+uTime*.3)-vn(m*1.7+5.-uTime*.25));float play=smoothstep(.1,0.,w);
      float lamp=exp(-abs(vG.z-1.5)*.34)*(.55+.45*cos((vG.x+.6)*6.283/4.3))+exp(-abs(vG.z-10.8)*.8)*.35;
      vec3 day=reflectedLight.directDiffuse*1.15+reflectedLight.indirectDiffuse*.9;vec3 body=day*tile*(1.+.35*play)+vec3(.016,.2,.25)*uLit*(.26+1.15*lamp)*(tile+.22*play);
      vec3 sky=vec3(.3);
      #ifdef USE_ENVMAP
        sky=getIBLRadiance(normalize(vViewPosition),normal,.06);
      #endif
      vec4 house=vG.y>-1.?front(vG,d,s):vec4(.02,.16,.18,.85)*vec4(vec3(.3+uLit),1.);vec3 back=mix(sky,sky*vec3(.4,.4,.38),vG.y>-1.?(1.-smoothstep(.04,.36,d.y/max(.05,length(d.xz))))*step(d.z,0.):0.);
      vec3 seen=mix(back,house.rgb,house.a);outgoingLight=mix(body,seen,f)+reflectedLight.directSpecular*.6;
      outgoingLight+=vec3(.05,.32,.35)*uLit*smoothstep(10.62,10.8,vG.z)*step(-1.,vG.y)*.35;
      if(vG.y<-1.){float t=uTime*.8,z=vG.z-10.8,foam=smoothstep(1.15,0.,z+(vn(vec2(vG.x*1.7,t*.6))-.5)*1.1)*smoothstep(.28,.7,vn(vec2(vG.x*3.1,z*4.-t*2.))*.55+vn(vec2(vG.x*9.,z*9.-t*3.))*.45+.35-z*.3);outgoingLight=mix(outgoingLight,day*.9+vec3(.17,.42,.44)*uLit,foam*.85);}}\n#include <opaque_fragment>`,
  },
})

/** The far edge of the pool, where its water runs down a wall of dark stone. `metres` are along it and up it. */
const spill = ({ uLit, uTime }: Shared): Material => finish('starbonne spill', new MeshStandardMaterial({ color: '#2c3436', roughness: 0.16, metalness: 0, envMapIntensity: 1.1 }), {
  uniforms: { uLit, uTime },
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit,uTime;${NOISE}float gRun,gFoam;`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 q=vM/vec2(.9,.3);q.x+=.5*mod(floor(q.y),2.);vec2 e=fract(q);float a=fwidth(vM.y)/.3;float t=uTime*2.2;
      float w=vn(vec2(vM.x*1.3,vM.y*.5+t*.3))*.5;gRun=vn(vec2(vM.x*13.+w,vM.y*.9+t))*.5+vn(vec2(vM.x*41.,vM.y*1.7+t*1.6))*.28+vn(vec2(vM.x*3.1,vM.y*.5+t*.8))*.22;
      diffuseColor.rgb*=(.7+.55*h21(floor(q)))*(1.-.4*smoothstep(.05+a,0.,min(e.y,1.-e.y))*clamp(1.2-a*2.,0.,1.));
      float lip=smoothstep(-.16,0.,vM.y);gFoam=smoothstep(.44,-.05,vM.y+2.9+(vn(vec2(vM.x*2.7,t*.5))-.5)*.5+(vn(vec2(vM.x*9.,t*.9))-.5)*.3)*(.3+.7*vn(vM*vec2(8.,6.)+vec2(0.,t*.8)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.68,.7),clamp(smoothstep(.34,.86,gRun)*.3+lip*.4+gFoam,0.,1.));}`,
    '#include <normal_fragment_maps>': 'normal=normalize(normal+vec3((gRun-.5)*.4,(gRun-.5)*.2,0.));',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\n{float low=exp(-(vM.y+2.9)*1.15)*(.6+.4*cos(vM.x*6.283/3.25)),top=exp(vM.y*2.6);totalEmissiveRadiance+=vec3(.016,.13,.165)*uLit*(.13+low*1.3+top*.8)*(.74+.5*smoothstep(.25,.85,gRun))+vec3(.1,.27,.29)*uLit*min(1.,gFoam);}',
  },
})

/** Gas flames along a trough. `across` is metres along it, how high up the flame, and which sheet of it. */
const flame = ({ uLit, uTime }: Shared): Material => new ShaderMaterial({
  ...glowing, side: DoubleSide, uniforms: { uTime, uLit },
  vertexShader: 'attribute vec3 across;varying vec3 vQ;varying vec3 vP;varying float vNear;void main(){vQ=across;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vNear=.72+.28*smoothstep(.5,2.,-p.z);gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec3 vQ;varying vec3 vP;varying float vNear;uniform float uTime,uLit;${NOISE}void main(){float t=uTime*1.9+vQ.z*7.,x=vQ.x+vQ.z*3.7;float sway=(vn(vec2(x*1.6,vQ.y*2.-t))-.5)*.34*vQ.y;x+=sway;
    float tall=.34+.5*vn(vec2(x*2.3,t*.55))+.3*(vn(vec2(x*6.7,t*1.3))-.35);float tongue=.72+.28*cos((x*3.1+vn(vec2(x,t*.3)))*6.283);float edge=tall*tongue;
    float a=smoothstep(edge,edge*.35,vQ.y)*smoothstep(0.,.04,vQ.y);float hot=smoothstep(.75,.1,vQ.y/max(.05,edge));
    vec3 c=mix(vec3(1.,.2,.02),mix(vec3(1.,.44,.08),vec3(1.,.82,.42),hot),hot);c=mix(vec3(.16,.26,.8),c,smoothstep(.0,.09,vQ.y));gl_FragColor=vec4(c*a*(.3+uLit*.36)*(vQ.z>4.5?.4:.8)*vNear*smoothstep(.04,.45,abs(dot(normalize(cross(dFdx(vP),dFdy(vP))),normalize(vP)))),a);}`,
})

/** Light in the air about what shines. `across` runs from -1 to 1 either way, and its last says how strong it is. */
const haze = ({ uLit }: Shared): Material => new ShaderMaterial({
  ...glowing, side: DoubleSide, uniforms: { uLit },
  vertexShader: 'attribute vec3 across;attribute vec3 tint;varying vec3 vQ,vT;void main(){vQ=across;vT=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 vQ,vT;uniform float uLit;void main(){float a=pow(max(0.,1.-length(vQ.xy)),2.2)*vQ.z*uLit;gl_FragColor=vec4(vT*a,a);}',
})

/** Lamps too far off to have a size: each a dot of the same few pixels wherever one stands, paler with the haze, and never quite still. `across` is its corner, how large it is, and a number of its own. Those of cars move on to where the `next` one was. */
const dots = (moves: boolean) => ({ uLit, uTime }: Shared): Material => new ShaderMaterial({
  ...glowing, uniforms: { uLit, uTime },
  vertexShader: `attribute vec4 across;attribute vec3 tint,next;varying vec2 vQ;varying vec3 vT;uniform float uTime,uLit;void main(){float on=fract(uTime*.7);vec4 p=modelViewMatrix*vec4(${moves ? 'mix(position,next,on)' : 'position'},1.);vQ=across.xy;float far=length(p.xyz)*10.;
    float still=.8+.2*sin(uTime*(1.1+across.w*2.)+across.w*40.);vT=tint*still*(.03+uLit)*exp(-far/12000.)*(far<60.?0.:1.);gl_Position=projectionMatrix*p;gl_Position.xy+=across.xy*across.z*2.6e-3*(1.+500./(far+500.))*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*gl_Position.w;}`,
  fragmentShader: 'varying vec2 vQ;varying vec3 vT;void main(){float a=pow(max(0.,1.-length(vQ)),1.3);gl_FragColor=vec4(vT*a*2.6,a);}',
})

/** A whole city from above: roofs and trees too small to be told apart, and after sunset its glow and the brighter lines of its avenues. `metres` are on the ground, and `share` says how much of it there is. It is solid, its edge a scatter of dots, so that it is always drawn before its lamps. */
const carpet = ({ uLit, uSky }: Shared): Material => new ShaderMaterial({
  polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, uniforms: { uLit, uSky },
  vertexShader: 'attribute vec2 metres,share;varying vec2 vM,vS;varying float vFar;void main(){vM=metres;vS=share;vec4 p=modelViewMatrix*vec4(position,1.);vFar=length(p.xyz)*10.;gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec2 vM,vS;varying float vFar;uniform float uLit;uniform vec3 uSky;${NOISE}
  float net(vec2 q,float w,float thin,float own){vec2 e=.5-abs(fract(q)-.5),a=fwidth(q),l=clamp(1.-e/(a*1.1+w),0.,1.)/(1.+a*thin);vec2 h=vec2(h21(vec2(floor(q.x+.5),own)),h21(vec2(own,floor(q.y+.5))));h=.25+1.1*h*h;return max(l.x*h.x,l.y*h.y);}
  void main(){if(vS.x<.02+.96*h21(floor(gl_FragCoord.xy)))discard;float n=vn(vM*1.1e-3)*.6+vn(vM*3.4e-3)*.4,side=vM.y*.835-vM.x*.55-2600.,t=side>0.?-.33:.21;vec2 q=vec2(vM.x*cos(t)+vM.y*sin(t),vM.y*cos(t)-vM.x*sin(t));
    float road=net(q/vec2(640.,810.)-.5,.012,7.,t),lane=net(q/vec2(160.,202.5)-.5,.02,6.,t+1.),b=vS.y*(.75+.5*n);road=max(road,clamp(1.2-abs(side)/(fwidth(side)+14.),0.,1.)*.9);
    vec2 h=q/vec2(80.,67.);float fine=clamp(1.-max(fwidth(h.x),fwidth(h.y))*1.6,0.,1.);float block=mix(.5,h21(floor(h)),fine),green=clamp(1.-vS.y*6.,0.,1.);
    vec3 day=mix(mix(vec3(.16,.15,.14),vec3(.42,.38,.34),block),vec3(.07,.1,.055),max(green,smoothstep(.45,.75,n)*.7))*(1.+road*.3+lane*.2);day=mix(day,vec3(.5,.58,.66),1.-exp(-vFar/13000.));
    vec3 dusk=mix(vec3(.018,.014,.026),uSky*.3+vec3(.1,.035,.0),(1.-exp(-vFar/10000.))*.8)*(.75+.35*block);
    dusk+=mix(vec3(1.,.4,.12),vec3(1.,.6,.3),min(1.,b*.6))*(.015+.15*b*b+road*.5*(.12+b)+lane*.16*b+.12*b*fine*step(.72,h21(floor(h)+9.)))*(.4+.6*exp(-vFar/9000.));
    gl_FragColor=vec4(mix(day,dusk,uLit),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})

/** The sea at the edge of sight: a line that holds the last of the light. */
const ocean = ({ uSky, uLit }: Shared): Material => new ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60, uniforms: { uSky, uLit },
  vertexShader: 'attribute float share;varying float vS;void main(){vS=share;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying float vS;uniform vec3 uSky;uniform float uLit;void main(){gl_FragColor=vec4(mix(vec3(.72,.82,.9),uSky*1.1+vec3(.5,.24,.08),uLit),vS*.9);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
})

/** The hills beyond what is painted. `lie` says how much brush grows there, how much rock lies bare, and how much there is of the sheet, whose edges are a scatter of dots. */
const hill = (): Material => finish('starbonne hill', new MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec3 lie;varying vec3 vL,vX,vZ;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvL=lie;vM=position.xz;vX=normalMatrix*vec3(1.,0.,0.);vZ=normalMatrix*vec3(0.,0.,1.);' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vL,vX,vZ;varying vec2 vM;${NOISE}vec2 gTuft;float tuft(vec2 p){return vn(p*.62+2.)*.6+vn(p*1.5)*.4;}`,
    '#include <color_fragment>': `{if(vL.z<.02+.96*h21(floor(gl_FragCoord.xy)))discard;float a=length(fwidth(vM)),near=clamp(1.3-a*2.4,0.,1.),mid=clamp(1.3-a*.8,0.,1.),wide=clamp(1.3-a*.1,0.,1.);
      float n=vn(vM*.21)*.45+vn(vM*.47+9.)*.35+vn(vM*1.1+4.)*.2;float t=mix(.5,tuft(vM),mid);float w=mix(.45,.12,mid),thick=smoothstep(.5-w,.5+w,vL.x+(mix(.5,n,mid)-.5)*1.5+(vn(vM*.05)-.5)*.5*wide+(vn(vM*.013+7.)-.5)*.9*(1.-mid));thick=max(thick,smoothstep(.55,.67,vn(vM*.15+31.)*.7+vn(vM*.37)*.3)*(.6+.4*vL.x)*wide);
      vec3 dry=mix(vec3(.25,.195,.09),vec3(.4,.31,.145),vn(vM*.035+5.)*.6+mix(.5,vn(vM*.13),wide)*.4)*(.72+.34*mix(.5,vn(vM*vec2(1.9,.6)),near)+.3*mix(.5,tuft(vM*1.7),mid));dry=mix(dry,vec3(.25,.16,.1),smoothstep(.62,.8,vn(vM*.055+20.))*.7);
      vec3 green=mix(vec3(.035,.045,.016),vec3(.15,.165,.07),t)*(.85+.3*vn(vM*.08));
      vec3 stone=vec3(.3,.235,.17)*(.6+.7*vn(vM*vec2(.5,1.3)));diffuseColor.rgb=mix(mix(dry,stone,vL.y*smoothstep(.3,.6,n)),green,thick);gTuft=(vec2(tuft(vM+vec2(.5,0.)),tuft(vM+vec2(0.,.5)))-tuft(vM))*mid*(.35+thick);}`,
    '#include <normal_fragment_maps>': 'normal=normalize(normal-vX*gTuft.x*.14-vZ*gTuft.y*.14);',
  },
})

/** A trodden path: pale in its middle, and lost in the grass at its sides. */
const trail = (): Material => finish('starbonne trail', new MeshStandardMaterial({ color: '#b79e78', roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec2 across;varying vec2 vQ,vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvQ=across;vM=position.xz;' },
  fragment: { '#include <common>': `#include <common>\nvarying vec2 vQ,vM;${NOISE}`, '#include <color_fragment>': 'diffuseColor.a=smoothstep(1.,.45,abs(vQ.x)+(vn(vM*.9)-.5)*.5)*vQ.y*.85;' },
})

/** Thick leaves that end in a point, grey-green, seen from both sides. */
const blade = (): Material => new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: DoubleSide })

export const finishes = { built, clear, swim, spill, flame, haze, sparks: dots(false), cars: dots(true), carpet, ocean, blade, hill, trail }
