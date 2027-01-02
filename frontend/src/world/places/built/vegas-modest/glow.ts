import { AdditiveBlending, DoubleSide, type Material, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import type { Shown } from '../kind'

// The finishes that only this house has. `built` draws everything solid: each corner brings the light of the house's own lamps with it,
// which bake.ts has worked out, how much of the sky reaches it, and by a number what it is made of.

type Shared = Parameters<NonNullable<Shown['finishes']>[string]>[0]
const glowing = { transparent: true, depthWrite: false, blending: AdditiveBlending }
const TONED = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'

/** GLSL: what each number of STUFF in bake.ts looks like. `c` is the colour, `r` how rough it is. */
const STUFFS = `
  float wide=max(fwidth(vM.x),fwidth(vM.y)),near=clamp(1.3-wide*9.,0.,1.);int s=int(vStuff+.5);r=.85;
  if(s==0){float q=vM.y/.15,a=fwidth(q),f=fract(q),t=h21(vec2(floor(q),floor(vM.x/3.6+h21(vec2(floor(q),2.))*3.))),seen=clamp(1.4-a,0.,1.);vec2 h=(fract(vM/1.2+.5)-.5)*1.2;float w=fwidth(vM.x)+fwidth(vM.y);
    c*=(.9+.13*mix(.5,t,seen)+.1*vn(vM*vec2(.35,.9))+.1*(vn(vec2(vM.x*2.+t*9.,vM.y*46.))-.5)*near)*(1.-.2*smoothstep(.04+a*.6,0.,min(f,1.-f))*clamp(1.2-a*1.6,0.,1.))*(1.-.6*smoothstep(.02+w*.5,.016,length(h))*clamp(1.3-w*14.,0.,1.));r=.8;}
  else if(s==1){float q=vM.y/.14,a=fwidth(q),f=fract(q),t=h21(vec2(floor(q),floor(vM.x/3.1+h21(vec2(floor(q),2.))*3.)));c*=(.78+.36*mix(.5,t,clamp(1.5-a,0.,1.))+.14*vn(vec2(vM.x*1.3+t*20.,vM.y*50.))*near)*(1.-.5*smoothstep(.07+a,0.,f)*clamp(1.2-a,0.,1.));r=.6;}
  else if(s==2){float y=vM.y/.1;y+=.45*vn(vec2(y*.9,3.));float i=floor(y),a=fwidth(y),wd=.28+.55*h21(vec2(i,5.)),x=vM.x/wd+h21(vec2(i,9.))*7.;vec2 f=vec2(fract(x),fract(y));float t=h21(vec2(floor(x),i)),seen=clamp(1.5-a*1.2,0.,1.),n=vn(vec2(vM.x*9.,vM.y*30.));
    c*=mix(vec3(.84,.8,.8),vec3(1.16,1.06,.94),fract(t*13.7))*(.72+.5*mix(.5,t,seen)+.22*(n-.5)*near+.1*vn(vM*.6));c*=1.-.62*seen*smoothstep(.2+.12*t+a*.5,.02,f.y);c*=1.+.22*seen*smoothstep(.7,.95,f.y);c*=1.-.4*seen*smoothstep(.02+fwidth(x),0.,min(f.x,1.-f.x));r=.95;}
  else if(s==3){vec2 q=vM/vec2(1.2,3.15),e=fract(q);float a=fwidth(q.x),t=h21(vec2(floor(q.x),4.));c*=(.86+.28*t+.2*vn(vec2(vM.x*.8,vM.y*.25+t*9.)))*(1.-.7*smoothstep(.008+a,0.,min(e.x,1.-e.x)));r=.42+.14*vn(vM*2.);}
  else if(s==4)r=.4;
  else if(s==5)c*=.88+.14*vn(vM*.9)+.08*vn(vM*vec2(5.,2.3))*near;
  else if(s==6){vec2 q=vM/vec2(1.2,.8),e=fract(q),a=fwidth(q);float j=max(smoothstep(.007+a.x,0.,min(e.x,1.-e.x)),smoothstep(.01+a.y,0.,min(e.y,1.-e.y)))*clamp(1.-max(a.x,a.y)*2.2,0.,1.);c*=(.9+.13*h21(floor(q)))*(.94+.1*vn(vM*2.3)+.05*(h21(floor(vM*70.))-.5)*near)*(1.-.4*j);r=.9;}
  else if(s==7){float q=vM.x/1.15,a=fwidth(q),f=fract(q),t=h21(vec2(floor(q),7.));c*=(.72+.4*t+.3*vn(vec2(vM.x*16.+t*40.,vM.y*.7+t*9.))*near)*(1.-.6*smoothstep(.014+a,0.,min(f,1.-f)));r=.45;}
  else if(s==8){c*=.93+.1*vn(vM*6.)+.06*(h21(floor(vM*160.))-.5)*near;r=.95;}
  else if(s==9||s==12){vec2 q=vM*(s==9?34.:19.),i=floor(q);float t=h21(i);vec2 o=fract(q)-.5-.3*(vec2(t,h21(i+7.))-.5);float d=clamp(1.3-fwidth(q.x)*1.2,0.,1.);c*=(.8+.24*vn(vM*.9))*mix(.9,(.55+.9*t)*smoothstep(.62,.2,length(o)),d);r=.95;}`

const built = ({ uLit }: Shared): Material => finish('modest built', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.8, envMapIntensity: 0.9 }), {
  uniforms: { uLit },
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;attribute vec4 glow;attribute float stuff;varying vec2 vM;varying vec4 vGlow;varying float vStuff;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vGlow=glow;vStuff=stuff;',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec4 vGlow;varying float vStuff;uniform float uLit;${NOISE}float gRough;`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec3 c=diffuseColor.rgb;float r;${STUFFS}diffuseColor.rgb=c;gRough=r;}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=gRough;',
    '#include <metalnessmap_fragment>': '#include <metalnessmap_fragment>\nmetalnessFactor=abs(vStuff-3.5)<.9?.55:0.;',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(abs(vStuff-10.)<.4?vec3(.1+uLit*2.5):vGlow.rgb*(.3+.7*uLit));',
    '#include <aomap_fragment>': '#include <aomap_fragment>\nfloat gOpen=mix(pow(vGlow.a,.45),vGlow.a,uLit);reflectedLight.indirectDiffuse*=gOpen;reflectedLight.indirectSpecular*=vGlow.a*mix(vGlow.a,1.,.3);reflectedLight.directDiffuse*=mix(.3,1.,vGlow.a);reflectedLight.directSpecular*=vGlow.a;',
  },
})

/** Clear glass: nothing but what it mirrors, the more the flatter one looks along it. */
const clear = (): Material => finish('modest clear', new MeshStandardMaterial({ color: '#0a1211', roughness: 0.04, metalness: 0, transparent: true, depthWrite: false, side: DoubleSide, envMapIntensity: 1 }), {
  fragment: {
    '#include <opaque_fragment>': '#include <opaque_fragment>\n{float flatly=1.-abs(dot(normalize(vViewPosition),normal));float a=.04+.7*pow(flatly,4.);gl_FragColor=vec4(totalSpecular*1.1/a+vec3(.004,.006,.006),a);}',
  },
})

/** GLSL: the front of the house as its water sees it, for a way `d` from a spot `p`, with edges as soft as `s`. Nothing in `a` where there is only sky. */
const FRONT = `
  float band(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*(1.-smoothstep(b-s,b+s,x));}
  float edge(float u){return u<-1.6?3.6-(u+14.7)*.29:(u+1.6)*.153-.2;}
  vec4 front(vec3 p,vec3 d,float s){bool out_=p.z>edge(p.x);if(out_&&d.z>-.01)return vec4(0.);vec3 h=p,m,b=p+d*((4.2-p.y)/max(d.y,.002)),e=d/min(d.z,-.004);if(out_)for(int i=0;i<3;i++)h=p+e*min(0.,edge(h.x)-p.z);
    vec3 warm=vec3(.62,.3,.115)*(.3+.7*uLit),wall=vec3(.3,.27,.24)*(1.-uLit)+vec3(.085,.06,.06)*uLit,sky=mix(vec3(.3,.36,.44),vec3(.75,.38,.3),uLit),stone=vec3(.42,.18,.075)*(.7+.5*h21(floor((p+e*(-1.7-p.z)).xy/vec2(.5,.11)))*clamp(1.5-s*6.,0.,1.));
    vec3 g=p+e*(-2.5-p.z);float pane=abs(fract((g.x+8.2)/2.671+.5)-.5)*2.671;m=p+e*(-10.-p.z);float lime=(band(m.x,-7.6,-2.8,s)+band(m.x,4.4,9.4,s))*(1.-smoothstep(3.45-s,3.45+s,m.y));vec3 room=mix(mix(sky*vec3(.62,.42,.3),warm*(.75+.5*smoothstep(1.,3.4,m.y)),lime),vec3(.42,.2,.09)*(.2+uLit*.45),smoothstep(4.15-s,4.15+s,m.y));room=mix(room,vec3(.05,.03,.02),.75*(band(m.x,-7.3,-4.9,s)+band(m.x,4.6,8.5,s)*step(m.y,1.7)));room=mix(vec3(.04),room,band(g.x,-8.2,10.5,s));room*=1.-.8*smoothstep(.06+s*.5,.03,pane)*clamp(1.-s,0.,1.);
    vec3 boards=vec3(.42,.2,.09)*(.24+uLit*(.32+.9*exp(-max(0.,b.z+2.5)*.4)))*(.86+.2*vn(vec2(b.x*.5,b.z*2.))-.1*smoothstep(.3,0.,fract(b.z/.14))*clamp(1.-s*5.,0.,1.));
    float low=d.z<-.004?1.-smoothstep(4.2-s,4.2+s,g.y):0.;vec3 under=mix(boards,room,low);
    m=p+e*(-1.7-p.z);float lamp=.16+uLit*(.35+1.5*exp(-max(0.,m.y-.9)*1.1));under=mix(under,stone*lamp,band(m.x,1.5,2.8,s)*low);
    m=p+e*(.2-p.z);under=mix(under,stone*lamp,band(m.x,10.5,12.,s)*step(m.y,4.3)*step(.2,p.z)*step(d.z,-.004));
    for(int i=0;i<2;i++){float x=i<1?10.5:-8.2;if((x-p.x)*d.x>0.){vec3 q=p+d*((x-p.x)/d.x);float side=band(q.z,-2.5,i<1?.2:-.7,s)*(1.-smoothstep(4.2-s,4.2+s,q.y));under=mix(under,stone*(.24+uLit*(.25+1.2*exp(-max(0.,q.y-.9)*1.1))),side);low=max(low,side);}}
    if(!out_)return vec4(under,max(low,band(b.x,-14.7,14.7,s)*(1.-smoothstep(-s*3.,s*3.,b.z-edge(b.x)))));
    vec3 upper=mix(wall,mix(sky*.6,warm,.4+.6*vn(h.xy*vec2(.33,.8)))*(1.-.6*step(.96,fract(h.x/2.2))),band(h.y,4.75,8.1,s));
    vec4 o=vec4(mix(under,upper,smoothstep(4.2-s,4.2+s,h.y)),smoothstep(-.01,-.05,d.z)*band(h.x,-14.7,14.7,s+.05)*(1.-smoothstep(8.7-s,8.7+s,h.y)));
    m=p+e*(-3.4-p.z);float box=band(m.x,-6.5,5.3,s)*band(m.y,8.,12.1,s);vec3 top=mix(vec3(.03,.025,.025),warm*.9,band(m.x,-2.9,4.8,s)*band(m.y,9.15,11.8,s));o=mix(vec4(top,box),o,o.a);
    m=p+e*(1.5-p.z);float f=m.y-4.6+(m.x-3.8)*.766;o=mix(o,vec4(.06,.035,.025,1.),.6*band(m.x,3.8,8.5,s)*band(f,-.16,.1,s)*step(1.5,p.z));
    return o;}`

/** The pool: still, all but black, and the house upside down in it. */
const still = ({ uLit, uTime }: Shared): Material => finish('modest still', new MeshStandardMaterial({ color: '#15262b', roughness: 0.05, metalness: 0, envMapIntensity: 1 }), {
  uniforms: { uLit, uTime },
  vertex: {
    '#include <common>': '#include <common>\nvarying vec3 vG,vEye,vX,vZ;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vX=normalMatrix*vec3(1.,0.,0.);vZ=normalMatrix*vec3(0.,0.,1.);',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vEye,vX,vZ;uniform float uLit,uTime;${NOISE}${FRONT}vec2 gSlope;`,
    '#include <normal_fragment_maps>': `{float t=uTime*.35,fine=clamp(1.5-length(vViewPosition)*.35,.1,1.);vec2 a=vG.xz*.8,b=vG.zx*2.9;
      gSlope=vec2(vn(a+t)-.5,vn(a.yx-t)-.5)*.008+vec2(vn(b+t*1.9)-.5,vn(b.yx-t*1.7)-.5)*.009*fine;normal=normalize(normal-vX*gSlope.x-vZ*gSlope.y);}`,
    '#include <opaque_fragment>': `{vec3 n=normalize(vec3(-gSlope.x,1.,-gSlope.y)),e=normalize(vG-vEye);vec3 d=reflect(e,n);d.y=max(d.y,.004);float f=.03+.97*pow(1.-clamp(-dot(e,n),0.,1.),4.2),s=.05+.007*length(vG-vEye);
      float lamp=exp(-abs(vG.z-6.8)*1.6)+exp(-abs(vG.x+7.9)*2.)+exp(-abs(vG.x-11.7)*2.);vec3 body=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*.8+vec3(.2,.11,.05)*uLit*lamp*.35;
      vec3 sky=vec3(.3);
      #ifdef USE_ENVMAP
        sky=getIBLRadiance(normalize(vViewPosition),normal,.05);
      #endif
      vec4 home=front(vG,d,s);outgoingLight=mix(body,mix(sky,home.rgb,home.a),f)+reflectedLight.directSpecular*.4;}\n#include <opaque_fragment>`,
  },
})

/** Water that runs down the front of the pool as thin as a skin, over dark stone. `metres` are along it and up it. */
const spill = ({ uLit, uTime }: Shared): Material => finish('modest spill', new MeshStandardMaterial({ color: '#1d2424', roughness: 0.12, metalness: 0, envMapIntensity: 1.2 }), {
  uniforms: { uLit, uTime },
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit,uTime;${NOISE}float gRun;`,
    '#include <color_fragment>': '#include <color_fragment>\n{float t=uTime*1.6,w=vn(vec2(vM.x*1.3,vM.y*.5+t*.3))*.5;gRun=vn(vec2(vM.x*9.+w,vM.y*1.1+t))*.6+vn(vec2(vM.x*31.,vM.y*2.+t*1.6))*.4;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.3,.28),smoothstep(.55,.85,gRun)*.2+smoothstep(.94,1.,vM.y)*.3);}',
    '#include <normal_fragment_maps>': 'normal=normalize(normal+vec3((gRun-.5)*.35,(gRun-.5)*.2,0.));',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.45,.16)*uLit*(.008+.2*exp(-max(0.,vM.y)*3.4))*(.5+.8*gRun);',
  },
})

/** GLSL: the long shadow of the house in the evening, for levels that draw none: how much of the sun its floors, roof, suite and piers hold back from a spot. */
const CAST = `float meets(float a,float b,float low,float high){return smoothstep(-.12,.12,min(b,high)-max(a,low));}
  float held(vec3 p){if(p.z<1.)return 0.;float u=p.x-(p.z+5.)*.14,a=p.y+max(0.,p.z-1.5)*.16,b=p.y+(p.z+12.6)*.16,in_=smoothstep(-15.,-14.4,u)*(1.-smoothstep(14.4,15.,u)),box=smoothstep(-6.8,-6.2,u)*(1.-smoothstep(5.,5.6,u));
    float s=in_*max(meets(a,b,-9.,.8),max(meets(a,b,4.2,4.75),meets(a,b,8.1,8.7)));s=max(s,box*max(meets(a,b,8.7,9.1),max(meets(a,b,11.8,12.3),meets(a,b,8.7,12.3)*(1.-smoothstep(-3.2,-2.6,u)))));
    float pier=smoothstep(-10.5,-10.1,u)*(1.-smoothstep(-8.4,-8.,u));s=max(s,max(pier*meets(a,b,0.,8.),meets(a,b,0.,4.2)*max(smoothstep(1.3,1.7,u)*(1.-smoothstep(2.6,3.,u)),smoothstep(10.3,10.7,u)*(1.-smoothstep(11.8,12.2,u)))));
    float shed=smoothstep(-28.,-27.4,u)*(1.-smoothstep(-18.6,-18.,u));return max(s,shed*meets(p.y+max(0.,p.z+6.)*.16,p.y+(p.z+12.)*.16,2.4,3.));}`

/** Ground of decomposed granite: raked near the house, with runnels and stones beyond, and thinning out at its rim, where the land goes on. */
const grit = ({ uLit }: Shared): Material => finish('modest grit', new MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.7 }), {
  uniforms: { uLit },
  vertex: { '#include <common>': '#include <common>\nattribute float rim;varying float vRim;varying vec3 vG,vUp;', '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vUp=normal;vRim=rim;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vUp;varying float vRim;uniform mat3 normalMatrix;uniform float uLit;${NOISE}${CAST}vec2 gSlope;
      vec4 stoneAt(vec2 p){vec2 i=floor(p),f=fract(p);vec4 top=vec4(1.,0.,0.,0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;float n=h21(c+.7),t=n*43.;vec2 o=f-g-vec2(h21(c+3.7),h21(c+9.1)),q=o;
        o=vec2(o.x*cos(t)+o.y*sin(t),o.y*cos(t)-o.x*sin(t))*vec2(1.,1.25+.6*fract(n*7.));float d=length(o)*(1.+.16*sin(atan(o.y,o.x)*3.+n*50.))/(.1+.44*n*n);if(d<top.x)top=vec4(d,n,q);}return top;}
      float heaped(vec2 p){vec2 w=p+vec2(vn(p*.5),vn(p*.5+9.))*2.;float run=abs(vn(vec2(w.x*.3,w.y*.07+w.x*.05))-.5);return .11*vn(p*.8)+.03*vn(p*3.1)-.05*smoothstep(.07,0.,run);}`,
    '#include <color_fragment>': `#include <color_fragment>
      {vec2 p=vG.xz;float a=max(length(dFdx(p)),length(dFdy(p)));if(vRim<.96&&vRim+(vn(p*1.3)-.5)*.5+(vn(p*5.)-.5)*.3<.42)discard;
      float raked=smoothstep(1.,1.6,vRim),near=clamp(1.3-a*3.,0.,1.),close=clamp(1.2-a*30.,0.,1.);
      vec3 c=diffuseColor.rgb*(.76+.24*vn(p*.16)+.28*vn(p*.7+5.))*(.9+.2*vn(p*3.1));
      float grit=vn(p*61.)*.6+vn(p.yx*117.+3.)*.4;c*=mix(1.,.6+.8*grit,close);c*=mix(1.,.84+.32*vn(p*19.),clamp(1.25-a*9.,0.,1.));
      float e=max(.05,a*.7),h=heaped(p);gSlope=vec2(heaped(p+vec2(e,0.))-h,heaped(p+vec2(0.,e))-h)/e*near*(1.-raked*.8);
      float fine=clamp(1.2-a*16.,0.,1.)*raked,comb=(p.y+.5*sin(p.x*.28))*26.;gSlope.y+=cos(comb)*.09*fine;c*=1.+.045*sin(comb)*fine;
      for(int k=0;k<2;k++){float s=k<1?4.2:12.;float clear=clamp(1.4-a*s*3.2,0.,1.)*(1.-raked);if(clear>0.){vec4 t=stoneAt(p*s+float(k)*7.);float here=smoothstep(.42,.58,vn(p*(k<1?.5:1.1)+float(k)*40.))*step(k<1?.55:.3,t.y)*clear;
        float in_=smoothstep(1.,.8,t.x)*here;c=mix(c,diffuseColor.rgb*mix(vec3(.46,.4,.42),vec3(1.16,1.08,1.),fract(t.y*37.))*(.8+.3*vn(p*23.)),in_*.9);c*=1.-.35*smoothstep(1.5,.95,t.x)*here*(1.-in_);gSlope-=normalize(t.zw+1e-4)*t.x*t.x*in_*.9;}}
      diffuseColor.rgb=c;}`,
    '#include <normal_fragment_maps>': 'normal=normalize(normalMatrix*normalize(normalize(vUp)+vec3(-gSlope.x,0.,-gSlope.y)));',
    '#include <lights_fragment_end>': '#include <lights_fragment_end>\n#ifndef USE_SHADOWMAP\nreflectedLight.directDiffuse*=1.-.9*uLit*held(vG);\n#endif',
  },
})

/** Whatever grows or lies here, lit from either side by the way its points say. Thin blades let a low sun through. */
const grown = (): Material => finish('modest grown', new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: DoubleSide, envMapIntensity: 0.9 }), {
  fragment: {
    '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
    '#include <lights_fragment_end>': `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      {float through=pow(max(0.,dot(directionalLights[0].direction,-normalize(vViewPosition))),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.2,1.,.5)*directionalLights[0].color*through*.05;}
      #endif`,
  },
})

/** Worn stone of the desert: laid in thin beds that weather apart, cracked across them, dark with varnish on top. */
const rock = (): Material => finish('modest rock', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.8 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec3 vG,vUp;', '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vUp=normal;\n#ifdef USE_INSTANCING\nvG=(instanceMatrix*vec4(position,1.)).xyz;vUp=mat3(instanceMatrix)*normal;\n#endif' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vUp;${NOISE}float gHigh;`,
    '#include <color_fragment>': `#include <color_fragment>\n{float a=length(fwidth(vG)),near=clamp(1.3-a*7.,0.,1.),close=clamp(1.2-a*30.,0.,1.);vec2 p=vG.xz+vG.y*vec2(.8,-.6),q=vec2(vG.x-vG.z,vG.y*1.7);float big=vn(p*.9)*.5+vn(q*1.1+9.)*.5,pits=vn(p*7.)*.5+vn(q*8.+4.)*.5,fine=vn(q*33.+p*21.);
      float y=vG.y*4.2+vG.x*.5+big*2.2,bed=abs(fract(y)-.5)*2.,some=smoothstep(.35,.6,vn(p*1.3+20.)),lie=smoothstep(.9-a*3.,1.,bed)*some,up=abs(fract(vn(p*.7+3.)*5.)-.5)*2.;float stand=smoothstep(.94-a*3.,1.,up)*step(.4,vn(q*.8));
      vec3 c=diffuseColor.rgb*(.62+.5*big+.22*h21(vec2(floor(y),3.))*near)*mix(1.,.62+.76*pits,near)*mix(1.,.8+.4*fine,close);c*=mix(vec3(1.),vec3(.74,.66,.66),smoothstep(.4,.95,normalize(vUp).y)*smoothstep(.35,.65,vn(p*1.9)));
      diffuseColor.rgb=c*(1.-.5*max(lie,stand*.8)*near);gHigh=(big*.3+pits*.07)*near;}`,
    '#include <normal_fragment_maps>': '{vec3 x=dFdx(vViewPosition),y=dFdy(vViewPosition),n=normal,a=cross(y,n),b=cross(n,x);float d=dot(x,a);normal=normalize(abs(d)*n+sign(d)*(dFdx(gHigh*.1)*a+dFdy(gHigh*.1)*b)*-1.);}',
  },
})

/** Light in the air about what shines. `across` runs from -1 to 1 either way, and its last says how strong it is. */
const haze = ({ uLit }: Shared): Material => new ShaderMaterial({
  ...glowing, side: DoubleSide, uniforms: { uLit },
  vertexShader: 'attribute vec3 across;attribute vec3 tint;varying vec3 vQ,vT;void main(){vQ=across;vT=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 vQ,vT;uniform float uLit;void main(){float r=length(vQ.xy),a=vQ.z>1.?smoothstep(.1,.085,r)*3.+pow(max(0.,1.-r),5.)*.6:pow(max(0.,1.-r),2.2)*vQ.z;gl_FragColor=vec4(vT*a*uLit,a);}',
})

/** Lamps too far off to have a size: each a dot of the same few pixels wherever one stands, paler with the haze, and never quite still. `across` is its corner, how large it is, and a number of its own. */
const sparks = ({ uLit, uTime }: Shared): Material => new ShaderMaterial({
  ...glowing, uniforms: { uLit, uTime },
  vertexShader: `attribute vec4 across;attribute vec3 tint;varying vec2 vQ;varying vec3 vT;uniform float uTime,uLit;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vQ=across.xy;float far=length(p.xyz)*10.;
    float still=.78+.22*sin(uTime*(1.1+across.w*2.)+across.w*40.);vT=tint*still*uLit*exp(-far/19000.)*(far<60.?0.:1.);gl_Position=projectionMatrix*p;gl_Position.xy+=across.xy*across.z*2.4e-3*(1.+500./(far+500.))*vec2(projectionMatrix[0][0],projectionMatrix[1][1])*gl_Position.w;}`,
  fragmentShader: 'varying vec2 vQ;varying vec3 vT;void main(){float a=pow(max(0.,1.-length(vQ)),1.3);gl_FragColor=vec4(vT*a*2.4,a);}',
})

/** The plain with its city: roofs too small to be told apart, and after sunset the glow of its net of streets. `metres` run with the streets, and `share` says how much of it there is. */
const carpet = ({ uLit, uSky }: Shared): Material => new ShaderMaterial({
  polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, uniforms: { uLit, uSky },
  vertexShader: 'attribute vec2 metres;attribute float share;varying vec2 vM;varying float vS,vFar;void main(){vM=metres;vS=share;vec4 p=modelViewMatrix*vec4(position,1.);vFar=length(p.xyz)*10.;gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec2 vM;varying float vS,vFar;uniform float uLit;uniform vec3 uSky;${NOISE}
    float net(vec2 q,float w){vec2 e=abs(fract(q)-.5),a=fwidth(q);return max(clamp(1.-(.5-e.x)/(a.x*1.1+w),0.,1.)/(1.+a.x*6.),clamp(1.-(.5-e.y)/(a.y*1.1+w),0.,1.)/(1.+a.y*6.));}
    void main(){if(vS<.02+.96*h21(floor(gl_FragCoord.xy)))discard;float n=vn(vM*9e-4)*.6+vn(vM*3.1e-3)*.4,road=net(vM/800.,.012),lane=net(vM/200.,.03);vec2 b=vM/vec2(70.,60.);float fine=clamp(1.-max(fwidth(b.x),fwidth(b.y))*1.6,0.,1.),block=mix(.5,h21(floor(b)),fine),lives=smoothstep(.3,.6,n);
    float green=smoothstep(.5,.8,vn(vM*.004+3.)*.6+vn(vM*.013)*.4);float part=vn(vM*4.7e-4+5.)*.55+vn(vM*1.7e-3+2.)*.45;vec3 day=mix(vec3(.4,.29,.2),mix(mix(vec3(.24,.19,.16),vec3(.58,.5,.43),block),vec3(.13,.16,.09),green*.7),smoothstep(.25,.4,n))*(1.-road*.35)*mix(vec3(.5,.56,.44),vec3(1.2,1.12,1.02),smoothstep(.36,.62,part));day=mix(day,vec3(.5,.52,.6),1.-exp(-vFar/34000.));
    float off=1.-exp(-vFar/9000.);vec3 dusk=mix(vec3(.06,.032,.035),vec3(.3,.13,.1)+uSky*.12,off)*(.85+.3*block);
    dusk+=vec3(1.,.5,.18)*lives*(.03+road*.5*(.4+n)+lane*.14+.09*fine*step(.75,h21(floor(b)+9.)))*(.5+.5*exp(-vFar/12000.));
    gl_FragColor=vec4(mix(day,dusk,uLit),1.);${TONED}}`,
})

/** Ranges at the edge of sight, and the towers before them: flat with haze, `tint` by dusk and `noon` by day, and `across` says which way a slope lies, or how a tower is lit. */
const ranges = ({ uLit }: Shared): Material => new ShaderMaterial({
  side: DoubleSide, uniforms: { uLit },
  vertexShader: 'attribute vec3 tint,noon;attribute vec3 across;varying vec3 vT,vN,vQ;void main(){vT=tint;vN=noon;vQ=across;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 vT,vN,vQ;uniform float uLit;${NOISE}void main(){vec3 c=mix(vN,vT,uLit);if(vQ.z<.5){vec2 q=vQ.xy*vec2(.5,1.)+vec2(vn(vQ.xy*.8),vn(vQ.xy*.9+5.))*1.1;float n=abs(vn(q*vec2(1.3,.45))-.5)+.5*abs(vn(q*vec2(3.1,1.1)+7.)-.5);c*=1.+(n-.2)*mix(.9,.34,uLit);}
    else{vec2 q=vQ.xy/vec2(9.,7.),e=fract(q);float w=step(.25,e.x)*step(.3,e.y);c+=vT*uLit*(.35+1.5*w*step(.45,h21(floor(q)+vQ.z)));}gl_FragColor=vec4(c,1.);${TONED}}`,
})

export const finishes = { built, clear, still, spill, grit, grown, rock, haze, sparks, carpet, ranges }
