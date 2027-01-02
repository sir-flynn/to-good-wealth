import { AdditiveBlending, Color, CustomBlending, DoubleSide, type Material, MeshStandardMaterial, type MeshStandardMaterialParameters, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial } from 'three'
import { finish, loose, NOISE, type Shared } from '../../kit/finishes/patch'
import { pond } from '../../kit/finishes/things'
import type { Shown } from '../kind'

/** Passes on the metres along a surface, the spot in the place's own axes, and how far the surface lies level. */
const VERTEX = {
  '#include <common>': '#include <common>\nvarying vec2 vM;varying vec3 vP;varying float vUp,vOwn;attribute vec2 metres;',
  '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vP=position;vUp=normal.y;vOwn=0.;\n#ifdef USE_INSTANCING\nvOwn=fract(instanceMatrix[3].x*.137+instanceMatrix[3].z*.071);vP=(instanceMatrix*vec4(position,1.)).xyz;vM+=floor(mod(instanceMatrix[3].xz*3.7,61.));\n#endif',
}
const SEEN = `varying vec2 vM;varying vec3 vP;varying float vUp,vOwn;${NOISE}float fb(vec2 p){return vn(p)*.52+vn(p*2.3+3.7)*.28+vn(p*5.1+9.1)*.2;}`
/** Gives a surface the relief of its joints: `gLean` says how steeply it rises along its metres. */
const RELIEF = `{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);normal=normalize(abs(det)*normal-sign(det)*(dot(gLean,dFdx(vM))*r1+dot(gLean,dFdy(vM))*r2));}`

/** Laid over the ground and soft at its edges, but drawn with what is solid: whatever is seen through comes after it, so that mist lies on the fields and not under them. */
const laid = (lift: number) => ({ blending: CustomBlending, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -lift, polygonOffsetUnits: -lift })

const drawn = (name: string, about: MeshStandardMaterialParameters, pixels: string, { more = '', uniforms = {}, change = {} }: { more?: string; uniforms?: Shared; change?: Record<string, string> } = {}) =>
  finish(`bagan ${name}`, new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.95, envMapIntensity: 0.8, ...about }), {
    uniforms, vertex: VERTEX, fragment: { '#include <common>': `#include <common>\n${SEEN}${more}`, '#include <color_fragment>': `#include <color_fragment>\n${pixels}`, ...change },
  })

/**
 * Brick that has stood for eight centuries. What is left of its stucco clings to it in torn sheets, more of it under the cornices; rain has
 * drawn black streaks down it, and grass grows in whatever lies level. `uWorn` says how much stucco is left, 0 to 1, and how deep the streaks are.
 */
const masonry = (name: string, left: number, streaks: number, pattern = '', light = 0.17) => drawn(name, {}, `{vec2 m=vM;float far=length(fwidth(m)),near=clamp(1.7-far*42.,0.,1.),mid=clamp(1.5-far*2.2,0.,1.);
  vec3 brick=diffuseColor.rgb;float row=floor(m.y/.085),a=far/.085;vec2 q=vec2(m.x/.36+.5*mod(row,2.),m.y/.085),c=fract(q);float own=h21(vec2(floor(q.x),row));
  float joint=max(smoothstep(.2,.05,min(c.y,1.-c.y)),smoothstep(.06,.015,min(c.x,1.-c.x)))*near;
  brick*=mix(1.,.74+.5*own,near)*(.8+.38*vn(m*vec2(.31,.42)))*(.88+.24*vn(vec2(m.x*.21,m.y*2.7)))*mix(1.,.86+.28*vn(m*vec2(3.1,7.)),mid);brick=mix(brick,brick*vec3(.66,.6,.58),joint*.8);
  float n=fb(m*vec2(.3,.36)+vec2(1.7,8.3)),cling=n+(vn(m*6.3)-.5)*.1*mid+(vn(m*23.)-.5)*.06*near,edge=mix(.72,.3,uWorn.x),on=uWorn.x>.001?smoothstep(edge-.008-far*.1,edge+.012+far*.1,cling)*smoothstep(.01,.04,dot(diffuseColor.rgb,vec3(.3,.6,.1))):0.;
  vec3 lime=uLime*clamp(dot(diffuseColor.rgb,vec3(.3,.6,.1))/uWorn.z,.25,1.25)*(.8+.3*vn(m*1.3+4.))*(.9+.16*vn(m*vec2(7.,3.)))*(1.-.2*smoothstep(edge+.1,edge,cling));${pattern}
  vec3 k=mix(brick,lime,on*.9);k*=1.-.3*smoothstep(edge-.05,edge,cling)*(1.-on)*step(.001,uWorn.x);
  float run=fb(vec2(m.x*.9,m.y*.1+3.))*.7+vn(vec2(m.x*3.3,m.y*.35))*.3;k=mix(k,k*vec3(.34,.33,.35),smoothstep(.5,.78,run)*uWorn.y*(1.-.5*vUp));
  float flat_=smoothstep(.55,.9,vUp);k=mix(k,mix(vec3(.3,.25,.19),vec3(.25,.25,.1),smoothstep(.4,.65,vn(vP.xz*1.7)*.6+vn(vP.xz*.5)*.4)),flat_*.62);
  diffuseColor.rgb=k;gLean=vec2(smoothstep(.0,.03,c.x)*smoothstep(.1,.05,c.x)-smoothstep(.9,.95,c.x)*smoothstep(1.,.97,c.x),smoothstep(.0,.06,c.y)*smoothstep(.26,.12,c.y)-smoothstep(.74,.88,c.y)*smoothstep(1.,.94,c.y))*near*(1.-on)*(1.-flat_)*.8;}`, {
  more: 'uniform vec3 uWorn;uniform vec3 uLime;vec2 gLean;', uniforms: { uWorn: { value: [left, streaks, light] }, uLime: { value: [0.604, 0.381, 0.205] } }, change: { '#include <normal_fragment_maps>': RELIEF },
})

/** A band of hanging leaves and beads in stucco, as runs under every cornice. Its metres start at nought at its foot. */
const FRIEZE = `{float s=(fract(m.x/.9)-.5)*.9,h=fract(m.y/1.25)*1.25;float tongue=.42*sqrt(clamp(h/1.,0.,1.));float leaf=smoothstep(.03+far,-.01,abs(abs(s)-tongue)-.05)*step(h,1.05);float eye=smoothstep(.13+far,.1,length(vec2(s,h-.72)));
  float bead=step(1.05,h)*smoothstep(.5,.2,abs(fract(m.x/.3)-.5));float mark=max(max(leaf,eye),bead)*clamp(1.3-far*3.,0.,1.);lime*=mix(.62,1.12,mark);brick*=mix(.8,1.1,mark);}`

/** The plain round the temple: small fields after the harvest, each ploughed its own way, with green banks between them, and bare earth under the trees. It fades into the land of the map at its rim. */
const fields = () => drawn('fields', { roughness: 1, envMapIntensity: 0.6, ...laid(2) }, `{vec2 w=vP.xz;float far=length(fwidth(w));vec2 p=mat2(.97,.24,-.24,.97)*w/vec2(40.,26.)+vec2(.16,.1)*(vec2(vn(w*.021),vn(w.yx*.021+7.))-.5);
  vec2 i=floor(p),f=fract(p),best=vec2(0.);float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),id=i+g,o=g+.5+.66*(vec2(h21(id),h21(id+17.))-.5)-f;float d=max(abs(o.x),abs(o.y))*.7+length(o)*.3;if(d<d1){d2=d1;d1=d;best=id;}else if(d<d2)d2=d;}
  float t=h21(best+3.3),u=h21(best+8.1),edge=d2-d1;vec3 k=t<.36?vec3(.45,.325,.15):t<.62?vec3(.36,.285,.115):t<.78?vec3(.21,.215,.075):t<.84?vec3(.27,.2,.12):vec3(.27,.245,.095);
  float a=u*3.14;vec2 way=vec2(cos(a),sin(a));float row=sin(dot(w,way)*(5.+3.*t)+vn(w*.3)*1.5);k*=1.+.22*row*clamp(1.2-far*7.,0.,1.);k*=(.7+.34*vn(w*.07)+.3*vn(w*.55+9.)+((vn(w*3.1)-.5)*.3+(vn(mat2(.8,.6,-.6,.8)*w*8.)-.5)*.42)*clamp(1.5-far*4.,0.,1.)+(vn(mat2(.28,.96,-.96,.28)*w*23.)-.5)*.5*clamp(1.4-far*16.,0.,1.));
  float bank=smoothstep(.1,.03,edge+(vn(w*.35)-.5)*.08+(vn(w*1.7)-.5)*.05);k=mix(k,vec3(.17,.18,.062)*(.7+.7*vn(w*1.1)),bank*.8);float bare=smoothstep(.58,.74,fb(w*.019+5.));k=mix(k,vec3(.40,.29,.155)*(.86+.24*vn(w*.8)),bare*.85);
  diffuseColor.rgb=k;diffuseColor.a=smoothstep(0.,1.,vM.x);}`)

/** Tracks of sand and the cement path: soft at their sides. Across them their metres run from -1 to 1. */
const ribbon = () => drawn('ribbon', { roughness: 1, envMapIntensity: 0.6, ...laid(4) }, `{float side=abs(vM.x),ruts=smoothstep(.16,.05,abs(side-.5));diffuseColor.rgb*=(.84+.3*vn(vP.xz*.8))*(1.-.12*ruts)*(.9+.2*vn(vP.xz*6.));
  diffuseColor.a=smoothstep(1.,.62,side+(vn(vP.xz*.9)-.5)*.5)*.94;}`)

/** Blades of dry grass that bow to the wind. Lit from above, whichever side is seen. */
const blades = (uTime: Shared[string]) => finish('bagan blades', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide, envMapIntensity: 0.7 }), {
  uniforms: { uTime },
  vertex: { '#include <common>': '#include <common>\nuniform float uTime;', '#include <begin_vertex>': '#include <begin_vertex>\n#ifdef USE_INSTANCING\n{vec2 w=instanceMatrix[3].xz;transformed.x+=position.y*position.y*.14*(sin(uTime*1.1+w.x*.2+w.y*.13)+.4*sin(uTime*2.7+w.x));}\n#endif' },
  fragment: { '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;' },
})

/** Earth in the open: trodden, crumbled, with stubble in it. */
const soil = () => drawn('soil', { roughness: 1, envMapIntensity: 0.6 }, '{vec2 w=vP.xz+vP.y*vec2(.37,.61),x=mat2(.8,.6,-.6,.8)*w;float near=clamp(1.4-length(fwidth(w))*7.,0.,1.);diffuseColor.rgb*=.74+.3*vn(x*.55)+.22*vn(w*2.3+5.);diffuseColor.rgb*=1.+near*(.5*(vn(x*13.)-.5)+.5*(vn(mat2(.28,.96,-.96,.28)*w*29.)-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.27,.12),smoothstep(.55,.8,vn(w*.9+3.))*.4);}')
/** Woven cloth and skin, and anything small with a colour of its own. */
const woven = () => drawn('woven', { roughness: 0.9, side: DoubleSide }, '{float near=clamp(1.3-length(fwidth(vM))*40.,0.,1.);diffuseColor.rgb*=.92+.14*vn(vM*19.)+near*.16*(vn(vM*vec2(170.,60.))-.5);}')
/** A balloon's cloth in its gores, lit from within where its burner is going: blue in its colours says how much. */
const balloon = (uTime: Shared[string], uLit: Shared[string]) => drawn('balloon', { roughness: 0.55, envMapIntensity: 1 }, '{float g=abs(fract(vM.x)-.5)*2.;diffuseColor.rgb*=1.-.28*smoothstep(.72,1.,g);}', {
  more: 'uniform float uTime,uLit;', uniforms: { uTime, uLit },
  change: { '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\n{float burn=smoothstep(.72,.8,sin(uTime*.35+vOwn*40.)*.5+.5)*(.75+.25*sin(uTime*23.));totalEmissiveRadiance+=vec3(1.,.36,.09)*uLit*(burn*.9+.1)*smoothstep(1.,.1,vM.y)*diffuseColor.r*1.6;}' },
})
/** Old gold leaf that holds a little light in the dark of a shrine. */
const leaf = () => drawn('leaf', { roughness: 0.38, metalness: 0.55, envMapIntensity: 1.3 }, 'diffuseColor.rgb*=.82+.3*vn(vM*3.);', { change: { '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.05;' } })

/** The sun of the morning these are drawn for stands at 115 degrees, low: towards it mist is gold, and away from it rose. By day it is white and thin. */
const SUN = 'vec3(.879,.105,.464)'
const AIR = `float toward=pow(max(0.,dot(normalize(vAt-cameraPosition),${SUN})),5.);vec3 air=mix(vec3(.72,.77,.82),mix(vec3(.80,.56,.43),vec3(1.1,.66,.32),toward),step(.01,uLit));`
/** Mist that lies on the plain in long sheets. Each faces the lens, is soft on every side, and is gone before anybody stands in it. */
const mist = (uTime: Shared[string], uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime, uLit },
  vertexShader: `attribute vec2 metres;varying vec2 vQ;varying vec3 vAt;varying float vFar,vOwn;void main(){vQ=metres;mat4 m=modelMatrix*instanceMatrix;vec4 p=m*vec4(0.,0.,0.,1.);vec2 to=normalize(cameraPosition.xz-p.xz);p.xz+=vec2(to.y,-to.x)*position.x*length(m[0].xyz);p.y+=position.y*length(m[1].xyz);
    vAt=p.xyz;vOwn=instanceMatrix[3].x*.013+instanceMatrix[3].z*.007;p=viewMatrix*p;vFar=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec2 vQ;varying vec3 vAt;varying float vFar,vOwn;uniform float uTime,uLit;${NOISE}void main(){${AIR}float n=vn(vec2(vQ.x*3.+vOwn*9.+uTime*.006,vQ.y*1.3+vOwn))*.6+vn(vec2(vQ.x*9.-uTime*.01,vQ.y*3.+vOwn*5.))*.4;
    float top=.45+.5*n,a=smoothstep(0.,.3,vQ.y)*smoothstep(top,top*.3,vQ.y)*smoothstep(1.,.45,abs(vQ.x))*(.35+.75*n);gl_FragColor=vec4(air,min(.9,a*smoothstep(10.,26.,vFar)*(1.-.8*smoothstep(.09,.26,abs(cameraPosition.y-vAt.y)/vFar))*mix(.45,1.15,step(.01,uLit))));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})
/** Ridges ten kilometres off: only their edge against the sky, and mist at their feet. */
const hills = (uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uLit },
  vertexShader: 'attribute vec2 metres;varying vec2 vQ;varying vec3 vAt;void main(){vQ=metres;vec4 p=modelMatrix*vec4(position,1.);vAt=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec2 vQ;varying vec3 vAt;uniform float uLit;void main(){${AIR}vec3 k=mix(air,mix(vec3(.4,.5,.62),vec3(.52,.40,.43),step(.01,uLit)),.25+.35*vQ.y);gl_FragColor=vec4(k,smoothstep(.1,.8,vQ.y)*vQ.x*.8);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})
/** The long soft shadow that a tree or a temple lays over the plain at sunrise, where the true ones are not kept. By day only the dark at its foot is left. */
const shadow = (uLit: Shared[string]) => new ShaderMaterial({
  ...laid(6), uniforms: { uLit },
  vertexShader: 'attribute vec2 metres;varying vec2 vQ;varying float vFar;void main(){vQ=metres;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vFar=-p.z;gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec2 vQ;varying float vFar;uniform float uLit;${NOISE}void main(){float foot=1.-smoothstep(0.,1.,length(vec2(vQ.x,(vQ.y-.1)*7.))),t=clamp((vQ.y-.08)/.92,0.,1.),long_=smoothstep(.03,.1,vQ.y)*(1.-smoothstep(mix(.75,.3,t),1.,abs(vQ.x)))*pow(1.-t,1.3);
    gl_FragColor=vec4(vec3(.055,.045,.055),max(foot*.62,long_*.5*step(.01,uLit))*exp(-vFar*.0045));}`,
})
/** A flame or a lamp too small for the kit's: a soft spot of light that faces the lens, as large as its size. */
const glow = (uTime: Shared[string], uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime, uLit },
  vertexShader: 'varying vec2 vQ;varying float vOwn;void main(){vQ=position.xy;mat4 m=modelViewMatrix*instanceMatrix;vec4 p=m*vec4(0.,0.,0.,1.);vOwn=instanceMatrix[3].x;p.xy+=position.xy*length(m[0].xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec2 vQ;varying float vOwn;uniform float uTime,uLit;void main(){float d=max(0.,1.-length(vQ)),a=(pow(d,4.)*.75+smoothstep(.9,.945,d))*(.86+.14*sin(uTime*9.+vOwn))*step(.01,uLit);gl_FragColor=vec4(vec3(1.,.66,.32)*a,a);}',
})
/** The fans of toddy palms, lit as the round head they belong to. */
const frond = () => finish('bagan frond', new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: DoubleSide, envMapIntensity: 0.8 }), { fragment: { '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;' } })

export const finishes: NonNullable<Shown['finishes']> = {
  brickwork: () => masonry('brickwork', 0.12, 0.55), torn: () => masonry('torn', 0.5, 0.6), stuccoed: () => masonry('stuccoed', 0.86, 0.85, '', 0.41), frieze: () => masonry('frieze', 0.74, 0.6, FRIEZE), plain: () => masonry('plain', 0, 0.35),
  // still before anybody is up; the kit's own pond takes its place where water mirrors what stands round it
  calm: ({ uTime }) => pond({ uTime, uHigh: { value: new Color('#c9a3a2').multiplyScalar(1.7) }, uLow: { value: new Color('#e2b184').multiplyScalar(1.7) } }, { colour: '#5d5a3c', waves: 0.16 }),
  fields, soil, woven, leaf, balloon: ({ uTime, uLit }): Material => balloon(uTime, uLit),
  shadow: ({ uLit }) => loose(shadow(uLit)), ribbon: () => loose(ribbon()), frond: () => loose(frond()), blades: ({ uTime }) => loose(blades(uTime)), mist: ({ uTime, uLit }) => mist(uTime, uLit), hills: ({ uLit }) => hills(uLit), glow: ({ uTime, uLit }) => glow(uTime, uLit),
}
