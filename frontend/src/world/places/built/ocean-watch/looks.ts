import { DoubleSide, type IUniform, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import { LAGS, LIES, RIDES, SWELL } from './swell'

// What only this place is made of: its ship's paint, whale skin, the blow, the island and its cloud. The sea has a file of its own.

type Time = IUniform<number>
const METRES = { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vG;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vG=position;' }
const num = (value: number) => value.toFixed(4)

/** Paint on steel that has been at sea: rain streaks under every edge, and a little rust in them. */
const painted = (name: string, plates: string) => finish(name, new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, envMapIntensity: 0.9, side: DoubleSide }), {
  vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float near=clamp(1.3-fwidth(vM.x)*6.,0.,1.);float s=vn(vec2((vG.x+vG.z)*3.1,vG.y*.35))*.6+vn(vG.xz*.9+vG.y*.4)*.4;
      float streak=smoothstep(.72,.95,vn(vec2((vG.x-vG.z)*5.3,vG.y*.22+3.)))*near;diffuseColor.rgb*=.9+.16*s;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.72,.6),streak*.45);${plates}}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.25*(vn(vG.xz*1.3+vG.y)-.5),.2,1.);',
  },
})

export const paintwork = () => painted('paintwork', '')
/** The same on her side, where the plates are welded to one another and the salt dries above the water. */
export const plates = () => painted('plates', `vec2 q=vec2(vM.x/3.1+.5*mod(floor(vM.y/1.45),2.),vM.y/1.45);vec2 c=abs(fract(q)-.5),a=fwidth(q);float weld=max(smoothstep(.5-a.x*1.2-.006,.5,c.x),smoothstep(.5-a.y*1.2-.012,.5,c.y))*clamp(1.3-a.y*9.,0.,1.);
  diffuseColor.rgb*=.86+.3*h21(floor(q))*.6+.1*vn(vM*vec2(.4,1.1));diffuseColor.rgb*=1.-.3*weld;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.36,.38),.22*smoothstep(1.9,.3,vM.y)*smoothstep(.45,.75,vn(vec2(vM.x*1.3,vM.y*.5))));`)

/** Whatever shines by itself once the lamps are lit: lenses, strips, and rooms with a light on. */
export const glow = (uLit: Time) => finish('glow', new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), {
  uniforms: { uLit },
  fragment: {
    '#include <common>': '#include <common>\nuniform float uLit;',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.46)*(uLit*.85+.06);',
  },
})

/** Paint and cloth that float: the buoy. */
export const afloat = (uTime: Time) => finish('afloat', new MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), { uniforms: { uTime }, vertex: RIDES, fragment: { '#include <common>': '#include <common>\nvarying vec3 vG;varying vec2 vM;varying float vDry;' } })

/** A sperm whale's skin: smooth and scarred on the head, wrinkled like a dried plum behind it, and wet. Its metres run along it from the tail, 0 to 1,
 * and round it from its back. Her scars are a few lines and the round marks of suckers. Water runs off her in sheets that part into threads, and the lowest
 * hand's breadth of her is never dry. */
export const hide = (uTime: Time) => finish('hide', new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, envMapIntensity: 0.9 }), {
  uniforms: { uTime }, vertex: LIES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG;varying float vDry;uniform float uTime;${NOISE}
      float run0(vec2 m){return vn(m*vec2(60.,25.))*3.;}
      float behind(vec2 m){return 1.-smoothstep(.52,.74,m.x+(vn(m*vec2(13.,11.))-.5)*.16);}
      float plum(vec2 m){float a=vn(vec2(m.x*74.+vn(m*vec2(19.,13.))*2.,m.y*15.)),c=vn(vec2(m.x*190.,m.y*34.+a*2.));return (abs(a-.5)*1.5+abs(c-.5)*.7)*behind(m)+vn(m*vec2(30.,20.))*.08+vn(m*vec2(420.,200.))*.012;}
      float scars(vec2 m){float s=0.;for(int i=0;i<7;i++){float n=float(i);vec2 o=m-vec2(.66+.28*h21(vec2(n,2.)),.07+.2*h21(vec2(n,5.)));float a=h21(vec2(n,8.))*3.1;o*=vec2(11.5,5.7);o=vec2(o.x*cos(a)+o.y*sin(a),o.y*cos(a)-o.x*sin(a));
        float l=.22+.4*h21(vec2(n,3.)),y=o.y-.12*o.x*o.x-.02*sin(o.x*5.+n);float one=1.-smoothstep(.001,.011,abs(y)),two=1.-smoothstep(.001,.008,abs(y-.035-.03*h21(vec2(n,1.))));s=max(s,max(one,two*.6*step(.5,h21(vec2(n,9.))))*(1.-smoothstep(l*.6,l,abs(o.x)))*smoothstep(.25,.6,vn(o*vec2(9.,30.)+n)));
        vec2 r=o-vec2(l*.5,.13);s=max(s,.4*(1.-smoothstep(.002,.009,abs(length(r)-.022)))*vn(r*40.+n));}return s*smoothstep(.016,.05,length((m-vec2(.728,.272))*vec2(1.,.5)));}`,
    '#include <color_fragment>': `#include <color_fragment>
      float wet=0.,foam=0.;{float near=clamp(1.4-fwidth(vM.x)*120.,0.,1.);float n=vn(vM*vec2(14.,6.))*.6+vn(vM*vec2(50.,22.))*.4;diffuseColor.rgb*=.7+.5*n;float close=clamp(1.5-fwidth(vM.x)*900.,0.,1.);diffuseColor.rgb*=1.+close*(.2*(vn(vM*vec2(260.,110.))-.5)+.2*(vn(vM*vec2(900.,420.))-.5)-.14*smoothstep(.74,.86,vn(vM*vec2(420.,200.)+4.)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.39),scars(vM)*.55*clamp(1.5-fwidth(vM.x)*420.,0.,1.));diffuseColor.rgb*=1.-.4*near*(1.-smoothstep(.0,.13,plum(vM)))*behind(vM);
      float run=vn(vec2(vM.x*58.+vn(vM*vec2(40.,40.))*1.2,vM.y*5.-uTime*.35))*.6+vn(vec2(vM.x*190.+run0(vM),vM.y*9.-uTime*.7))*.4;wet=smoothstep(.34,.66,run+.12*(vn(vM*vec2(500.,60.))-.5));
      float along=vM.x*34.,froth=vn(vec2(along,vDry*5.+uTime*.2))*.4+vn(vec2(along*3.1,vDry*13.))*.3+vn(vec2(along*11.,vDry*40.))*.3*near+.15*(1.-near);foam=(1.-smoothstep(-.02,.035,vDry+.24*(froth-.5)-.01))*smoothstep(.25,.6,froth)*.75+.12*smoothstep(.62,.8,run)*smoothstep(.45,.7,froth)*(1.-smoothstep(.05,.45,vDry))*near;
      diffuseColor.rgb*=mix(1.,.72,max(wet,1.-smoothstep(.05,.4,vDry)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.74,.76),clamp(foam,0.,.85));}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.52,.25,wet),.9,clamp(foam,0.,1.));',
    '#include <normal_fragment_maps>': `#include <normal_fragment_maps>\n{float e=.0016,o=plum(vM);vec2 g=vec2(plum(vM+vec2(e,0.))-o,plum(vM+vec2(0.,e*2.))-o)*clamp(1.3-fwidth(vM.x)*420.,0.,1.)*mix(.8,.45,wet);
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec2 mx=dFdx(vM),my=dFdy(vM);float det=mx.x*my.y-mx.y*my.x;if(abs(det)>1e-12){vec3 T=normalize((dx*my.y-dy*mx.y)*sign(det)),B=normalize((dy*mx.x-dx*my.x)*sign(det));normal=normalize(normal-(T*g.x+B*g.y));}}`,
  },
})

/** Her eye, wet and lying with her in the swell. What is white in it is a glint. */
export const lens = (uTime: Time) => finish('lens', new MeshStandardMaterial({ vertexColors: true, roughness: 0.12, envMapIntensity: 0.7 }), {
  uniforms: { uTime }, vertex: LIES, fragment: { '#include <common>': '#include <common>\nvarying vec3 vG;varying vec2 vM;varying float vDry;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.9,.78)*step(.8,diffuseColor.b);' },
})

/** Breath and spray: fine white mist, which the low sun only touches. `puff` is which corner, how large, and a number of its own; `thick` how much of it is left. */
export const blow = (uTime: Time, uLit: Time) => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime, uLit },
  vertexShader: `attribute vec4 puff;attribute float thick;uniform float uTime;varying vec2 vQ;varying float vOwn,vThick;${SWELL}
    void main(){vQ=puff.xy;vOwn=puff.w;vThick=thick;vec3 p=position;p.y+=swell(position.xz,uTime).x*${num(LAGS)};p.xz+=vec2(sin(uTime*.7+vOwn*40.),cos(uTime*.55+vOwn*23.))*.07*puff.z;
      vec4 c=modelViewMatrix*vec4(p,1.);float s=length(modelViewMatrix[0].xyz);c.xy+=puff.xy*puff.z*s;gl_Position=projectionMatrix*c;}`,
  fragmentShader: `varying vec2 vQ;varying float vOwn,vThick;uniform float uTime,uLit;${NOISE}
    void main(){float d=length(vQ);vec2 q=vQ*2.1+vOwn*57.;float n=vn(q+vec2(0.,uTime*.25))*.5+vn(q*2.7-uTime*.3)*.3+vn(q*7.)*.2;float a=1.-smoothstep(.05,.95,d+(n-.5)*.95);
      a=clamp(a*a*(.05+.3*vThick*vThick),0.,1.);vec3 c=mix(vec3(.9,.94,.98),vec3(.86,.78,.76)+vec3(.1,.02,-.04)*n,uLit)*(.84+.24*n);gl_FragColor=vec4(c,a);}`,
})

/** The island: black lava at the sea, small green fields behind dark walls, woods and heath, and bare brown lava at the top. `metres` is the height and how far inland. */
export const island = () => finish('island', new MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.5 }), {
  vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG;${NOISE}`,
    '#include <color_fragment>': `{float y=vM.x;vec2 p=mat2(.94,.34,-.34,.94)*vG.xz;float big=vn(p*.0017)*.55+vn(p*.0049)*.3+vn(p*.013)*.15;
      vec2 f=p/vec2(150.,105.);f.x+=vn(vec2(floor(f.y)*3.,1.))*2.;vec2 i=floor(f),c=fract(f);float own=h21(i);float wall=step(min(min(c.x,1.-c.x)*1.6,min(c.y,1.-c.y)),.085);
      vec3 field=mix(vec3(.085,.15,.048),vec3(.17,.205,.075),own);field=mix(field,vec3(.05,.085,.032),step(.76,h21(i+7.)));field=mix(field,vec3(.035,.05,.028),wall*.75);
      vec3 wood=mix(vec3(.028,.052,.022),vec3(.075,.105,.045),vn(p*.0062+3.)*.6+vn(p*.021)*.4),heath=mix(vec3(.075,.095,.045),vec3(.12,.115,.062),vn(p*.008)),bare=mix(vec3(.115,.078,.07),vec3(.19,.135,.122),vn(p*vec2(.011,.011))*.6+vn(p*.03)*.4);
      vec3 k=mix(field,wood,smoothstep(170.,300.,y+(big-.5)*300.));k=mix(k,heath,smoothstep(720.,1000.,y+(big-.5)*420.));k=mix(k,bare,smoothstep(1250.,1750.,y+(big-.5)*560.));
      k=mix(vec3(.022,.019,.018),k,smoothstep(16.,34.,y+(vn(p*.02)-.5)*26.));k=mix(vec3(.6,.63,.66),k,smoothstep(1.5,4.5,y+(vn(p*.012)-.35)*5.));diffuseColor.rgb=k;}`,
    // the air between, thicker than the place's own haze, which has to leave the ship clear
    '#include <fog_fragment>': '#include <fog_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mix(.3,.36,smoothstep(4500.,14000.,length(vG.xz)))+.14*smoothstep(260.,0.,vM.x));',
  },
})

/** The cloud that lies round the mountain: thin at its edges, flat underneath. Its metres run along it and up it, 0 to 1. */
export const cloud = (uTime: Time, uLit: Time) => finish('cloud', new MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, depthWrite: false, side: DoubleSide }), {
  uniforms: { uTime, uLit }, vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG;uniform float uTime;uniform float uLit;${NOISE}`,
    '#include <color_fragment>': `{vec2 q=vec2(vM.x*17.+uTime*.004,vM.y*2.3);float n=vn(q)*.5+vn(q*2.3+4.)*.27+vn(q*5.1)*.15+vn(q*11.)*.08;float up=vM.y;
      float a=smoothstep(.0,.16,up+(n-.5)*.14)*smoothstep(1.,.35,up+(.5-n)*1.25)*smoothstep(0.,.16,vM.x)*smoothstep(1.,.84,vM.x);diffuseColor.rgb=vec3(.8+.2*n);diffuseColor.a=a*smoothstep(.25,.6,n+.1)*.8;}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.16,.19,.23),vec3(.42,.2,.17),uLit)*(.55+.6*vM.y);',
  },
})

/** Shearwaters, gliding in one great ring low over the swell, which lifts them as it lifts the sea. Each leans as it goes. */
export const birds = (uTime: Time) => finish('birds', new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': `#include <common>\nattribute vec2 metres;uniform float uTime;${SWELL}vec2 round_(vec2 p){float a=uTime*.085;return vec2(p.x*cos(a)+p.y*sin(a),p.y*cos(a)-p.x*sin(a));}`,
    '#include <beginnormal_vertex>': '#include <beginnormal_vertex>\nobjectNormal.xz=round_(objectNormal.xz);',
    '#include <begin_vertex>': '#include <begin_vertex>\ntransformed.xz=round_(position.xz);transformed.y+=swell(transformed.xz,uTime).x+.5*sin(uTime*.5+metres.x*9.)+metres.y*.1*sin(uTime*1.1+metres.x*20.);',
  },
})
