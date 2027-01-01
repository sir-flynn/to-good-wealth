import { Color, MeshStandardMaterial } from 'three'
import type { Own } from '../../kit/finishes'
import { finish, NOISE } from '../../kit/finishes/patch'
import { DECK, DOOR_AFTER, DOOR_WIDE, HALL, ROW, SLICE, WING } from './measures'

type Shared = Parameters<NonNullable<Own['finishes']>[string]>[0]
const list = (values: readonly number[]) => values.map((value) => value.toFixed(2)).join(',')
const corners = (ring: readonly (readonly [number, number])[]) => `vec2[7](${ring.map((spot) => `vec2(${list(spot)})`).join(',')})`

/** The books as the water sees them: where the middle of each is along the quay, half its breadth, its height and its colour. */
const BACKS = (() => {
  let at = WING.books
  return ROW.map(({ wide, high, cloth, turned }, i) => {
    if (i === DOOR_AFTER) at += DOOR_WIDE
    const from = at
    at += wide + 0.06
    return `book(${list([from + wide / 2, wide / 2, high])},vec3(${list(new Color(turned ? '#b9a983' : cloth).toArray())}));`
  }).join('')
})()

/**
 * The harbour, in the place's own axes. What it mirrors is worked out from the way the light goes on from each dot: the slice, the lit rooms
 * under it, the quay, the books, the boats, or the sky. Every edge in it is as soft as the ripples make it, softer with each metre from the
 * wall, so that colours hang from the foot of the quay in long streaks. `uTime` moves it.
 */
export const harbour = ({ uTime }: Shared) => finish('lagoon of the harbour', new MeshStandardMaterial({ color: '#ffffff', roughness: 0.16, metalness: 1 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nvarying vec3 vG,vE;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vE;uniform float uTime;uniform mat3 normalMatrix;${NOISE}vec3 gWave,gSeen;vec2 gSway;float gSoft,gS,gV;
      vec2 slope(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=h21(i),b=h21(i+vec2(1,0)),c=h21(i+vec2(0,1)),e=h21(i+vec2(1,1));return d*vec2(mix(b-a,e-c,u.y),mix(c-a,e-b,u.x));}
      float under(float y,float top){return smoothstep(top+gSoft,top-gSoft,y);}
      float within(float x,float half_){float e=.12+gSoft*.28;return smoothstep(half_+e,half_-e,abs(x));}
      void lay(vec3 c,float a){gSeen=mix(gSeen,c,a);}
      void book(float mid,float half_,float high,vec3 c){lay(c*1.25,within(gS-mid,half_)*under(gV,high));}
      // a boat or a wall met so far on: how far along it, its half length, and its height over the water
      void side(float q,float along,float half_,float high,vec3 c){if(q>0.)lay(c,smoothstep(half_+.5,half_-.7,abs(along))*smoothstep(high+.5+q*.05,high-.4-q*.05,q*gV));}
      // how far a flat way from p along d goes before it meets seven sides that bulge outwards, or nothing
      vec2 meets(vec2 p,vec2 d,vec2 ring[7]){float from=-1e5,to=1e5;for(int i=0;i<7;i++){vec2 a=ring[i],e=ring[i==6?0:i+1]-a,n=normalize(vec2(e.y,-e.x));float k=dot(d,n),h=dot(a-p,n);if(abs(k)<1e-4){if(h<0.)return vec2(-1.,0.);continue;}float t=h/k;if(k<0.)from=max(from,t);else to=min(to,t);}return from<to&&from>0.?vec2(from,smoothstep(0.,16.,to-from)):vec2(-1.,0.);}`,
    // waves of four sizes; each is left out before it grows finer than the dots
    '#include <normal_fragment_maps>': `{float t=uTime;vec2 q=vG.xz;float dot_=length(dFdx(q))+length(dFdy(q));vec4 f=clamp(1.35-vec4(.21,.62,1.9,4.3)*dot_*1.7,0.,1.);float gust=.55+.9*vn(q*.021+3.);
      vec2 s=slope(q*.07+vec2(t*.05,t*.03))*.014+slope(q.yx*.21+vec2(-t*.11,t*.07)).yx*.03*f.x;if(f.y>0.)s+=slope(mat2(.8,.6,-.6,.8)*q*.62+vec2(t*.3,-t*.16))*.045*f.y;
      if(f.z>0.)s+=slope(mat2(.28,.96,-.96,.28)*q*1.9+vec2(-t*.5,t*.4))*.045*f.z;if(f.w>0.)s+=slope(mat2(.5,.87,-.87,.5)*q*4.3+vec2(t*.9,-t*.7))*.035*f.w;
      gSway=s*gust;gWave=normalize(vec3(-gSway.x,1.,-gSway.y));gV=gust;normal=normalize(normalMatrix*gWave);}`,
    '#include <opaque_fragment>': `{vec3 d=normalize(vG-vE);float face=clamp(dot(-d,gWave),0.,1.),f=.04+.84*pow(1.-face,3.3);vec2 p=vG.xz;float l=length(d.xz);vec2 w=d.xz/l,a=vec2(-w.y,w.x);float lift=dot(gSway,w),up=max(.004,-d.y/l*(1.+lift*2.2)+lift*.1);w=normalize(w+a*dot(gSway,a)*.5);
      float calm=gV;vec3 sky=min(outgoingLight,vec3(1.6))*vec3(.7,.8,.86);gSeen=sky;vec2 n=vec2(.7431,-.6691),m=vec2(.6691,.7431);float k=dot(n,w),o=dot(p,n),off=k<-.05&&o>99.?(99.-o)/k:40.;
      {vec2 far=meets(p,w,${corners(SLICE)});float t=far.x;if(t>0.){gSoft=.8+t*.02;float y=up*t-2.5;vec2 at=p+w*t;float wave=sin(at.x*.05+at.y*.07)*1.2;vec3 metal=mix(vec3(.34,.37,.4),vec3(.78,.72,.64),smoothstep(-.1,-.9,w.x));metal=mix(metal,vec3(.08,.14,.17),1.-smoothstep(1.3-gSoft,1.3+gSoft,abs(y-17.4-wave)));
        lay(metal,smoothstep(13.3-gSoft,13.3+gSoft,y)*under(y,20.)*far.y);
        vec2 hall=meets(p,w,${corners(HALL)});float h=hall.x,z=up*h-2.5;if(h>0.)lay(vec3(.5,.38,.25)*(.75+.5*vn((p+w*h)*.45)),smoothstep(${DECK.toFixed(1)}-gSoft,${DECK.toFixed(1)}+gSoft,z)*under(y,13.2)*hall.y);}}
      if(k<-.05&&o>99.){gSoft=.35+off*.045;vec2 b;
        // the deck with the dark under it, the stairs, the bear, the story room, and the books in their own colours. Each hangs a little lower than it would in a glass, as it does in water that moves
        #define MEET(r) b=p+w*((r-o)/k);gS=dot(b,m);gV=(up*(r-o)/k-2.5)*.86;
        MEET(80.)lay(mix(vec3(.05,.055,.06),vec3(.5,.45,.38),smoothstep(4.-gSoft,4.+gSoft,gV)),smoothstep(-22.,-14.,gS)*smoothstep(13.,11.,gS)*under(gV,5.));
        MEET(71.)lay(vec3(.3,.15,.07),max(smoothstep(1.25,.5,length(vec2(gS+6.,gV-7.4)/vec2(2.9,3.4))),smoothstep(1.4,.4,length(vec2(gS+6.,gV-11.)/1.6))));
        MEET(87.)lay(vec3(.56,.5,.42),within(gS+7.,9.5-max(0.,gV-2.5)*.4)*under(gV,4.9));
        {float top=6.2-abs(gS-8.2)*.5;lay(mix(vec3(.85,.6,.32),vec3(.5,.11,.07),smoothstep(-1.1,-.4,gV-top)),within(gS-8.2,5.9)*under(gV,top));}
        if(gS>12.5&&gS<42.&&gV<12.){${BACKS}}lay(vec3(.8,.5,.22),within(gS-${(WING.books + 9.77).toFixed(2)},1.6)*under(gV,3.));
        // whoever stands on the quay, as streaks in the colours of their coats
        MEET(93.){float i=floor(gS/1.3),c=h21(vec2(i,4.));lay(c<.4?vec3(.5,.09,.05):c<.7?vec3(.07,.16,.4):vec3(.6,.38,.08),step(.45,h21(vec2(i,9.)))*smoothstep(.5,.1,abs(fract(gS/1.3)-.5))*under(gV,.9)*.55*smoothstep(-29.,-25.,gS)*smoothstep(37.,34.,gS));}
        // the wall itself, dark and wet at its foot
        {float s=dot(p+w*off,m);lay(mix(vec3(.06,.07,.05),vec3(.4,.35,.28),smoothstep(.2,1.5,up*off)),smoothstep(2.9,.5,up*off)*smoothstep(-29.5,-28.9,s)*smoothstep(36.7,36.1,s)*.9);}}
      gV=up;
      if(w.x<-.05){float q=(98.-p.x)/w.x,z=p.y+w.y*q;side(q,z-17.5,56.5,1.9,vec3(.34,.31,.25));side(q-3./w.x,z+4.,7.5,4.,vec3(.4,.07,.04));side(q-3./w.x,z-34.,12.,4.,vec3(.75,.7,.62));}
      if(w.y>.05){float q=(-88.-p.y)/w.y,x=p.x+w.x*q;side(q,x-8.,46.,1.9,vec3(.27,.27,.25));side(q-4./w.y,x+17.5,13.,3.4,vec3(.07,.12,.1));}
      for(int i=0;i<2;i++){vec2 c=i==0?vec2(74.,-70.5):vec2(79.,-66.),r=c-p;side(dot(r,w),dot(r,a),1.5,.4,i==0?vec3(.5,.06,.04):vec3(.07,.25,.5));}
      // further from the wall more and more of the sky comes between
      float gap=smoothstep(.0,.07,lift+.02)*smoothstep(4.,46.,off)*.75;gSeen=mix(gSeen,sky,gap);
      vec3 deep=vec3(.014,.055,.07)*(.66+.35*calm);outgoingLight=deep*(1.-f)+gSeen*f;}\n#include <opaque_fragment>`,
  },
})
