import { AdditiveBlending, DoubleSide, FrontSide, MeshStandardMaterial, ShaderMaterial, type Side } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'

// The rose stone of Petra, drawn where it lies in the rock and not along each face: its bands run on from the cliff into the front that was cut
// from it. Nothing here needs more of a shape than its points, the way they face and their colour.

/**
 * Noise in the rock: x is its value, and the rest its slope, so that a light from the side finds the grain. `t3` is the same turned askew, so that
 * no line of it runs upright or level. It goes from cell to cell by whole numbers, or the two sides of a cell would not meet.
 */
const IN_ROCK = `${NOISE}varying vec3 vP;uniform mat3 normalMatrix;vec3 gSlope;
  const mat3 TURNED=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
  vec4 n3(vec3 p){vec3 i=floor(p),f=p-i,u=f*f*(3.-2.*f),d=6.*f*(1.-f);vec2 q=i.xy+i.z*vec2(37.,17.),r=q+vec2(37.,17.);
    float a=h21(q),b=h21(q+vec2(1,0)),c=h21(q+vec2(0,1)),e=h21(q+vec2(1,1)),g=h21(r),h=h21(r+vec2(1,0)),k=h21(r+vec2(0,1)),m=h21(r+vec2(1,1));
    float x=b-a,y=c-a,z=g-a,xy=a-b-c+e,yz=a-c-g+k,zx=a-b-g+h,xyz=-a+b+c-e+g-h-k+m;
    return vec4(a+x*u.x+y*u.y+z*u.z+xy*u.x*u.y+yz*u.y*u.z+zx*u.z*u.x+xyz*u.x*u.y*u.z,d*vec3(x+xy*u.y+zx*u.z+xyz*u.y*u.z,y+yz*u.z+xy*u.x+xyz*u.z*u.x,z+zx*u.x+yz*u.y+xyz*u.x*u.y));}
  vec4 t3(vec3 p){vec4 n=n3(TURNED*p);return vec4(n.x,n.yzw*TURNED);}`

const rock = (name: string, side: Side, roughness: number, pixels: string, /** How much each face keeps to itself, and is not rounded into the next. */ hard = 0) => finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness, side, shadowSide: DoubleSide, envMapIntensity: 0.9 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec3 vP;', '#include <begin_vertex>': '#include <begin_vertex>\nvP=position;' },
  fragment: {
    '#include <common>': `#include <common>\n${IN_ROCK}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float across_=length(dFdx(vP)),up_=length(dFdy(vP)),dot_=mix(min(across_,up_),max(across_,up_),.4)*1.35;${pixels}}`,
    // ten metres go to a unit of the scene, and so the slopes come out ten times too long
    '#include <normal_fragment_maps>': `{${hard ? `normal=normalize(mix(normal,normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),${hard}));` : ''}vec3 g=normalMatrix*gSlope*.1;normal=normalize(normal-g+dot(g,normal)*normal);}`,
  },
})

/**
 * The living rock: beds with hard edges, broken into blocks that each lie a little askew, dark streaks where the rain runs, and here and there the
 * swirls of red, cream, mauve and ochre that Petra is known for, most of all in the gorge.
 */
export const cliff = () => rock('cliff', FrontSide, 0.95, `float near=clamp(1.3-dot_*2.2,0.,1.),close_=clamp(1.2-dot_*9.,0.,1.),tiny=clamp(1.2-dot_*22.,0.,1.);vec4 chip=t3(vP*17.);float grit=mix(.5,chip.x,tiny);float w=n3(vP*vec3(.06,.05,.06)).x;float e=vP.y+w*11.;
  vec4 shelf=n3(vec3(vP.x*.19,e*.62,vP.z*.19)),grain=t3(vP*vec3(1.1,1.9,1.1)),fine=t3(vP*5.3+grain.yzw*.8);float b=vn(vec2(e*.31,w*4.)),c=vn(vec2(e*1.9,w*9.+3.)),lie=vP.x*.47-vP.z*.43;
  float gorge=smoothstep(43.,49.,vP.z)*smoothstep(12.,7.,abs(vP.x-3.)),swirl=max(smoothstep(.5,.72,vn(vec2(lie*.11+7.,vP.y*.07))),gorge),s=(e*.8+shelf.x*3.4+w*5.)*(1.+gorge*.7)+grain.x*.35,hue=vn(vec2(s,w*3.)),thin=vn(vec2(s*5.3,w*9.)),line=mix(.5,vn(vec2(s*23.,w*9.)),close_);
  float bed=e*.71+shelf.x*1.1+grain.x*.14,part=abs(fract(bed)-.5),cut=smoothstep(.02+.09*grain.x+dot_*.5,.0,part)*smoothstep(.45,.68,vn(vec2(floor(bed)*3.7+(vP.x-vP.z)*.21,(vP.x+vP.z)*.24)))*clamp(1.2-dot_*1.4,0.,1.);
  vec2 block=vec2(floor(bed+.5),0.);float joint=lie*(.5+h21(block+3.)*.7)+h21(block)*9.+grain.x*.1;block.y=floor(joint);float lot=h21(block),broken=smoothstep(.35,.65,vn(vec2(lie*.16,vP.y*.11+4.)))*(1.-.7*gorge),gap=smoothstep(.03+dot_*.4,0.,abs(fract(joint+.5)-.5))*broken*step(.45,lot)*clamp(1.2-dot_*2.,0.,1.);
  float across=vP.x*.43+vP.z*.47,run=vn(vec2(across+shelf.x*.5,vP.y*.03+w*3.)),thread=vn(vec2(across*6.+grain.x*.4,vP.y*.05)),wet=smoothstep(.56,.74,run)*(.45+.55*smoothstep(.35,.6,thread));
  vec3 k=diffuseColor.rgb*mix(vec3(.76,.7,.72),vec3(1.24,1.2,1.15),b*.6+c*.4);
   vec3 band=mix(vec3(.84,.57,.53),vec3(1.15,1.24,.95),smoothstep(.34,.6,hue));band=mix(band,vec3(.78,.74,1.02),smoothstep(.6,.72,vn(vec2(s*.57+20.,w*5.))));band=mix(band,vec3(1.4,1.75,1.85),smoothstep(.66,.74,vn(vec2(s*1.27+50.,w*4.))));  k=mix(k,k*band*(.72+.3*mix(.5,thin,near)+.3*line),swirl*(.8+.2*gorge));k*=(1.-.4*max(cut,gap))*(1.+(lot-.5)*.26*broken);k=mix(k,k*vec3(.4,.38,.44),wet*.8*(1.-.5*gorge));
  float hole=smoothstep(.3,.16,n3(vec3(vP.x*.5,e*1.3,vP.z*.5)+31.).x+grain.x*.1)*near;k*=1.-.3*hole;diffuseColor.rgb=k*(.72+.26*shelf.x+.3*mix(.5,grain.x,near))*(.74+.52*mix(.5,fine.x,close_))*(.72+.56*grit);
  gSlope=shelf.yzw*vec3(.19,.62,.19)*.4+grain.yzw*vec3(1.1,1.9,1.1)*.19*near+fine.yzw*6.3*.03*close_+(vec3(lot,h21(block+5.),h21(block+11.))-.5)*.62*broken+chip.yzw*17.*.012*tiny;
  float split=smoothstep(.045+dot_*.8,.0,abs(t3(vP*vec3(1.3,.55,1.3)+fine.yzw*.06).x-.5))*smoothstep(.45,.6,shelf.x),pits=smoothstep(.36,.2,fine.x+grain.x*.25-.1)*smoothstep(.5,.65,hue)*close_;diffuseColor.rgb*=1.-.5*gorge*max(split*near,pits);
  float sheet=vP.y*2.6+grain.x*.7+shelf.x*5.+w*9.,leaf=fract(sheet),held=step(.42,h21(vec2(floor(sheet),floor(lie*1.1+h21(vec2(floor(sheet),3.))*6.))))*gorge*clamp(1.25-dot_*17.,0.,1.),under=smoothstep(.2+dot_*3.,.0,leaf)*held,over=smoothstep(.72,1.,leaf)*held;diffuseColor.rgb*=(1.-.5*under)*(1.+.24*over);gSlope.y+=(under-over)*.5;
  diffuseColor.rgb*=mix(1.,clamp(1.-dot(gSlope,vec3(.1,.75,-.8))*.9,.5,1.7),gorge);gSlope.y+=sign(fract(bed)-.5)*smoothstep(.16,.03,part)*cut*.5;diffuseColor.rgb*=clamp(1.-gSlope.y*.55,.62,1.3);`, 0.4)

/** Dressed rock: the same bands, all but rubbed away, with the marks of water low down and a little of the edge gone from everything. */
const dressed = (name: string, marks = '') => rock(name, DoubleSide, 0.9, `float near=clamp(1.3-dot_*4.,0.,1.),close_=clamp(1.2-dot_*12.,0.,1.);float w=n3(vP*vec3(.08,.05,.08)).x;float e=vP.y+w*6.;float b=vn(vec2(e*.55,w*4.)),c=vn(vec2(e*2.6,w*7.));
  vec4 grain=t3(vP*2.9),fine=t3(vP*8.+grain.yzw*1.2);float foot=smoothstep(7.5,.5,vP.y+(w-.5)*7.)*step(vP.z,2.4);
  vec3 k=diffuseColor.rgb*mix(vec3(.87,.8,.79),vec3(1.1,1.09,1.07),b*.6+c*.4);k=mix(k,mix(k,vec3(dot(k,vec3(.33)))*vec3(1.06,.9,.8),.42)*.82,foot*smoothstep(.35,.7,c)*.75);
  float stain=smoothstep(.5,.85,vn(vec2(vP.x*.8,vP.y*.05))*.7+w*.3);k*=1.-.2*stain;float pit=smoothstep(.68,.86,fine.x)*close_*(.35+foot);diffuseColor.rgb=k*(.91+.18*mix(.5,grain.x,near))*(1.-.2*pit);
  gSlope=grain.yzw*2.9*.022*near-fine.yzw*9.*(.004+.012*pit)*close_;${marks}`)
export const carved = () => dressed('carved')
/** The same where the masons left the marks of their picks: short slanting strokes in rows. */
export const tooled = () => dressed('tooled', `{float row=vP.y/.7+w*3.,lie=vP.x+vP.z;float way=mod(floor(row),2.)*2.-1.,q=lie*3.1+way*fract(row)*1.5+grain.x*4.,far=clamp(1.25-dot_*3.2,0.,1.)*smoothstep(.3,.7,vn(vec2(lie*.4,vP.y*.5)));
  diffuseColor.rgb*=1.-.1*far*smoothstep(.5,1.,abs(fract(q)-.5)*2.)*fine.x;gSlope+=vec3(1.,0.,1.)*sign(fract(q)-.5)*.07*far;}`)

/** Sand blown over fine gravel, trodden all over. */
export const sand = () => rock('sand', FrontSide, 1, `float near=clamp(1.3-dot_*3.,0.,1.),mid_=clamp(1.3-dot_*5.,0.,1.),close_=clamp(1.2-dot_*14.,0.,1.);vec4 a=n3(vP*.33),b=n3(vP*1.5+3.),c=n3(vP*vec3(4.3,1.,4.3));float chip=n3(vP*23.).x*.6+n3(vP*11.+5.).x*.4,trod=smoothstep(.42,.16,c.x);
  float path=smoothstep(4.5,1.5,abs(vP.x-2.6*smoothstep(10.,46.,vP.z))),wind=smoothstep(.45,.7,a.x)*(1.-path);vec2 q=vP.xz+b.yz*.12;float ripple=sin((q.x*.5+q.y)*17.+a.x*9.)*wind*mid_;
  vec2 step_=vP.xz*vec2(2.1,1.5)+vec2(floor(vP.z*1.5)*.37,0.),id=floor(step_),at_=fract(step_)-.5-(vec2(h21(id),h21(id+9.))-.5)*.5;at_=mat2(.92,.39,-.39,.92)*at_;float foot=length(at_*vec2(8.5,4.)),print_=step(.35,h21(id+4.))*(.35+.65*path)*mid_,sole=smoothstep(1.,.7,foot)*print_,rim=smoothstep(.35,.0,abs(foot-1.15))*print_;
  float stones=smoothstep(.74,.8,n3(vP*15.+b.x).x)*clamp(1.2-dot_*16.,0.,1.)*(1.-path*.7);
  diffuseColor.rgb*=(.8+.26*a.x+.18*mix(.5,b.x,near))*(1.+(chip-.5)*.55*close_)*(1.-.14*trod*near)*(1.-.2*sole+.1*rim)*(1.+.1*ripple)*(1.-.26*stones);gSlope=(b.yzw*1.5*.07+c.yzw*4.3*.028)*near;gSlope.xz+=at_*rim*1.5+vec2(.45,.9)*cos((q.x*.5+q.y)*17.+a.x*9.)*wind*mid_*.16;`)

/** What no light gets into: the rooms behind the doors. */
export const dark = () => new MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0 })

/** Wool, hide, leather and cloth, seen from either side. */
export const soft = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: DoubleSide, envMapIntensity: 0.9 })

/** Dust in the sunbeams that come over the edge of the cliffs. Its colours are no colours: red runs across a beam, and green up it. */
export const dust = (uTime: { value: number }) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uTime },
  vertexShader: 'attribute vec3 color;varying vec3 vQ,vP;void main(){vQ=color;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 vQ,vP;uniform float uTime;${NOISE}void main(){float a=sin(vQ.x*3.1416);a*=a*smoothstep(0.,.12,vQ.y)*smoothstep(1.,.45,vQ.y);float n=vn(vec2(vP.x*.35+uTime*.05,vP.y*.2-uTime*.03))*.6+vn(vec2(vP.x*1.1,vP.y*.5+uTime*.06))*.4;
    gl_FragColor=vec4(vec3(1.,.86,.7)*a*(.35+n)*vQ.z,1.);}`,
})
