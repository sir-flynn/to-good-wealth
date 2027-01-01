import { DoubleSide, LessDepth, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE, type Shared } from '../../kit/finishes/patch'
import { FROM, PATH, SPEED, STILL, TO } from './path'

// The horses in motion. Each is set down where it is at one moment, `STILL`, and the card moves it on from there along the gallop's own formula.

const float = (value: number) => (Number.isInteger(value) ? `${value}.` : `${value}`)
const spots = (list: readonly (readonly number[])[]) => list.map(([y, z]) => `vec2(${float(y)},${float(z)})`).join(',')

/** Where somebody is now who was set down there: how far along, how far aside, how far in the stride, and how large, as they come and go at the ends. */
const NOW = `uniform float uTime;${PATH}
  vec4 nowOf(vec3 spot){float gone=(uTime-${float(STILL)})*${float(SPEED)},u=${float(FROM)}+mod(spot.x-(${float(FROM)})+gone,${float(TO - FROM)});
    return vec4(u,spot.z-gallop(spot.x).z,fract((spot.x*.3+gone)/5.7+fract(sin(spot.x*129.898e-1)*437585.453e-1)),smoothstep(0.,22.,u-(${float(FROM)}))*smoothstep(0.,22.,${float(TO)}-u));}`

/** How the joints of a horse bend, and its rider with them. Limbs and joints are those of horse.ts; angles are positive for what swings back. */
const bending = (hind: readonly (readonly number[])[], fore: readonly (readonly number[])[], neck: readonly number[]) => `attribute vec2 joint;
  void turnAbout(inout vec2 p,inout vec2 n,vec2 o,float a){float c=cos(a),s=sin(a);p-=o;p=o+vec2(p.x*c-p.y*s,p.x*s+p.y*c);n=vec2(n.x*c-n.y*s,n.x*s+n.y*c);}
  void stride(inout vec3 at,inout vec3 to,float cycle){vec2 p=at.yz,n=to.yz;float limb=joint.x,j=joint.y,wave=628.318e-2*cycle;
    if(limb>.5&&limb<4.5){bool behind=limb<2.5;float f=wave-628.318e-2*(limb<1.5?0.:limb<2.5?.13:limb<3.5?.44:.58),s=sin(f),up=max(0.,cos(f)),down=max(0.,-cos(f));
      vec2 o[4];vec4 a;
      if(behind){o=vec2[4](${spots(hind)});a=vec4(-.16-.44*s,.1+.95*up*up-.12*s,-.05-1.05*up*up,-.45*down+.95*up);}
      else{o=vec2[4](${spots(fore)});a=vec4(-.02-.26*s,-.1-.42*s-.35*up,.02+1.65*pow(up,1.4),-.4*down+.9*up);}
      turnAbout(p,n,o[3],a.w*clamp(j-2.,0.,1.));turnAbout(p,n,o[2],a.z*clamp(j-1.,0.,1.));turnAbout(p,n,o[1],a.y*clamp(j,0.,1.));turnAbout(p,n,o[0],a.x*clamp(j+1.,0.,1.));}
    if(limb>4.5&&limb<5.5)turnAbout(p,n,vec2(${neck.map(float).join(',')}),j*(.05+.09*sin(wave+2.2)));
    if(limb>5.5&&limb<6.5)turnAbout(p,n,vec2(1.5,-.95),j*.16*sin(wave+1.));
    float rock=.045*sin(wave+.6);if(limb<6.5)turnAbout(p,n,vec2(1.3,0.),rock);else p+=vec2(.02*sin(wave+2.),.03*sin(wave));
    p.x+=-.1+.055*sin(wave+3.6);at=vec3(at.x,p);to=vec3(to.x,n);}`
const LAID = `vec3 gWay,gSide,gUp;
  vec3 laidOn(vec4 now,inout vec3 to,vec3 p){gWay=along(now.x);gSide=normalize(vec3(gWay.z,0.,-gWay.x));gUp=cross(gWay,gSide);p*=now.w;to=gSide*to.x+gUp*to.y+gWay*to.z;
    return gallop(now.x)+gSide*(p.x-now.y)+gUp*p.y+gWay*p.z;}`

export interface Joints { hind: readonly (readonly number[])[]; fore: readonly (readonly number[])[]; neck: readonly number[] }

/** Horse and rider. */
export const runner = (uTime: Shared[string], { hind, fore, neck }: Joints) => finish('curtain of horses', new MeshStandardMaterial({ vertexColors: true, roughness: 0.58, envMapIntensity: 0.9 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': `#include <common>\n${NOW}\n${bending(hind, fore, neck)}\n${LAID}vec3 gAt;`,
    '#include <beginnormal_vertex>': `#include <beginnormal_vertex>\n{vec4 now=nowOf(instanceMatrix[3].xyz);gAt=position;stride(gAt,objectNormal,now.z);gAt=laidOn(now,objectNormal,gAt)-instanceMatrix[3].xyz;}`,
    '#include <begin_vertex>': '#include <begin_vertex>\ntransformed=gAt;',
  },
})

/** The land beside the gallop, near enough for a shadow to lie on: see land.ts. */
const LIE = `float lieAt(vec2 q){float aside=q.y-gallop(q.x).z,c=climbAt(q.x);float land=-2.6*smoothstep(34.,66.,q.y)+(c+.75)*smoothstep(0.,60.,length(vec2(max(0.,abs(q.x)-24.),max(0.,q.y-34.))));
  float wide=aside<0.?9.+30.*smoothstep(24.,60.,abs(q.x)):34.;return mix(land,c-.02,1.-smoothstep(3.6,wide,abs(aside)));}`

/** Their shadows, thrown along the sun on to sand and grass, for the shadows of the place are drawn once and stand still. Every dot is darkened once, however many limbs are over it. */
export const shade = (uTime: Shared[string], { hind, fore, neck }: Joints, corners: number) => finish('curtain of shade', new MeshStandardMaterial({ color: '#0b0d12', roughness: 1, envMapIntensity: 0, transparent: true, opacity: 0.56, depthFunc: LessDepth, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': `#include <common>\n${NOW}\n${bending(hind, fore, neck)}\n${LAID}vec3 gAt;float climbAt(float u){return gallop(u).y;}${LIE}
      struct DirectionalLight{vec3 direction;vec3 color;};uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];`,
    '#include <beginnormal_vertex>': `#include <beginnormal_vertex>\n{vec4 now=nowOf(instanceMatrix[3].xyz);gAt=position;stride(gAt,objectNormal,now.z);gAt=laidOn(now,objectNormal,gAt);
      vec3 sun=normalize(normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz)*mat3(modelMatrix));sun.y=max(sun.y,.12);vec2 q=gAt.xz;float y=gallop(now.x).y;
      for(int i=0;i<3;i++){q=gAt.xz-sun.xz*max(0.,gAt.y-y)/sun.y;y=lieAt(q);}
      gAt=vec3(q.x,y+.15+.05*(1.-float(gl_VertexID)/${float(corners)}),q.y)-instanceMatrix[3].xyz;objectNormal=vec3(0.,1.,0.);}`,
    '#include <begin_vertex>': '#include <begin_vertex>\ntransformed=gAt;',
  },
})

/** Sand thrown up behind their hooves, and the breath that stands before their heads on a cold morning. */
export const thrown = (uTime: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime },
  vertexShader: `attribute vec3 puff;varying vec2 vQ;varying vec3 vT;${NOW}\n${LAID}
    void main(){vec4 now=nowOf(instanceMatrix[3].xyz);vec3 n=vec3(0.,1.,0.);float own=puff.z,t=fract(uTime*(own>50.?.55:1.5)+own*.377+now.z);float a=fract(own*.618)*2.-1.,b=fract(own*.271);
      vec3 p=own>50.?vec3(a*.1,1.42+t*.25,2.05+t*.5):vec3(a*(.2+t*.5),.03+t*(1.5+b*1.6)*.62-t*t*1.25,(fract(own*.5)<.3?.3:-.95)-t*(1.6+b*1.6));
      vec4 at=modelViewMatrix*vec4(laidOn(now,n,p),1.);at.xy+=puff.xy*(own>50.?.12+.34*t:.06+.24*t)*now.w*length(modelViewMatrix[0].xyz);vQ=puff.xy;vT=vec3(t,own,now.w);gl_Position=projectionMatrix*at;}`,
  fragmentShader: `varying vec2 vQ;varying vec3 vT;${NOISE}void main(){float d=length(vQ);bool breath=vT.y>50.;float grain=vn(vQ*(breath?1.5:5.)+vT.y*3.);float a=smoothstep(1.,.1,d+(grain-.5)*(breath?.5:1.1))*(1.-vT.x)*smoothstep(0.,.08,vT.x)*vT.z;
    gl_FragColor=vec4(breath?vec3(1.,.94,.82):vec3(.92,.66,.4),a*(breath?.42:.5));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
})
