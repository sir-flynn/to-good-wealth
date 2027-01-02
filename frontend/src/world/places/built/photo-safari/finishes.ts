import { AdditiveBlending, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter, type Material, MeshStandardMaterial, ShaderMaterial, type MeshStandardMaterialParameters } from 'three'
import { drawn as ofMetres, type Drawn } from '../../kit/finishes/drawn'
import { finish, NOISE, patch, type Shared } from '../../kit/finishes/patch'
import type { Shown } from '../kind'
import type { Spot } from '../../kit/building/Faces'
import { EGRETS, ELEPHANTS, FEVER, from, heading, LOOSE, POOL, TREE } from './measures'

/** The sun that stands behind a thing and shines through it, less of it where no shadow holds it back. `through` is the share that comes out on this side, `wide` how far round the edge it is seen. */
const through = (share: string, wide = '.35') => `#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{float behind=max(0.,dot(-geometryNormal,directLight.direction)+${wide})/(1.+${wide});float toward=pow(max(0.,dot(-geometryViewDir,directLight.direction)),3.);
float much=1.;
#ifndef USE_SHADOWMAP
much=.45;
#endif
reflectedLight.directDiffuse+=diffuseColor.rgb*directLight.color*(${share})*much*(behind*.35+toward*.9);}
#endif`

/** What is drawn from its own colours and a pattern over its metres. `bump` is a height in metres there, which gives it relief. */
const drawn = (name: string, about: MeshStandardMaterialParameters, pixels: string, { bump = '', extra = '', more = {}, uniforms = {} }: Omit<Drawn, 'pixels' | 'rough' | 'glow'> & { bump?: string } = {}) => ofMetres(`safari ${name}`, about, {
  pixels, uniforms, extra: `${extra}${bump && `float rise(vec2 m){${bump}}`}`,
  more: {
    ...(bump && { '#include <normal_fragment_maps>': `{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 mx=dFdx(vM),my=dFdy(vM);float h=rise(vM),hx=rise(vM+mx)-h,hy=rise(vM+my)-h;
        vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1)*(gl_FrontFacing?1.:-1.);float fade=clamp(1.6-length(fwidth(vM))*28.,0.,1.);
        normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)*fade);}` }),
    ...more,
  },
})

const SIDE = 256
/** A spray of thorn: twigs with double rows of tiny leaflets, as light and its edges. Worked out, and no picture of anything. */
function leafSheet() {
  const dots = new Uint8Array(SIDE * SIDE * 4).fill(150)
  for (let i = 3; i < dots.length; i += 4) dots[i] = 0
  let seed = 7
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const leaflet = (x: number, y: number, a: number, long: number, wide: number, light: number) => {
    const [c, s] = [Math.cos(a), Math.sin(a)]
    for (let j = Math.floor(y - long); j <= y + long; j++) for (let i = Math.floor(x - long); i <= x + long; i++) {
      if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) continue
      const [p, q] = [((i - x) * c + (j - y) * s) / long, ((j - y) * c - (i - x) * s) / wide]
      if (p * p + q * q > 1) continue
      dots.set([light, light, light * 0.9, 255], (j * SIDE + i) * 4)
    }
  }
  for (let n = 0; n < 34; n++) {
    const [a, far] = [random() * 6.283, Math.sqrt(random()) * 66]
    const [x, y, way, long] = [128 + Math.cos(a) * far, 128 + Math.sin(a) * far, a + (random() - 0.5) * 1.1, 34 + random() * 26]
    const light = 112 + n * 2.6 + random() * 40
    for (let t = 0; t < long; t += 3.6) for (const side of [-1, 1]) leaflet(x + Math.cos(way) * t - Math.sin(way) * side * 5.5, y + Math.sin(way) * t + Math.cos(way) * side * 5.5, way + side * 1.1, 6.4 * (1 - 0.4 * t / long), 1.75, light + random() * 26)
  }
  const sheet = new DataTexture(dots, SIDE, SIDE)
  Object.assign(sheet, { minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true })
  return sheet
}

/** Leaves and grass are lit from above, whichever side is seen. */
const FLAT = 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'

const thorn = () => finish('leaves of thorn', new MeshStandardMaterial({ map: leafSheet(), alphaTest: 0.4, alphaToCoverage: true, vertexColors: true, roughness: 0.85, side: DoubleSide, envMapIntensity: 0.8 }), {
  fragment: {
    '#include <map_fragment>': `vec4 leafy=texture2D(map,vMapUv);vec2 dots=vMapUv*${SIDE}.;float lod=max(0.,log2(max(length(dFdx(dots)),length(dFdy(dots)))));leafy.rgb/=max(leafy.a,.05);leafy.a=min(1.,leafy.a*(1.+lod*.2));leafy.rgb=min(leafy.rgb*1.7,vec3(1.15));diffuseColor*=leafy;
#ifndef USE_SHADOWMAP
diffuseColor.rgb*=vec3(.70,.84,.60);
#endif
`,
    '#include <normal_fragment_begin>': FLAT,
    '#include <lights_fragment_begin>': through('.55*mix(1.,.3,smoothstep(3.,10.,length(vViewPosition)))', '.6'),
  },
})

/** Blades that bow to the wind, all at once and in waves, and let the low sun through. */
const grass = (uTime: Shared[string]) => finish('leaves of grass', new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide, envMapIntensity: 0.7 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;',
    '#include <begin_vertex>': `#include <begin_vertex>
      {vec2 w=instanceMatrix[3].xz;float gust=sin(uTime*.9+w.x*.11+w.y*.05)*.6+.4*sin(uTime*2.3+w.x*.5-w.y*.31);float lean=transformed.y*transformed.y*(.05+.1*gust);transformed+=vec3(1.,-.25,.35)*mat3(instanceMatrix)*lean/dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz);}`,
  },
  fragment: { '#include <normal_fragment_begin>': FLAT, '#include <lights_fragment_begin>': through('.75', '.8') },
})

/** Deep furrows that run up a stem, grey on their ridges. */
const bark = () => drawn('bark', { roughness: 1, envMapIntensity: 0.6 }, '{float r=vn(vec2(vM.x*13.+vn(vM*3.)*2.,vM.y*2.1));float f=clamp(1.5-length(fwidth(vM))*12.,0.,1.);float e=vn(vec2(vM.x*41.+vn(vM*9.)*2.5,vM.y*6.)),near=clamp(1.5-length(fwidth(vM))*55.,0.,1.);diffuseColor.rgb*=mix(.92,.55+.8*r,f)*mix(1.,.72+.42*smoothstep(.15,.7,e),near)*(.85+.3*vn(vM*.9));}', { bump: 'return .008*vn(vec2(m.x*13.+vn(m*3.)*2.,m.y*2.1))+.0022*smoothstep(.15,.7,vn(vec2(m.x*41.+vn(m*9.)*2.5,m.y*6.)))+.0015*vn(m*61.);' })

/** The skin of an elephant: creased, and red with dust where it is pale. */
const hide = () => drawn('hide', { roughness: 0.95 }, '{float c=vn(vM*vec2(9.,22.))*.6+vn(vM*41.)*.4;diffuseColor.rgb*=.88+.2*c;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.97,.84),vn(vM*1.1));}', { bump: 'return .007*vn(m*vec2(9.,22.))+.0025*vn(m*47.);' })

/** Its ears are thin, and the low sun comes red through them. */
const ear = () => drawn('ear', { roughness: 0.95 }, 'diffuseColor.rgb*=.85+.25*vn(vM*vec2(14.,9.));', { more: { '#include <lights_fragment_begin>': through('vec3(.02,.01,.008)', '.5') } })

/** Cells of an uneven net: how far to the nearest two middles, and a number of the nearest one's own. */
const CELLS = 'vec3 cells(vec2 p){vec2 i=floor(p),f=fract(p);vec3 b=vec3(9.,9.,0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;vec2 o=g+.5+.62*(vec2(h21(c),h21(c+17.7))-.5)-f;float d=length(o);if(d<b.x)b=vec3(d,b.x,h21(c+5.3));else if(d<b.y)b.y=d;}return b;}'
const giraffe = () => drawn('giraffe', { roughness: 0.85 }, '{vec2 m=vM*4.3;m+=.25*(vec2(vn(m*3.),vn(m*3.+9.))-.5);vec3 c=cells(m);float edge=c.y-c.x;float a=fwidth(vM.y)*5.;float in_=smoothstep(.1-a*.2,.2+a*.3,edge);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.31,.22)*(.8+.5*c.z),in_*.92);}', { extra: CELLS })
/** A leopard's coat: rings broken into petals with a darker gold within them, and whole spots on head, legs and belly, as `coat` says. Short fur lies along it. */
const leopard = () => {
  const made = drawn('leopard', { roughness: 0.78 }, `{vec2 m=vM*vec2(17.5,15.5)*vCoat.y;m+=.3*(vec2(vn(m*1.7),vn(m*1.7+9.))-.5);vec3 c=cells(m);float a=clamp(length(fwidth(m)),.02,1.);
    float ring=c.x+(vn(m*3.1)-.5)*.12,whole=1.-smoothstep(.2-a*.3,.25+a*.3,ring);float petals=smoothstep(.3,.5,vn(m*2.6+c.z*40.));
    float hoop=smoothstep(.17-a*.3,.22+a*.1,ring)*(1.-smoothstep(.37-a*.1,.42+a*.3,ring))*petals;float within=1.-smoothstep(.2,.34,ring);
    vec3 gold=diffuseColor.rgb*(.86+.28*vn(vM*vec2(60.,17.)));gold=mix(gold,gold*vec3(.72,.6,.47),within*vCoat.x);
    diffuseColor.rgb=mix(gold,vec3(.03,.018,.012),mix(whole,hoop,vCoat.x)*.94);diffuseColor.rgb*=mix(1.,.72+.5*vn(vM*vec2(260.,70.)),clamp(1.4-length(fwidth(vM))*240.,0.,1.));}`,
  { extra: `varying vec2 vCoat;${CELLS}`, bump: 'return .0007*vn(m*vec2(210.,60.));', more: { '#include <lights_fragment_begin>': through('.06') } })
  const before = made.onBeforeCompile.bind(made)
  made.onBeforeCompile = (shader, gl) => {
    before(shader, gl)
    shader.vertexShader = patch(shader.vertexShader, { 'varying vec2 vM;': 'varying vec2 vM;attribute vec2 coat;varying vec2 vCoat;', 'vM=metres;': 'vM=metres;vCoat=coat;' })
  }
  return made
}

/** Granite that has stood in the rain for ever: coarse, with black where water runs and rust-red lichen. */
const granite = () => drawn('granite', { roughness: 0.95 }, `{float f=clamp(1.3-length(fwidth(vM))*6.,0.,1.);diffuseColor.rgb*=(.78+.4*vn(vM*.55))*mix(1.,.8+.4*vn(vM*19.),f);
  float run=smoothstep(.55,.8,vn(vec2(vM.y*1.5,vM.x*.16)))*smoothstep(.2,.7,vn(vM*.5+4.));diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.4,.42),run*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.17,.06),smoothstep(.72,.84,vn(vM*1.9+21.))*smoothstep(.4,.7,vn(vM*9.))*.55);}`,
{ bump: 'return .09*vn(m*1.3)+.018*vn(m*5.)+.004*vn(m*21.);' })

/** Canvas with the low sun behind it and, after dark, a lamp: brighter towards the lamp, which `glow` in its colours does not know, so blue marks how much. */
const tent = (uLit: Shared[string]) => drawn('tent', { roughness: 0.95, side: DoubleSide }, 'diffuseColor.rgb*=(.9+.16*vn(vM*vec2(1.1,.5)))*(.94+.1*vn(vM*vec2(140.,140.)));', {
  extra: 'uniform float uLit;', uniforms: { uLit },
  more: { '#include <lights_fragment_begin>': through('.55'), '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.6,.27)*uLit*.34;' },
})
/** The glass and wick of a lamp that is small and near. */
const wick = (uLit: Shared[string]) => drawn('wick', { roughness: 0.3 }, '', { extra: 'uniform float uLit;', uniforms: { uLit }, more: { '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.47,.13)*(.25+1.9*uLit);' } })
const float = (value: number) => value.toFixed(2)
/** How far from its middle to the edge of the water, as `offPool` in ground.ts has it. */
const HOLE = `float hole(vec2 m){vec2 q=(m-vec2(${POOL.at.map(float)}))/vec2(${float(POOL.wide)},${float(POOL.deep)});float a=atan(q.y,q.x);return length(q)/(1.+.1*sin(a*3.+1.)+.05*sin(a*7.));}`
/** What the water shows upside down, as round things: a middle and half a size. An elephant looks to +z. */
const ORBS = {
  grown: [[0, 2, -0.35, 0.86, 0.98, 1.5], [0, 2.6, 1.4, 0.48, 0.56, 0.62], [0, 2.45, 1, 1.25, 0.66, 0.3], [0, 0.8, 0.55, 0.66, 1.3, 0.34], [0, 0.8, -1.1, 0.66, 1.3, 0.34], [0, 1.1, 2.3, 0.2, 1.3, 0.3]],
  young: [[0, 1.9, 0, 0.9, 1.3, 1.9], [0, 0.7, 0, 0.7, 1, 1.1]],
  tree: [[0, 5, 0, 0.45, 6, 0.45], [0, 12.9, 0, 6, 0.8, 6], [0, 8.6, 1, 4, 0.5, 4]],
  egret: [[0, 0.6, 0, 0.09, 0.12, 0.2], [0, 0.88, 0.08, 0.04, 0.16, 0.06]],
  thorn: [[0, 3, 0, 0.5, 4, 0.5], [0, 10.2, 0, 8.6, 0.9, 8.6]],
}
const seen = ([u, v]: Spot, orbs: number[][], turn = 0, size = 1) => `{vec3 o=turned(P-vec3(${float(u)},0.,${float(v)}),${float(Math.sin(turn))},${float(Math.cos(turn))})/${float(size)},d=turned(R,${float(Math.sin(turn))},${float(Math.cos(turn))});${orbs.map(([x, y, z, a, b, c]) => `s=max(s,orb(o-vec3(${[x, y, z].map(float)}),d,vec3(${[a, b, c].map(float)})));`).join('')}}`
/** Still brown water at every level but Ultra, whose mirror draws the place anew: the sky, the sun, the grass of the far bank, the family and the trees are worked out from where the eye's ray goes, and rings spread from the trunks. */
const waterhole = (uTime: Shared[string], uLit: Shared[string]) => finish('water of the hole', new MeshStandardMaterial({ color: '#6b5a3c', roughness: 1, metalness: 0 }), {
  uniforms: { uTime, uLit },
  vertex: { '#include <common>': '#include <common>\nvarying vec3 vG,vEye;', '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vEye;uniform float uTime,uLit;${NOISE}${HOLE}
      vec3 turned(vec3 p,float s,float c){return vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);}
      float orb(vec3 o,vec3 d,vec3 r){o/=r;d/=r;float t=max(0.,-dot(o,d)/dot(d,d));return 1.-smoothstep(.82,1.12,length(o+d*t));}
      vec2 ring(vec2 m,float far){float l=length(m);return m/max(l,.05)*sin(l*8.-uTime*3.2)*exp(-l*far)*smoothstep(.05,.3,l);}`,
    '#include <opaque_fragment>': `{vec3 to=vG-vEye;float away=length(to);vec3 V=to/away;float calm=1./(1.+away*.035);
      vec2 a=vG.xz*vec2(1.5,2.1)+uTime*.22,b=vG.zx*5.1-uTime*.4;
      vec2 slope=((vec2(vn(a),vn(a+37.))-.5)*.05+(vec2(vn(b),vn(b+19.))-.5)*.03)*calm;
      ${ELEPHANTS.filter(({ does }) => does !== 'walks').map(({ at, towards, size }) => `slope+=(ring(vG.xz-vec2(${from(at, size * 2.9, towards).map(float)}),.55)*.07+ring(vG.xz-vec2(${at.map(float)}),.45)*.03)*calm;`).join('')}
      vec3 R=reflect(V,normalize(vec3(slope.x,1.,slope.y)));R.y=max(R.y,.004);R=normalize(R);float dusk=step(.01,uLit);
      vec3 low=mix(vec3(.60,.71,.82),vec3(.98,.60,.29),dusk),mid=mix(vec3(.20,.38,.68),vec3(.56,.47,.50),dusk),top=mix(vec3(.08,.2,.5),vec3(.20,.24,.40),dusk);
      vec3 sky=mix(mix(low,mid,smoothstep(.02,.3,R.y)),top,smoothstep(.25,.9,R.y));
      vec3 sun=vec3(-.916,.191,-.352);float glow=max(0.,dot(R,sun));
      // the far bank: how high its grass stands as the ray sees it
      vec2 D=vec2(${float(POOL.wide)},${float(POOL.deep)}),q=(vG.xz-vec2(${POOL.at.map(float)}))/D,d=R.xz/D;float dd=dot(d,d),qd=dot(q,d);float out_=(-qd+sqrt(max(0.,qd*qd-dd*(dot(q,q)-1.9))))/dd;
      float tall=out_*R.y+(vn(vG.xz*vec2(2.3,2.3))-.5)*.35;float bank=1.-smoothstep(.35,1.05,tall);
      vec3 P=vec3(vG.x,0.,vG.z);float s=0.;${seen(FEVER[0].at, ORBS.tree)}${seen(TREE, ORBS.thorn)}float leaves=s;s=0.;
      ${ELEPHANTS.map(({ at, towards, size, young }) => seen(at, young ? ORBS.young : ORBS.grown, heading(towards), size)).join('')}
      vec3 seen=sky+dusk*vec3(1.,.72,.38)*(pow(glow,900.)*9.+pow(glow,60.)*.35)*(1.-leaves);
      seen=mix(seen,mix(vec3(.10,.13,.06),vec3(.16,.14,.05),dusk),leaves*.85);
      seen=mix(seen,mix(vec3(.38,.30,.15),vec3(.50,.32,.12),dusk)*(.75+.5*vn(vG.xz*3.)),bank*.8);
      seen=mix(seen,mix(vec3(.13,.115,.10),vec3(.17,.12,.10),dusk),s*.92);s=0.;${EGRETS.map((spot, i) => seen(spot, ORBS.egret, i * 1.7)).join('')}seen=mix(seen,vec3(.85,.78,.72),s*.8);
      float pool=hole(vG.xz);float clear=pow(1.-max(0.,-V.y),3.);
      vec3 own=mix(vec3(.17,.13,.075),vec3(.24,.16,.085),smoothstep(.8,1.1,pool));
      outgoingLight=mix(own,seen,mix(.5,.95,clear)*(1.-.45*smoothstep(.9,1.12,pool)));}\n#include <opaque_fragment>`,
  },
})

/** Thin sheets over the far plain, as `veld` in plain.ts lays them: blue in their colours says which is land (to 1), a path (2 to 3) or a shadow (4), which lies there only in the evening. */
const veld = (uLit: Shared[string]) => drawn('veld', { roughness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }, `{vec3 kind=vColor.rgb;float n=vn(vM*.11)*.6+vn(vM*.37)*.4;
    if(kind.b<1.5){float green=smoothstep(.25,.85,kind.g+(n-.5)*.9),earth=smoothstep(.3,.8,kind.r+(n-.5)*.8);diffuseColor=vec4(mix(vec3(.15,.15,.045),vec3(.50,.34,.18),earth),kind.b*max(green*.72,earth*.7));}
    else if(kind.b<3.5){float worn=1.-smoothstep(.1,1.,abs(vM.x)+(vn(vec2(vM.x*2.,vM.y*.9))-.5)*.5);diffuseColor=vec4(.58,.41,.23,(kind.b-2.)*worn*.6);}
    else{float ragged=(vn(vM*vec2(2.6,19.))-.5)*.5;float crown=1.-smoothstep(.55,1.05,length(vec2(vM.x,(vM.y-.845)/.15))+ragged),stem=(1.-smoothstep(.04,.22,abs(vM.x)))*step(vM.y,.85)*.7;diffuseColor=vec4(.10,.085,.07,max(crown,stem)*.85*step(.01,uLit));}}`, { extra: 'uniform float uLit;', uniforms: { uLit } })

/** The trodden rim: black and wet by the water, pale and dry where the grass begins, full of the prints of feet, and gone where its sheet ends. */
const mud = () => drawn('mud', { roughness: 0.95, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, color: '#ffffff', vertexColors: false }, `{float pool=hole(vM),n=vn(vM*.9),wet=1.-smoothstep(1.0,1.26,pool+(n-.5)*.16);vec3 dry=mix(vec3(.40,.27,.15),vec3(.52,.37,.22),n);
    diffuseColor.rgb=mix(dry,vec3(.13,.085,.05),wet*.85)*(.82+.3*vn(vM*6.));vec2 t=tread(vM);diffuseColor.rgb*=1.-.42*t.x+.07*t.y;gWet=wet;
    diffuseColor.a=1.-smoothstep(1.34,1.7,pool+(vn(vM*1.6)-.5)*.3);}`, {
  // round feet of elephants, and the small ones of all who drink
  extra: `${HOLE}float gWet;vec2 foot(vec2 m,float often){vec2 i=floor(m),f=fract(m)-.5;float h=h21(i);f+=(vec2(h21(i+3.1),h21(i+7.7))-.5)*.4;float l=length(f*vec2(1.,1.+.3*h))/(.17+.13*h);return vec2(1.-smoothstep(.3,1.,l),smoothstep(.7,1.1,l)*(1.-smoothstep(1.1,1.7,l)))*step(h21(i+11.3),often)*(.4+.6*h);}
    vec2 tread(vec2 m){float near=smoothstep(1.75,1.1,hole(m));return max(foot(m*1.25,.5*near),foot(m*3.1+5.,.22*near)*.35);}`,
  bump: 'vec2 t=tread(m);return -.03*t.x+.008*t.y+.03*vn(m*2.4)+.004*vn(m*11.);',
  more: { '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(.95,.68,gWet);' },
})
/** Whatever has a plain colour of its own, in cloth, leather or skin. */
const plain = () => drawn('plain', { roughness: 0.85 }, 'diffuseColor.rgb*=.92+.14*vn(vM*vec2(23.,23.));')

const SHEET = 'attribute vec2 metres;varying vec2 vQ,vSeed;void main(){vQ=metres;vec4 p=vec4(0.,0.,0.,1.);mat4 m=modelViewMatrix;\n#ifdef USE_INSTANCING\nm=m*instanceMatrix;vSeed=instanceMatrix[3].xz;\n#endif\n'
/** Flames: three tongues that lick upwards on a sheet that always faces the lens. */
const flame = (uTime: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uTime },
  vertexShader: `${SHEET}p=m*p;float s=length(m[1].xyz);p.xy+=position.xy*s;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec2 vQ,vSeed;uniform float uTime;${NOISE}void main(){float y=vQ.y;float t=uTime*2.6+vSeed.x*7.;float x=vQ.x+(vn(vec2(y*3.-t,vSeed.x*9.))-.5)*.7*y;
    float body=(1.-smoothstep(.0,.62*(1.-y)+.02,abs(x)))*smoothstep(0.,.08,y);float n=vn(vec2(x*5.,y*3.5-t))*.65+vn(vec2(x*11.,y*8.-t*1.7))*.35;float a=body*smoothstep(.28+y*.35,.75,n+.42*(1.-y));
    gl_FragColor=vec4(mix(vec3(1.,.2,.03),vec3(1.,.72,.28),a*(1.-y*.6))*a*1.7,a);}`,
})
/** Dust that animals raise, and the sun in it. Soft sheets that face the lens. */
const dust = (uTime: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime },
  vertexShader: `${SHEET}p=m*p;p.xy+=position.xy*vec2(length(m[0].xyz),length(m[1].xyz));gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec2 vQ,vSeed;uniform float uTime;${NOISE}void main(){vec2 q=vQ*2.-1.;float n=vn(q*2.1+vSeed+uTime*.08)*.6+vn(q*5.+vSeed*2.-uTime*.1)*.4;float a=(1.-smoothstep(.2,1.,length(q)))*smoothstep(.15,.85,n);gl_FragColor=vec4(vec3(.93,.62,.34),a*.3);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})

/** A tower of cloud a long way off, with the sun on its right side and its foot in the haze. White by day. */
const cloud = (uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uLit },
  vertexShader: 'attribute vec2 metres;varying vec2 vQ;void main(){vQ=metres;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vQ;uniform float uLit;${NOISE}
    void main(){vec2 q=vQ*vec2(1.25,2.);q+=(vec2(vn(q*9.),vn(q*9.+5.))-.5)*.07+(vec2(vn(q*23.),vn(q*23.+5.))-.5)*.035;float top=-1.,lit=0.;
    for(int i=0;i<34;i++){float n=float(i),y=.12+1.45*n/34.,wide=mix(.5,.17,smoothstep(.15,1.55,y));vec2 c=vec2(.62+(h21(vec2(n,3.1))-.5)*2.*wide*.7+.05*sin(y*2.4),y);float r=wide*(.42+.34*h21(vec2(n,7.7)));
      vec2 d=(q-c)/r;float m=dot(d,d);if(m<1.){float z=sqrt(1.-m),h=z*r+.12*h21(vec2(n,1.3));if(h>top){top=h;lit=clamp(.42+.62*d.x+.38*d.y+.1*z,0.,1.);}}}
    if(top<0.)discard;lit=clamp(lit+(vn(q*13.)-.5)*.3,0.,1.);float foot=1.-smoothstep(.25,.95,q.y);float a=smoothstep(.0,mix(.06,.5,foot),top)*smoothstep(.2,.95,q.y+(vn(q*vec2(3.,9.))-.5)*.25);vec3 c=mix(mix(vec3(.6,.67,.77),vec3(1.05),lit),mix(vec3(.5,.42,.5),vec3(1.04,.74,.54),lit),step(.01,uLit));
    gl_FragColor=vec4(mix(c,mix(vec3(.74,.82,.9),vec3(.93,.68,.5),step(.01,uLit)),.55*smoothstep(1.,.1,q.y)),a*.9);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})

export const finishes: NonNullable<Shown['finishes']> = {
  [LOOSE.thorn]: thorn, [LOOSE.grass]: ({ uTime }): Material => grass(uTime), [LOOSE.flame]: ({ uTime }) => flame(uTime), [LOOSE.dust]: ({ uTime }) => dust(uTime), [LOOSE.cloud]: ({ uLit }) => cloud(uLit), [LOOSE.veld]: ({ uLit }) => veld(uLit),
  waterhole: ({ uTime, uLit }) => waterhole(uTime, uLit), mud, bark, hide, ear, giraffe, leopard, granite, plain, tent: ({ uLit }) => tent(uLit), wick: ({ uLit }) => wick(uLit),
}
