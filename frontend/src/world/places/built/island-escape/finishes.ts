import { AdditiveBlending, Color, DoubleSide, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import { GRAIN, letGo, pictures } from './grain'
import { EDGE, MOUNTAIN, OUT, RUN } from './measures'

const RAD = Math.PI / 180
type Clock = { value: number }
const PLAIN = { '#include <common>': '#include <common>\nvarying vec3 vG;', '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;' }
const MEASURED = { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' }

/** The mountain: woods like moss where it is green, and where it is bare, rock torn from top to bottom. */
export const crag = () => letGo(finish('crag', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.7 }), {
  uniforms: { uGrain: pictures().uGrain }, vertex: PLAIN,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;${GRAIN}float gWood;float gNear;float cliff(vec3 p){vec2 a=vec2(p.x+p.z,p.x-p.z);return gr(vec2(a.x*.03+gr(p.yz*.02)*1.6,p.y*.007))*.5+gr(vec2(a.y*.055,p.y*.011+4.))*.34+mix(.08,gr(vec2(a.x*.15,p.y*.03))*.16,gNear);}
      float wood(vec3 p){return gr(p.xz*.022)*.45+gr(p.xz*.055+p.y*.02)*.37+mix(.09,gr(p.zx*.17)*.18,gNear);}`,
    '#include <color_fragment>': `#include <color_fragment>\n{gNear=clamp(1.5-length(fwidth(vG.y+vG.xz))*.16,0.,1.);gWood=ss(.0,.03,diffuseColor.g-diffuseColor.r);float c=cliff(vG),w=wood(vG);
      diffuseColor.rgb*=mix(.42+1.15*ss(.25,.75,c),.55+.9*w,gWood);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.085,.035),(1.-gWood)*ss(.62,.8,gr(vec2((vG.x+vG.z)*.05,vG.y*.018)+8.))*.6);}`,
    '#include <normal_fragment_maps>': `{float e=12.;vec3 p=vG;float c=mix(cliff(p),wood(p),gWood);vec3 d=vec3(mix(cliff(p+vec3(e,0.,0.)),wood(p+vec3(e,0.,0.)),gWood)-c,mix(cliff(p+vec3(0.,e*3.,0.))-c,0.,gWood),mix(cliff(p+vec3(0.,0.,e)),wood(p+vec3(0.,0.,e)),gWood)-c);
      normal=normalize(normal-(viewMatrix*vec4(d,0.)).xyz*mix(1.7,.8,gWood));}`,
    // it lies in its own shade wherever the sun is behind it, far beyond the reach of any shadow that is drawn
    '#include <lights_fragment_end>': `#include <lights_fragment_end>\n{vec2 h=normalize(vG.xz-vec2(${MOUNTAIN.map((at) => at.toFixed(1)).join()}));reflectedLight.directDiffuse*=ss(.0,.35,dot((viewMatrix*vec4(h.x*.94,.34,h.y*.94,0.)).xyz,directionalLights[0].direction));reflectedLight.directSpecular*=0.;}`,
  },
}))

/**
 * Coral sand, nearly white. By the water a film runs up it in bows with a thin edge of foam, and as far as the furthest has come it is dark, wet and
 * bright with sky. Then come two lines of what high waters have left, and dry sand in ripples that break off. */
export const sandy = (uTime: Clock) => letGo(finish('sandy', new MeshStandardMaterial({ vertexColors: true, roughness: 0.96, envMapIntensity: 0.75 }), {
  uniforms: { uTime, ...pictures() },
  vertex: PLAIN,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;uniform float uTime;uniform sampler2D uBed;${GRAIN}${EDGE}${RUN}const vec2 OUTWARD=vec2(${Math.sin(OUT * RAD).toFixed(4)},${(-Math.cos(OUT * RAD)).toFixed(4)});float gWet,gFilm;vec2 gSlope;`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 q=vG.xz;float along=q.x*OUTWARD.y-q.y*OUTWARD.x,in_=edge(along)-dot(q,OUTWARD),a=length(fwidth(q));vec2 r=vec2(along,in_);
      vec4 m=look(r*.0072),n=look(r*.06+.3),b=texture2D(uBed,r*vec2(.27,.34)),w=texture2D(uBed,mat2(.9,.43,-.43,.9)*r*.117+.4);
      float front=run(along)-in_,far_=4.+1.5*(m.r-.3)+.5*sin(along*.3),line=max(.05,a*.9);gFilm=ss(0.,.1+a,front);gWet=max(gFilm,ss(far_+.5,far_-.5,in_));
      float foam=ss(line*1.6,line*.3,abs(front-line))*ss(.12,.4,n.r+.2)+ss(1.5,.1,front)*gFilm*ss(.5,.72,n.a*.6+look(r*.19-uTime*.004).a*.5)*.55;
      float dry=ss(far_-.2,far_+1.8,in_),patch_=ss(.36,.62,m.r*.7+n.g*.3);
      gSlope=((b.rg-.5)*mix(.3,1.,patch_)*.62+(w.rg-.5)*.32)*dry+(n.rg-.5)*.05*dry;
      diffuseColor.rgb*=.91+.12*m.g+.05*n.r+(b.b-.5)*.1*dry;
      float drift=exp(-pow((in_-5.1-m.r*2.4)/(.28+.5*n.g),2.))+.6*exp(-pow((in_-8.2-m.g*3.)/.35,2.)),near=clamp(1.5-a*16.,0.,1.);
      if(a<.012)b.a=mix(b.a,texture2D(uBed,r*1.7).a,ss(.012,.004,a)*.6);diffuseColor.rgb*=1.+(b.a-.5)*.3*near;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.8,.72),ss(.72,.9,b.a)*near*dry);
      vec4 v=look(r*vec2(.31,.83)+.2);float weed=ss(.69,.77,v.a*.5+n.a*.33+(v.r-.5)*.2+min(1.,drift)*.24)*min(1.,drift*1.6);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.2,.13,.07),vec3(.33,.25,.13),v.r)*(.7+.6*b.a),weed*.72);
      diffuseColor.rgb*=mix(1.,.46,gWet*(1.-gFilm*.2));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8),min(1.,foam)*clamp(1.5-a*.5,0.,1.)*.9);gWet*=1.-min(1.,foam);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.24,.07,gFilm),gWet);',
    '#include <normal_fragment_maps>': 'normal=normalize(normal-(viewMatrix*vec4(vec3(OUTWARD.y,0.,-OUTWARD.x)*gSlope.x-vec3(OUTWARD.x,0.,OUTWARD.y)*gSlope.y,0.)).xyz*(1.-gWet*.9));',
    '#include <lights_fragment_end>': '#include <lights_fragment_end>\nreflectedLight.indirectSpecular*=1.+.7*gWet;',
  },
}))

/** Whatever grows here from our own shapes: fronds and long leaves that the trade wind moves, and that let low light through. What touches the lens melts away. */
export const frond = (uTime: Clock, uLit: Clock) => finish('leaves of ours', new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: DoubleSide, envMapIntensity: 0.8 }), {
  uniforms: { uTime, uLit },
  vertex: {
    '#include <common>': '#include <common>\nattribute float loose;uniform float uTime;varying float vLoose,vH;varying vec2 vRound;',
    '#include <begin_vertex>': `#include <begin_vertex>\nvLoose=loose;vH=position.y;vRound=normal.xz;{float ph=0.;\n#ifdef USE_INSTANCING\nph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.4;\n#endif
      float t=uTime*1.25+ph;transformed.y+=loose*(sin(t+position.x*.9+position.z*.7)*.075+sin(t*2.3+position.x*2.1)*.03);transformed.xz+=vec2(.8,.3)*loose*(sin(t*.7+position.y*.3)*.09+sin(t*1.9+position.z*1.4)*.035);}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying float vLoose,vH;varying vec2 vRound;uniform float uLit;${NOISE}`,
    '#include <clipping_planes_fragment>': '#include <clipping_planes_fragment>\n{float d=length(vViewPosition)*10.;if(vLoose>0.&&d<4.5&&d<2.5+2.*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;}',
    '#include <color_fragment>': `#include <color_fragment>\nif(vLoose<.002&&vLoose>0.&&diffuseColor.r>diffuseColor.g){float n=vn(vRound*2.2+vH*.9),r=vH*6.+1.1*n+.5*vn(vec2(vH*3.,2.)),a=fwidth(r);diffuseColor.rgb*=(.78+.44*vn(vRound*vec2(3.1,2.7)+vec2(vH*.7,-vH*.5)))*(.82+.36*n)*(1.-.24*smoothstep(.3+a,.0,abs(fract(r)-.5))*clamp(1.4-a*2.,0.,1.));}`,
    '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;',
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n#if NUM_DIR_LIGHTS>0\n{float through=pow(max(0.,dot(normalize(-vViewPosition),directionalLights[0].direction)),3.);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.1,1.,.35)*directionalLights[0].color*through*.16*min(1.,vLoose*3.);}\n#endif`,
  },
})

/** Panels plaited from split palm stems, two over and two under. */
export const plaited = (uLit: Clock) => finish('plaited', new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), {
  uniforms: { uLit }, vertex: MEASURED,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 q=vM/.11;q=vec2(q.x+q.y,q.x-q.y)*.7;vec2 i=floor(q),g=fract(q);float a=fwidth(q.x)+fwidth(q.y),near=clamp(1.4-a*1.3,0.,1.);float way=step(.5,fract((i.x+i.y)*.5));float r=mix(g.x,g.y,way);
      diffuseColor.rgb*=mix(.92,(.62+.5*sin(r*3.1416))*(.8+.4*h21(i)),near)*(.85+.3*vn(vM*.9));}`,
  },
})

/** The ragged edge of a roof of palm leaf: hundreds of strands on one sheet, `metres` being along it, and down it from nought to one. Far off they go in tufts. */
export const straw = () => finish('straw', new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide }), {
  vertex: MEASURED,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float w=.024*exp2(ceil(log2(max(1.,fwidth(vM.x)/.016))));float lean=vM.x+vM.y*(vn(vec2(vM.x*2.1,7.))-.5)*.34;float i=floor(lean/w),e=fract(lean/w);float n=h21(vec2(i,w*99.));
      float ends=.34+.34*vn(vec2(lean*3.3,1.))+.34*n;if(vM.y>ends-.2*abs(e-.5))discard;diffuseColor.rgb*=(.55+.65*n)*(1.-.45*abs(e-.5))*mix(.7,1.1,vM.y);}`,
  },
})

/** All that a lamp inside a room lights: walls, bed, the glow behind a shutter. */
export const indoors = (uLit: Clock) => finish('indoors', new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: DoubleSide }), {
  uniforms: { uLit }, vertex: MEASURED,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;${NOISE}`,
    // brightest about the lamp, and uneven, as through a curtain
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.35,.72,.3)*uLit*(.55+.85*vn(vM*vec2(1.1,.8)+3.))*mix(.75,1.15,smoothstep(2.6,4.2,vM.y));',
  },
})

/** The small cloud that hangs on the mountain, and the brightest part of the sky where the sun goes down. `across` runs from -1 to 1 over each. */
const veil = (fragment: string, uniforms: Record<string, { value: unknown }>, more = {}) => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms, ...more,
  vertexShader: 'attribute vec2 across;varying vec2 vQ;void main(){vQ=across;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vQ;${NOISE}${fragment}`,
})
export const cloud = (uTime: Clock, uLit: Clock, uSky: { value: Color }) => veil(`uniform float uTime,uLit;uniform vec3 uSky;void main(){vec2 p=vQ*vec2(3.4,1.5)+vec2(uTime*.004,0.);float n=vn(p*1.1+4.)*.5+vn(p*2.6)*.27+vn(p*5.7)*.15+vn(p*12.)*.08;
  float low=smoothstep(-.75,-.45,vQ.y+.25*(vn(vec2(vQ.x*5.,2.))-.5));float a=smoothstep(.42,.72,n+.42*(1.-length(vQ*vec2(1.,1.1)))-.1)*low*smoothstep(1.,.7,length(vQ));float lift=smoothstep(-.6,.7,vQ.y+(n-.5)*1.4);
  vec3 c=mix(mix(vec3(.62,.68,.78),vec3(1.),lift),mix(uSky*vec3(.8,.62,.8),vec3(1.,.66,.5),lift),min(1.,uLit*1.25));gl_FragColor=vec4(c,a*.88);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, { uTime, uLit, uSky })
export const setting = (uLit: Clock) => veil('uniform float uLit;void main(){float d=length(vQ);float a=(smoothstep(.062,.05,d)*3.+.5*exp(-d*d*26.)+.2*exp(-d*3.4))*smoothstep(1.,.6,d)*uLit;gl_FragColor=vec4(vec3(1.,.64,.3)*a,a);}', { uLit }, { blending: AdditiveBlending })

/** What is pressed into the sand, and the shade of single palm leaves on it, while the sun is low: as dark as `dark` says, which is under nought for the leaves. */
export const shade = (uLit: Clock) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uLit },
  vertexShader: 'attribute float dark;varying float vD;uniform float uLit;void main(){vD=max(dark,-dark*uLit);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying float vD;void main(){gl_FragColor=vec4(.3,.2,.36,vD);}',
})

/** Sharks and a ray, as the shadows they are from above, each on a slow round of its own. */
export const swimmer = (uTime: Clock) => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime },
  vertexShader: `uniform float uTime;varying vec2 vQ;void main(){vQ=position.xz;vec3 m=instanceMatrix[3].xyz;float ph=m.x*3.7+m.z,t=uTime*.11+ph,r=3.2+1.4*sin(ph*5.);vec3 p=position;p.x+=sin(uTime*3.2+position.z*3.4+ph)*.075*smoothstep(.3,-.8,position.z);p*=instanceMatrix[0].x;
    float c=cos(t),s=sin(t);vec3 w=vec3(c*p.x+s*p.z,0.,-s*p.x+c*p.z)+m+vec3(-c,0.,s)*r;gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);}`,
  fragmentShader: 'void main(){gl_FragColor=vec4(.035,.06,.075,.5);}',
})
