import { Color, MeshStandardMaterial, Vector2, Vector4 } from 'three'
import { finish } from '../../kit/finishes/patch'
import { GRAIN, letGo, pictures } from './grain'
import { EDGE, HUTS, jetty, LAMP_HIGH, LAMPS, MOUNTAIN, OUT, REEF } from './measures'

// The lagoon lies over the sheet of water that every place has: this one is the clear water itself, with its sand and coral seen through it, and where
// one looks along it, it gives way to the mirror below. Nothing under it is really there. The depth is worked out from the shore, and the floor is
// drawn where the bent look meets it. It fills half of most pictures, so nothing is looked up twice, and each part only where it can be seen.
// In order: three looks at chance (L great banks, c swells of ten metres, K streaks of sand along the shore); ripples near by; small waves that come
// in over the shallows in bows and tip over where they are about to break; how deep it is, down to the edge 250 to 420 metres out; the floor with its
// net of light and with coral in gardens before that edge; foam on the sand and on the reef; the mountain mirrored by sums, the more smeared and broken
// the steeper one looks; and the huts, their shade, the light of their rooms and lamps, and their picture. A look at a picture inside a branch takes
// its fineness from its neighbours, which may be outside: so each branch ends where what it adds is nothing.

const RAD = Math.PI / 180
const spots = HUTS.map(({ u, v }) => new Vector2(u, v))
const lamps = LAMPS.map((far) => new Vector2(...jetty(far, 1)))
const f = (value: number) => value.toFixed(3)
/** The middle of the huts: beyond so many metres from it neither they nor their lamps are mirrored. */
const [MIDDLE, ROUND] = [jetty(56), 130]

export const shoal = (uTime: { value: number }, uLit: { value: number }, uSky: { value: Color }, mirrored: boolean) => letGo(finish(`lagoon shoal ${mirrored}`, new MeshStandardMaterial({
  color: '#ffffff', roughness: 0.55, metalness: 0, envMapIntensity: 0.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
}), {
  uniforms: { uTime, uLit, uSky, uGrain: pictures().uGrain, uHuts: { value: HUTS.map(({ u, v, looks }) => new Vector4(u, v, Math.sin(looks * RAD), -Math.cos(looks * RAD))) }, uLamps: { value: lamps } },
  vertex: { '#include <common>': '#include <common>\nattribute float far;varying vec3 vG;varying float vFar;', '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vFar=far;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;varying float vFar;uniform float uTime,uLit;uniform vec3 uSky;uniform vec4 uHuts[${spots.length}];uniform vec2 uLamps[${lamps.length}];${GRAIN}${EDGE}
      const vec2 OUTWARD=vec2(${f(Math.sin(OUT * RAD))},${f(-Math.cos(OUT * RAD))}),PEAK=vec2(${f(MOUNTAIN[0])},${f(MOUNTAIN[1])});vec3 gSeen;float gClear;`,
    '#include <color_fragment>': `{vec3 eye=cameraPosition*10.,gaze=vG-eye;float away=length(gaze);gaze/=away;vec2 q=vG.xz;float dot_=length(fwidth(q));
      float along=q.x*OUTWARD.y-q.y*OUTWARD.x,x=mix(vFar,dot(q,OUTWARD)-edge(along),1.-ss(120.,210.,abs(along)));
      vec4 L=look(q*.00042+.13),c=look(q*.0031+uTime*.0006),K=look(vec2(x*.0013,along*.00034)+.37);
      vec2 slope=(c.rg-.5)*.05;
      if(dot_<3.){vec2 p=q*mat2(.8,.6,-.6,.8),t=uTime*vec2(.017,-.0125);slope+=(look(p*.04+t).rg-.5)*.07+(look(p.yx*.15-t*2.).gr-.5)*.05;}
      float crest=0.;if(x<11.&&dot_<1.){float w=fract((x+1.9*sin(along*.19+1.1*sin(along*.083))+(c.g-.5)*3.+uTime*.35)/3.7),rise=ss(.4,1.6,x)*ss(11.,5.,x);
        slope+=OUTWARD*(ss(.0,.07,w)*ss(.34,.07,w)-.25)*.11*rise;crest=ss(.1,.0,abs(w-.06))*rise*ss(6.5,3.,x)*ss(.47,.66,look(q*.011+.5).r*.5+look(q*.07).a*.55);}
      vec3 up=normalize(vec3(slope.x,1.,slope.y));
      float wide=L.r,e=250.+170.*wide+60.*(c.r-.5),y=min(x/12.,1.)+ss(10.,170.,x)*(1.1+.9*L.g)-.55*ss(.56,.8,K.g)*ss(18.,60.,x)+ss(e,e+34.,x)*9.+ss(e+20.,e+420.,x)*14.;
      float ring=length(q-PEAK);y=max(0.,min(y,2.4+max(0.,ring-1230.)*.03+2.*wide));
      if(ring>${f(REEF - 260)})y=mix(1.1+wide,26.,ss(${f(REEF + 30)},${f(REEF + 150)},ring+40.*wide));
      float slant=clamp(-dot(gaze,up),0.,1.),s1=1.-slant,s2=s1*s1,mirror=min(.72,(.02+.98*s2*s2*s1)*${mirrored ? '.6' : '.8'});
      vec3 bent=refract(gaze,normalize(vec3(slope.x*.5,1.,slope.y*.5)),.752);vec2 run=bent.xz/max(.25,-bent.y),b=q+run*min(y,5.);
      float path=max(.12,y)*(1.+1./max(.35,-bent.y))*.62;vec3 kept=exp(-path*vec3(.78,.06,.075));
      vec3 floor_=vec3(.84,.755,.585)*(.93+.12*c.b)*mix(vec3(.5,.46,.47),vec3(1.),ss(-.4,3.6,x));
      if(y<9.){float still=clamp(1.25-dot_*.6,0.,1.)*(1.-ss(3.,8.,y));
        if(still>.02){float t=uTime*.013;vec2 p=b*.115;float net=min(look(p+t).b,.1+look(p.yx*1.31-t).b);
          floor_*=1.+(net*2.6-.3)*(.5-.3*uLit)*ss(.05,.7,y)*still;}
        float garden=ss(32.,60.,x)*(ss(e-165.,e-35.,x)*.3+ss(.57,.72,K.r)*.12)*ss(.34,.62,c.a);
        if(garden>.004){vec2 g=b*mat2(.86,.5,-.5,.86);vec4 m=look(g*.0135),n=look(g*.061);float coral=ss(.0,.085,m.a*.66+n.a*.34-.76+garden);
          floor_=mix(floor_,mix(vec3(.16,.15,.09),vec3(.27,.17,.2),n.r)*(.6+.9*n.g),coral*.82);}}
      vec3 body=floor_*kept+mix(vec3(.012,.36,.37),vec3(.006,.125,.26),ss(4.,15.,y))*(1.-exp(-path*vec3(.25,.27,.2)));
      float white=crest*.85;
      if(x<1.6)white=max(white,(.25+.5*ss(.45,.6,c.a))*ss(.16+dot_,.0,abs(x-.25-.12*sin(along*.9)))*(1.-min(1.,dot_))*.9);
      if(ring>${f(REEF)})white=max(white,ss(.4,.7,c.r)*ss(${f(REEF + 8)},${f(REEF + 36)},ring)*(1.-ss(${f(REEF + 70)},${f(REEF + 130)},ring)));
      mirror*=1.-white;
      vec3 back=reflect(gaze,normalize(vec3(slope.x*.8,1.,slope.y*.8)));back.y=abs(back.y)+.002;vec4 seen=vec4(0.);float glow=0.;
      {float ahead=dot(back.xz,OUTWARD),k=dot(PEAK-q,OUTWARD)/max(.05,ahead),steep=clamp(-gaze.y*4.-.1,0.,1.);if(ahead>.02&&k>0.&&ring<3800.){float h=back.y*k+(K.r-.5)*420.*steep,s=dot(q+back.xz*k-PEAK,vec2(-OUTWARD.y,OUTWARD.x))+(c.g-.5)*260.*steep,soft=50.+190.*steep;
        float top=max(430.*max(0.,1.-abs(s)/1180.),300.*ss(390.+soft,190.-soft*.5,abs(s-880.)));top=max(max(top,235.*ss(-2560.,-1900.,s)*ss(0.,-500.,s)*(1.-steep)),725.*ss(150.+soft,62.-soft*.3,s)*ss(-235.-soft,-62.+soft*.3,s));
        seen=vec4(uSky*.13+vec3(.02,.035,.03),ss(top+soft,top-soft,h)*(1.-.55*steep));}}
      ${mirrored ? '{float far=ss(160.,520.,away);seen=vec4(mix(uSky*vec3(.9,.84,.8),seen.rgb,seen.a),far);}' : ''}
      vec2 m_=q-vec2(${f(MIDDLE[0])},${f(MIDDLE[1])});if(dot(m_,m_)<${f(ROUND * ROUND)}){float shade=0.;
        for(int i=0;i<${spots.length};i++){vec2 at=q-uHuts[i].xy,ax=uHuts[i].zw,d=at+run*min(y,2.)*.5;float dd=dot(d,d);shade=max(shade,ss(41.,6.8,dd));float g=max(0.,1.-dd/150.);glow+=g*g;
          ${mirrored ? '' : `vec2 side=vec2(-ax.y,ax.x);vec3 oo=vec3(dot(at,side),-5.6,dot(at,ax)+1.4)/vec3(5.,3.2,4.),r=vec3(dot(back.xz,side),back.y,dot(back.xz,ax))/vec3(5.,3.2,4.);
          float bb=dot(oo,r);if(bb<0.){float aa=dot(r,r),disc=bb*bb-aa*(dot(oo,oo)-1.);if(disc>0.){float hy=(-bb-sqrt(disc))/aa*back.y;seen=mix(seen,vec4(mix(vec3(.2,.11,.05)*(.25+uLit*1.5),vec3(.13,.1,.075)*(.5+uSky),ss(4.2,5.,hy)),.72),ss(0.,.12,disc/aa));}}`}}
        body*=1.-.5*shade*(1.-.6*uLit);
        if(uLit>.01)for(int i=0;i<${lamps.length};i++){vec2 d=uLamps[i]-q;if(dot(d,back.xz)>0.){float l=length(d),side=(d.x*back.z-d.y*back.x)/max(.001,l),rise=${f(LAMP_HIGH)}/l-back.y/length(back.xz);
          float streak=exp(-side*side*9000.-rise*rise*30.)*.85*uLit;seen=mix(seen,vec4(1.5,.82,.34,1.),streak*ss(.3,2.,l));}}}
      body=mix(body,vec3(.8),white);
      gSeen=seen.rgb*seen.a*mirror;gClear=1.-mirror*(1.-seen.a);diffuseColor.rgb=body*(1.-mirror)/gClear;diffuseColor.a=gClear;
      gSeen=(gSeen+body*(1.-mirror)*(uSky*.55+vec3(.5,.3,.13)*min(1.,glow)*uLit*.9))/gClear;}`,
    // what shines on it is left to the sheet below, so nobody works it out here
    '#include <lights_physical_pars_fragment>': '#include <lights_physical_pars_fragment>\n#undef RE_IndirectSpecular\n#undef RE_Direct\n#define RE_Direct(l,p,n,v,c,m,r) r.directDiffuse+=saturate(dot(n,l.direction))*l.color*BRDF_Lambert(m.diffuseColor)',
    '#include <emissivemap_fragment>': 'totalEmissiveRadiance+=gSeen;',
  },
}))
