import { MeshStandardMaterial } from 'three'
import { finish, NOISE, type Shared } from './patch'

/**
 * A window: its frame and bars, blinds and curtains, the dim room behind, and a warm light in some. Each has a number of its own that
 * settles all of that, so no two neighbours are alike and none changes from one visit to the next. What it settles is worked out at the
 * corners: without a graphics card a number comes over a face a little unsteadily, and every dot would settle it otherwise.
 */
export const windowGlass = (name: string, uniforms: Pick<Shared, 'uLit' | 'uShare' | 'uSky'>) => finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.4 }), {
  uniforms,
  vertex: {
    '#include <common>': '#include <common>\nattribute vec4 pane;attribute vec3 kind;varying vec4 vPane;varying vec3 vKind;varying vec2 vQ;varying vec4 vOwn;varying float vGlow;float own(float n){vec2 p=fract(vec2(kind.x,n)*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    '#include <begin_vertex>': '#include <begin_vertex>\nvPane=pane;vKind=kind;vQ=uv;vOwn=vec4(own(3.1),own(8.7),own(1.7),own(5.));vGlow=own(9.);',
  },
  fragment: {
    '#include <common>': `#include <common>\nuniform float uLit,uShare;uniform vec3 uSky;${NOISE}varying vec4 vPane;varying vec3 vKind;varying vec2 vQ;varying vec4 vOwn;varying float vGlow;float gF;float gG;
      float lineOf(float d,float w,float a){return clamp((w+a*.5-d)/a,0.,1.);}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 s=vPane.xy,p=vQ*s;float a=max(fwidth(p.x),fwidth(p.y))*1.1+.0005;float t=vKind.z;
      float e=min(min(p.x,s.x-p.x),min(p.y,s.y-p.y));float fr=lineOf(e,.095,a);
      vec2 c=fract(vQ*vPane.zw);vec2 d=min(c,1.-c)*s/vPane.zw;float bw=t>1.5&&t<3.5?.026:.023;float bars=max(vPane.z>1.5?lineOf(d.x,bw,a):0.,vPane.w>1.5?lineOf(d.y,bw,a):0.);
      if(t<1.5)fr=max(fr,lineOf(abs(p.y-s.y*.5),.034,a));fr=max(fr,bars);
      if(t>1.5&&t<3.5)fr=max(fr,max(lineOf(abs(p.y-s.y*.7),.09,a),lineOf(p.y,t<2.5?.75:.22,a)));if(t>2.5&&t<3.5)fr=max(fr,lineOf(min(abs(p.x-s.x*.3),abs(p.x-s.x*.7)),.08,a));
      float r=vOwn.x,r2=vOwn.y;float x=abs(vQ.x-.5)*2.;
      float drape=smoothstep(.56,.6,x+.05*sin(vQ.y*5.+r*9.))*step(.3,r2);float fold=.75+.25*sin(p.x*46.);
      float drop=t>1.5&&t<3.5?0.:(r<.5?.0:r<.84?.46:.15+.45*r2);if(vKind.y<.5&&r<.7)drop*=.5;float blind=step(1.-drop,vQ.y);
      vec3 room=mix(vec3(.012,.016,.02),uSky*.16,.25+.75*vn(p*1.4+r*40.)*vQ.y);
      vec3 g=mix(room,vec3(.72,.69,.61)*fold,drape*.85);g=mix(g,vec3(.6,.59,.54),blind*.9);
      vec3 paint=t>4.5?vec3(.27,.23,.17):t>3.5?vec3(.5,.5,.47):t>1.5?vec3(.018,.075,.062):vec3(.86,.86,.82);if(t>1.5&&t<3.5&&bars>.5&&e>.13)paint=vec3(.7,.71,.67);
      diffuseColor.rgb=mix(g,paint*(.9+.1*vQ.y),fr);gF=fr;gG=max(blind*.75,drape*.6);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.07,.8,gG),.5,gF);',
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{float on=step(vOwn.z,uShare)*step(vKind.y,8.5)*uLit;float up=.55+.75*smoothstep(1.,.1,distance(vQ,vec2(.5,.35)));
      vec3 warm=mix(vec3(1.,.36,.08),vec3(1.,.52,.2),vOwn.w);totalEmissiveRadiance+=warm*on*up*(1.-gF*.93)*mix(1.,.62,gG)*mix(.34,.82,vGlow);}`,
  },
})
