import { Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { finish, NOISE, patch, POINTS, type Shared } from '../../kit/finishes/patch'
import { windowGlass } from '../../kit/finishes/window'
import { EAST, EAVES, NORTH, PALMS_BY_POOL, POOL_HOUSE, POOLSIDE, SET_BACK, SOUTH, TERRACE_EDGE } from './measures'

const METRES = { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' }

/**
 * Half round clay tiles in rows that run down the slope, one laid over two: each is lit as the round thing it is, its colour its own. Measured
 * from the eaves; what lies under nought is the edge, where one looks into the mouths of the tiles.
 */
export const tejas = () => finish('tejas', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.93 }), {
  vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}float gBend;`,
    '#include <color_fragment>': `#include <color_fragment>
      {vec2 q=vM/vec2(.27,.42);float a=fwidth(q.x),near=clamp(1.3-a*1.15,0.,1.);float c=fract(q.x)-.5;vec2 own=floor(vec2(q.x,q.y+.5*step(.3,abs(c))));float t=h21(own+3.),up=fract(q.y+.5*step(.3,abs(c)));
      // five clays, as roofs are mended with what there is: straw, buff, rust, grey, and a few that are all but white
      float sort=h21(own+41.);vec3 clay=mix(vec3(.8,.74,.66),vec3(1.16,1.12,1.04),t);clay=mix(clay,vec3(1.,.72,.52)*(.8+.3*t),step(.82,sort));clay=mix(clay,vec3(.66,.64,.6),step(.9,sort));clay=mix(clay,vec3(1.3,1.27,1.2),step(.955,sort));
      float channel=smoothstep(.24,.42,abs(c));gBend=sin(c*6.2832)*(1.-channel*1.7)*near;
      if(vM.y<0.){float h=-vM.y/.17;vec2 m=vec2(c*.27,(1.-h)*.17);float r=length(m);float mouth=smoothstep(.085+a*.05,.07,r);diffuseColor.rgb*=mix(.8,mix(1.,.2,mouth)*mix(1.,.55,channel),near);gBend=0.;}
      else{float lip=smoothstep(.17+a*.5,.02,up)*clamp(1.3-fwidth(q.y)*1.6,0.,1.);diffuseColor.rgb*=mix(vec3(.93,.9,.87),clay*(1.-.5*channel)*(1.-.34*lip),near);}
      // whole stretches are older than others, and rain has drawn them out down the slope; on the north side moss sits in the channels
      float old=vn(vM*vec2(.21,.13)+3.),run=vn(vM*vec2(1.3,.17)+9.);diffuseColor.rgb*=mix(vec3(.74,.71,.68),vec3(1.1,1.05,1.),smoothstep(.15,.8,old*.65+run*.35));
      float north=smoothstep(.1,.3,-(vec4(normalize(vNormal),0.)*viewMatrix).z),moss=north>0.?north*smoothstep(.42,.7,vn(vM*.7+21.)*.55+vn(vM*2.9)*.45)*(.45+.55*channel):0.;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.125,.045)*(.7+.6*t),moss*.72*step(0.,vM.y));}`,
    '#include <normal_fragment_maps>': `{vec3 along=cross((viewMatrix*vec4(0.,1.,0.,0.)).xyz,normal);if(dot(along,along)>.001){along=normalize(along);
      float way=sign(dot(dFdx(-vViewPosition),along)*dFdx(vM.x)+dot(dFdy(-vViewPosition),along)*dFdy(vM.x));normal=normalize(normal+along*way*gBend*.85);}}`,
  },
})

/** The round tiles over a ridge, one on the next, bedded in pale mortar on either side. Measured along it, and from -1 to 1 across. */
export const caballete = () => finish('caballete', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.95 }), {
  vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float x=vM.x/.42,near=clamp(1.3-fwidth(x)*1.4,0.,1.),t=h21(vec2(floor(x),3.)),edge=abs(vM.y)+.16*(vn(vec2(vM.x*4.,1.))-.5);
      vec3 clay=mix(vec3(.72,.62,.52),vec3(1.16,1.1,1.02),t)*mix(1.,mix(.5,1.,smoothstep(0.,.16,fract(x))),near);diffuseColor.rgb=mix(diffuseColor.rgb*clay,vec3(.62,.585,.52)*(.85+.25*vn(vM*6.)),smoothstep(.68,.76,edge));}`,
  },
})

/** Grass that is built and not painted, and raked sand: both only a colour that is never quite even. */
const even = (name: string, grain: string) => () => finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, side: DoubleSide }), {
  vertex: POINTS, fragment: { '#include <common>': `#include <common>\nvarying vec3 vG;${NOISE}`, '#include <color_fragment>': `#include <color_fragment>\ndiffuseColor.rgb*=${grain};` },
})
export const turf = even('turf', '.66+.22*vn(vG.xz*.9)+.3*vn(vG.xz*9.)*clamp(1.-fwidth(vG.x)*6.,0.,1.)')
export const sand = even('sand', '.9+.12*vn(vG.xz*vec2(3.,.6))+.05*vn(vG.xz*23.)')

/** Where the ground or the floor is at the foot of a wall, and how high the eaves over it are: the terrace, the pool, and the wing below. */
const FEET = `float foot=vG.z>50.?-3.9:vG.x>${(TERRACE_EDGE + 0.5).toFixed(1)}?${POOLSIDE.toFixed(1)}:0.,brow=vG.x>${(TERRACE_EDGE + 0.5).toFixed(1)}&&vG.z<-29.?${(POOLSIDE + POOL_HOUSE.eaves).toFixed(1)}:${EAVES.toFixed(1)};`
/**
 * Limewash laid on by hand every spring: never quite flat, so that a low sun shows the strokes and the hollows; here and there a paler repair, earth
 * thrown up by the rain at its foot, and grey where it runs down from the eaves.
 */
export const limewash = () => finish('limewash', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.94 }), {
  vertex: {
    '#include <common>': '#include <common>\nvarying vec2 vM;varying vec3 vG;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vG=position;',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG;${NOISE}float gTrowel;`,
    '#include <color_fragment>': `#include <color_fragment>
      {vec2 q=vM+vec2(vG.x+vG.z,0.)*.37;float fine=clamp(1.2-fwidth(vM.y)*7.,0.,1.),wide=vn(q*vec2(.31,.24)),mid=vn(q*vec2(1.5,1.1)+5.);gTrowel=mid*.016;${FEET}
      diffuseColor.rgb*=mix(vec3(.84,.82,.785),vec3(1.04,1.035,1.03),clamp(wide*.75+mid*.32,0.,1.));
      float mend=smoothstep(.6,.7,vn(q*vec2(.47,.62)+31.)+.16*mid);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.845,.8)*vColor.rgb/max(vColor.g,.2),mend*.32*fine);
      float h=vG.y-foot;diffuseColor.rgb*=mix(vec3(1.),vec3(.9,.72,.47),.75*smoothstep(1.15,-.1,h+(wide-.5)*1.1+(mid-.5)*.5)*step(-.6,h));
      float d=brow-.45-vG.y;if(d>-.5&&d<3.7){float run=vn(vec2(q.x*2.1,vG.y*.1));diffuseColor.rgb*=1.-smoothstep(2.6,0.,d-run*1.1)*(.1+.2*run);}}`,
    // the slope of its hollows, from how they change from one dot to the next
    '#include <normal_fragment_maps>': `{vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition),p=cross(b,normal),q=cross(normal,a);float det=dot(a,p);normal=normalize(abs(det)*normal-clamp(1.3-fwidth(vM.y)*9.,0.,1.)*sign(det)*(dFdx(gTrowel)*p+dFdy(gTrowel)*q));}`,
  },
})

/** The streak of dust that rain washes down from a sill. Runs from -1 to 1 across it and from 0 at the sill to 1 where it ends. */
export const streak = () => finish('streak', new MeshBasicMaterial({ color: '#4a4034', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), {
  vertex: METRES,
  fragment: { '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`, '#include <color_fragment>': '#include <color_fragment>\n{float edge=smoothstep(.35,1.,abs(vM.x));diffuseColor.a=.3*pow(max(0.,1.-vM.y),1.6)*(.35+.65*mix(vn(vec2(vM.x*5.+9.,vM.y*.7)),1.,edge))*(1.-smoothstep(.93,1.,abs(vM.x)));}' },
})

/** Louvred shutters in a dark blue grey, bleached by the sun. Measured across and up in metres. */
export const louvres = () => finish('louvres', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.75 }), {
  vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': '#include <color_fragment>\n{float near=clamp(1.2-fwidth(vM.y)*16.,0.,1.),slat=fract(vM.y/.075);diffuseColor.rgb*=mix(.82,mix(.35,1.25,smoothstep(0.,.75,slat)),near*step(.0,vM.x))*(.85+.3*vn(vM*vec2(3.,9.)));}',
  },
})

/** The kit's windows with their frames painted a dark blue grey, as all the joinery here is. */
export function casements({ uLit, uSky }: Pick<Shared, 'uLit' | 'uSky'>) {
  const glass = windowGlass('window', { uLit, uSky, uShare: { value: 0.3 } })
  const before = glass.onBeforeCompile.bind(glass)
  glass.onBeforeCompile = (shader, gl) => {
    before(shader, gl)
    shader.fragmentShader = patch(shader.fragmentShader, { 'vec3(.018,.075,.062)': 'vec3(.04,.056,.074)', 'vec3(.7,.71,.67)': 'vec3(.04,.056,.074)' })
  }
  glass.customProgramCacheKey = () => 'place blue grey casements'
  return glass
}

const box = (u0: number, y0: number, v0: number, u1: number, y1: number, v1: number) => `vec3(${[u0, y0, v0].map((n) => n.toFixed(2)).join()}),vec3(${[u1, y1, v1].map((n) => n.toFixed(2)).join()})`

/**
 * The still pool, tiled all but black, so that it shows what stands about it. A mirror costs a second picture, so this works out what each dot
 * would see: the white houses with their roofs and arches, the palms, the mountain, and the sky. All of it breaks up softly where the water moves.
 */
export const stillPool = ({ uTime, uSky }: Pick<Shared, 'uTime' | 'uSky'>) => finish('stillPool', new MeshStandardMaterial({ color: '#0a1a1e', roughness: 0.12, metalness: 0, envMapIntensity: 0 }), {
  uniforms: { uTime, uSky },
  vertex: {
    '#include <common>': `${POINTS['#include <common>']}varying vec3 vEye;`,
    '#include <begin_vertex>': `${POINTS['#include <begin_vertex>']}vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;`,
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vEye;uniform float uTime;uniform vec3 uSky;${NOISE}
      float into(vec3 from,vec3 way,vec3 low,vec3 high){vec3 a=(low-from)/way,b=(high-from)/way,s=min(a,b),l=max(a,b);float n=max(s.x,max(s.y,s.z)),f=min(l.x,min(l.y,l.z));return f>max(n,0.)?n:1e5;}
      vec3 seen(vec3 from,vec3 way,float soft){float flat_=length(way.xz),up=way.y/flat_;vec2 along=way.xz/flat_;float side=atan(way.x,-way.z);
        // the sky, gold at its foot and deep above, and the mountain against it
        vec3 c=mix(vec3(.5,.34,.2),uSky*vec3(.3,.37,.44),smoothstep(.02,.15,up));c=mix(c,uSky*vec3(.05,.12,.2),smoothstep(.1,.42,up));
        float ridge=.116*exp(-pow((side+.05)/.13,2.))+.07*exp(-pow((side-.16)/.14,2.))+.06*exp(-pow((side+.5)/.3,2.))+.02;c=mix(c,vec3(.19,.17,.2),smoothstep(ridge+.01,ridge-.01,up)*.85);
        float trees=.035+.03*vn(vec2(side*40.,1.));c=mix(c,vec3(.03,.045,.02),smoothstep(trees+.01,trees-.01,up));
        float best=1e5;vec3 wall=vec3(0.);float eaves=0.;
        ${[box(POOL_HOUSE.u[0], POOLSIDE, POOL_HOUSE.v[0], POOL_HOUSE.u[1], POOLSIDE + 4.6, POOL_HOUSE.v[1]), box(-17, -4, NORTH, SET_BACK.u, EAVES + 2, SOUTH), box(20, -4, NORTH, EAST, EAVES + 2, SET_BACK.from), box(20, -4, SET_BACK.to, EAST, EAVES + 2, SOUTH), box(-78, -8, 55, 39, 7, 72)]
          .map((each, i) => `{float d=into(from,way,${each});if(d<best){best=d;eaves=${[POOLSIDE + POOL_HOUSE.eaves, EAVES, EAVES, EAVES, 5][i].toFixed(2)};vec3 p=from+way*d;wall=${i === 4 ? 'vec3(.25,.25,.28)' : i ? 'vec3(.95,.66,.38)' : 'vec3(.26,.25,.27)'};
            float s=${i % 4 ? 'p.z' : 'p.x'};float y=p.y${i ? '' : `+${-POOLSIDE}.`};wall*=1.-${i === 4 ? '.3' : '.78'}*smoothstep(${i ? '.37,.31' : '.28,.22'},abs(fract(s/3.95+.24)-.5))*step(y,${i ? '3.4' : '2.5'});${i && i < 4 ? 'if(y<0.)wall=abs(s-3.)<4.2?vec3(.46,.34,.2):mix(vec3(.04,.055,.02),vec3(.22,.05,.1),step(.62,vn(vec2(s*.9,y*1.1))));else if(y>4.8)wall*=1.-.75*step(abs(fract(s/3.95+.24)-.5),.16)*step(abs(fract(y/3.)-.1),.3);' : ''}}}`).join('')}
        if(best<1e4){float y=from.y+way.y*best;c=mix(wall,vec3(.3,.19,.1),smoothstep(eaves-.1,eaves+.1,y));}
        // the palms about it: a stem, and a crown of feathers that arch over
        vec3 palms[${PALMS_BY_POOL.length}];${PALMS_BY_POOL.map(([u, v, high], i) => `palms[${i}]=vec3(${u.toFixed(1)},${high.toFixed(1)},${v.toFixed(1)});`).join('')}
        for(int i=0;i<${PALMS_BY_POOL.length};i++){vec2 to=palms[i].xz-from.xz;float t=dot(to,along);if(t<0.||t>best)continue;float s=to.x*along.y-to.y*along.x,y=from.y+up*t-palms[i].y,blur=.03+soft*t;if(abs(s)>4.)continue;
          float stem=smoothstep(.2+blur,.2-blur,abs(s+.02*y*y*.2))*step(y,0.);vec2 q=vec2(s,y-.35);q.y+=q.x*q.x*.17;float r=length(q*vec2(1.,1.35)),a=atan(q.y,q.x);
          float crown=smoothstep(3.1,2.2,r+.9*abs(sin(a*6.+float(i)))+blur);c=mix(c,vec3(.05,.045,.022),max(stem,crown)*.92);}
        return c;}`,
    '#include <opaque_fragment>': `{vec3 to=normalize(vG-vEye);float far=length(vG-vEye),t=uTime*.5,near=clamp(1.15-far*.014,0.,1.);vec2 a=vG.xz*vec2(1.1,.6);
      vec2 slope=vec2(vn(a+t)-.5,vn(a.yx*1.4-t+7.)-.5)*.02+vec2(vn(vG.xz*vec2(5.,2.6)+t*2.)-.5,vn(vG.zx*vec2(6.,3.)-t*2.)-.5)*.045*near;
      vec3 way=reflect(to,normalize(vec3(slope.x,1.,slope.y)));way.y=abs(way.y);vec3 shown=vec3(0.);
      for(int i=0;i<2;i++)shown+=seen(vG,normalize(way+vec3(0.,(float(i)-.5)*.011,0.)),.012);
      float gaze=clamp(-to.y,0.,1.);// three.js would lay the sky of the whole place over it, which makes it pale
      outgoingLight=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)*.7+min(reflectedLight.directSpecular,vec3(.5))*.3+vec3(.003,.011,.015)+shown/2.*vec3(.85,.95,1.)*mix(.12,.9,pow(1.-gaze,4.))*(.9+.2*vn(vG.xz*vec2(.5,1.9)+t));}\n#include <opaque_fragment>`,
  },
})

/** Grey limestone ten kilometres off: gullies that run down it, beds that cross it, pale scree below and scrub about its foot. Measured across and up in metres. */
export const sierra = () => finish('sierra', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1 }), {
  vertex: POINTS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;${NOISE}float crag(vec2 p){float a=1.-abs(2.*vn(p*vec2(.0105,.0026)+vn(p*.004)*1.6)-1.),b=1.-abs(2.*vn(p*vec2(.027,.008)+9.)-1.);return a*a*mix(20.,60.,vn(p*.0017+2.))+b*16.+vn(p*vec2(.05,.045))*14.;}float gCrag;`,
    '#include <color_fragment>': `#include <color_fragment>\n{float high=clamp(vG.y/1100.,0.,1.),n=(gCrag=crag(vG.xy))/84.,bed=vn(vec2(vG.x*.0016,vG.y*.03+vn(vG.xy*.003)*3.));
      diffuseColor.rgb*=mix(vec3(.62,.63,.68),vec3(1.2,1.17,1.1),n)*(.88+.24*bed);
      float scrub=smoothstep(.5,.72,vn(vG.xy*vec2(.02,.016)+3.)*.5+vn(vG.xy*vec2(.06,.05))*.25+.42*(1.-high*2.2));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.1,.052),scrub*.75*smoothstep(.62,.2,high));}`,
    '#include <normal_fragment_maps>': `{vec2 p=vG.xy;float a=gCrag;vec3 side=(viewMatrix*vec4(1.,0.,0.,0.)).xyz,rise=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;normal=normalize(normal-(side*(crag(p+vec2(14.,0.))-a)+rise*(crag(p+vec2(0.,14.))-a)*.6)/14.*smoothstep(0.,260.,vG.y));}`,
  },
})

/** Hillsides too steep to build on, seen from afar: cork oaks that stand in groups and along the folds, scrub between them, and bare red earth. Only these are drawn, over the ground that is there; how much of it grows comes with the colour. */
export const maquis = () => finish('maquis', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60 }), {
  vertex: POINTS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG;${NOISE}
      vec2 crown(vec2 p,float size,float share){vec2 i=floor(p/size),best=vec2(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(x,y);float n=h21(c+size);if(n>share)continue;
        vec2 d=p-(c+.5+(vec2(h21(c+3.1),h21(c+7.7))-.5)*.8)*size;float r=size*(.28+.36*h21(c+1.3));float m=1.-length(d)/r;if(m>best.x)best=vec2(m,.5+.5*dot(d/r,vec2(.82,-.57)));}return best;}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 p=vG.xz;float fold=vn(p*.0031+4.)*.62+vn(p*.0105)*.38,grove=smoothstep(.45,.56,fold)*vColor.r,bare=smoothstep(.34,.27,vn(p*.0042+50.)*.7+vn(p*.019)*.3)*vColor.r,far=smoothstep(7.,16.,max(fwidth(p.x),fwidth(p.y)));
      vec2 a=crown(p,19.,min(1.,grove*1.1+.035*vColor.r)),b=a.x>0.?vec2(0.):crown(p+40.,7.,vColor.r*(.04+.42*smoothstep(.36,.47,fold)));
      vec3 oak=mix(vec3(.016,.026,.012),vec3(.092,.15,.045),a.y)*(.8+.4*h21(floor(p/19.))),shrub=mix(vec3(.04,.06,.024),vec3(.125,.15,.06),b.y);float speck=vn(p*.05);
      if(a.x>0.)diffuseColor.rgb=oak;else if(b.x>0.)diffuseColor.rgb=shrub;else if(grove>.5)diffuseColor.rgb=mix(vec3(.02,.04,.014),vec3(.042,.068,.023),speck);else if(bare>.3+.5*speck)diffuseColor.rgb=mix(vec3(.15,.125,.066),vec3(.2,.175,.095),speck);else{if(vColor.r<.05+.2*speck)discard;diffuseColor.rgb=mix(vec3(.044,.078,.022),vec3(.098,.134,.042),vn(p*.011+8.)*.6+.4*speck);}
      if(far>0.&&grove>.5)diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.036,.064,.022),vec3(.07,.108,.036),speck),far);}`,
  },
})

/** A track and a farm on a hillside far off, drawn over whatever grows there. */
export const track = () => finish('track', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -260 }), {})

/** What lies over the sea on a clear day: too far off for the haze of the place, and hardly darker than the sky. */
export const faraway = ({ uSky }: Pick<Shared, 'uSky'>) => finish('faraway', new MeshBasicMaterial({ color: new Color('#ffffff'), fog: false, side: DoubleSide }), {
  uniforms: { uSky }, fragment: { '#include <common>': '#include <common>\nuniform vec3 uSky;', '#include <color_fragment>': '#include <color_fragment>\ndiffuseColor.rgb=uSky*vec3(.8,.8,.92);' },
})
