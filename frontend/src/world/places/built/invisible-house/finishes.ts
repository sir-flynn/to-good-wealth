import { DoubleSide, MeshStandardMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import { VISITOR } from './measures'

// What only this place is made of: granite, the sand that it falls to, whatever grows in blades, and the warm inside of the house.

/** Every point as it stands in the house's own axes, also for one of a crowd, so that no two stones of one shape are alike. */
const STANDS = {
  '#include <common>': '#include <common>\nvarying vec3 vG,vUp;',
  '#include <beginnormal_vertex>': '#include <beginnormal_vertex>\nvUp=objectNormal;',
  '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;\n#ifdef USE_INSTANCING\nvG=(instanceMatrix*vec4(position,1.)).xyz;vUp=mat3(instanceMatrix)*vUp;\n#endif',
}
/** Noise through a solid, and `worn`, which leans a normal by how a height changes from dot to dot. */
const SOLID = `${NOISE}float h31(vec3 p){p=fract(p*vec3(1.031e-1,1.03e-1,9.73e-2));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z);}
vec3 worn(vec3 n,vec3 at,float h){vec3 x=dFdx(at),y=dFdy(at),a=cross(y,n),b=cross(n,x);float d=dot(x,a);return normalize(abs(d)*n-sign(d)*(dFdx(h)*a+dFdy(h)*b));}`

/**
 * The sun has only just come over the ranges, so their shade still lies on the low ground before the house and on the foot of the hill, with an edge that
 * is soft and ragged, as they are far off. `dawn` is how much of the sun reaches a spot of the house's own axes. By day there is no such shade.
 */
const DAWN = `float gDawn=1.;float dh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ds(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dh(i),dh(i+vec2(1,0)),f.x),mix(dh(i+vec2(0,1)),dh(i+vec2(1,1)),f.x),f.y);}
float dawn(vec3 p){float back=max(0.,-p.z),front=max(0.,p.z-5.);float rough=ds(vec2(p.x*.24+p.z*.05,p.z*.03+4.))-.5;
  float line=-1.2+.05*front-9.*smoothstep(38.,56.,length(p.xz-vec2(-3.,15.)))*step(-20.,p.z)-3.3*smoothstep(-4.,19.,p.x)*(1.-.35*smoothstep(8.,46.,p.z))+12.*smoothstep(7.,42.,back)+.19*max(0.,back-42.)+rough*(3.6+back*.09);
  float w=.8+.012*front+.045*back;return smoothstep(line-w,line+w,p.y);}`
/** For whatever asks `dawn`: only the sun is held back by it, and no lamp. */
const SUN = { '#include <lights_pars_begin>': '#include <lights_pars_begin>\n#define getDirectionalLightInfo(a,b) getDirectionalLightInfo(a,b);b.color*=gDawn' }
const ASK = `\n#if NUM_DIR_LIGHTS > 0\n{float low=smoothstep(.4,.2,dot(directionalLights[0].direction,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));if(low>0.)gDawn=mix(1.,.1+.9*dawn(vG),low);}\n#endif\n`

/**
 * Old granite: coarse grains, hollows, a skin gone dark where water runs down it, here and there a crack that lies and one that stands, and thin
 * sheets that have come off and left an edge.
 */
export const granite = () => finish('granite', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.8 }), {
  vertex: STANDS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vUp;${SOLID}${DAWN}float gHigh;`,
    ...SUN,
    '#include <color_fragment>': `#include <color_fragment>
      {float a=length(fwidth(vG));vec3 u=normalize(vUp);float big=n3(vG*.5+3.),mid=n3(vG*2.1),near=clamp(1.3-a*9.,0.,1.),close=clamp(1.2-a*45.,0.,1.);float pits=near>0.?n3(vG*6.3):.5,chips=near>0.?n3(vG*17.):.5;
      vec3 w=vG+(vec3(big,mid,pits)-.5)*.5;float steep=smoothstep(.8,.35,u.y);float streak=smoothstep(.42,.8,n3(vec3(w.x*1.1,w.y*.17,w.z*1.1)))*steep*(.35+.65*smoothstep(.3,.65,n3(vG*.37+70.)));
      float lie=abs(fract(vG.y*.29+vG.x*.04+big*.22+mid*.03)-.5)*3.4,stand=abs(fract(vG.x*.2-vG.z*.15+.3+big*.1+mid*.02)-.5)*5.;float some=smoothstep(.42,.56,n3(vG*.21+9.));
      float thin=.012+a*.35;float crack=max(smoothstep(thin*2.4,thin*.5,lie)*steep,smoothstep(thin*2.4,thin*.5,stand)*.85)*some*clamp(1.4-a*9.,.0,1.);
      float leaf=a<.4?n3(w*vec3(.75,1.1,.75)+11.):.5,rim=a*.8+.006;float sheet=smoothstep(.52-rim,.52+rim,leaf)+smoothstep(.66-rim,.66+rim,leaf);float lip=smoothstep(.035+rim,.0,abs(leaf-.52))+smoothstep(.03+rim,.0,abs(leaf-.66));
      vec3 c=diffuseColor.rgb*(.74+.3*big+.16*mid+.05*sheet);c*=mix(1.,.66+.34*pits+.34*chips,near);c=mix(c,c*vec3(.5,.47,.48),streak*.62);c*=1.-.2*lip*near;
      c=mix(c,c*vec3(1.12,1.,.85),smoothstep(.55,.75,n3(vG*.8+20.))*.7);if(a<.25)c=mix(c,vec3(.3,.31,.25)*(.7+.6*pits),smoothstep(.68,.76,n3(vG*3.1+50.))*smoothstep(.1,.7,u.y)*.45);
      c*=1.-.24*near*smoothstep(.34,.12,pits)*smoothstep(.4,.7,mid);
      if(close>0.){float grain=n3(vG*58.)*.6+n3(vG*131.)*.4;c*=mix(1.,.5+grain,close*.8);}c*=.66+.34*smoothstep(-.6,.5,u.y);
      diffuseColor.rgb=c*(1.-.72*crack);gHigh=(big*.24+mid*.1+pits*.07*near+chips*.022*near)*.62+sheet*.018-crack*.05*near;}`,
    '#include <normal_fragment_maps>': 'normal=worn(normal,-vViewPosition,gHigh*.1);',
    // where the sun only just reaches, the edge of its light is soft, and no grain of stone blazes alone
    '#include <lights_fragment_begin>': `${ASK}#include <lights_fragment_begin>`,
    '#include <lights_fragment_end>': `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      {float over=smoothstep(.02,.3,dot(normalize(vNormal),directionalLights[0].direction));reflectedLight.directDiffuse*=over;reflectedLight.directSpecular*=over;}
      #endif`,
  },
})

/**
 * The ground before the house: grit that granite falls to, laid in ripples by wind and in small runnels by rain. It thins out at its rim, where the
 * maps go on. `stoneAt` is the stone that lies over a spot: how far from its middle, its number, and which way its side falls there.
 */
export const sand = () => finish('sand', new MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.75 }), {
  vertex: { ...STANDS, '#include <common>': '#include <common>\nvarying vec3 vG,vUp;attribute float rim;varying float vRim;', '#include <begin_vertex>': `${STANDS['#include <begin_vertex>']}\nvRim=rim;` },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vUp;varying float vRim;uniform mat3 normalMatrix;${NOISE}${DAWN}vec2 gSlope;
      vec4 stoneAt(vec2 p){vec2 i=floor(p),f=fract(p);vec4 top=vec4(1.,0.,0.,0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;float n=h21(c+.7),t=n*43.;vec2 o=f-g-vec2(h21(c+3.7),h21(c+9.1));
        o=vec2(o.x*cos(t)+o.y*sin(t),o.y*cos(t)-o.x*sin(t))*vec2(1.,1.25+.6*fract(n*7.));float corner=1.+.16*sin(atan(o.y,o.x)*3.+n*50.)+.1*sin(atan(o.y,o.x)*5.+n*90.);float d=length(o)*corner/(.1+.46*n*n);if(d<top.x)top=vec4(d,n,f-g-vec2(h21(c+3.7),h21(c+9.1)));}return top;}
      float heaped(vec2 p){vec2 w=p+vec2(vn(p*.5),vn(p*.5+9.))*2.2;float r=sin(w.x*7.+w.y*2.4)*.5+.5;float run=abs(vn(vec2(w.x*.34+w.y*.12,w.y*.07))-.5);
        return r*.03*smoothstep(.34,.66,vn(p*.16+30.))-.05*smoothstep(.07,.0,run)+.1*vn(p*.8)+.03*vn(p*3.1);}`,
    '#include <color_fragment>': `#include <color_fragment>
      {vec2 p=vG.xz;float a=max(length(dFdx(p)),length(dFdy(p)));if(vRim<.96&&vRim+(vn(p*1.3)-.5)*.5+(vn(p*5.)-.5)*.3<.42)discard;
      float trodden=clamp(vRim-1.,0.,1.),big=vn(p*.16),mid=vn(p*.7+5.),near=clamp(1.3-a*3.,0.,1.),close=clamp(1.2-a*30.,0.,1.);
      vec2 w=p+vec2(vn(p*.5),vn(p*.5+9.))*2.2;float run=smoothstep(.07,.0,abs(vn(vec2(w.x*.34+w.y*.12,w.y*.07))-.5));
      vec3 c=diffuseColor.rgb*(.74+.26*big+.28*mid);c=mix(c,c*vec3(1.13,1.06,1.),run*.7);c*=.9+.2*vn(p*3.1);
      float grit=vn(p*61.)*.6+vn(p.yx*117.+3.)*.4;c*=mix(1.,.58+.84*grit,close);c*=mix(1.,.84+.32*vn(p*19.),clamp(1.25-a*9.,0.,1.));
      c=mix(c,diffuseColor.rgb*vec3(1.1,1.07,1.02)*(.9+.16*vn(p*2.3)),trodden*.75);float e=max(.05,a*.7),h=heaped(p);gSlope=vec2(heaped(p+vec2(e,0.))-h,heaped(p+vec2(0.,e))-h)/e*near;
      // gravel lies only where water has carried it, along the runnels and in a few flat spots, and is of every size
      float wash=max(smoothstep(.2,.03,abs(vn(vec2(w.x*.34+w.y*.12,w.y*.07))-.5))*.8,smoothstep(.66,.8,vn(p*.21+60.)));
      for(int k=0;k<2;k++){float s=k<1?6.:15.;float clear=clamp(1.4-a*s*3.2,0.,1.)*wash;if(clear>.01){vec4 t=stoneAt(p*s+float(k)*7.);float here=step(k<1?.86:.55,t.y)*smoothstep(.25,.6,clear)*(1.-trodden);
        float in_=smoothstep(1.,.8,t.x)*here;c=mix(c,diffuseColor.rgb*mix(vec3(.74,.7,.68),vec3(1.12,1.05,.98),fract(t.y*37.))*(.86+.24*vn(p*23.)),in_*.75);c*=1.-.16*smoothstep(1.4,.95,t.x)*here*(1.-in_);
        gSlope-=normalize(t.zw+1e-4)*t.x*t.x*in_*.6;}}
      // somebody has come this way: a print for each step, left and right of a line
      vec2 o=p-vec2(${VISITOR.u.toFixed(1)},${VISITOR.v.toFixed(1)}),walk=vec2(-.72,-.69);float on=dot(o,walk),by=dot(o,vec2(walk.y,-walk.x));
      vec2 q=p-vec2(-20.,27.);float far_=dot(q,vec2(.985,.17)),off_=dot(q,vec2(-.17,.985))-sin(far_*.21)*1.5;
      for(int k=0;k<2;k++){vec2 t=k<1?vec2(on,by):vec2(far_,off_);float stride=k<1?.72:.62;if(t.x<.2||t.x>(k<1?6.:31.)||abs(t.y)>.4)continue;float n=floor(t.x/stride);vec2 f=vec2(t.x-(n+.5)*stride,t.y-(mod(n,2.)-.5)*.24);
        float d=length(f*vec2(1.,2.3+f.x*3.))/.15,in_=smoothstep(1.,.7,d);c*=1.-.2*in_*near;gSlope+=f*vec2(1.,2.)*(in_*4.-smoothstep(1.6,1.1,d)*(1.-in_)*2.5)*near;}
      diffuseColor.rgb=c;}`,
    '#include <normal_fragment_maps>': 'normal=normalize(normalMatrix*normalize(normalize(vUp)+vec3(-gSlope.x,0.,-gSlope.y)));',
    ...SUN,
    '#include <lights_fragment_begin>': `${ASK}#include <lights_fragment_begin>`,
  },
})

/** Whatever grows here: bark and hard thin blades, which let a little of a low sun through. Lit by the way its points say, from either side. */
export const growth = () => finish('growth', new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: DoubleSide, envMapIntensity: 0.9 }), {
  vertex: STANDS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vUp;${SOLID}${DAWN}`,
    ...SUN,
    // the bark is cut into small hard plates, in lines that run up it
    '#include <color_fragment>': `#include <color_fragment>\n{float a=length(fwidth(vG)),near=clamp(1.3-a*10.,0.,1.);if(near>0.){float plates=n3(vG*vec3(31.,11.,31.)),fine=n3(vG*vec3(74.,19.,74.));diffuseColor.rgb*=mix(1.,(.66+.46*smoothstep(.2,.65,plates))*(.76+.48*fine),near);}}`,
    '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
    '#include <lights_fragment_begin>': `${ASK}#include <lights_fragment_begin>`,
    '#include <lights_fragment_end>': `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      {float through=pow(max(0.,dot(directionalLights[0].direction,-normalize(vViewPosition))),3.);reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.1,1.,.45)*directionalLights[0].color*through*.045*gDawn;}
      #endif`,
  },
})

/** All that is indoors, by the light of a lamp that stands at the front and a strip that washes the back. `vRoom` is where a dot lies in the house. */
export const inside = ({ uLit, uTime }: { uLit: { value: number }; uTime: { value: number } }) => finish('inside', new MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: DoubleSide }), {
  uniforms: { uLit, uTime },
  vertex: STANDS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vUp;uniform float uLit,uTime;${NOISE}`,
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>
      {vec3 lamp=vec3(-1.3,2.35,.6)-vG,hung=vec3(-5.2,2.2,-.4)-vG;float a=1./(1.+dot(lamp,lamp)*.34),b=1./(1.+dot(hung,hung)*.16);vec3 n=normalize(vUp);a*=.45+.55*abs(dot(n,normalize(lamp)));b*=.5+.5*abs(dot(n,normalize(hung)));
      vec3 light=vec3(1.,.66,.36)*(a*1.1+b*.62+.1);vec3 fire=vec3(.35,1.45,.25)-vG;float warm=.5+.5*abs(dot(n,normalize(fire)));light+=vec3(1.,.4,.13)*warm*(.9+.1*sin(uTime*7.)*sin(uTime*4.3))*1.1/(1.+dot(fire,fire)*.8);
      if(n.y<-.5&&vG.z<-.2){vec2 p=vG.xz*1.9;float t=uTime*.5;p+=vec2(vn(p*1.7+t),vn(p*1.7-t+6.))*.5;float w=abs(vn(p*1.6+t)-vn(p.yx*2.1-t*.8+4.));light+=vec3(.3,.62,.66)*pow(smoothstep(.42,.0,w),2.)*.2*smoothstep(-.2,-1.2,vG.z);}
      // the water of the pool, lit from below its far rim
      if(n.y>.5&&vG.y<.607){vec2 p=vG.xz*2.3;float t=uTime*.4,w=abs(vn(p+t)-vn(p.yx*1.3-t+4.));light=vec3(.2,.48,.5)*.66*(.4+.8*smoothstep(.3,.0,w)+.5*smoothstep(-1.6,-3.,vG.z));}
      totalEmissiveRadiance+=diffuseColor.rgb*light*uLit;}`,
  },
})

/** What gives light itself: the strip under the slab, the shade of a lamp, lit water. Its colour is its light. */
export const lit = ({ uLit }: { uLit: { value: number } }) => finish('lit', new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: DoubleSide }), {
  uniforms: { uLit },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uLit*1.5;' },
})
