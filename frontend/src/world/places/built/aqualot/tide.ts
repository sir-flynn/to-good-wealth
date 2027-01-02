import { MeshBasicMaterial } from 'three'
import type { Own } from '../../kit/finishes'
import { finish } from '../../kit/finishes/patch'
import { ripples, STEEPEST } from './waves'

/** Towards the place where the sun goes down, in u and v. */
const SUN = '.62,-.785'
type Shared = Parameters<NonNullable<Own['finishes']>[string]>[0]

/**
 * The open sea round her, in her own axes. What it mirrors is worked out from the way the light goes on from each dot: her long side and her
 * steps with their lit rooms, her tender, the hills, the lamps of the town, or the sky. So she is mirrored at every level. Every edge in it is as
 * wide as the ripples spread it: `gSpread`, in radians, is how far the light from one dot goes up and down, and across. No lamp
 * or sky of three.js is asked, for it fills half of most pictures.
 *
 * In the order of the shader: `net` adds one net of ripples, so many metres wide and turned, its slope and how rough it is beyond what the eye can
 * part; `side` is her side as it lies in the water, with every edge w metres wide. From low down one sees only the sides of the waves that face one.
 * Then where on the shore the light leads, as a bearing from her, which ripples hardly turn aside; the sky, at dusk warm where the sun went down;
 * the lamps of the town, a few long streaks towards whoever looks and many short ones by the quay; her long side, her stern with its steps, and her
 * tender; and the lamps under the water.
 */
export const tide = ({ uLit, uTime }: Shared) => finish('lagoon of the open sea', new MeshBasicMaterial(), {
  uniforms: { uLit, uTime, uRipples: { value: ripples() } },
  vertex: {
    '#include <common>': '#include <common>\nvarying vec3 vG,vE;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vE;uniform float uLit,uTime;uniform sampler2D uRipples;vec3 gD,gN;vec2 gSpread;float gGust;
      float one(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
      void net(inout vec2 s,inout vec2 v,vec2 q,float wide,float c,float n,float high,vec2 drift){vec4 t=texture2D(uRipples,mat2(c,n,-n,c)*q/wide+drift*uTime,1.4);vec2 a=(t.xy*2.-1.)*${STEEPEST.toFixed(1)},r=max(t.zw*${(STEEPEST ** 2).toFixed(2)}-a*a,0.);s+=vec2(c*a.x+n*a.y,c*a.y-n*a.x)*high;v+=r*high*high;}
      float band(float y,float a,float b,float w){return smoothstep(a-w,a+w,y)*smoothstep(b+w,b-w,y);}
      float keel(float u){float t=clamp((u+9.)/65.,0.,1.);return 7.*(1.-t*t)*(.88+.12*smoothstep(-56.,-22.,u));}
      vec4 side(float u,float y,float w,float v){float x=u+56.,s=1.6+5.6*smoothstep(1.,23.,x)+2.8*smoothstep(19.,62.,x)-3.*smoothstep(91.,104.,x);
        float top=max(s,mix(s,13.4,smoothstep(34.-v,38.+v,x)));top=max(top,16.7*band(x,40.,86.,1.+v));top=max(top,20.*band(x,46.,79.,1.+v));
        float in_=smoothstep(w,-w,y-top)*smoothstep(-1.-v,3.+v,x)*smoothstep(v,-v-1.,x-107.-y*.4);
        vec3 c=mix(vec3(.6,.63,.66),vec3(.35,.27,.29),uLit)*mix(.25,1.,smoothstep(.5-w,.6+w,y));
        float glass=max(band(y,min(9.8,s),12.5,w)*smoothstep(42.-v,46.+v,x),max(band(y,13.5,16.1,w)*smoothstep(46.-v,50.+v,x),band(y,16.8,19.4,w)*smoothstep(55.-v,59.+v,x)));glass=max(glass,band(y,6.4,9.3,w)*smoothstep(38.-v,42.+v,x)*smoothstep(s-.4-w,s+.4+w,y));
        c=mix(c,mix(vec3(.05,.065,.08),mix(vec3(.08,.06,.06),vec3(1.05,.66,.36),max(smoothstep(61.+v,55.-v,x),smoothstep(90.-v,96.+v,x))),uLit),glass);
        c+=vec3(.5,.28,.11)*uLit*band(y,5.5,7.6,w)*band(x,42.,85.,1.+v);return vec4(c,in_);}`,
    '#include <color_fragment>': `{vec2 q=vG.xz,s=vec2(0.),v=vec2(.00012);
      gGust=texture2D(uRipples,q/610.+uTime*.0006).x;float high=.55+.9*gGust;
      net(s,v,q,67.,.97,.24,.036*high,vec2(.011,.007));net(s,v,q,23.,.5,.866,.045*high,vec2(-.02,.027));net(s,v,q,6.1,.8,-.6,.05*high,vec2(.05,-.07));
      gD=normalize(vG-vE);vec2 h=normalize(gD.xz+1e-5);v=min(v,.02);gSpread=sqrt(vec2(dot(v,h*h),dot(v,h.yx*h.yx)));
      s+=h*gSpread.x*.55*smoothstep(.3,.02,-gD.y);gN=normalize(vec3(-s.x,1.,-s.y));}`,
    '#include <opaque_fragment>': `{vec3 r=reflect(gD,normalize(vec3(gN.x*.62,gN.y,gN.z*.62)));float flat_=max(length(r.xz),.05),up=r.y/flat_;vec2 way=r.xz/flat_,q=vG.xz;up=.5*(up+sqrt(up*up+.0009));
      float f=.02+.86*pow(1.-clamp(dot(-gD,gN),0.,1.),4.6);float wide=gSpread.x*2.+.06,aside=gSpread.y*2.*max(-gD.y,.02)+.018;
      vec2 ahead=normalize(gD.xz+way*.5);float cr=q.x*ahead.y-q.y*ahead.x,on=sqrt(max(0.,672400.-cr*cr))-dot(q,ahead);vec2 to_=q+ahead*on;float b=degrees(atan(to_.y,to_.x))+330.;b=b<150.?b+360.:b>510.?b-360.:b;
      float land=smoothstep(222.,246.,b)*smoothstep(430.,372.,b),town=smoothstep(256.,266.,b)*smoothstep(385.,350.,b);
      float hills=(.17+.05*smoothstep(300.,345.,b))*land;float w=wide+.03;
      vec3 sky=reflect(gD,gN);sky.y=abs(sky.y);float warm=pow(max(dot(normalize(sky.xz),vec2(${SUN}))*.5+.5,0.),9.)*smoothstep(.5,0.,sky.y);
      vec3 seen=mix(mix(vec3(.34,.44,.55),vec3(.11,.24,.5),smoothstep(0.,.3,sky.y)),mix(vec3(.58,.35,.3)+vec3(.35,.12,-.02)*warm,vec3(.15,.1,.23),smoothstep(0.,.42,sky.y)),uLit);seen=mix(seen,mix(vec3(.05,.12,.3),vec3(.045,.042,.13),uLit),smoothstep(.25,.85,sky.y));
      vec3 hill=mix(mix(vec3(.17,.2,.15),vec3(.46,.42,.35),smoothstep(.13+w,.05-w,up)*town),vec3(.085,.06,.1),uLit);
      hill+=vec3(.3,.15,.065)*uLit*town*smoothstep(.15+w,-w,up)*.42;seen=mix(seen,hill,smoothstep(hills+w,hills-w,up)*land);
      if(uLit>0.&&town>0.){float long_=exp(-up*up/(2.*(wide*wide+.0011))),short_=exp(-up*up/(2.*(wide*wide*.3+.0005)));
        float c=b/2.3,i=floor(c),x=c-i-.5+(one(i)-.5)*.5,a=min(.05+aside*57.3/2.3,.3);float streak=step(.42,one(i+7.))*(.5+one(i+3.))*exp(-x*x/(2.*a*a))*.05/a*long_*2.6;
        c=b/.83;i=floor(c);x=c-i-.5;a=min(.1+aside*57.3/.83,.34);streak+=step(.5,one(i+19.))*exp(-x*x/(2.*a*a))*.1/a*short_*1.5;
        seen+=mix(vec3(1.,.55,.24),vec3(1.,.74,.46),one(i))*streak*uLit*town*smoothstep(12.,120.,length(vG-vE));}
      float off=length(q);if(off<230.){
        {float k=-way.y*sign(q.y);if(k>.02&&q.x<62.){float l,u=q.x;for(int i=0;i<3;i++){l=max(0.,abs(q.y)-(i<1?7.:keel(clamp(u,-56.,54.))))/k;u=q.x+way.x*l;}
            vec4 c=side(u,up*l,.12+l*wide,.3+l*aside);seen=mix(seen,c.rgb,c.a*smoothstep(.08,.26,k));}
          if(q.x<-56.&&way.x>.7){float l=(-57.-q.x)/way.x;l=max(0.,(-57.+clamp((up*l-1.4)*2.5,0.,26.)-q.x)/way.x);float y=up*l,v=abs(q.y+way.y*l),e=.12+l*wide,g=.5+l*(aside+.03),tall=13.-9.*smoothstep(3.5,7.5,v);
            float in_=smoothstep(6.9+g,6.9-g,v)*smoothstep(tall+e,tall-e,y)*smoothstep(.72,.93,way.x);vec3 c=mix(mix(vec3(.58,.47,.36),vec3(.62,.42,.25),uLit),vec3(1.5,.95,.5)*(uLit+.08),smoothstep(6.5-e,6.9+e,y));
            c=mix(c,mix(vec3(.45,.66,.7),vec3(.12,.62,.66),uLit),smoothstep(2.+g,2.-g,v)*smoothstep(6.6+e,6.4-e,y));seen=mix(seen,c,in_);}}
        {vec2 o=vec2(-52.4,15.2)-q;float l=dot(o,way),p=abs(o.x*way.y-o.y*way.x),half_=length(vec2(2.1*way.y,6.8*way.x)),y=up*max(l,0.),e=.12+max(l,0.)*wide,g=.3+max(l,0.)*aside;
          vec3 c=mix(mix(vec3(.6,.63,.66),vec3(.35,.27,.29),uLit),mix(vec3(.1,.12,.14),vec3(.95,.6,.32),uLit),band(y,1.5,2.4,e));seen=mix(seen,c,smoothstep(half_+g,half_-g,p)*smoothstep(2.7+e,2.7-e,y)*smoothstep(.5,2.5,l));}}
      vec3 deep=mix(vec3(.012,.078,.15),vec3(.022,.12,.17),smoothstep(260.,520.,off)*land)*mix(1.05,.17,uLit)*(.8+.4*gGust);
      if(off<90.){float a=clamp(floor((q.x+46.)/11.5+.5),0.,7.)*11.5-46.,k=abs(q.y)-keel(q.x);vec2 o=vec2(q.x-a,abs(q.y)-keel(a)-1.1)+gN.xz*3.;float g=exp(-dot(o,o)*.16)*1.15+exp(-length(o)*.34)*.34;vec2 e=vec2(q.x+58.2,abs(q.y)-4.2)+gN.xz*3.;g+=exp(-dot(e,e)*.16)+exp(-length(e)*.34)*.3;deep+=vec3(.04,.56,.6)*g*uLit;
        deep*=1.-.45*exp(-max(max(k,max(-57.-q.x,q.x-54.)),0.)*.9)*(1.-uLit);}
      outgoingLight=deep*(1.-f)+seen*f;}\n#include <opaque_fragment>`,
  },
})
