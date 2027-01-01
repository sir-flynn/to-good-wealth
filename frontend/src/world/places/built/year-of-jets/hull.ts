import { BackSide, DoubleSide, MeshStandardMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import { TURN } from './measures'

// The gloss of an aircraft. The kit mirrors a sky with no sun and no horizon in it, which makes plastic of white paint. Here the ray is followed by
// hand: wet ground below, a dark line of woods and hangars, then the sky, which burns round the sun. Panels, rivets and soot are drawn by where a
// spot lies on the aircraft.

const [C, S] = [Math.cos(TURN * Math.PI / 180), Math.sin(TURN * Math.PI / 180)].map((value) => value.toFixed(4))
/** What a spot is, where it lies in the axes of the place, which way it faces, and where the camera is. */
export const SPOTS = {
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vG,vEye,vOwn;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vG=position;vOwn=normal;vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;',
  },
  read: `#include <common>\nvarying vec2 vM;varying vec3 vG,vEye,vOwn;${NOISE}`,
}
/** GLSL, after the lights: the way to a spot, where the sun stands in the axes of the place, its light and the sky's, and how much of it no shadow holds back. */
export const LIGHTS = `vec3 eye=normalize(vG-vEye),w=(vec4(directionalLights[0].direction,0.)*viewMatrix).xyz,sun=vec3(w.x*${C}-w.z*${S},w.y,w.x*${S}+w.z*${C}),gold=directionalLights[0].color*.3183,cool=hemisphereLights[0].skyColor*.4456;
  float open=clamp(directLight.color.r/max(directionalLights[0].color.r,.001),0.,1.);`
/** How far along `metres` each part of an aircraft lies, so that its lines can tell which it is on. */
export const PART = { body: 100, wing: 200, engine: 0 }

/** GLSL: light as the sky and the ground give it along a ray, in the axes of the place. */
const AROUND = `
vec3 around(vec3 r,vec3 sun,vec3 gold,vec3 cool){float q=max(0.,dot(r,sun)),low=smoothstep(.6,.25,sun.y);vec3 sky=mix(cool*1.15+gold*.1*low,cool*.95,smoothstep(0.,.45,r.y));
sky+=gold*low*(.07*pow(q,5.)+.34*pow(q,40.));float high=.035+.09*smoothstep(-.2,-.9,r.z);vec3 ground=cool*.34+gold*low*.2*pow(max(0.,dot(r.xz,normalize(sun.xz))),6.);
return mix(ground,mix(cool*.13,sky,smoothstep(high-.03,high+.05,r.y)),smoothstep(-.03,.015,r.y));}`

const PANELS = `float gDull=0.,gFine;
vec2 seam(float d,float along){vec2 c=vec2((fract(along/.055)-.5)*.055,abs(d)-.03);return vec2(smoothstep(.006+gFine,.002,abs(d))*clamp(.016/(gFine+.006),0.,1.),smoothstep(.0075+gFine,.003,length(c))*clamp(1.6-gFine*260.,0.,1.));}
float hatch(vec2 p,vec2 size,float soft){vec2 e=abs(p)-size;return length(max(e,0.))+min(max(e.x,e.y),0.)-soft;}
vec3 panels(vec3 tone,vec2 m){gFine=length(fwidth(m))*.7;vec2 s=vec2(0.);
if(m.y>90.){float aft=m.y-100.,x=min(m.x,8.4-m.x),near=aft-.95;
s=max(seam(near,m.x),max(seam(mod(aft-.9,3.08)-1.54,m.x),step(4.,aft)*step(aft,24.4)*max(seam(x-.72,aft),seam(x-2.62,aft))));
s=max(s,seam(hatch(vec2(aft-11.45,x-1.62),vec2(.62,.72),.08),0.));
gDull=(smoothstep(2.6,4.2,x)*.16+smoothstep(22.5,28.,aft)*smoothstep(1.9,.5,x)*.34)*(.4+.6*vn(vec2(aft*.8,x*6.)));tone*=1.-gDull;}
else if(m.x>150.){float span=m.x-200.;s=max(seam(mod(span-1.1,2.6)-1.3,m.y),max(seam(m.y-.14,span),seam(m.y-.72,span)*step(1.6,span)));}
else{s=max(seam(m.y-2.05,m.x),seam(m.y-4.3,m.x))*step(.01,m.y);gDull=smoothstep(1.5,.05,m.y)*(.55+.45*vn(vec2(m.x*3.,m.y*.8)));tone=mix(tone,vec3(.055,.047,.042),gDull*.78);}
return tone*(1.-.62*s.x)*(1.-.3*s.y);}`

/** Where the sun only brushes past, the shadow that the paint casts on itself breaks up in stripes: its light fades out before that. */
export const hull = () => finish('airfield hull', new MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0, side: DoubleSide, shadowSide: BackSide }), {
  vertex: SPOTS.vertex,
  fragment: {
    '#include <common>': `${SPOTS.read}${AROUND}${PANELS}`,
    '#include <color_fragment>': '#include <color_fragment>\ndiffuseColor.rgb=panels(diffuseColor.rgb,vM);',
    '#include <lights_fragment_end>': `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
      {${LIGHTS}vec3 n=normalize(vOwn);if(dot(n,eye)>0.)n=-n;float edge=pow(1.-max(0.,-dot(eye,n)),4.),back=max(0.,dot(eye,sun)),brushed=max(0.,dot(n,sun));
        reflectedLight.directDiffuse=max(vec3(0.),reflectedLight.directDiffuse-(1.-smoothstep(.08,.34,brushed))*brushed*directLight.color*.3183*diffuseColor.rgb);
        reflectedLight.indirectSpecular=around(reflect(eye,n),sun,gold,cool)*(.13+.8*edge)*(1.-.8*gDull)+gold*edge*back*back*.7*max(.25,open);}
      #endif`,
  },
})
