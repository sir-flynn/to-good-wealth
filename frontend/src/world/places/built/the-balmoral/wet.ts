import { MeshStandardMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import { HALF, LAMPS, REGISTER, STREET, TOWER } from './measures'

// What one walks on, an hour after rain: asphalt, flagstones and setts that are still wet in places and there hold the sky, the hotel, the lit
// shops and every lamp as a long streak.

interface Shared { uLit: { value: number } }
const n = (value: number) => value.toFixed(2)
const lamps = LAMPS.map(([u, v]) => `vec2(${n(u)},${n(v)})`)

/** Finds what the light comes back from: where the mirrored way meets the walls round about, and how near it passes to each lamp. */
const MIRROR = `#include <emissivemap_fragment>
  {vec3 away=normalize((vec4(-normalize(vViewPosition),0.)*viewMatrix).xyz);vec3 go=normalize((vec4(away,0.)*modelMatrix).xyz);float dist=length(vViewPosition),flat_=pow(1.-clamp(-go.y,0.,1.),4.);
  vec2 stir=vec2(vn(vG.xz*3.1),vn(vG.zx*3.7+5.))-.5;go.xz+=stir*.06*clamp(7./dist,.08,1.);go.y=abs(go.y)+.002;vec3 seen=vec3(0.);float near=1e3;
  if(flat_*gWet>.004){
    float t=(${n(-HALF - 0.8)}-vG.x)/go.x,s=vG.z+go.z*t;if(go.x>.01&&t>0.&&abs(s)<${n(HALF)}){near=t;}
    t=(${n(-HALF - 0.8)}-vG.z)/go.z;float b=vG.x+go.x*t;if(go.z>.01&&t>0.&&t<near&&abs(b)<${n(HALF)}){near=t;s=b;}
    if(near<400.){float h=go.y*near,blur=.25+near*.012;float top=abs(s)<${n(TOWER.half + 0.5)}&&near==t?50.:30.;float wall=smoothstep(top+blur,top-blur,h)*smoothstep(${n(HALF)},${n(HALF - 4)},abs(s));
      float bay=smoothstep(.34+blur*.2,.2-blur*.1,abs(fract(s/3.2)-.5))*smoothstep(.42+blur*.1,.26,abs(fract((h-.6)/4.7)-.42));seen=wall*(vec3(.16,.13,.14)+vec3(1.,.56,.24)*uLit*(.10+.13*exp(-abs(h-7.)/6.)+.55*bay*step(.42,fract(sin(floor(s/3.2)*12.9+floor(h/4.7)*78.2)*43758.5))));}
    t=(${n(STREET.shops)}-vG.z)/go.z;b=vG.x+go.x*t;if(go.z<-.01&&t>0.&&t<near&&b<${n(REGISTER.middle - REGISTER.half - 8)}&&(b<-112.||b>-95.)){near=t;float h=go.y*t,blur=.2+t*.015;
      float pane=smoothstep(.5,.36-blur*.1,abs(fract(b/5.2)-.5));seen=vec3(.1,.085,.095)*smoothstep(22.,18.,h)+vec3(1.,.72,.42)*uLit*.8*pane*smoothstep(.3-blur,.9+blur,h)*smoothstep(3.3+blur,2.9-blur,h);seen*=smoothstep(${n(REGISTER.middle - REGISTER.half - 8)},${n(REGISTER.middle - REGISTER.half - 12)},b)*min(1.,t/14.);}
    vec2 way=normalize(go.xz);float rise=go.y/length(go.xz);
    for(int i=0;i<${lamps.length};i++){vec2 to=uPosts[i]-vG.xz;float along=dot(to,way);if(along<.5||along>150.)continue;float off=abs(to.x*way.y-to.y*way.x),h=rise*along,wide=.16+along*.013;if(off>wide*2.5||h>14.)continue;
      seen+=vec3(1.,.62,.3)*uLit*exp(-off*off/(wide*wide))*(.16*smoothstep(8.6,3.,h)+1.7*exp(-pow((h-8.)/(1.1+along*.03),2.)));}
  }
  totalEmissiveRadiance+=seen*gWet*(.05+.75*flat_);}`

const wet = (name: string, dry: number, pixels: string) => ({ uLit }: Shared) => finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: dry * 0.8, envMapIntensity: 0.42 }), {
  uniforms: { uLit },
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vG,vWay;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vG=position;vWay=normal;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG,vWay;uniform float uLit;uniform mat4 modelMatrix;float gWet;const vec2 uPosts[${lamps.length}]=vec2[${lamps.length}](${lamps.join()});${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float pool=vn(vG.xz*vec2(.11,.19)+3.)*.55+vn(vG.xz*.47)*.3+vn(vG.xz*1.9)*.15;gWet=.22+.78*smoothstep(.36,.72,pool);${pixels}diffuseColor.rgb*=1.-.26*gWet;}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.36,gWet*gWet);',
    '#include <normal_fragment_maps>': '#include <normal_fragment_maps>\n{vec2 w=(vec2(vn(vG.xz*7.),vn(vG.zx*7.+9.))-.5)*clamp(7./length(vViewPosition)-.06,0.,1.)*.04;normal=normalize(normal+(viewMatrix*vec4(w.x,0.,w.y,0.)).xyz);}',
    '#include <emissivemap_fragment>': MIRROR,
  },
})

/** Dark granite setts, a hand long, laid across the way the trams go. */
export const setts = wet('setts', 0.72, `vec2 q=vM/vec2(.13,.24);q.y+=.5*mod(floor(q.x),2.);vec2 c=fract(q);float a=max(fwidth(q.x),fwidth(q.y)*1.2),near=clamp(1.3-a*1.5,0.,1.);
  float j=smoothstep(.16+a*.4,.05,min(min(c.x,1.-c.x),min(c.y,1.-c.y)))*near;gWet*=1.-.5*j;diffuseColor.rgb*=(.84+.32*vn(vM*vec2(.5,.9)))*mix(1.,.72+.56*h21(floor(q)),near)*(1.-.5*j);`)

/** Asphalt, patched and darkened by tyres. */
export const tarmac = wet('tarmac', 0.86, `float f=clamp(1.-fwidth(vM.x)*14.,0.,1.);float lane=abs(fract(vM.y/3.6+.18)-.5),worn=smoothstep(.1,.2,lane)*smoothstep(.36,.26,lane);gWet=max(gWet,worn*.5);
  diffuseColor.rgb*=(.84+.2*vn(vM*vec2(.06,1.1))+.12*vn(vM*.35))*(1.-.1*worn)*mix(1.,.78+.44*h21(floor(vM*55.)),f*.7);`)

/** Flagstones of grey-brown Caithness slate, wide and narrow, with open joints, each lying a little otherwise than the next. */
export const flags = wet('flags', 0.66, `float r=floor(vM.y/.62);float w=.72+.6*h21(vec2(r,4.));vec2 q=vec2(vM.x/w+h21(vec2(r,1.))*7.,vM.y/.62);vec2 c=fract(q);vec2 a=vec2(fwidth(vM.x)/w,fwidth(vM.y)/.62);float near=clamp(1.3-max(a.x,a.y)*1.8,0.,1.);
  vec2 e=min(c,1.-c);float j=max(clamp(.5+(.018-e.x)/max(a.x,.004),0.,1.)*min(1.,.036/a.x),clamp(.5+(.018-e.y)/max(a.y,.004),0.,1.)*min(1.,.036/a.y))*near;float t=h21(floor(q));gWet*=mix(1.,.72+.36*t,near)*(1.-.5*j);gWet=min(gWet,1.);
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.8,.85,.92),vec3(1.14,1.07,.96),t),near)*(.88+.2*vn(vM*.5))*(.95+.1*vn(vM*6.))*(1.-.42*j);`)

/** Broad treads of pale granite, worn in the middle. */
export const wetslabs = wet('wetslabs', 0.7, `float x=vM.x/1.4+h21(vec2(floor(vM.y*3.),1.))*5.,a=fwidth(vM.x)/1.4,near=clamp(1.2-a*6.,0.,1.);float j=smoothstep(.012+a,.0,min(fract(x),1.-fract(x)))*near;gWet*=step(.5,abs(vWay.y));
  diffuseColor.rgb*=(.9+.16*vn(vM*2.3))*(.94+.12*h21(floor(vM*60.)))*mix(1.,.9+.2*h21(vec2(floor(x),2.)),near)*(1.-.4*j);`)
