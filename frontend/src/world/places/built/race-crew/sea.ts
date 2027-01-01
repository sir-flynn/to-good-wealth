import { type Color, type IUniform, MeshStandardMaterial } from 'three'
import { finish } from '../../kit/finishes/patch'
import { BOATS, HEEL, LAUNCH, RAD, SINKS, TURN } from './measures'
import { markU, markV, num, SHEET, SWELL, WIND } from './swell'

const [C, S] = [num(Math.cos(TURN * RAD)), num(Math.sin(TURN * RAD))]
const toWorld = `vec3(a.x*${C}+a.z*(${S}),a.y,-a.x*(${S})+a.z*${C})`
const toPlace = `vec3(a.x*${C}-a.z*(${S}),a.y,a.x*(${S})+a.z*${C})`

/** What a ray from the water meets of each boat, in her own metres: her sails as two flat sheets, and the side of her hull. */
const mirrored = BOATS.map(({ at: [u, v], varnished }) => `{vec3 p=o-vec3(${num(u)},${num(-SINKS)},${num(v)});p=vec3(p.x+9.75,p.y*hc-p.z*hs,p.y*hs+p.z*hc);vec3 q=vec3(d.x,d.y*hc-d.z*hs,d.y*hs+d.z*hc);
  float t=(-.9-p.z)/q.z;if(t>0.){vec3 h=p+q*t;float soft=.9+t*.06;
    float m=min(min(h.y-2.2,11.-h.x),h.x-3.8-(h.y-2.2)*.3125+.6*sin(clamp(h.y/24.,0.,1.)*3.14)),g=min(min(h.y-1.5-(18.7-h.x)*.06,18.7-(h.y-1.4)*.4157-h.x),h.x-8.9-(h.y-2.)*.1395);
    float a=smoothstep(-soft,soft,max(m,g));c=mix(c,sails*(q.z<0.?1.:.62),a);met=max(met,a);}
  t=((q.z<0.?1.75:-1.75)-p.z)/q.z;if(t>0.){vec3 h=p+q*t;float b=min(min(h.y+.3,1.35-h.y),min(h.x-.6,18.2-h.x));float a=smoothstep(-.12,.2,b);
    c=mix(c,mix(vec3(.8,.75,.68),${varnished ? 'vec3(.24,.07,.025)' : 'vec3(.84,.83,.8)'},smoothstep(.1,.3,h.y))*sails,a);met=max(met,a);}}`).join('\n')

/**
 * The sea, near and far: short steep waves, ripples on them, the sky where one looks along it and blue where one looks into it, crests that
 * break, streaks of foam down the wind, and everything that two boats do to it, who stand upside down in it. The sheet round the boats and
 * the flat sea beyond are both made of it; only the first has the attribute `near`.
 *
 * `gGone` is how many metres of water one dot of the picture takes in lengthways, and `gDot` on the whole. Both are worked out from the way
 * one looks: taken from dot to dot they jump at every crest, and draw a dotted line there. Foam is a net of threads with holes in it, and
 * where a dot is as wide as the holes only how much of it there is. One crest in six breaks, and a torn patch slides down its back.
 */
export const sea = (uTime: IUniform<number>, uLit: IUniform<number>, uSky: IUniform<Color>) => finish('water off a port', new MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, metalness: 0, envMapIntensity: 1 }), {
  uniforms: { uTime, uLit, uSky },
  vertex: {
    '#include <common>': `#include <common>\nattribute float near;uniform float uTime;varying vec3 vG;varying float vNear;${SWELL}`,
    '#include <begin_vertex>': `#include <begin_vertex>\nvNear=near;{vec3 a=position;vG=near>.5?a:${toPlace};}if(near>.5){transformed.y+=surface(position.xz,uTime).x;vG.y=transformed.y;}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;varying float vNear;uniform float uTime,uLit;uniform vec3 uSky;${SWELL}
      float gFoam,gGone,gDot,gHull;vec3 gSwell;vec2 gFlow;
      float froth(float lace,float much){float far=smoothstep(.05,.34,gDot);return mix(smoothstep(1.-much,1.3-much,lace+.1)*smoothstep(.02,.14,much),much*much*.8,far);}
      float rip(vec2 p,vec4 keep,float t){vec2 w=${WIND};vec2 a=vec2(dot(p,w),dot(p,vec2(-w.y,w.x)));a.x-=t*1.1;
        return keep.x*.34*vn(a*vec2(.3,.13))+keep.y*.17*vn(a*vec2(.8,.37)+vec2(-t*.3,3.))+keep.z*.062*vn(a*vec2(2.1,1.1)+vec2(-t*.8,t*.2))+keep.w*.017*vn(a*vec2(5.6,3.4)+vec2(-t*1.3,t*.7));}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 p=vG.xz;float r=length(p);if(vNear<.5&&r<${SHEET - 480}.)discard;
      vec2 hull=hullOff(p);if(vNear>.5&&hull.x<-.3)discard;gHull=hull.x;
      gSwell=vNear>.5?surface(p,uTime):vec3(0.);
      vec3 look=normalize(vViewPosition);float spans=length(vViewPosition)*10.*length(dFdy(look)),low=abs((vec4(look,0.)*viewMatrix).y)+.035;gGone=spans/low;gDot=spans/sqrt(low);gFlow=flow(p,uTime);vec2 f=gFlow,w=${WIND};vec2 a=vec2(dot(f,w),dot(f,vec2(-w.y,w.x)));
      float fine=clamp(1.25-gDot*9.,0.,1.);float n=vn(f*1.5+uTime*.2)*.46+vn(f*3.9-uTime*.25)*.32+mix(.5,vn(f*9.7),fine)*.22;
      gFoam=0.;
      float net=1.-abs(vn(f*1.15+n*.5+uTime*.06)-.5)*2.,nets=1.-abs(vn(f*2.9-n*.4)-.5)*2.,netf=1.-abs(vn(f*7.1)-.5)*2.;float lace=pow(net,2.6)*.5+pow(nets,2.2)*.33+mix(.45,pow(netf,2.),fine)*.17;
      float brk=smoothstep(.5,.74,vn(vec2(a.x*.07-uTime*.12,a.y*.034+7.))+.16*(vn(f*.23)-.5));float crest=smoothstep(.16,.46,gSwell.x+(n-.5)*.3);
      float calmer=smoothstep(900.,160.,r);gFoam=froth(lace,brk*crest*.88)*mix(.6,1.,calmer);
      float tail=froth(lace,brk*smoothstep(-.5,.25,gSwell.x)*.62)*.6;gFoam=max(gFoam,tail);
      float streak=smoothstep(.66,.86,vn(vec2(a.x*.055,a.y*.62)))*.5;streak=froth(lace,streak)*.5*mix(.5,1.,fine);gFoam=max(gFoam,streak);
      if(vNear<.5||r>420.){float far=smoothstep(.72,.9,vn(a*vec2(.05,.028)+vec2(0.,uTime*.05)))*smoothstep(.35,.9,vn(a*vec2(.3,.12)));gFoam=max(gFoam,far*.4*smoothstep(${SHEET - 480}.*3.5,500.,r));}
      if(r<95.){float X=hull.y,h=max(hull.x,0.);
        float line=smoothstep(.5+.5*smoothstep(7.,2.,X),.0,h+(n-.5)*1.1);gFoam=max(gFoam,line*(.55+.45*smoothstep(-2.,6.,X)));
        ${BOATS.map(({ at: [u, v] }) => `{vec2 q=p-vec2(${num(u)},${num(v)}-.27);float b=6.9-q.x;if(b>0.){float arm=.5+b*.25-.0011*b*b;float e=abs(q.y)-arm;float band=smoothstep(.55+b*.03,.0,abs(e+(n-.5)*.8))*exp(-b*.05);gFoam=max(gFoam,froth(lace,band*1.15));
          gFoam=max(gFoam,froth(lace,smoothstep(.3,-1.2,e)*smoothstep(15.,1.,b)*.85));}
          float s=-8.6-q.x;if(s>0.){float wide=1.35+s*.035;float road=smoothstep(wide,wide*.45,abs(q.y+(vn(vec2(f.x*.3,2.))-.5)*.5));float age=exp(-s*.03);gFoam=max(gFoam,froth(lace,road*(.35+.65*age))*(.4+.6*age));
            gFoam=max(gFoam,road*age*.22);}}`).join('\n        ')}
        float m=length(p-vec2(${markU},${markV}));gFoam=max(gFoam,smoothstep(1.55,1.0,m+(n-.5)*.9)*.8);float k=length((p-vec2(${num(LAUNCH[0])},${num(LAUNCH[1])}))*vec2(.3,1.));gFoam=max(gFoam,smoothstep(2.,1.1,k+(n-.5))*.8);}
      float lit=clamp(.45+gSwell.x*.75+(n-.5)*.25,0.,1.);vec3 deep=mix(vec3(.0045,.040,.078),vec3(.014,.118,.185),lit);deep*=.84+.32*vn(f*.011+2.);
      float thin=smoothstep(.16,.5,gSwell.x)*smoothstep(.1,.42,length(gSwell.yz));deep=mix(deep,vec3(.042,.235,.215),thin*.6+.35*smoothstep(3.,.2,abs(gHull-.9))*step(r,40.)*.7);
      gFoam=clamp(gFoam,0.,1.);diffuseColor.rgb=mix(deep,vec3(.74,.78,.79),gFoam*mix(.75,.96,fine));}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.085,.34,smoothstep(.05,4.,gGone)),.95,clamp(gFoam*1.3,0.,1.));',
    '#include <normal_fragment_maps>': `{vec4 far=gGone/vec4(3.2,1.3,.5,.17);vec4 keep=1./(1.+far*far*far);keep*=mix(.5,1.,smoothstep(.0,2.5,gHull));
      float e=.05+gGone*.5,o=rip(gFlow,keep,uTime);vec2 slope=vec2(rip(gFlow+vec2(e,0.),keep,uTime)-o,rip(gFlow+vec2(0.,e),keep,uTime)-o)/e*1.25+gSwell.yz*mix(1.,.16,smoothstep(.5,4.,gGone));
      vec3 a=vec3(-slope.x,1.,-slope.y);a=${toWorld};vec3 v=normalize((vec4(normalize(vViewPosition),0.)*viewMatrix).xyz);
      a.xz+=v.xz*(.04+.2*smoothstep(.1,5.,gGone));a=normalize(a);a=normalize(a+v*max(0.,.07-dot(a,v)));vec3 b=reflect(-v,a);b.y=.5*(b.y+sqrt(b.y*b.y+.012));a=normalize(normalize(b)+v);
      normal=normalize((viewMatrix*vec4(a,0.)).xyz);}`,
    '#include <opaque_fragment>': `#if NUM_DIR_LIGHTS>0
      if(length(vG.xz)<130.){vec3 a=(vec4(normalize(vViewPosition),0.)*viewMatrix).xyz;vec3 e=${toPlace},o=vec3(vG.x,vG.y,vG.z),sum=vec3(0.);float all=0.;const float hc=${num(Math.cos(HEEL))},hs=${num(Math.sin(HEEL))};
      vec3 sails=(directionalLights[0].color*RECIPROCAL_PI*.62+uSky*.35)*vec3(.9,.82,.68);a=(vec4(normal,0.)*viewMatrix).xyz;vec3 up=${toPlace};up=normalize(up*vec3(.75,1.,.75));
      float g=h21(mod(gl_FragCoord.xy,61.)+3.);for(int i=0;i<4;i++){float k=(float(i)+g)*.25-.5;vec3 d=reflect(-e,normalize(up+vec3(.07*(fract(float(i)*.618+g)-.5),0.,.17*k)));d.y=max(d.y,.02);d+=1e-5;vec3 c=vec3(0.);float met=0.;
        ${mirrored}
        sum+=c*step(.001,met);all+=met;}
      if(all>0.){float f=.02+.98*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),5.);outgoingLight=mix(outgoingLight,totalDiffuse+reflectedLight.directSpecular+sum/all*f*.9,all*.25*.6*(1.-gFoam)*smoothstep(130.,70.,length(vG.xz)));}}
      #endif
      #include <opaque_fragment>`,
  },
})
