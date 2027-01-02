import { DoubleSide, MeshStandardMaterial, ShaderMaterial } from 'three'
import type { Own } from '../../kit/finishes'
import { drawn } from '../../kit/finishes/drawn'
import { finish, NOISE, under } from '../../kit/finishes/patch'
import { harbour } from './harbourWater'

// Finishes that only this place has. Each takes its colour from the faces.

/**
 * The slice: strips of expanded metal, and a band of windows that climbs and falls. `metres` is how far round the building a dot lies, and how
 * far over the middle of that band, so the band bends with the folds.
 */
const slice = () => drawn('slice', { roughness: 0.46, metalness: 0.3, envMapIntensity: 1.1 }, {
  extra: 'float gPane;vec3 gLamp;',
  pixels: `{float a=fwidth(vM.x),b=fwidth(vM.y)+.001,near=clamp(1.3-a*2.6,0.,1.);float q=vM.x/.6,id=floor(q),c=fract(q);
    float seam=smoothstep(.06+a,.0,min(c,1.-c)*.6)*near;float t=h21(vec2(id,3.));float gaze=abs(dot(normalize(vViewPosition),normalize(vNormal)));
    diffuseColor.rgb*=mix(1.,.93+.12*t,near)*(1.-.3*seam)*(.94+.08*vn(vec2(vM.x*.07,vM.y*.3)))*mix(1.1,.93,smoothstep(.1,.85,gaze));
    {float mesh=clamp(1.2-a*26.,0.,1.);vec2 g=fract(vec2(vM.x/.075+.5*mod(floor(vM.y/.036),2.),vM.y/.036))-.5;diffuseColor.rgb*=1.-.3*mesh*smoothstep(.42,.2,length(g*vec2(1.,.8)));}
    float d=abs(vM.y)-1.3;gPane=clamp(.5-d/b,0.,1.);float frame=clamp(.5-(abs(d)-.07)/b,0.,1.);float w=vM.x/1.5,pane=floor(w),f=fract(w);float bar=clamp(.5-(min(f,1.-f)*1.5-.045)/a,0.,1.)*clamp(1.6-a*2.5,.25,1.);
    float deep=smoothstep(1.3,.65,vM.y);vec3 glass=vec3(.045,.085,.095)*(.75+.5*h21(vec2(pane,1.)))*(.55+.45*deep);
    // the rooms behind: a pale ceiling with lamps in it, and a blind here and there
    float lamp=smoothstep(.09,.03,abs(vM.y-.6-.1*h21(vec2(floor(w/3.),8.))))*step(.3,h21(vec2(floor(w/3.),2.)))*smoothstep(.45,.3,abs(fract(w*.5)-.5));
    glass=mix(glass,vec3(.34,.36,.35),step(.86,h21(vec2(pane,5.)))*step(.1,vM.y)*.7);gLamp=vec3(1.,.86,.62)*lamp*gPane*(1.-bar)*.16;
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(glass,vec3(.1,.11,.115),bar),gPane);diffuseColor.rgb*=1.-.45*frame*near;}`,
  rough: 'roughnessFactor=mix(roughnessFactor,.07,gPane);', glow: 'totalEmissiveRadiance+=gLamp;',
})
/** Its underside: the same metal in the shade, lit by what the deck throws up, with round lamps let into it. */
const belly = () => drawn('belly', { roughness: 0.6, metalness: 0.15 }, {
  extra: 'vec3 gLamp;',
  pixels: `{vec2 p=vM;float a=max(fwidth(p.x),fwidth(p.y)),near=clamp(1.3-a*2.2,0.,1.);float c=fract(p.x/.6);diffuseColor.rgb*=(.95+.1*h21(vec2(floor(p.x/.6),1.)))*(1.-.28*near*smoothstep(.05+a,0.,min(c,1.-c)*.6));
    vec2 g=p/4.2,i=floor(g);vec2 o=(fract(g)-.5-(vec2(h21(i),h21(i+9.))-.5)*.55)*4.2;gLamp=vec3(1.,.9,.72)*clamp(.5+(.17-length(o))/a,0.,1.)*1.4;}`,
  glow: 'totalEmissiveRadiance+=vColor.rgb*.12+gLamp;',
})

/** Panes from floor to ceiling in thin dark frames, seen through, with the sky and the harbour in them where one looks along them. */
const clear = (name: string, { wide = 1.5, high = 4, tint = '.05,.075,.08', least = 0.16 } = {}) => finish(name, new MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.1, transparent: true, depthWrite: false, side: DoubleSide, envMapIntensity: 1.1 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}float gBar;`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 s=vec2(${wide.toFixed(2)},${high.toFixed(2)}),q=vM/s,c=fract(q);vec2 a=fwidth(vM)+.001;vec2 e=min(c,1.-c)*s;vec2 l=clamp(.5+(vec2(.04,.055)-e)/a,0.,1.)*clamp(1.7-a*2.2,.18,1.);gBar=max(l.x,l.y);
      float gaze=abs(dot(normalize(vViewPosition),normalize(vNormal)));float shine=pow(1.-gaze,4.);vec3 glass=mix(vec3(${tint}),vec3(.4,.5,.56),shine);
      diffuseColor.rgb=mix(glass,vColor.rgb,gBar);diffuseColor.a=mix(${least.toFixed(2)}+.05*h21(floor(q))+.5*shine,1.,gBar);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(.05,.5,gBar);',
  },
})

/** Rooms with their lamps on all day: every face gives back a little warm light of its own. */
const warm = () => drawn('warm', { roughness: 0.75 }, { pixels: 'diffuseColor.rgb*=.94+.1*vn(vM*.7);', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.56)*.62;' })
/** Floors of narrow oak boards, in such a room. */
const oak = () => drawn('oak', { roughness: 0.5 }, {
  pixels: `{float q=vM.y/.14,a=fwidth(q),r=floor(q),c=fract(q),n=clamp(1.2-a,0.,1.);float t=h21(vec2(r,floor(vM.x/2.2+h21(vec2(r,3.))*2.2)));diffuseColor.rgb*=mix(1.,.84+.3*t,n)*(1.-.4*n*smoothstep(.1+a*.5,0.,min(c,1.-c)));}`,
  glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.82,.6)*.42;',
})
/** White ceilings with rows of lamps. */
const ceiling = () => drawn('ceiling', { roughness: 0.8 }, {
  extra: 'float gLamp;',
  pixels: '{vec2 p=abs(fract(vM/vec2(3.,5.))-.5)*vec2(3.,5.);vec2 a=fwidth(vM)+.001;vec2 l=clamp(.5+(vec2(.09,1.2)-p)/a,0.,1.);gLamp=l.x*l.y;}',
  glow: 'totalEmissiveRadiance+=vColor.rgb*vec3(1.,.84,.62)*(.34+1.5*gLamp);',
})
/** A bookcase, its shelves 0.36 m apart and packed with spines of every colour. */
const shelves = () => drawn('shelves', { roughness: 0.8 }, {
  pixels: `{vec2 p=vM;float row=floor(p.y/.36),y=fract(p.y/.36)*.36,a=fwidth(p.x),b=fwidth(p.y);float w=.055,id=floor(p.x/w),n=clamp(1.4-a*16.,0.,1.);float r=h21(vec2(id,row)),h=.2+.1*h21(vec2(floor(id/3.),row+5.));
    vec3 c=r<.2?vec3(.42,.09,.06):r<.38?vec3(.07,.13,.3):r<.54?vec3(.55,.33,.08):r<.7?vec3(.07,.24,.2):r<.85?vec3(.6,.54,.42):vec3(.28,.1,.22);c*=.8+.4*h21(vec2(id,row+2.));
    c*=1.-.5*n*smoothstep(.25,0.,min(fract(p.x/w),1.-fract(p.x/w)));c=mix(mix(c,vec3(.24,.17,.13),.55),c,n);float over=step(h,y)*n+(1.-n)*.35;c=mix(c,vec3(.025,.02,.018),over);float board=clamp(.5+(.03-y)/b,0.,1.);
    bool side=p.y<0.;diffuseColor.rgb=side?vColor.rgb:mix(c,vColor.rgb,board);}`,
  glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.56)*.6;',
})

/** Cloth on boards, as books are bound, or leather where `metres` begins at sixty: one has a fine weave, the other is grained, mottled and has a shine. */
const bound = () => drawn('bound', { roughness: 0.84 }, {
  pixels: `{float a=max(fwidth(vM.x),fwidth(vM.y)),n=clamp(1.1-a*30.,0.,1.);vec3 c=diffuseColor.rgb*(.9+.16*vn(vM*vec2(.9,.5)));
    if(vM.x>50.)c*=(.84+.26*vn(vM*2.6)*vn(vM*vec2(1.1,.8)+4.)*2.)*(1.-.16*n*vn(vM*34.));else{vec2 g=vM*150.;c*=1.-.1*n*(sin(g.x)*sin(g.y)+.3*vn(vM*vec2(3.,50.)));}diffuseColor.rgb=c*(.95+.08*vn(vM*6.));}`,
  rough: 'if(vM.x>50.)roughnessFactor=.46+.2*vn(vM*3.);',
})
/** The cut edge of a thousand leaves. Its lines run the way `metres` does first. */
const leaf = () => drawn('pages', { roughness: 0.92 }, {
  pixels: '{float a=fwidth(vM.x),n=clamp(1.3-a*9.,0.,1.);diffuseColor.rgb*=mix(.9,.66+.42*h21(vec2(floor(vM.x/.05),2.)),n)*(.95+.08*vn(vec2(vM.x*.8,vM.y*.3)));}',
})
/** Stiff paper, through which the sun comes a little. Where `metres` begins at nought it is printed with stones. */
const paper = () => drawn('paper', { roughness: 0.96, side: DoubleSide }, {
  pixels: `{vec2 q=vM/vec2(.46,.24);q.x+=.5*mod(floor(q.y),2.)+.16*vn(vM*3.);vec2 c=fract(q),e=min(c,1.-c)*vec2(.46,.24);float a=max(fwidth(vM.x),fwidth(vM.y));float line=smoothstep(.014+a,.004,min(e.x,e.y))*clamp(1.2-a*14.,0.,1.)*step(vM.x,50.);
    diffuseColor.rgb*=(.95+.08*vn(vM*21.))*(1.-.36*line*(.5+.8*vn(vM*7.)))*mix(1.,.92+.15*h21(floor(q)),step(vM.x,50.));}`,
  glow: 'totalEmissiveRadiance+=diffuseColor.rgb*directionalLights[0].color*max(0.,-dot(normalize(vNormal)*(gl_FrontFacing?1.:-1.),directionalLights[0].direction))*.075;',
})
/** Worn granite along the line of the quay: slabs of three greys, a strip of small setts every few metres, damp patches, and puddles that hold the sky. */
const slabs = () => drawn('quay slabs', { roughness: 0.86 }, {
  extra: 'float gWet;',
  pixels: `{vec2 m=vec2(dot(vM,vec2(.669,.743)),dot(vM,vec2(.743,-.669)));float a=max(fwidth(m.x),fwidth(m.y)),far=clamp(1.15-a*1.3,0.,1.),near=clamp(1.2-a*14.,0.,1.);bool sett=fract(m.y/6.3)<.143;vec2 z=sett?vec2(.3,.225):vec2(1.8,.9),q=m/z;q.x+=.5*mod(floor(q.y),2.);vec2 c=fract(q),e=min(c,1.-c)*z;
    float t=h21(floor(q)+3.),j=smoothstep(.022+a*.7,.004,min(e.x,e.y))*(sett?clamp(1.3-a*5.,0.,1.):far);vec3 k=diffuseColor.rgb*mix(vec3(1.),t<.4?vec3(.84,.85,.87):t<.7?vec3(1.02,.98,.93):vec3(.94,.97,1.02),far)*(sett?.86:1.);
    k*=(.84+.17*vn(m*.31)+.1*vn(m*2.1)*far)*(1.-.2*near*(h21(floor(m*130.))-.5));k=mix(k,vec3(.13,.115,.09),j*.62);k*=1.-.22*far*smoothstep(.72,.8,vn(m*3.7+9.));
    float w=vn(m*.19+1.7)*.68+vn(m*.8)*.32;gWet=smoothstep(.81,.835,w);k*=1.-.24*smoothstep(.68,.82,w);diffuseColor.rgb=mix(k,k*.5,gWet);}`,
  rough: 'roughnessFactor=mix(roughnessFactor,.08,gWet);',
})
/** Chalk on rough stone, which takes it only where it stands up. Where it has been rubbed over a field it is thinner. */
const chalk = () => drawn('chalk', { roughness: 1 }, { pixels: '{float n=vn(vM*26.)*.6+vn(vM*71.)*.4;if(n<(vM.x>100.?.5:.3)+.16*vn(vM*1.7)-clamp(fwidth(vM.x)*6.,0.,.25))discard;}' })
const sand = () => drawn('sand', { roughness: 1 }, { pixels: '{float a=fwidth(vM.x);if(vM.x>50.&&vn(vM*9.)*.6+vn(vM*31.)*.4<.5)discard;diffuseColor.rgb*=(.86+.2*vn(vM*6.))*(1.-.22*clamp(1.-a*40.,0.,1.)*(h21(floor(vM*160.))-.4));}' })
/** Poured concrete in long boards' lengths, wet and green where the harbour reaches it: `metres` counts heights. */
const wharf = () => drawn('wharf', { roughness: 0.85 }, {
  pixels: `{float a=fwidth(vM.x);float c=fract(vM.x/3.);diffuseColor.rgb*=(.84+.2*vn(vec2(vM.x*.9,vM.y*.35)))*(1.-.4*clamp(1.-a*3.,0.,1.)*smoothstep(.01+a,0.,min(c,1.-c)*3.));
    float wet=smoothstep(-1.5+.35*vn(vec2(vM.x*.6,1.)),-2.,vM.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.05,.035),wet*.85);}`,
  rough: '{float wet=smoothstep(-1.6,-2.,vM.y);roughnessFactor=mix(roughnessFactor,.3,wet);}',
})
/** What shines by itself, in its own colour. */
const shining = () => drawn('shining', { roughness: 0.5 }, { glow: 'totalEmissiveRadiance+=vColor.rgb*1.5;' })
/** A thick woollen carpet. */
const wool = () => drawn('wool', { roughness: 1 }, { pixels: '{float n=clamp(1.2-fwidth(vM.x)*14.,0.,1.);diffuseColor.rgb*=.92+.1*vn(vM*3.)+.16*n*(vn(vM*38.)-.5);}', glow: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.82,.6)*.3;' })
/** Coats, skin and hair: as they are coloured, and no shine. */
const dressed = () => { const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }); m.name = 'dressed'; return m }
/** Smooth lacquer, for play and for boats. */
const lacquer = () => { const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }); m.name = 'lacquer'; return m }
/** Thin rubber with the sun in it. */
const balloon = () => drawn('balloon', { roughness: 0.22 }, { glow: 'totalEmissiveRadiance+=vColor.rgb*.22;' })
/** Heaped clouds of a fair morning: flat below, piled up above, bright towards the sun and blue away from it. */
const clouds = () => new ShaderMaterial({
  name: 'clouds', transparent: true, depthWrite: false, side: DoubleSide,
  vertexShader: 'attribute vec2 across,metres;varying vec2 vQ,vO;varying float vW;void main(){vQ=across;vO=metres;vW=abs(across.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vQ,vO;varying float vW;${NOISE}float heap(vec2 p){float f=0.,g=.5;for(int i=0;i<4;i++){f+=g*vn(p);p=mat2(.8,.6,-.6,.8)*p*2.07+3.7;g*=.52;}return f+.03;}
    void main(){float x=vQ.x/vW,full=1.-x*x,lid=(.5+.42*vn(vec2(vQ.x*1.1+vO.x,1.)))*full,e=smoothstep(0.,.16,vQ.y-.05*vn(vec2(vQ.x*3.,vO.x)))*(lid-vQ.y*.95+.05)*1.5;if(e+.5*full<.06)discard;
    vec2 q=vQ*vec2(1.9,2.6)+vO.x;float n=heap(q),a=smoothstep(.04,.34,e+(n-.52)*1.15*full);if(a<.01)discard;float s=clamp((n-heap(q+vec2(vO.y*.3,.24)))*3.4+.2+vQ.y*.95,0.,1.);
    gl_FragColor=vec4(mix(vec3(.5,.6,.76),vec3(1.5,1.34,1.14),s*s*(3.-2.*s)),a*.94);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
})

export const finishes: Own['finishes'] = {
  slice, belly, paper, warm, oak, ceiling, shelves, bound, pages: leaf, quaySlabs: slabs, wharf, shining, wool, dressed, lacquer, chalk, sand, balloon, lagoon: (given) => under(harbour(given)), jet: clouds,
  // these two take the names of kinds that are seen through, as those throw no shade and darken no corner
  glassroof: () => clear('glassroof of the hall'), curtain: () => clear('curtain of the story room', { wide: 2.6, high: 3.6, tint: '.07,.09,.09', least: 0.05 }),
}
