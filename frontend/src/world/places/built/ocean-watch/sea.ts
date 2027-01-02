import { type Color, type IUniform, MeshStandardMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import { POD } from './form'
import { TAIL, TURN } from './measures'
import { CHOP, LAGS, SHEET, SWELL } from './swell'

const [C, S] = [Math.cos(TURN * Math.PI / 180), Math.sin(TURN * Math.PI / 180)].map((value) => value.toFixed(4))
const num = (value: number) => value.toFixed(4)

/**
 * The ship as the water shows her: her side, or her bow or stern from ahead or astern, met by a ray from `o` along `d`. Her outline is as soft as
 * `rough` water makes it, and the further off the softer, so that no edge of it is ever straight. Gives her colour times her share, and the share.
 */
const SHIP = `
  float soft(float d,float s){return smoothstep(-s,s,d);}
  vec4 ship(vec3 o,vec3 d,float rough){vec4 c=vec4(0.);float way=o.z<0.?-1.:1.;
    if(d.z*way<0.){float z=4.7,t=0.;vec2 q=vec2(0.);for(int i=0;i<3;i++){t=max((z*way-o.z)/d.z,0.);q=vec2(o.x+d.x*t,o.y+d.y*t);z=4.8*(1.-pow(clamp((q.x-1.5)/20.,0.,1.),2.5));}
      float s=.1+t*rough,top=3.3+2.6*soft(q.x+3.1,.9+s)+1.1*smoothstep(5.,23.,q.x);
      float h=soft(q.x+23.,s)*soft(19.7+.5*q.y-q.x,s)*soft(top-q.y,s),up=max(q.y-7.,0.);
      float w=soft(q.x+4.5-.5*up,s)*soft(13.5-.6*up-q.x,s)*soft(12.8-q.y,s)*(1.-h);
      float frame=.6*soft(.5+s*.4-abs(q.x+21.8-.1*q.y),s)*soft(9.6-q.y,s)+.5*soft(.5+s*.3-abs(q.x+8.5-.1*q.y),s)*soft(12.-q.y,s);frame*=(1.-h)*(1.-w)/(1.+s);
      float row=soft(.55-abs(q.y-6.25),.3+s)+soft(.55-abs(q.y-9.27),.3+s)+soft(.5-abs(q.y-12.1),.3+s),pane=mix(smoothstep(.1,.4,abs(fract(q.x*.6)-.5)),.5,clamp(s*.9,0.,1.));
      vec3 navy=mix(vec3(.1,.035,.03),vec3(.014,.026,.066),soft(q.y-.4,.15+s*.5));navy+=vec3(.5)*soft(.14-abs(q.y-top+.14),.1+s*.4)/(1.+4.*s);
      vec3 lamp=uLit*vec3(1.,.55,.22);float ports=soft(.25-abs(q.y-3.9),.15+s)*soft(q.x-1.,1.)*soft(15.-q.x,1.)*.5/(1.+s);
      c.rgb=(navy*h+vec3(.6)*w+vec3(.5,.2,.05)*frame)*(uSky*1.4+.05)+lamp*(row*pane*w*.8+ports*h);c.a=h+w+frame;c*=exp(-t*.012);}
    float end=o.x<0.?-1.:1.;
    if(d.x*end<0.&&abs(o.x)>20.){float t=(21.5*end-o.x)/d.x;if(t>0.){vec2 q=vec2(o.z+d.z*t,o.y+d.y*t);float s=.15+t*rough;
      float h=end<0.?soft(4.9-abs(q.x),s)*soft(3.3-q.y,s):soft(.4+.62*q.y-abs(q.x),s)*soft(7.-q.y,s),w=soft(4.-abs(q.x),s)*soft(12.-q.y,s)*(1.-h)*.8;
      vec4 e=vec4((vec3(.014,.026,.066)*h+vec3(.6)*w)*(uSky*1.4+.05),h+w)*exp(-t*.016);if(e.a>c.a)c=e;}}
    return c;}`

/**
 * The sea, near and far: swell with the wind's waves on it, deep blue where one looks into it and the sky where one looks along it, with the ship
 * and the whales upside down in it, and the whales' bodies pale green below. It knows where the hull and the whales are, and how white the water is
 * there. Both the sheet about the ship and the flat sea beyond are made of it; only the first has the attribute `near`. All is worked out in the
 * ship's own axes.
 *
 * `lace` is foam as it lies on water, a net of threads with holes in it. `trace` follows a ray and gives the metres to the nearest whale, how close it
 * came, and where along her. The foam is a line that breaks where a whale lies still, and churned water at her brow and where the swell runs over her
 * tail; far apart a few crests break. Her body is pale green where it is near, and gone in the blue two metres on. What the water shows is never lower
 * than the edge of the sky, and the air over it takes it into the sky long before it ends. These words stand here as a shader's own are downloaded.
 */
export const sea = (uTime: IUniform<number>, uLit: IUniform<number>, uSky: IUniform<Color>) => finish('water of the open sea', new MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, metalness: 0, envMapIntensity: 1 }), {
  uniforms: { uTime, uLit, uSky },
  vertex: {
    '#include <common>': `#include <common>\nattribute float near;uniform float uTime;varying vec3 vG;varying float vNear;${SWELL}`,
    '#include <begin_vertex>': `#include <begin_vertex>\nvNear=near;vG=near>.5?position:vec3(position.x*${C}-position.z*${S},position.y,position.x*${S}+position.z*${C});if(near>.5){transformed.y+=swell(position.xz,uTime).x;vG.y=transformed.y;}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;varying float vNear;uniform float uTime,uLit;uniform vec3 uSky;${NOISE}${SWELL}${CHOP}${POD}${SHIP}
      float gFoam,gFar,gRough,gRide;vec3 gSee,gUp,gPod;
      vec3 toShip(vec3 a){return vec3(a.x*${C}-a.z*${S},a.y,a.x*${S}+a.z*${C});}
      vec3 toWorld(vec3 a){return vec3(a.x*${C}+a.z*${S},a.y,a.z*${C}-a.x*${S});}
      float hullOff(vec2 p){float x=clamp((p.x+1.5)/21.4,0.,1.);return max(abs(p.y)-4.9*(1.-x*x*x),max(-22.9-p.x,p.x-19.9));}
      float lace(vec2 p){p+=.5*vec2(vn(p*.9),vn(p*.9+7.));float a=1.-abs(2.*vn(p*1.6+uTime*.05)-1.),b=1.-abs(2.*vn(p*3.9-uTime*.06)-1.),c=vn(p*9.+3.)*.6+vn(p*23.)*.4;return a*a*.5+b*b*.3+c*.22;}
      vec3 trace(vec3 o,vec3 d,float most){float s=.02,by=9.,t=0.;for(int i=0;i<9;i++){vec3 w=pod(o+d*s);by=min(by,w.x);t=w.y;if(w.x<.02||s>most)break;s+=max(w.x*.85,.05);}return vec3(s,by,t);}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 p=vG.xz;float r=length(p);if(vNear<.5&&r<${num(SHEET - 520)})discard;
      vec3 wave=swell(p,uTime);vec4 f=vec4(dFdx(p),dFdy(p));float foot=max(length(f.xy),length(f.zw));gFar=length(vViewPosition)*10.;gRide=wave.x*${num(1 - LAGS)};
      gSee=toShip((vec4(normalize(vViewPosition),0.)*viewMatrix).xyz);
      float fine=1./(1.+foot*foot*9.),n=mix(.5,vn(p*1.7+uTime*.25)*.5+vn(p*4.3-uTime*.3)*.32+vn(p*11.)*.18,fine);
      gFoam=0.;float slick=0.,net=mix(.3,lace(p*1.3),fine);gPod=vec3(1e3,0.,1e3);
      if(r<90.){float h=hullOff(p);gPod=pod(vec3(p.x,gRide,p.y));float w=gPod.z,t=min(gPod.y,1.);
        gFoam=(1.-smoothstep(.0,.6,h+(n-.42)*1.3))*.75+.4*(1.-smoothstep(.2,2.2,h))*smoothstep(.5,.8,net);
        float busy=max(smoothstep(.86,1.,t),.7*(1.-smoothstep(.05,.3,t)));
        float rim=(1.-smoothstep(.0,.16+.34*busy,w+(n-.5)*.42))*mix(smoothstep(.25,.6,vn(p*1.1+5.)),1.,busy)*(.5+.5*busy),wash=(1.-smoothstep(.2,1.+1.5*busy,w+(n-.5)))*smoothstep(.42,.72,net)*(.45+.5*busy);gFoam=max(gFoam,max(max(rim,wash),.8*(1.-smoothstep(-.03,.03,w))));
        slick=max(1.-smoothstep(.6,5.,w+(n-.5)*1.5),.55*(1.-smoothstep(1.,8.,h))*step(0.,p.y));
        vec2 o=p-vec2(${num(TAIL[0])},${num(TAIL[1])});float a=length(o);slick=max(slick,1.-smoothstep(3.4,5.6,a+(n-.5)));
        gFoam=max(gFoam,(1.-smoothstep(.2,1.5,a+(n-.5)*1.4))*.85);gFoam=max(gFoam,.6*(1.-smoothstep(.2,1.5,abs(a-3.9+(vn(p*.7)-.5)*2.)))*smoothstep(.5,.78,net));}
      float gust=vn(p*.016+vec2(-uTime*.05,3.))*.6+vn(p*.043+vec2(-uTime*.09,8.))*.4;
      gFoam=max(gFoam,smoothstep(.62,.8,gust)*smoothstep(.2,.55,wave.x)*smoothstep(.6,.85,net)*smoothstep(.55,.75,vn(p*vec2(.22,.5)+uTime*.1))*.6*(1.-slick)*smoothstep(30.,70.,r)*(1.-smoothstep(250.,700.,r)));
      vec3 c=chop(p,uTime,f,slick*.68,mix(.55,1.3,gust));gRough=c.z+.0006;gUp=normalize(vec3(-c.x-wave.y,1.,-c.y-wave.z));
      float down=max(gSee.y,0.);vec3 deep=mix(vec3(.0045,.032,.064),vec3(.012,.085,.145),smoothstep(-.3,1.1,wave.x+dot(c.xy,vec2(.8,.5))*2.+(n-.5)*.3));deep*=.84+.28*vn(p*.006+2.);
      if(gPod.x<4.5&&gPod.x>0.){vec3 o=vec3(p.x,gRide,p.y),d=refract(-gSee,normalize(vec3(gUp.x*1.4,1.,gUp.z*1.4)),.75);vec3 b=trace(o,d,3.4);float hit=1.-smoothstep(.02,.16,b.y);
        vec3 skin=mix(vec3(.07,.2,.185),vec3(.19,.31,.28),smoothstep(1.,1.7,b.z)*.55)*(.55+.9*mix(n,vn(o.xz*3.+d.xz*b.x*3.),.5));deep=mix(deep,vec3(.014,.11,.135),.5*exp(-max(b.y,0.)*1.5));deep=mix(deep,skin,hit*exp(-b.x*.45));}
      diffuseColor.rgb=mix(deep,vec3(.72,.76,.78),clamp(gFoam,0.,1.)*mix(.8,1.,fine));}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(clamp(pow(2.*gRough,.25)*.62,.12,.42),.9,clamp(gFoam*1.3,0.,1.));',
    '#include <normal_fragment_maps>': `{vec3 a=gUp;a.xz+=gSee.xz*sqrt(gRough)*1.1;a=normalize(a);
      vec3 b=reflect(-gSee,a);b.y=max(b.y,.03);a=normalize(normalize(b)+gSee);normal=normalize((viewMatrix*vec4(toWorld(a),0.)).xyz);}`,
    '#include <opaque_fragment>': `{vec3 o=vec3(vG.x,vG.y+.03,vG.z);float f=.02+.98*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),5.),dry=1.-clamp(gFoam,0.,1.);
      vec3 own=totalDiffuse+reflectedLight.directSpecular;
      if(length(o.xz)<120.){vec4 sum=vec4(0.);float lean=.05+sqrt(gRough)*1.3;
        for(int i=0;i<4;i++){float k=(float(i)-1.5)*.5;vec3 d=reflect(-gSee,normalize(gUp+vec3(gSee.x,0.,gSee.z)*k*lean+vec3(-gSee.z,0.,gSee.x)*(fract(float(i)*.618)-.5)*lean*.8));d.y=max(d.y,.012);d+=1e-5;sum+=ship(o,d,.045+sqrt(gRough)*.8);}
        sum*=.25;float share=min(sum.a,1.);if(share>.002)outgoingLight=mix(outgoingLight,own+sum.rgb/max(sum.a,1e-3)*f,share*.86*dry*(1.-.3*smoothstep(50.,250.,gFar)));
        if(gPod.x<4.5&&gPod.x>0.){vec3 d=reflect(-gSee,gUp);d.y=max(d.y,.03);vec3 b=trace(vec3(o.x,gRide+.03,o.z),normalize(d),5.);outgoingLight=mix(outgoingLight,own+uSky*vec3(.1,.085,.08)*f,(1.-smoothstep(.02,.3,b.y))*.8*dry*exp(-b.x*.3));}}
      #ifdef USE_ENVMAP
      outgoingLight=mix(outgoingLight,getIBLRadiance(normalize(vViewPosition),normal,.3),.82*(1.-exp(-max(gFar-250.,0.)/2600.)));
      #endif
      }
      #include <opaque_fragment>`,
  },
})
