import { AdditiveBlending, BackSide, DoubleSide, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import { BOX, CARPET, FILM_LAMPS, FOOT, FRONT, HEAD, SEA, STEPS } from './measures'

// Finishes that only the Palais has. All read where a face lies from `metres`, which run from left to right and up, as seen from outside,
// and what light falls on it from where it stands. What is seen through goes by names that light/corners.ts leaves out.

type Value<T> = { value: T }
const METRES = { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' }
/** And besides, where it stands and which way it looks, in the place's own axes. */
const STANDS = { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vP,vN;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vP=position;vN=normal;' }
const standard = (rough: number, more = {}) => new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: rough, ...more })

const float = (value: number) => value.toFixed(3)
const vec3 = (...all: number[]) => `vec3(${all.map(float).join()})`
/** What the film lamps throw on a spot that faces a way, without the cost of a true lamp for each: a cone from every one, weaker with distance. `round_` lets it reach round soft things. */
const FILM_LIGHT = `float spot(vec3 p,vec3 n,vec3 a,vec3 way,float power,float round_){vec3 l=a-p;float d=dot(l,l);l*=inversesqrt(d);return power*smoothstep(.74,.985,dot(-l,way))*max((dot(n,l)+round_)/(1.+round_),0.)/(d+14.);}
  float filmLight(vec3 p,vec3 n,float round_){return ${FILM_LAMPS.map(({ at: [u, v], high, on, power }) => {
    const way = [on[0] - u, on[1] - high, on[2] - v]
    const long = Math.hypot(...way)
    return `spot(p,n,${vec3(u, high, v)},${vec3(...way.map((each) => each / long))},${float(power)},round_)`
  }).join('+')};}`
/** Their colour, and the colour of what falls out of the rooms. */
const [COLD, WARM] = ['vec3(.9,.95,1.)', 'vec3(1.,.58,.27)']
/** Warm light from the rooms behind the glass on whatever lies before them: strong at the foot of the panes, and none from the white walls by the steps. */
const SPILL = `float spill(vec3 p){float out_=p.z-(${float(FRONT)});return smoothstep(-16.,0.,out_)*(exp(-max(out_,0.)/3.2)+.34*exp(-max(out_,0.)/11.))*smoothstep(9.,15.,abs(p.x)+max(out_,0.)*.25)*smoothstep(56.,36.,abs(p.x));}`

/** Panes before lit rooms. A ray is followed into the room behind, so that its lamps, columns and people move as they should when one walks past. */
export const rooms = (uLit: Value<number>) => finish('rooms', standard(0.07, { metalness: 0.25, envMapIntensity: 1.1 }), {
  uniforms: { uLit },
  vertex: {
    '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vIn;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;{vec3 e=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz,d=position-e;vec3 r=normalize(cross(vec3(0.,1.,0.),normal));vIn=vec3(dot(d,r),d.y,-dot(d,normal));}',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vIn;uniform float uLit;float gBar;vec3 gRoom;${NOISE}
      float bar(float x,float w,float a){return clamp((w+a*.5-abs(x))/a,0.,1.)*min(1.,w*2./a+.35);}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 a=fwidth(vM)+1e-4;vec2 c=(fract(vM/vec2(1.5,1.2)+.5)-.5)*vec2(1.5,1.2);gBar=max(bar(c.x,.035,a.x),bar(c.y,.028,a.y));
      float lo=vM.y<7.?0.:7.,hi=vM.y<7.?6.7:14.8;vec3 d=vec3(vIn.xy,max(vIn.z,.02));float back=8./d.z,lid=(d.y>0.?hi-vM.y:lo-vM.y)/(abs(d.y)<1e-3?1e-3:d.y);float t=min(back,lid);vec3 q=vec3(vM,0.)+d*t;
      float own=h21(vec2(floor(q.x/9.),lo+2.));vec3 col;float soft=clamp(1.-fwidth(q.x)*.6,0.,1.);
      if(back<lid){float up=(q.y-lo)/(hi-lo);col=mix(vec3(.24,.11,.05),vec3(.95,.55,.26),smoothstep(-.1,1.15,up)*(.55+.6*own));vec2 p=vec2(mod(q.x,4.5)-2.25,q.y-lo);
        col*=mix(1.,(.8+.2*step(.06,fract(q.x/2.25)))*(.86+.14*step(.5,fract(q.x/4.5+.25))),soft);if(p.y>3.1&&p.y<5.6&&abs(p.x)<1.5)col*=mix(vec3(.5,.62,.8),vec3(.95,.5,.42),h21(vec2(floor(q.x/4.5),lo+9.)))*1.25;if(abs(p.x)<1.05&&p.y<2.7)col=mix(vec3(.16,.07,.035),vec3(1.,.78,.5),step(.5,h21(vec2(floor(q.x/4.5),lo)))*.8);}
      else if(d.y>0.){vec2 g=fract(q.xz/vec2(2.25,2.))-.5;col=vec3(.62,.4,.22)+vec3(1.5,1.2,.85)*smoothstep(.16,.06,length(g));}
      else col=vec3(.3,.17,.1)*(.8+.4*step(.5,fract(q.x*.4)));
      float tc=2.6/d.z;if(tc<t){float x=vM.x+d.x*tc,y=vM.y+d.y*tc;float e=mod(x,6.)-3.;if(abs(e)<.26&&y>lo&&y<hi)col=vec3(.85,.66,.46)*(1.-abs(e)*2.2);}
      for(int i=0;i<2;i++){float tp=(1.6+float(i)*2.4)/d.z;if(tp<t){float x=vM.x+d.x*tp+float(i)*3.7,y=vM.y+d.y*tp-lo;float n=floor(x/.9),r=h21(vec2(n,lo+float(i)));vec2 p=vec2(x-(n+.3+.4*r)*.9,y)*(1.+.14*r);
        float who=step(h21(vec2(n,lo+5.+float(i))),.1+.34*step(.55,h21(vec2(floor(n/5.),lo+float(i)))));float s=max(step(length((p-vec2(0.,1.62))*vec2(1.2,1.)),.13),step(abs(p.x),.13+.1*smoothstep(1.52,1.38,p.y)-.05*smoothstep(1.2,.9,p.y))*step(p.y,1.5)*step(0.,p.y));col=mix(col,mix(vec3(.05,.03,.035),vec3(.34,.2,.15),step(.8,r)),s*who*soft);}}
      gRoom=col*(.55+.6*own);diffuseColor.rgb=mix(diffuseColor.rgb*.62+gRoom*.05,vec3(.045,.05,.055),gBar);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.5,gBar);',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gRoom*vec3(.95,.93,.9)*uLit*.72*(1.-gBar);',
  },
})

/** Smooth white cladding: panels five metres by three that differ by a shade, an open joint between them, a fine grain, and faint streaks where rain runs down. The film lamps light it, and on the great box lamps along its lower edge. */
export const clad = (uLit: Value<number>) => finish('clad', standard(0.62), {
  uniforms: { uLit }, vertex: STANDS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vP,vN;uniform float uLit;${NOISE}${FILM_LIGHT}${SPILL}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 size=vec2(2.5,1.5),q=vM/size,c=(fract(q+.5)-.5)*size,a=fwidth(vM)+1e-4;vec2 j=clamp((.022+a*.5-abs(c))/a,0.,1.)*min(vec2(1.),.06/a),lip=clamp((.03+a*.5-abs(c-.05))/a,0.,1.)*min(vec2(1.),.06/a);
      float near=clamp(1.-max(a.x,a.y)*9.,0.,1.);float grain=(vn(vM*38.)*.5+vn(vM*vec2(90.,70.))*.5-.5)*near;float streak=vn(vec2(vM.x*2.6,vM.y*.11+7.))*vn(vec2(vM.x*.4,3.));
      diffuseColor.rgb*=(.9+.1*h21(floor(q+.5)+3.))*(.97+.06*vn(vM*.35)+.1*grain-.1*streak)*(1.-.5*max(j.x,j.y))*(1.+.07*max(lip.x,lip.y));
      if(vP.y>${float(BOX.under)}&&abs(vP.x)<${float(BOX.half + 0.1)})diffuseColor.rgb*=.58+.42*exp((${float(BOX.under)}-vP.y)/6.);}`,
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{vec3 n=normalize(vN);float lamps=filmLight(vP,n,0.)*.42;vec3 warm=${WARM}*(.5*spill(vP)*step(abs(n.y),.5)+.22*smoothstep(8.,4.,vP.y)*step(abs(n.y),.5));
      float up=vP.y-${float(BOX.under)};if(up>-.1&&n.y<.5&&abs(vP.x)<${float(BOX.half + 0.1)}){float s=(fract((n.z>.9?vP.x:vP.z-.9)/3.375)-.5)*3.375;lamps+=.26*exp(-up/5.)+.5*exp(-up/1.9)*exp(-s*s/(.5+up*up*.5));}
      totalEmissiveRadiance+=diffuseColor.rgb*uLit*(${COLD}*min(lamps,1.1)+warm);}`,
  },
})

/** Narrow slats that run along the front, dark between them, with light from the lamps among them. */
export const slatted = (uLit: Value<number>) => finish('slatted', standard(0.8), {
  uniforms: { uLit }, vertex: METRES,
  fragment: {
    '#include <common>': '#include <common>\nvarying vec2 vM;uniform float uLit;float gSlat;',
    '#include <color_fragment>': '#include <color_fragment>\n{float q=vM.y/.24,a=fwidth(q);gSlat=mix(smoothstep(.2,.3,abs(fract(q)-.5)),.5,clamp(a*1.6-.3,0.,1.));diffuseColor.rgb*=mix(.34,1.,gSlat);}',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\n{vec2 p=vec2(mod(vM.x,2.4)-1.2,mod(vM.y,2.1)-1.05);totalEmissiveRadiance+=vec3(1.,.63,.32)*uLit*(.1+.5*exp(-dot(p,p)*1.5)+2.2*smoothstep(.13,.07,length(p)))*(.3+.7*gSlat);}',
  },
})

/** The red carpet: a short thick pile that lies this way and that, with a seam every two metres, soft folds, and the marks of a fortnight of shoes. The film lamps lie on it in pools, and where they do not reach it takes a little blue from the sky. */
export const carpet = (uLit: Value<number>) => finish('carpet', standard(1, { envMapIntensity: 0.5 }), {
  uniforms: { uLit }, vertex: STANDS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vP,vN;uniform float uLit;${NOISE}${FILM_LIGHT}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 a=fwidth(vM)+1e-4;float wide=max(a.x,a.y),near=clamp(1.3-wide*30.,0.,1.);float seam=clamp((.014+a.x*.5-abs(fract(vM.x*.5+.5)-.5)*2.)/a.x,0.,1.)*min(1.,.05/a.x);
      float d=vP.z-${float(FOOT)};float half_=d<0.?mix(${float(STEPS.top)},${float(STEPS.foot)},clamp((vP.z-(${float(HEAD)}))/${float(FOOT - HEAD)},0.,1.)):${float(CARPET.half)}+${float(CARPET.foot - CARPET.half)}*pow(max(0.,1.-d/${float(CARPET.narrow)}),1.5);
      float in_=half_-abs(vM.x);float edge=smoothstep(0.,.9,in_)*.34+.66;float hem=smoothstep(.1+wide,.1,abs(in_-.16))*min(1.,.07/wide);
      float pile=mix(.5,h21(floor(vM*150.)),near)*.3+vn(vM*vec2(23.,31.))*.2*clamp(1.5-wide*12.,0.,1.);
      float brushed=vn(vM*vec2(.9,.45)+2.)*.5+vn(vM*vec2(2.7,1.9))*.3+vn(vM*vec2(7.,5.))*.2;
      float fold=vn(vec2(vM.x*.35+vM.y*.2,vM.y*1.15));fold=smoothstep(.0,.16,abs(fold-.5))*.16+.84;
      float walked=exp(-vM.x*vM.x/5.)*.5+.5;float scuff=smoothstep(.66,.86,vn(vM*vec2(3.4,1.3)+11.)*.6+vn(vM*vec2(9.,4.)+5.)*.4)*walked*step(.5,normalize(vN).y);
      diffuseColor.rgb*=(.52+.56*brushed+.42*pile)*edge*mix(1.,fold,step(0.,d))*(1.-.4*seam)*(1.-.22*hem);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+vec3(.02,.008,.01),scuff*.22);}`,
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{float lamps=filmLight(vP,normalize(vN),0.);lamps*=.75+.75*lamps;float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
      totalEmissiveRadiance+=diffuseColor.rgb*uLit*(.06+lamps*${COLD}*(1.+.5*rim))+vec3(.003,.006,.016)*(.25+rim)*uLit/(1.+lamps*3.);}`,
  },
})

/** Small stone slabs, a little polished by many feet. The rooms behind the glass and the film lamps throw their light on them. */
export const stones = (uLit: Value<number>) => finish('stones', standard(0.46), {
  uniforms: { uLit }, vertex: STANDS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vP,vN;uniform float uLit;${NOISE}${FILM_LIGHT}${SPILL}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 q=vM/vec2(.8,.4);q.x+=.5*mod(floor(q.y),2.);vec2 c=fract(q);vec2 a=fwidth(vM)/vec2(.8,.4);float w=max(a.x,a.y);float j=max(smoothstep(.012+w,0.,min(c.x,1.-c.x)),smoothstep(.022+w,0.,min(c.y,1.-c.y)))*clamp(1.-w*1.8,0.,1.);
      float tone=mix(.5,h21(floor(q)),clamp(1.2-w,0.,1.));diffuseColor.rgb*=(.78+.26*tone+.12*vn(vM*.21)+.06*vn(vM*9.)*clamp(1.-w*3.,0.,1.))*(1.-.38*j);diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.98,.9),step(.7,tone));}`,
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{float bars=.8+.2*smoothstep(.1,.3,abs(fract(vP.x/3.)-.5));
      totalEmissiveRadiance+=diffuseColor.rgb*uLit*(${WARM}*1.9*spill(vP)*bars+${COLD}*min(filmLight(vP,normalize(vN),0.),1.2)*.34);}`,
  },
})

/** Everybody in the square: cloth, skin and hair, lit by the same lamps, which is worked out at their corners. */
export const guests = (uLit: Value<number>) => finish('guests', standard(0.68, { envMapIntensity: 0.9 }), {
  uniforms: { uLit },
  vertex: {
    '#include <common>': `#include <common>\nvarying vec3 vFilm;${FILM_LIGHT}${SPILL}`,
    '#include <begin_vertex>': `#include <begin_vertex>\nvFilm=${COLD}*min(filmLight(position,normalize(normal),.45),1.5)*.8+vec3(1.,.8,.6)*.42*smoothstep(16.,-2.,position.z)*smoothstep(13.,8.,abs(position.x))*(.6-.4*normal.z)+${WARM}*spill(position)*.9*max(0.,.35-.65*normal.z);`,
  },
  fragment: {
    '#include <common>': '#include <common>\nvarying vec3 vFilm;uniform float uLit;',
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);totalEmissiveRadiance+=uLit*(diffuseColor.rgb*vFilm+vec3(.03,.033,.042)*rim*(.25+dot(vFilm,vec3(.8))));}`,
  },
})

/** What is being shown, told apart by how green the face is coloured: a low sun over the sea on the great screen, the same on one of the two pictures by the prow, and a moon with a sail on the other. Whoever looks out to sea is cut out before them: see film.ts. */
export const film = (uLit: Value<number>) => finish('film', standard(0.45), {
  uniforms: { uLit }, vertex: METRES,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;vec3 gFilm;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 p=vM;float k=vColor.g;
      if(vColor.r<.5){gFilm=mix(vec3(1.3,.62,.3),vec3(.016,.012,.03),smoothstep(.0,.05,vM.x))*(k>.5?1.:.8);}else{
      float a=fwidth(p.y)*1.5;float sea=-.14;vec3 top=k>.7?vec3(.045,.05,.2):k>.3?vec3(.015,.05,.13):vec3(.1,.04,.14);vec3 low=k>.7?vec3(1.,.42,.14):k>.3?vec3(.25,.42,.62):vec3(.95,.34,.2);
      float h=clamp((p.y-sea)/.64,0.,1.);vec3 c=mix(low,mix(low*vec3(.75,.42,.6),top,smoothstep(.1,.75,h)),smoothstep(0.,.5,h));float cloud=vn(vec2(p.x*2.2+4.,p.y*15.))*.6+vn(vec2(p.x*6.,p.y*34.))*.4;c=mix(c,mix(low*1.1,top*1.6,h),smoothstep(.5,.8,cloud)*smoothstep(.02,.2,h)*.6);
      vec2 s=p-vec2(k>.7?-.4:k>.3?.16:-.2,k>.7?.0:k>.3?.3:.04);float r=k>.7?.13:k>.3?.07:.16;float sun=smoothstep(r+a,r,length(s));c+=low*.5*exp(-length(s)*3.6);c=mix(c,k>.7?vec3(1.5,1.15,.62):k>.3?vec3(1.2,1.25,1.2):vec3(1.5,1.,.6),sun);
      if(p.y<sea){float f=(sea-p.y)/.36;c=mix(low*.5,top*.7,smoothstep(0.,.6,f));float g=vn(vec2(p.x*7./(.25+f),p.y*60.));c*=.8+.4*vn(vec2(p.x*4./(.3+f),p.y*90.));c+=mix(low,vec3(1.,.8,.5),.5)*smoothstep(.5,.8,g)*smoothstep(.2+f*.16,0.,abs(s.x))*1.1;}
      gFilm=c;}diffuseColor.rgb=gFilm*.25;}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gFilm*(.12+.56*uLit);',
  },
})

/** Whatever burns: the faces of lamps, in the colour they are given. */
export const burning = (uLit: Value<number>) => finish('burning', standard(0.4, { side: DoubleSide }), {
  uniforms: { uLit },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*uLit*1.9;' },
})

/** One camera after another goes off among the press, softly, about twice a second. Nobody who wants no movement is ever flown here. */
export const flashes = (uTime: Value<number>, uLit: Value<number>, many: number) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime, uLit },
  vertexShader: `varying vec2 vQ;varying float vOn;uniform float uTime;${NOISE}void main(){vQ=position.xy;vOn=0.;float beat=uTime*2.1;for(int i=0;i<2;i++){float n=floor(beat)-float(i),t=beat-n;float mine=step(abs(floor(h21(vec2(n,7.3))*${many}.)-float(gl_InstanceID)),.5);vOn+=mine*smoothstep(0.,.08,t)*exp(-t*2.1);}
    vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(modelViewMatrix[0].xyz);p.xy+=position.xy*s*3.;p.z+=s*.3;gl_Position=projectionMatrix*p;}`,
  fragmentShader: 'varying vec2 vQ;varying float vOn;uniform float uLit;void main(){float d=length(vQ);float ray=exp(-abs(vQ.y)*60.)*max(0.,1.-d*1.3)*.35;float a=(pow(max(0.,1.-d),4.)+smoothstep(.07,.02,d)+ray)*vOn*(.35+.65*uLit);gl_FragColor=vec4(vec3(.85,.93,1.)*a,a);}',
})

/** The glare about the face of a film lamp, for whoever it shines at: its instances face the way it does, and are as large as they are made. Those twice as high as wide are small lights that shine all round, and never less than a dot however far off. */
export const glare = (uLit: Value<number>) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uLit },
  vertexShader: `varying vec2 vQ;varying float vOn;varying vec3 vC;void main(){vQ=position.xy;vC=instanceColor;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(modelViewMatrix[0].xyz);float wide=length(instanceMatrix[0].xyz),round_=step(1.5,length(instanceMatrix[1].xyz)/wide);vec3 way=normalize((modelViewMatrix*instanceMatrix*vec4(0.,0.,1.,0.)).xyz);
    vOn=mix(smoothstep(.1,.95,dot(way,normalize(-p.xyz))),1.,round_);p.xy+=position.xy*mix(s*wide*(1.2+3.4*vOn),max(s*wide,-p.z*.0032),round_);p.z+=s*.5;gl_Position=projectionMatrix*p;}`,
  fragmentShader: 'varying vec2 vQ;varying float vOn;varying vec3 vC;uniform float uLit;void main(){float d=length(vQ);float a=(pow(max(0.,1.-d),3.)*.8+exp(-abs(vQ.y)*42.)*max(0.,1.-d)*.3)*uLit*vOn;gl_FragColor=vec4(vC*a,a);}',
})

/** Soft shade on the ground: round about the feet of whoever stands there, or long and away from a lamp. Its `across` runs from -1 to 1 over its breadth and from 0 to 1 along it, and its third number is how dark it is. */
export const shade = () => new ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
  vertexShader: 'attribute vec3 across;varying vec3 vQ;void main(){vQ=across;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 vQ;void main(){float a;if(vQ.z>0.){float w=.45+.55*vQ.y;a=smoothstep(1.,1.-w,abs(vQ.x))*smoothstep(0.,.08,vQ.y)*pow(1.-vQ.y,1.4)*vQ.z;}else{float d=length(vec2(vQ.x,vQ.y*2.-1.));a=pow(max(0.,1.-d),1.3)*-vQ.z;}gl_FragColor=vec4(.012,.008,.02,a);}`,
})

/** Light that lies on lawns, sand and quays round a lamp, in its own colour. `across` as above; its third number is how strong it is. */
export const pooled = (uLit: Value<number>) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, uniforms: { uLit },
  vertexShader: 'attribute vec3 across,color;varying vec3 vQ,vC;void main(){vQ=across;vC=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 vQ,vC;uniform float uLit;void main(){float d=length(vec2(vQ.x,vQ.y*2.-1.));float a=pow(max(0.,1.-d),1.7)*vQ.z*uLit;gl_FragColor=vec4(vC*a,a);}',
})

/** The lamps of the shore in the water: each a broken streak that runs towards whoever looks. Instances stand on the water under their lamp, as large as the lamp is high. */
export const glints = (uTime: Value<number>, uLit: Value<number>) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime, uLit },
  vertexShader: `varying vec2 vQ;varying vec3 vC;varying vec2 vAt;void main(){vQ=position.xy;vec3 foot=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float s=length(modelMatrix[0].xyz),high=length(instanceMatrix[1].xyz)*s;vec2 to=cameraPosition.xz-foot.xz;float far=length(to);to/=far;
    float long_=min(far*.8,far*high*2.6/(high+max(cameraPosition.y-foot.y,s)));vec3 p=foot+vec3(to.x,0.,to.y)*(position.y*.5+.5)*long_+vec3(-to.y,0.,to.x)*position.x*(s*.8+far*.006);vAt=p.xz/s;vC=instanceColor;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: `varying vec2 vQ;varying vec3 vC;varying vec2 vAt;uniform float uTime,uLit;${NOISE}void main(){float y=vQ.y*.5+.5;float n=vn(vec2(vAt.x*.5,vAt.y*.5)+uTime*.35)*.5+vn(vAt*1.4-uTime*.6)*.5;float a=smoothstep(1.,.1,abs(vQ.x+(n-.5)*.9))*smoothstep(1.,.1,y)*smoothstep(0.,.04,y)*(.35+.9*smoothstep(.35,.65,n))*uLit*1.1;gl_FragColor=vec4(vC*a,a);}`,
})

/** What is left of the day low in the west, over the hills where the sun went down. It is seen from within alone, and is gone for whoever flies high above it. `across` runs along it and up. */
export const afterglow = (uLit: Value<number>) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: BackSide, blending: AdditiveBlending, uniforms: { uLit },
  vertexShader: 'attribute vec2 across;varying vec2 vQ;varying float vLow;void main(){vQ=across;vLow=smoothstep(120.,25.,cameraPosition.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 vQ;varying float vLow;uniform float uLit;void main(){float side=.5-.5*cos(clamp(vQ.x,0.,1.)*6.2832);vec3 c=mix(vec3(1.,.42,.14),vec3(.62,.22,.3),smoothstep(0.,.5,vQ.y));float a=pow(1.-vQ.y,2.4)*side*side*vLow*uLit*.42;gl_FragColor=vec4(c*a,a);}',
})

/** The clear skin of the festival's roof: hardly there but where the sky lies on it. */
export const clear = () => new MeshStandardMaterial({ color: '#dfe6ee', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.14, depthWrite: false, side: DoubleSide })

/** Sand, from what height it lies at: trodden and raked above, dark and smooth where the sea has been, and a last thin wave with its foam that comes and goes. */
export const sand = (uTime: Value<number>, uLit: Value<number>) => finish('sand', standard(0.95), {
  uniforms: { uTime, uLit }, vertex: STANDS,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vP,vN;uniform float uTime;uniform float uLit;float gWet;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 p=vP.xz;float far=fwidth(p.x)+fwidth(p.y),up=vP.y-(${float(SEA)})+(vn(p*.11)-.5)*.35+(vn(p*.5)-.5)*.08;
      gWet=smoothstep(1.3,.7,up);float near=clamp(1.3-far*3.,0.,1.);float trod=vn(p*1.7)*.5+vn(p*4.3)*.5;
      diffuseColor.rgb*=(.84+.2*vn(p*.07)+.1*vn(p*.31))*(1.-.24*(1.-gWet)*near*smoothstep(.5,.72,trod));diffuseColor.rgb*=mix(vec3(1.),vec3(.44,.42,.43),gWet);
      float wave=.3+.16*sin(uTime*.5+vn(p*.05)*5.);float edge=up-wave;float lace=vn(p*1.3+uTime*.1)*.6+vn(p*3.7)*.4;
      float foam=smoothstep(.07,.0,abs(edge))*.8+smoothstep(.5,.0,-edge)*step(edge,0.)*smoothstep(.45,.7,lace)*.55;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.1,.12,.3),step(edge,0.)*smoothstep(.5,-.1,up));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.87,.9),clamp(foam*smoothstep(-.12,.2,up),0.,1.));}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,gWet);',
    // the lanterns hang under every third parasol: see beach in shore.ts
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{vec2 q=vec2(-.682*vP.x+.731*(vP.z-7.)-60.,-54.-.731*vP.x-.682*(vP.z-7.));float lamps=0.;
      for(int i=0;i<5;i++){float row=float(i);float n=mod(q.x/4.+row+1.5,3.)-1.5;vec2 d=vec2(n*4.,q.y-row*4.8);lamps+=exp(-dot(d,d)/7.);}
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.56,.26)*uLit*lamps*.8*smoothstep(-3.,0.,q.x)*smoothstep(121.,118.,q.x);}`,
  },
})
