import { Color, DataTexture, DoubleSide, type IUniform, LinearFilter, LinearMipmapLinearFilter, type Material, MeshBasicMaterial, MeshStandardMaterial, type MeshStandardMaterialParameters, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import { CORNER_NW, CORNER_S, CORNER_SW, GREEN, HEADING, type House, NORTH_HILL, NORTH_HOUSES, onRow, QUAY, ROW, shares, SOUTH_END, SOUTH_HOUSES, SOUTH_SHORE, SQUARE, SQUARE_HOUSES, towards } from './measures'

// What only this harbour is made of: faded plaster, louvred shutters, blinds, varnish, and water that holds the painted houses.

const METRES = { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vG;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vG=position;' }
const drawn = (name: string, about: MeshStandardMaterialParameters, pixels: string, uniforms: Record<string, IUniform> = {}, said = '', glow = '') => finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, ...about }), {
  uniforms, vertex: METRES,
  fragment: { '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG;${said}${NOISE}`, '#include <color_fragment>': `#include <color_fragment>\n${pixels}`, ...(glow && { '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n${glow}` }) },
})
const num = (value: number) => `(${value.toFixed(4)})`

/** Lime wash on plaster, faded under the cornice and damp at its foot. Its metres run along the wall, with four times its top in every forty. */
export const plaster = () => drawn('plaster', { roughness: 0.95 }, `{float top=floor(vM.x/40.)*.25,s=mod(vM.x,40.);vec2 q=vec2(s+top*7.3,vM.y);float fine=clamp(1.2-fwidth(vM.y)*5.,0.,1.);
  float run=vn(vec2(q.x*2.3,q.y*.16))*.6+vn(vec2(q.x*5.1,q.y*.3))*.4,patch_=vn(q*.45)*.6+vn(q*1.3)*.4;vec3 k=diffuseColor.rgb;
  k*=.93+.14*patch_;float pale=smoothstep(3.6,.1,top-q.y)*(.35+.65*run);k=mix(k,mix(k,vec3(dot(k,vec3(.35,.5,.15))*1.12+.05),.55),pale*.55);
  float damp=smoothstep(2.6,.3,q.y-1.1+(patch_-.5)*2.6);k*=1.-.3*damp;k*=1.-.14*smoothstep(.6,.9,run)*smoothstep(7.,0.,top-q.y);k*=1.-.05*vn(q*9.)*fine;diffuseColor.rgb=k;}`)

/** Painted ornament, plain wood, stone that is too small to have courses. */
export const plain = () => drawn('plain', { roughness: 0.9 }, 'diffuseColor.rgb*=.93+.1*vn(vG.xz*1.1+vG.y*.9);')

/** Louvres in a frame with a rail across. Its metres are those of one leaf, from its hinge and from its foot. */
export const shutter = () => drawn('shutter', { roughness: 0.72, side: DoubleSide }, `{float a=fwidth(vM.y),near=clamp(1.25-a*16.,0.,1.);float l=fract(vM.y/.075);float slat=mix(1.,.55+.75*smoothstep(0.,.8,l),near);
  float mid=step(abs(fract(vM.x/.5)-.5),.4)*step(.08,vM.y)*step(.05,abs(vM.y-.9));diffuseColor.rgb*=mix(1.08,slat*.94,mid)*(.9+.2*vn(vG.xz*3.+vG.y));}`)

/** Canvas with the sun coming through it, faded in strips. */
export const blind = () => drawn('blind', { roughness: 0.95, side: DoubleSide }, 'diffuseColor.rgb*=.93+.08*vn(vM*vec2(1.6,.4))-.07*step(.94,fract(vM.x/1.15));', {}, '', 'totalEmissiveRadiance+=diffuseColor.rgb*.16*(gl_FrontFacing?.35:1.);')

/** The inside of a shop or a cafe: dark, with shelves, lamps and people's things in it. */
export const shop = (uLit: IUniform<number>) => drawn('shop', { roughness: 0.6 }, `{vec2 q=vec2(vM.x,vM.y-1.1);float own=floor(vM.x/3.1);vec2 c=vec2(fract(q.x/.34),fract(q.y/.52));vec2 i=vec2(floor(q.x/.34),floor(q.y/.52));
  vec3 things=mix(vec3(.3,.13,.06),vec3(.5,.42,.26),h21(i+own));things=mix(things,vec3(.1,.17,.2),step(.7,h21(i+5.)));float shelf=step(.2,c.y)*step(.1,c.x)*step(.35,h21(i+9.));
  diffuseColor.rgb=mix(vec3(.035,.027,.022),things*.38,shelf*step(.5,q.y)*step(q.y,2.3));diffuseColor.rgb*=.55+.45*smoothstep(0.,1.6,q.y);}`, { uLit }, 'uniform float uLit;',
  '{vec2 q=vec2(vM.x,vM.y-1.1);float lamp=smoothstep(.5,.05,length((vec2(fract(q.x/1.3)-.5,q.y-2.35))*vec2(1.3,1.)));totalEmissiveRadiance+=vec3(1.,.55,.22)*(lamp*.55+.035*smoothstep(.4,2.6,q.y))*(.75+uLit);}')

/** Round stones from the river, laid in panels between strips of pale slabs. */
export const pebbles = () => drawn('pebbles', { roughness: 0.9 }, `{vec2 q=vG.xz;vec2 c=abs(fract(q/vec2(6.4,5.6))-.5);float strip=step(.462,max(c.x,c.y));float a=length(fwidth(q));float near=clamp(1.3-a*12.,0.,1.);
  vec2 g=q*11.5,i=floor(g),f=fract(g);float d=9.,own=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y);float n=h21(i+o);vec2 k=o+vec2(n,h21(i+o+7.))*.75+.12-f;float e=length(k*vec2(1.,.82+.4*n));if(e<d){d=e;own=n;}}
  vec3 round_=diffuseColor.rgb*mix(.84,(.66+.5*own)*(.5+.62*smoothstep(.66,.2,d)),near);vec2 s=q/vec2(.9,.6);vec2 e=min(fract(s),1.-fract(s));
  vec3 slab=vec3(.42,.39,.335)*(.85+.22*h21(floor(s)))*(1.-.35*near*smoothstep(.05,.0,min(e.x,e.y)));diffuseColor.rgb=mix(round_,slab,strip)*(.82+.3*vn(q*.35))*(.92+.14*vn(q*2.1));}`)

/** The wall of a quay, green and dark where the water reaches. */
export const quayside = () => drawn('quayside', { roughness: 0.9 }, `{vec2 q=vec2(vM.x/1.05,vM.y/.38);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q);float a=fwidth(vM.y)/.38;
  float j=max(smoothstep(.06+a,.0,min(c.y,1.-c.y)),smoothstep(.03+a*.4,.0,min(c.x,1.-c.x)))*clamp(1.3-a*2.,0.,1.);diffuseColor.rgb*=(.78+.34*h21(vec2(floor(q.x),r)))*(1.-.4*j)*(.85+.25*vn(vM*2.3));
  float wet=smoothstep(.62,.12,vM.y+(vn(vM*vec2(.8,2.))-.5)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.06,.035),wet*.85);}`)

/** Mahogany under many coats of varnish, and a teak deck with dark seams. Metres run along the ship. */
export const varnish = () => drawn('varnish', { roughness: 0.16, envMapIntensity: 1.3 }, `{float g=vn(vec2(vM.x*.9,vM.y*17.))*.55+vn(vec2(vM.x*2.3,vM.y*53.))*.45*clamp(1.3-fwidth(vM.y)*30.,0.,1.);float p=fract(vM.y/.17);
  diffuseColor.rgb*=(.74+.5*g)*(1.-.22*smoothstep(.1,.0,min(p,1.-p))*clamp(1.2-fwidth(vM.y)*14.,0.,1.));}`)
export const teak = () => drawn('teak', { roughness: 0.78 }, `{float q=vM.y/.09;float a=fwidth(q),c=fract(q);float seam=smoothstep(.1+a,.0,min(c,1.-c))*clamp(1.2-a*1.3,0.,1.);
  diffuseColor.rgb*=(.84+.24*h21(vec2(floor(q),floor(vM.x/2.2+h21(vec2(floor(q),3.))*2.)))*clamp(1.4-a,0.,1.)+.1*vn(vec2(vM.x*3.,vM.y*60.)))*(1.-.62*seam);}`)
/** Painted hulls and roofs, cushions and cloth. */
export const enamel = () => drawn('enamel', { roughness: 0.32, envMapIntensity: 0.9, side: DoubleSide }, 'diffuseColor.rgb*=.96+.06*vn(vG.xz*1.7+vG.y);')
export const linen = () => drawn('linen', { roughness: 0.96, side: DoubleSide }, 'diffuseColor.rgb*=.93+.1*vn(vG.xz*4.+vG.y*3.);')
/** Dark glass with a little of the cabin behind it. */
export const cabin = (uSky: IUniform<Color>) => drawn('cabin', { roughness: 0.06, metalness: 0.1, envMapIntensity: 1.5 }, `{float c=fract(vM.x/.7);diffuseColor.rgb=mix(vec3(.02,.024,.026),vec3(.33,.29,.23),smoothstep(.1,.0,min(c,1.-c)-.06)*.55)+uSky*.05*smoothstep(0.,1.,vM.y);}`, { uSky }, 'uniform vec3 uSky;')
/** Dry walls and bare rock by the sea, darker where it is wet. */
export const shoreRock = () => drawn('shoreRock', { roughness: 0.95, side: DoubleSide }, `{vec2 p=vec2(vG.x+vG.z*.6,vG.y*1.6);float n=vn(p*.5)*.5+vn(p*1.7)*.3+vn(p*5.)*.2;float crack=smoothstep(.1,.0,abs(vn(p*vec2(.9,1.6)+3.)-.5))*.35;
  diffuseColor.rgb*=(.55+.9*n)*(1.-crack);float wet=smoothstep(1.,.2,vG.y+(n-.5)*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.035,.026),wet*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.085,.03),smoothstep(1.8,3.6,vG.y)*smoothstep(.45,.7,vn(p*.8+9.))*.8);}`)

/** The roof of a wood from some way off: clumps of leaves with the dark between them, lit from above. Its metres say how high a crown stands out of it. */
export const leafage = () => finish('leafage', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.55 }), {
  vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG;${NOISE}float solid3(vec3 p){return (vn(p.xz)+vn(p.xy+17.)+vn(p.zy+41.))/3.;}float clumps(vec3 p){return solid3(p*.62)*.42+solid3(p*1.6+5.)*.33+solid3(p*4.3)*.25;}`,
    '#include <color_fragment>': '#include <color_fragment>\n{float n=clumps(vG);diffuseColor.rgb*=mix(.28,1.75,smoothstep(.36,.64,n))*(.62+.55*vM.x);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.18,.7),smoothstep(.55,.8,vn(vG.xz*.12+7.)));}',
    '#include <normal_fragment_maps>': 'normal=normalize(normal+(vec3(solid3(vG*1.9),solid3(vG*2.3+9.),solid3(vG*2.1+31.))-.5)*2.6*clamp(1.5-length(fwidth(vG.xz))*.35,.2,1.));',
  },
})
/** Land across the gulf: hardly more than a tone of the air, paler where it meets the sea. */
export const farCoast = () => finish('farCoast', new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, fog: false }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: { '#include <common>': '#include <common>\nvarying vec2 vM;', '#include <color_fragment>': '#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(.50,.63,.74),diffuseColor.rgb,smoothstep(-.05,.6,vM.y));' },
})

// ---- the water ----

/** How much of the row's picture each part of it takes: the long row, the north and the west of the square, and the southern row. */
const PARTS = [0.56, 0.68, 0.84, 1] as const
const [WIDE, HIGH, UP] = [512, 64, 25.6]
/** The fronts in one small picture, as the water sees them: a colour for each metre, darker where the windows are, and clear above the roofs. */
function fronts(): DataTexture {
  const dots = new Uint8Array(WIDE * HIGH * 4)
  const rows: [readonly House[], number][] = [[NORTH_HOUSES, 0], [SQUARE_HOUSES[0], 0.4], [SQUARE_HOUSES[1], 1.4], [SOUTH_HOUSES, 0]]
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const [green, dark] = [rgb(GREEN), rgb('#3b332a')]
  for (let x = 0; x < WIDE; x++) {
    const at = (x + 0.5) / WIDE
    const part = PARTS.findIndex((end) => at < end)
    const from = part ? PARTS[part - 1] : 0
    const t = (at - from) / (PARTS[part] - from)
    const [houses, lift] = rows[part]
    const spans = shares(houses)
    const i = Math.max(0, spans.findIndex(([, end]) => t < end))
    const { wall, high, bays, blind = '#cfc4ac' } = houses[i]
    const across = (t - spans[i][0]) / (spans[i][1] - spans[i][0])
    const glazed = Math.abs((across * bays) % 1 - 0.5) < 0.24
    for (let y = 0; y < HIGH; y++) {
      const up = (y + 0.5) / HIGH * UP - QUAY - lift
      const floor = ((up - 4) % 3.05 + 3.05) % 3.05
      const tone = up < 2.4 ? dark : up < 3.6 ? rgb(blind) : up > high - 0.5 ? rgb('#8b857c') : glazed && floor > 0.6 && floor < 2.6 ? green : rgb(wall)
      dots.set([...tone, up < high + 0.4 ? 255 : 0], (y * WIDE + x) * 4)
    }
  }
  const picture = new DataTexture(dots, WIDE, HIGH, RGBAFormat, UnsignedByteType)
  Object.assign(picture, { colorSpace: SRGBColorSpace, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true })
  return picture
}
const vec = ([u, v]: readonly [number, number]) => `vec2(${num(u)},${num(v)})`
const RAD = Math.PI / 180

/**
 * The harbour, and the sea beyond it. What it mirrors is worked out from the way the light goes on from each dot: the painted fronts, the
 * hills over them, or the sky. So the houses lie in it at every level, and break up softly on the ripples.
 */
export const harbour = (uTime: IUniform<number>, uSky: IUniform<Color>, from: readonly [number, number, number]) => finish('water of the harbour', new MeshStandardMaterial({ color: '#ffffff', roughness: 0.2, metalness: 0, envMapIntensity: 1 }), {
  uniforms: { uTime, uSky, uFronts: { value: fronts() } },
  vertex: {
    '#include <common>': '#include <common>\nvarying vec3 vG,vE;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vE;uniform float uTime;uniform vec3 uSky;uniform sampler2D uFronts;uniform mat3 normalMatrix;${NOISE}
      vec3 gWave,gCalm;float gLost,gShore;const vec3 SUN=vec3(${from.map(num).join(',')});
      vec2 slope(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=h21(i),b=h21(i+vec2(1,0)),c=h21(i+vec2(0,1)),e=h21(i+vec2(1,1));return d*vec2(mix(b-a,e-c,u.y),mix(c-a,e-b,u.x));}
      float disc(vec2 p,vec2 c,float r){return length(p-c)-r;}
      float off(vec2 p){float n=disc(p,${vec(ROW.middle)},${num(NORTH_HILL.r)}),w=p.x-${num(SQUARE.east)};float s=(p.x-${num(CORNER_S[0])}-p.y+${num(CORNER_S[1])})*.7071-6.;s=min(s,disc(p,${vec(SOUTH_SHORE.at)},${num(SOUTH_SHORE.r)}));s=min(s,min(disc(p,vec2(80.,165.),97.),min(disc(p,vec2(205.,95.),92.),disc(p,vec2(305.,35.),62.))));return min(n,min(w,s));}
      float ring(vec2 p,vec2 d,vec2 c,float r){vec2 o=p-c;float b=dot(o,d),q=b*b-dot(o,o)+r*r;return q<0.?1e5:(-b-sqrt(q)>0.?-b-sqrt(q):1e5);}
      float wooded(vec2 p,vec2 d,vec2 c,float r,float top,float in_){vec2 o=p-c;float b=dot(o,d),q=b*b-dot(o,o)+r*r;if(q<0.||b>0.)return 0.;return top*(1.-exp(-sqrt(q)/42.))/(-b-sqrt(q)+in_);}
      vec2 line(vec2 p,vec2 d,vec2 a,vec2 b){vec2 e=b-a,o=a-p;float k=d.x*e.y-d.y*e.x;float t=(o.x*e.y-o.y*e.x)/k,s=(o.x*d.y-o.y*d.x)/k;return k<0.&&t>0.&&s>=0.&&s<=1.?vec2(t,s):vec2(1e5,0.);}
      float keel(float x){float t=clamp(x/25.,0.,1.),b=max(0.,(t-.45)/.55);return 2.75*(.82+.18*smoothstep(0.,.35,t))*max(0.,1.-pow(b,2.4));}
      float band(float y,float a,float b,float s){return smoothstep(a-s,a+s,y)*smoothstep(b+s,b-s,y);}
      vec4 boat(float x,float y,float s){float top=2.+1.05*smoothstep(7.5,25.,x);float hull=band(y,-9.,top,s)*band(x,0.,25.,s+.1);vec4 c=vec4(.0);vec3 wood=vec3(.2,.062,.026);
        float glass=band(y,2.7,3.45,s);float cabin=band(x,7.4,18.5,s)*band(y,top-.3,3.55,s),roof=band(x,4.9,18.9,s)*band(y,3.56,3.78,s),wheel=band(x,12.5,16.2,s)*band(y,3.7,5.2,s),sun=band(x,7.5,12.2,s)*band(y,5.55,5.95,s);
        float friends=band(x,1.3,6.,s)*band(y,2.,2.75,s)*.55;c=mix(c,vec4(.5,.4,.33,1.),friends);c=mix(c,vec4(mix(wood,vec3(.02,.024,.028),glass),1.),cabin);c=mix(c,vec4(mix(wood,vec3(.02,.024,.028),band(y,4.45,5.1,s)),1.),wheel);c=mix(c,vec4(.72,.68,.58,1.),max(roof,sun));
        vec3 side=mix(wood,vec3(.7,.66,.55),max(band(y,top-.28,top,s),band(y,.12,.3,s)));side=mix(side,vec3(.1,.025,.02),smoothstep(.12+s,.12-s,y));return mix(c,vec4(side,1.),hull);}
      float lit(vec2 n){return .36+1.15*max(0.,dot(vec3(n.x,0.,n.y),SUN));}`,
    '#include <color_fragment>': `{vec2 q=vG.xz;gShore=off(q);float far=smoothstep(140.,420.,length(q)),n=vn(q*.09)*.6+vn(q*.31+4.)*.4;
      vec3 deep=mix(vec3(.0085,.071,.064),vec3(.008,.07,.125),far);deep=mix(deep,vec3(.028,.215,.185),smoothstep(9.,.4,gShore+(n-.5)*7.)*.8);diffuseColor.rgb=deep*(.85+.3*n);}`,
    '#include <normal_fragment_maps>': `{vec2 q=vG.xz;float t=uTime;vec2 foot=max(abs(dFdx(q)),abs(dFdy(q)));float a=length(foot);vec4 w=vec4(.19,.62,1.9,5.6);vec4 keep=1./(1.+pow(w*a*1.15,vec4(3.)));
      float calm=mix(1.,.62,smoothstep(.5,.75,vn(q*.021+vec2(t*.01,3.))))*mix(.55,1.,smoothstep(0.,14.,gShore));vec4 amp=vec4(.020,.030,.036,.034)*calm*mix(1.,2.1,smoothstep(160.,500.,length(q)));
      vec2 s=slope(q*w.x+vec2(t*.05,t*.03))*amp.x*keep.x+slope(mat2(.8,.6,-.6,.8)*q*w.y+vec2(-t*.16,t*.1))*amp.y*keep.y;gCalm=vec3(-s.x,1.,-s.y);
      vec2 f=slope(mat2(.28,.96,-.96,.28)*q*w.z+vec2(t*.4,-t*.3))*amp.z*keep.z+slope(mat2(.5,.87,-.87,.5)*q*w.w+vec2(-t*.9,t*.7))*amp.w*keep.w;gCalm=normalize(gCalm+vec3(-f.x,0.,-f.y)*.75);s+=f;
      gLost=dot(amp*amp,1.-keep*keep);gWave=normalize(vec3(-s.x,1.,-s.y));normal=normalize(normalMatrix*gWave);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=.2;',
    '#include <opaque_fragment>': `{vec3 v=normalize(vG-vE),r=reflect(v,gCalm);r.y=abs(r.y);vec2 p=vG.xz,d=normalize(r.xz);float up=r.y/length(r.xz);
      float spread=.012+.9*sqrt(gLost)+.10*up;
      float R=${num(ROW.radius)};vec2 C=${vec(ROW.middle)};float t=1e5,x=-1.,here=1.;vec2 n=vec2(0.);
      {float a=ring(p,d,C,R);vec2 o=p+d*a-C;float b=degrees(atan(o.x,-o.y));b=b<0.?b+360.:b;if(a<1e4&&b>${num(ROW.from)}&&b<${num(ROW.to)}){t=a;x=(b-${num(ROW.from)})/${num(ROW.to - ROW.from)}*${num(PARTS[0])};n=normalize(o);here=smoothstep(0.,1.6,b-${num(ROW.from)});}}
      {vec2 h=line(p,d,${vec(onRow(ROW.to))},${vec(CORNER_NW)});if(h.x<t){t=h.x;here=1.;x=mix(${num(PARTS[0])},${num(PARTS[1])},h.y);n=vec2(.19,.98);}}
      {vec2 h=line(p,d,${vec(CORNER_NW)},${vec(CORNER_SW)});if(h.x<t){t=h.x;here=1.;x=mix(${num(PARTS[1])},${num(PARTS[2])},h.y);n=vec2(1.,0.);}}
      {vec2 h=line(p,d,${vec(CORNER_S)},${vec(SOUTH_END)});if(h.x<t){t=h.x;here=smoothstep(1.,.93,h.y);x=mix(${num(PARTS[2])},${num(PARTS[3])},h.y);n=vec2(${num(Math.sin(45 * RAD))},${num(-Math.cos(45 * RAD))});}}
      float ragged=vn(vec2(atan(d.y,d.x)*26.,2.))*.35+.8;float over=max(wooded(p,d,C,${num(NORTH_HILL.r)},112.,150.),wooded(p,d,${vec(SOUTH_SHORE.at)},${num(SOUTH_SHORE.r)},62.,58.));
      over=max(over,max(wooded(p,d,vec2(80.,165.),97.,58.,55.),max(wooded(p,d,vec2(205.,95.),92.,62.,55.),wooded(p,d,vec2(305.,35.),62.,34.,40.))));over*=ragged;
      over=max(over,.2*smoothstep(-.1,-.8,d.x));
      vec3 heaven=mix(uSky*1.55+.16,uSky*vec3(.62,.86,1.12),smoothstep(.05,.9,up));vec3 wood=mix(vec3(.030,.047,.022),vec3(.082,.102,.042),vn(vec2(atan(d.y,d.x)*60.,up*26.)))*1.25;
      const vec2 AHEAD=${vec(towards(HEADING))},ASIDE=${vec(towards(HEADING + 90))};vec2 bo=vec2(dot(p,AHEAD)+12.5,dot(p,ASIDE)),bd=vec2(dot(d,AHEAD),dot(d,ASIDE));float bl=-1.,bx=0.,bright=1.;
      {float way=sign(bo.y),k=-bd.y*way,w=2.7,l=0.;if(k>.02){for(int i=0;i<4;i++){l=max(0.,(abs(bo.y)-w)/k);w=keel(bo.x+bd.x*l);}float x=bo.x+bd.x*l;if(x>-.6&&x<25.4){bl=l;bx=x;bright=lit(ASIDE*way);}}
        if(bl<0.&&bo.x<0.&&bd.x>.02){l=-bo.x/bd.x;if(abs(bo.y+bd.y*l)<2.3){bl=l;bx=.8;bright=lit(-AHEAD);}}}
      vec3 seen=vec3(0.);float all=0.;float y1=up*t;float lod=clamp(log2(1.+spread*t*2.2),0.,4.);
      for(int i=-2;i<3;i++){float e=up+float(i)*spread*.75,w=i==0?.34:abs(i)==1?.22:.11;e=abs(e);vec3 c=mix(heaven,wood,smoothstep(over+spread,over-spread,e));
        if(x>=0.){float y=e*t;vec4 f=textureLod(uFronts,vec2(clamp(x,.002,.998),y/${num(UP)}),lod*.6);vec3 k=f.rgb/max(f.a,.05)*lit(n);k=mix(vec3(.25,.23,.19)*lit(n),k,smoothstep(.7,1.5,y+1.1*step(5e3,t)));c=mix(c,k,f.a*here*step(y,${num(UP - 0.6)}));}
        if(bl>=0.){vec4 b=boat(bx,e*bl,.05+spread*bl*.9);c=mix(c,b.rgb*bright,b.a);}
        seen+=c*w;all+=w;}
      seen/=all;float face=clamp(dot(-v,normalize(mix(vec3(0.,1.,0.),gWave,.8))),0.,1.);float f=.022+.9*pow(1.-face,4.6)*(1.-min(.35,gLost*16.));
      outgoingLight=totalDiffuse*(1.-f)+seen*f+min(reflectedLight.directSpecular,vec3(1.2))*.5;}\n#include <opaque_fragment>`,
  },
})

/**
 * Whatever floats, upside down in the water: it is drawn under the surface and laid flat on it, each dot where somebody sees it, so that it
 * goes behind quays and hulls as the water does. Ripples break it up, the more the higher the thing stands.
 */
export const upside = (uTime: IUniform<number>): Material => finish('water, and what floats in it', new MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, transparent: true, depthWrite: true }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nvarying vec3 vW,vEye;',
    '#include <project_vertex>': `vec4 mvPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      mvPosition=instanceMatrix*mvPosition;
      #endif
      {vec4 w=modelMatrix*mvPosition;w.y=min(w.y,-.0005);vW=w.xyz*10.;vEye=cameraPosition*10.;mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;float t=cameraPosition.y/(cameraPosition.y-w.y);
      vec3 q=mix(cameraPosition,w.xyz,t*.985);vec4 c=projectionMatrix*viewMatrix*vec4(q,1.);float back=length(w.xyz-cameraPosition);gl_Position.z=(c.z/c.w-.00002/(1.+back))*gl_Position.w;}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vW,vEye;uniform float uTime;${NOISE}`,
    '#include <opaque_fragment>': `{float t=vEye.y/(vEye.y-vW.y);vec3 q=mix(vEye,vW,t);vec3 v=normalize(q-vEye);float deep=-vW.y;float n=vn(q.xz*vec2(1.7,1.9)+vec2(uTime*.35,-uTime*.25))*.6+vn(q.xz*4.7+uTime*.5)*.4;
      float keep=mix(.62,1.,smoothstep(.3,.66,vn(vec2(dot(q.xz,normalize(v.xz))*2.6,dot(q.xz,vec2(-v.z,v.x))*.5)+uTime*.3)))*smoothstep(.14+.16*min(deep,3.),.40+.16*min(deep,3.),n+.33-.02*deep);float f=.022+.9*pow(1.-clamp(-v.y,0.,1.),4.6);diffuseColor.a=clamp(f*1.05+.10,0.,1.)*keep*smoothstep(26.,9.,deep);outgoingLight*=.86;}\n#include <opaque_fragment>`,
  },
})
