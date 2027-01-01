import { DoubleSide, MeshStandardMaterial, type MeshStandardMaterialParameters } from 'three'
import { drawn as ofMetres } from '../../kit/finishes/drawn'
import { finish } from '../../kit/finishes/patch'
import { BEAM, CORNICE, DRAIN, FLOOR, STEPS } from './measures'

// What only this place is made of. All but the smooth ones read `metres` for their pattern, as the kit's do.

/** Bends the light on a face by how steeply its surface rises along `metres`, without the need for a picture. Needs `vec2 rise`, in metres for each metre. */
const BENT = `{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 mx=dFdx(vM),my=dFdy(vM);float det=mx.x*my.y-mx.y*my.x;
  if(abs(det)>1e-12){vec3 s=(px*my.y-py*mx.y)/det,t=(py*mx.x-px*my.x)/det;normal=normalize(normal-normalize(s)*rise.x-normalize(t)*rise.y);}}`

const drawn = (name: string, about: MeshStandardMaterialParameters, pixels: string, { extra = '', bent = false } = {}) =>
  ofMetres(name, about, { pixels, extra: `vec2 rise=vec2(0.);${extra}`, ...(bent && { more: { '#include <normal_fragment_maps>': BENT } }) })

/** The sandstone of the hall: blocks of honey and brown in courses of 35 cm, pitted, and stained dark under every ledge. */
const sandstone = () => drawn('sandstone', { roughness: 0.93 }, `{vec2 q=vec2(vM.x/.78,vM.y/.35);float r=floor(q.y);q.x+=.5*mod(r,2.)+.3*h21(vec2(r,5.));vec2 c=fract(q);vec2 id=vec2(floor(q.x),r);float a=fwidth(vM.y)/.35;
  float near=clamp(1.-a*2.4,0.,1.);vec2 e=min(c,1.-c)*vec2(.78,.35);float w0=fwidth(vM.y)*.7+.006;float j=max(smoothstep(w0+.009,.003,e.y),smoothstep(w0+.007,.003,e.x))*near;float t=h21(id),s=h21(id+31.);
  vec3 k=diffuseColor.rgb*(.88+.22*t);k=mix(k,k*vec3(1.07,.95,.8),s*.5);k=mix(k,vec3(dot(k,vec3(.33)))*vec3(1.06,1.,.92),.34*step(.8,s));
  float w=vn(vec2(vM.x*1.5,vM.y*.3))*.6+vn(vM*vec2(3.1,1.7))*.4;float y=vM.y;
  float under=smoothstep(1.5,0.,${CORNICE.toFixed(2)}-y)*step(y,${CORNICE.toFixed(2)})+smoothstep(.8,0.,${BEAM.toFixed(2)}-y)*step(y,${BEAM.toFixed(2)})+smoothstep(.9,0.,y-${FLOOR.toFixed(2)})*step(${FLOOR.toFixed(2)},y)*.7;
  k=mix(k,k*vec3(.55,.53,.52),clamp(smoothstep(.3,.85,w+under*.42)*(.36+.5*under),0.,.85)*(.7+.5*vn(vM*.35+3.)));
  k*=(.94+.12*vn(vM*6.)*near)*(1.-.34*j);diffuseColor.rgb=k;rise=sign(.5-c)*smoothstep(.03,.0,e)*vec2(.5,.6)*clamp(1.-a*7.,0.,1.);}`, { bent: true })

/** Pantiles in wavy rows, orange and brown, with moss where the sun does not reach. */
const tiles = () => drawn('tiles', { roughness: 0.92 }, `{vec2 q=vM/vec2(.26,.33);float a=max(fwidth(q.x),fwidth(q.y)*.7);vec2 c=fract(q);float near=clamp(1.25-a*1.5,0.,1.);float t=h21(floor(q)),s=.5+.5*cos((c.x-.5)*6.2832);
  float age=vn(vM*.45)*.6+vn(vM*1.9)*.4;vec3 k=diffuseColor.rgb*mix(1.,.7+.5*t,near)*(.8+.34*age);k=mix(k,k*vec3(.55,.66,.5),smoothstep(.62,.9,age+.12*t)*.5);
  k*=mix(.86,.52+.56*s,near)*(1.-.4*near*smoothstep(.16,0.,c.y));diffuseColor.rgb=k;rise=vec2(-sin((c.x-.5)*6.2832)*.75,-.25)*near;}`, { bent: true })

/** What the hall stands on, all in one: worn flags in the middle of the square, a ring of dark setts, cobbles round them, and the stone drain by the lane. */
const cobbles = () => drawn('cobbles', { roughness: 0.9 }, `{vec2 m=vM;float away=length(vViewPosition);
  vec2 box=abs(m-vec2(-.6,${((STEPS + DRAIN) / 2).toFixed(2)}))-vec2(4.3,${((DRAIN - STEPS) / 2 - 2.6).toFixed(2)});float d=length(max(box+.9,0.))+min(max(box.x+.9,box.y+.9),0.)-.9;
  float drain=abs(m.y-${DRAIN.toFixed(2)}),flag=step(d,0.)+step(drain,.24),ring=step(0.,d)*step(d,.84);flag=min(flag,1.);ring*=1.-flag;
  vec2 size=mix(mix(vec2(.17,.13),vec2(.24,.13),max(ring,step(${DRAIN.toFixed(2)},m.y))),vec2(.74,.47),flag);vec2 q=m/size;float r=floor(q.y);q.x+=h21(vec2(r,2.+flag))*(.8+flag)+.5*mod(r,2.);vec2 id=vec2(floor(q.x),r),c=fract(q)-.5;
  float a=max(fwidth(q.x),fwidth(q.y)),near=clamp(1.2-a*2.2,0.,1.);float t=h21(id+3.),s=h21(id+47.);
  vec2 e=abs(c+(vec2(s,t)-.5)*.1*(1.-flag));float gap=mix(smoothstep(.28,.5,max(e.x,e.y)*.72+length(e)*.34),smoothstep(.47-a*.7,.5,max(e.x*1.02,e.y)),flag);
  vec3 stone=mix(mix(vec3(.15,.138,.122),vec3(.085,.082,.082),ring),vec3(.225,.2,.16),flag);stone*=mix(mix(.95,.66+.62*t,near),.74+.42*t,flag);stone=mix(stone,stone*vec3(1.2,1.,.78),s*.5);
  float worn=vn(m*.5)*.6+vn(m*1.7)*.4;vec3 k=mix(stone*mix(.8,.9,flag),stone*(1.-mix(.62,.4,flag)*gap),near);k*=.8+.36*worn;k=mix(k,k*vec3(.78,.92,.66),smoothstep(.66,.95,worn)*.5*near*(1.-flag*.6)*gap);
  k*=.95+.1*vn(m*11.)*near;k*=1.+(vn(m*vec2(2.6,3.7))-.5)*.34*(1.-near)*(1.-flag*.6)+(vn(m*.23+4.)-.5)*.3;{float seam=min(min(abs(d),abs(d-.84)),abs(drain-.24)),sw=fwidth(d)*.7+.012;k=mix(k,vec3(.05,.047,.043),smoothstep(sw+.02,sw*.4,seam)*.7*clamp(1.6-sw*12.,0.,1.));}
  diffuseColor.rgb*=k;rise=mix(-c*abs(c)*3.6,sign(-c)*smoothstep(.45,.5,abs(c))*.25,flag)*clamp(1.-a*2.6,0.,1.);}`, { bent: true })

/** Coats, faces, gulls, loaves: smooth things that bring their own colours. */
const plain = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.86 })
/** And cloth that is seen from both its sides. */
const cloths = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.94, side: DoubleSide })

/** Small cloths on a line, stirred by the wind: how far each corner hangs from its rope says how far it swings. */
const flags = (uTime: { value: number }) => finish('flags on a line', new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide }), {
  uniforms: { uTime },
  vertex: { '#include <common>': '#include <common>\nuniform float uTime;attribute float hang;', '#include <begin_vertex>': '#include <begin_vertex>\n{float w=position.x*1.7+position.z*2.3;transformed.x+=(.45+.55*sin(uTime*3.1+w))*.6*hang;transformed.z+=sin(uTime*2.3+w*1.3)*.25*hang;transformed.y+=(.5+.5*sin(uTime*3.1+w))*.16*hang;}' },
})

export const finishes = { sandstone, tiles, cobbles, plain, cloths, flags: ({ uTime }: { uTime: { value: number } }) => flags(uTime) }
