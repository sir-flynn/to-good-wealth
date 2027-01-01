import { MeshStandardMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'

interface Shared { uLit: { value: number }; uSky: { value: unknown } }

/**
 * A window with a room behind it. The way one looks through the glass is followed to the wall, the floor or the ceiling that it meets, so the
 * room moves as one passes: papered walls with a picture, a lamp that hangs or stands, curtains, and here and there a blind half down. What sets
 * a room apart is worked out at the corners, as the kit's own windows do it.
 */
export const rooms = ({ uLit, uSky }: Shared) => finish('rooms', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.4 }), {
  uniforms: { uLit, uSky },
  vertex: {
    '#include <common>': '#include <common>\nattribute vec4 pane;attribute vec3 kind;varying vec4 vPane,vOwn;varying vec3 vKind,vSee;varying vec2 vQ;varying float vGlow;float gOwn;float own(float n){vec2 p=fract(vec2(gOwn,n)*vec2(123.34,456.21));p+=dot(p,p+45.32);return (floor(fract(p.x*p.y)*16.)+.5)/16.;}',
    '#include <begin_vertex>': `#include <begin_vertex>\nvPane=pane;vKind=kind;vQ=uv;gOwn=kind.x;vec3 rAt=position,rWay=normal;\n#ifdef USE_INSTANCING\nrAt=(instanceMatrix*vec4(position,1.)).xyz;rWay=normalize(mat3(instanceMatrix)*normal);gOwn+=floor(instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7);\n#endif\nvOwn=vec4(own(3.1),own(8.7),own(1.7),own(5.));vGlow=own(9.);
      {vec3 go=rAt-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vSee=vec3(dot(go.xz,vec2(rWay.z,-rWay.x)),go.y,-dot(go.xz,rWay.xz));}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nuniform float uLit;uniform vec3 uSky;${NOISE}varying vec4 vPane,vOwn;varying vec3 vKind,vSee;varying vec2 vQ;varying float vGlow;float gF,gG;vec3 gRoom;
      float lineOf(float d,float w,float a){return clamp((w+a*.5-d)/a,0.,1.);}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 s=vPane.xy,p=vQ*s;float a=max(fwidth(p.x),fwidth(p.y))*1.1+.0005,low=step(vKind.y,1.5),lit=step(vKind.y,8.5);
      float e=min(min(p.x,s.x-p.x),min(p.y,s.y-p.y));vec2 c=fract(vQ*vPane.zw),d=min(c,1.-c)*s/vPane.zw;
      float fr=max(lineOf(e,.085,a),max(vPane.z>1.5?lineOf(d.x,.028,a):0.,vPane.w>1.5?lineOf(d.y,.028,a):lineOf(abs(p.y-s.y*.52),.036,a)));
      vec3 go=normalize(vSee);go.z=max(go.z,.04);float side=1.1+vOwn.y*.9,deep=3.4+1.6*vOwn.x,sill=low>.5?.55:.85;
      vec3 near=vec3(-side,-sill,0.),past=vec3(s.x+side,s.y+.55,deep);vec3 walls=mix(near,past,step(0.,go));walls.z=deep;vec3 t=(walls-vec3(p,0.))/(go+vec3(equal(go,vec3(0.)))*1e-4);float far=min(t.x,min(t.y,t.z));vec3 hit=vec3(p,0.)+go*far;
      bool back=t.z<=t.x&&t.z<=t.y,flat_=t.y<t.x&&t.y<t.z;
      vec3 paper=vOwn.w<.25?vec3(.72,.6,.42):vOwn.w<.3125?vec3(.52,.36,.26):vOwn.w<.5625?vec3(.42,.43,.31):vOwn.w<.8125?vec3(.76,.66,.52):vec3(.5,.44,.38);
      vec3 k=paper*(.92+.16*vn(hit.xy*3.+vOwn.x*50.));float rail=hit.y+sill;
      if(!flat_){float h=back?hit.x:hit.z;if(rail<.95)k=mix(k*.55,vec3(.5,.42,.32),.6);if(abs(rail-.95)<.04||rail>s.y+sill+.35)k=vec3(.8,.72,.6);
        vec2 f=abs(vec2(h-(back?s.x*(.15+.7*vOwn.y):1.7),rail-1.95))-vec2(.34+.3*vOwn.z,.3+.16*vOwn.x);float in_=max(f.x,f.y);if(in_<.06)k=in_>0.?vec3(.62,.42,.16):mix(vec3(.2,.16,.11),vec3(.36,.38,.3),vn(vec2(h,rail)*5.));}
      else if(go.y>0.)k=vec3(.86,.8,.7);else k=mix(vec3(.3,.13,.09),vec3(.34,.24,.12),step(.5,vn(hit.xz*2.5)));
      float hangs=step(.5,vGlow+low*.3125);vec3 lamp=mix(vec3(s.x*(vOwn.z>.5?.16:.84),.55,deep-.7),vec3(s.x*.5,s.y-.28,deep*.48),hangs);
      vec3 to=lamp-hit;float shine=1./(1.+dot(to,to)*.42)+.1;
      vec3 at=lamp-vec3(p,0.);float along=clamp(dot(at,go),0.,far),miss=length(at-go*along)*mix(1.,.8,hangs);float globe=step(miss,.17),halo=exp(-miss*3.2);
      vec3 light=mix(vec3(1.,.5,.19),vec3(1.,.62,.32),vOwn.x);vec3 room=k*light*shine*1.25+light*(globe*1.3+halo*.28);
      float soft=clamp(1.3-a*5.,0.,1.);room=mix(paper*light*.5,room,soft);
      // what hangs before it all: curtains drawn back, and a blind
      float x=abs(vQ.x-.5)*2.,wide=.60+.14*vOwn.z;float drape=smoothstep(wide,wide+.05,x+.05*sin(vQ.y*4.+vOwn.x*9.)*(1.-vQ.y))*step(.1875,vOwn.y);float fold=.62+.38*sin(p.x*41.+sin(p.y*2.));
      vec3 cloth=vOwn.w<.3125?vec3(.44,.21,.15):vOwn.w<.625?vec3(.72,.6,.38):vec3(.36,.38,.3);float blind=step(1.-(vOwn.x>.75?.16+.3*vOwn.w:0.),vQ.y);
      room=mix(room,cloth*light*(.22+.3*fold),drape*.92);room=mix(room,vec3(1.,.66,.34)*(.34+.22*vQ.y),blind);gRoom=room*lit*(1.-fr);
      vec3 dark=mix(vec3(.012,.015,.02),uSky*.14,.3+.7*vQ.y*vn(p*1.2+vOwn.x*40.));dark=mix(dark,cloth*.5*(.5+.5*fold),drape*.5);dark=mix(dark,vec3(.5,.47,.4),blind*.8);
      diffuseColor.rgb=mix(dark,vec3(.64,.58,.47)*(.85+.15*vQ.y),fr);gF=fr;gG=max(blind*.7,drape*.3);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.06,.6,gG),.55,gF);',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gRoom*uLit*mix(.5,1.35,vGlow);',
  },
})
