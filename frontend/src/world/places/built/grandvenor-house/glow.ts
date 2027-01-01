import { AdditiveBlending, DoubleSide, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE, type Shared } from '../../kit/finishes/patch'
import { GATE, OPEN } from './measures'

/** Glass or a wall that lamplight falls on: its own colour, and as bright as its colour is once the lamps are lit. */
export const glow = (uLit: Shared[string]) => finish('glow', new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: DoubleSide }), {
  uniforms: { uLit },
  fragment: {
    '#include <common>': '#include <common>\nuniform float uLit;',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vec3(1.,.74,.44)*uLit*.95;',
  },
})

/**
 * The sashes of this house, with rooms behind them. Each pane looks into a box of its own, so that what is in it moves as whoever looks does: a
 * papered wall with a picture, a ceiling, a floor, and a lamp that lights them if it burns. Curtains hang at the sides of most. What sets one
 * apart from another is worked out at its corners, as with the kit's windows.
 */
export const sashes = (uLit: Shared[string], uSky: Shared[string]) => finish('window', new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.3 }), {
  uniforms: { uLit, uSky },
  vertex: {
    '#include <common>': `#include <common>
      attribute vec4 pane;attribute vec3 kind;varying vec4 vPane,vOwn;varying vec2 vQ;varying vec3 vRay;varying float vOn;float own(float n){vec2 p=fract(vec2(kind.x,n)*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`,
    '#include <begin_vertex>': `#include <begin_vertex>
      vPane=pane;vQ=uv;vOwn=vec4(own(3.1),own(8.7),own(1.7),own(5.));vOn=step(kind.y,8.5);
      {vec3 look=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vRay=vec3(dot(look,vec3(normal.z,0.,-normal.x)),look.y,-dot(look,normal));}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nuniform float uLit;uniform vec3 uSky;${NOISE}varying vec4 vPane,vOwn;varying vec2 vQ;varying vec3 vRay;varying float vOn;float gF,gCloth;vec3 gRoom;
      float lineOf(float d,float w,float a){return clamp((w+a*.5-d)/a,0.,1.);}
      vec3 roomAt(vec2 p,vec2 s){ // from a spot of the glass along the way one looks
        vec3 d=normalize(vec3(vRay.xy,max(vRay.z,.02)));vec3 half_=vec3(max(1.9,s.x*1.3),s.y*.5+.62,4.3);vec3 at=vec3(p.x-s.x*.5+(vOwn.x-.5)*.9,p.y-s.y*.5-.14,0.);
        vec3 t=vec3((sign(d.x)*half_.x-at.x)/(abs(d.x)<1e-4?1e-4:d.x),(sign(d.y)*half_.y-at.y)/(abs(d.y)<1e-4?1e-4:d.y),half_.z/d.z);float n=min(t.x,min(t.y,t.z));vec3 h=at+d*n;
        vec3 paper=mix(mix(vec3(.64,.5,.32),vec3(.5,.47,.34),step(.62,vOwn.y)),vec3(.6,.36,.26),step(.82,vOwn.y));vec3 c;
        if(n==t.y)c=d.y>0.?vec3(.86,.8,.68):vec3(.3,.18,.1)*(.8+.3*step(.5,fract(h.x*3.3)));
        else{vec2 w=n==t.z?h.xy:h.zy;c=paper*(.94+.06*step(.5,fract(w.x*3.)));vec2 m=abs(w-vec2((vOwn.w-.5)*1.1+(n==t.z?0.:2.2),.18))-vec2(.52,.38);float e=max(m.x,m.y);c=mix(c,vec3(.5,.34,.12),step(e,0.));c=mix(c,mix(vec3(.1,.13,.12),vec3(.34,.3,.2),vn(w*4.+vOwn.x*9.)),step(e,-.07));c=mix(c,vec3(.74,.68,.56),step(w.y,-half_.y*.52)*step(-half_.y*.56,w.y)+step(half_.y-.12,w.y));}
        vec3 lamp=vec3((vOwn.z-.5)*2.,half_.y*.3,2.3);float r=distance(h,lamp);c*=.24+1.5/(1.+r*r*.62);
        float near=length(cross(lamp-at,d));return c+vec3(1.,.86,.6)*smoothstep(.2,.14,near)*1.1+vec3(1.,.8,.5)*.2*exp(-near*3.2);}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 s=vPane.xy,p=vQ*s;float a=max(fwidth(p.x),fwidth(p.y))*1.1+5e-4;
      float e=min(min(p.x,s.x-p.x),min(p.y,s.y-p.y));gF=lineOf(e,.075,a);vec2 c=fract(vQ*vPane.zw);vec2 d=min(c,1.-c)*s/vPane.zw;
      gF=max(gF,max(vPane.z>1.5?lineOf(d.x,.019,a):0.,vPane.w>1.5?lineOf(d.y,.019,a):0.));gF=max(gF,lineOf(abs(p.y-s.y*.5),.03,a)*step(1.4,s.y));
      gRoom=roomAt(p,s);float x=abs(vQ.x-.5)*2.,tie=.5+.34*pow(abs(vQ.y-.34)*1.5,1.4);gCloth=max(smoothstep(tie,tie+.03,x)*step(.24,vOwn.y)*step(.9,s.x),step(1.-.1*step(.4,vOwn.y),vQ.y)*step(.9,s.x));
      float fold=.72+.28*sin(p.x*52.+sin(p.y*2.)*1.4);vec3 cloth=mix(vec3(.74,.67,.5),vec3(.55,.3,.24),step(.72,vOwn.w))*fold;gRoom=mix(gRoom,cloth*.95,gCloth*.94);
      diffuseColor.rgb=mix(mix(gRoom*.07+uSky*.035,cloth*.5,gCloth*.7),vec3(.86,.855,.82)*(.9+.1*vQ.y),gF);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.06,.5,gCloth),.5,gF);',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gRoom*vec3(1.,.64,.3)*vOn*uLit*(1.-gF)*.72;',
  },
})

/**
 * The boards of the gate. Its leaves are built as they stand open, and swing shut about their hinges the farther off whoever looks is: so they
 * open as somebody comes, and need no clock. Which way one swings is told by the side of the gate it hangs on.
 */
export const gateLeaf = () => finish('gate leaf', new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }), {
  vertex: {
    '#include <common>': `#include <common>
      varying vec2 vM;attribute vec2 metres;
      vec2 swung(vec2 p){vec3 eye=(modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float far=length(eye)/length(modelViewMatrix[0].xyz);float a=smoothstep(125.,230.,far)*(instanceMatrix[3].x<${GATE.u.toFixed(1)}?${(Math.PI / 2 + OPEN[0]).toFixed(3)}:${(-Math.PI / 2 - OPEN[1]).toFixed(3)});float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}`,
    '#include <beginnormal_vertex>': '#include <beginnormal_vertex>\nobjectNormal.xz=swung(objectNormal.xz);',
    '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;transformed.xz=swung(transformed.xz);',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': '#include <color_fragment>\n{float near=clamp(1.3-fwidth(vM.y)*14.,0.,1.);diffuseColor.rgb*=.86+.16*vn(vM*vec2(31.,1.6))*near+.14*vn(vM*vec2(9.,.7));}',
  },
})

/** Hand-made bricks in many reds, a few of them burnt blue, with thin pale joints that lie back, and a little soot and lime where rain has run. Far off they melt into one colour. */
export const bricks = () => finish('bricks', new MeshStandardMaterial({ vertexColors: true, roughness: 0.93 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}vec2 gLean;`,
    '#include <color_fragment>': `#include <color_fragment>
      {vec2 q=vM/vec2(.225,.075);float r=floor(q.y);float odd=mod(r,2.);q.x=q.x/1.5+.25*odd+.13*floor(mod(r,4.)/2.);float whole=floor(q.x);float f=fract(q.x);
      float head=step(6.667e-1,f);vec2 c=vec2(head>.5?(f-6.667e-1)*3.:f*1.5,fract(q.y));float wide=head>.5?1.125e-1:.225;vec2 a=vec2(fwidth(vM.x),fwidth(vM.y));
      float t=h21(vec2(whole*2.+head,r)),t2=h21(vec2(r,whole*2.+head+7.));float near=clamp(1.4-a.y*29.,0.,1.);
      vec2 d=min(c,1.-c)*vec2(wide,.075);float j=max(smoothstep(7.5e-3+a.y*.5,3.5e-3,d.y),smoothstep(7.5e-3+a.x*.5,3.5e-3,d.x))*near;
      vec3 k=diffuseColor.rgb;k=mix(vec3(dot(k,vec3(.35,.5,.15))),k,.86);vec3 tone=mix(vec3(.8,.72,.74),vec3(1.2,1.24,1.14),t);tone=mix(tone,vec3(.56,.6,.74),step(.9,t2)*head*.8);
      k*=mix(vec3(1.),tone,near*.85)*(.9+.2*vn(vM*vec2(.42,.3)))*(1.-.16*smoothstep(.55,.9,vn(vec2(vM.x*2.1,vM.y*.22)+3.)));
      k*=1.+near*(.07*smoothstep(.3,0.,1.-c.y)-.16*smoothstep(.24,0.,c.y));
      diffuseColor.rgb=mix(mix(k,vec3(.3,.24,.19),.2*(1.-near)),vec3(.44,.37,.3)*(.8+.3*vn(vM*3.)),j*.62);gLean=vec2(h21(vec2(whole+head*.5,r+.3))-.5,t2-.5)*near*(1.-j);}`,
    '#include <normal_fragment_maps>': 'normal=normalize(normal+vec3(gLean*.16,0.));',
  },
})

/** The sun on the edge of the evening, round and white-gold with a wide warm glow, behind whatever stands before it. It is always as far off as the sky, so nobody comes nearer to it. */
export const sunburst = (uLit: Shared[string], from: readonly [number, number, number]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { uLit, uFrom: { value: from } },
  vertexShader: `attribute vec2 across;varying vec2 vQ;uniform vec3 uFrom;void main(){vQ=across;vec3 to=(viewMatrix*vec4(normalize(uFrom),0.)).xyz*240.;
    gl_Position=projectionMatrix*vec4(to+vec3(across*46.,0.),1.);}`,
  fragmentShader: `varying vec2 vQ;uniform float uLit;void main(){float d=length(vQ)*46./240.*57.3;if(d>10.9)discard;
    float disc=smoothstep(.62,.5,d),near=exp(-d*1.15)*.8,wide=pow(max(0.,1.-d/10.9),3.)*.3;gl_FragColor=vec4((vec3(1.,.93,.74)*disc*1.5+vec3(1.,.7,.34)*near+vec3(1.,.5,.26)*wide)*uLit,1.);}`,
})

/** Thin evening mist between the stems, in slow banks. It thins to nothing close to the lens, and for whoever looks down on it. */
export const mist = (uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uLit },
  vertexShader: 'attribute vec2 across;varying vec2 vQ;varying vec3 vE;void main(){vQ=across;vec4 p=modelViewMatrix*vec4(position,1.);vE=(p.xyz*mat3(viewMatrix))/length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec2 vQ;varying vec3 vE;uniform float uLit;${NOISE}void main(){float far=length(vE),down=abs(vE.y)/far;float n=vn(vec2(vQ.x*.045,vQ.y*1.6))*.6+vn(vec2(vQ.x*.13+5.,vQ.y*3.1))*.4;
    float a=smoothstep(.16,.72,n+.18)*(1.-smoothstep(.12,1.,vQ.y))*smoothstep(0.,.3,vQ.y)*smoothstep(26.,60.,far)*(1.-smoothstep(.04,.15,down));
    gl_FragColor=vec4(mix(vec3(.78,.84,.9),vec3(.66,.53,.66),uLit),a*mix(.1,.3,uLit));}`,
})

/** The floor of the wood in its evening shade, and the same mist as it lies over it for whoever looks down: flat banks with soft edges, which nobody on the ground sees. */
export const bank = (uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uLit }, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30,
  vertexShader: `attribute vec2 across;varying vec2 vQ,vAt;varying vec3 vE;void main(){vQ=across;vAt=position.xz;vec4 p=modelViewMatrix*vec4(position,1.);vE=(p.xyz*mat3(viewMatrix))/length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*p;
    if(across.x<1.5&&(inverse(modelMatrix)*vec4(cameraPosition,1.)).y<14.)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader: `varying vec2 vQ,vAt;varying vec3 vE;uniform float uLit;${NOISE}void main(){if(vQ.x>1.5){float off=smoothstep(180.,900.,length(vE));gl_FragColor=vec4(mix(vec3(.075,.15,.095),vec3(.3,.23,.33),off),(vQ.x-2.)*mix(.62,.78,off)*uLit);return;}
    float far=length(vE),down=-vE.y/far;float n=vn(vAt*.021)*.6+vn(vAt*.057+7.)*.4;
    float a=smoothstep(.12,.6,n+.1)*smoothstep(1.,.1,length(vQ))*smoothstep(.07,.16,down)*smoothstep(70.,140.,far);gl_FragColor=vec4(mix(vec3(.78,.84,.9),vec3(.56,.47,.66),uLit),a*mix(.2,.85,uLit));}`,
})

const thin = (uniforms: Record<string, Shared[string]>) => ({ transparent: true, depthWrite: false, side: DoubleSide, uniforms }) as const

/** The shade of the evening over the lawns where no shadows are drawn. */
export const dusk = (uLit: Shared[string]) => new ShaderMaterial({
  ...thin({ uLit }), polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30,
  vertexShader: 'attribute vec2 across;varying vec2 vQ;void main(){vQ=across;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 vQ;uniform float uLit;void main(){gl_FragColor=vec4(.075,.15,.095,vQ.x*vQ.y*.5*uLit);}',
})

/** Puffs of smoke that rise, widen and thin. */
export const smoke = (uTime: Shared[string], uLit: Shared[string]) => new ShaderMaterial({
  ...thin({ uTime, uLit }),
  vertexShader: `attribute vec2 across;varying vec2 vQ;varying float vT;uniform float uTime;void main(){float n=floor((across.x+1.)/4.+.01);vQ=vec2(across.x-n*4.,across.y);vT=fract(uTime*.045+n/9.);
    vec3 at=position+vec3(vT*3.4+sin(vT*7.+n)*.25,vT*7.5,vT*1.2);vec4 p=modelViewMatrix*vec4(at,1.);p.xy+=vQ*(.22+vT*1.5)*length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying vec2 vQ;varying float vT;uniform float uLit;${NOISE}void main(){float d=length(vQ);float a=smoothstep(1.,.15,d+.5*vn(vQ*2.2+vT*6.)-.2)*smoothstep(0.,.06,vT)*(1.-vT)*(1.-vT);gl_FragColor=vec4(mix(vec3(.82,.84,.86),vec3(.8,.66,.72),uLit),a*.3);}`,
})

/** Shafts of low sun in the mist, for whoever looks towards it. */
export const beam = (uLit: Shared[string], from: readonly [number, number, number]) => new ShaderMaterial({
  ...thin({ uLit, uFrom: { value: from } }), blending: AdditiveBlending,
  vertexShader: 'attribute vec2 across;varying vec2 vQ;varying vec3 vE;void main(){vQ=across;vec4 p=modelViewMatrix*vec4(position,1.);vE=p.xyz*mat3(viewMatrix);gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec2 vQ;varying vec3 vE;uniform float uLit;uniform vec3 uFrom;void main(){float to=pow(max(0.,dot(normalize(vE),normalize(uFrom))),9.);float a=pow(max(0.,1.-abs(vQ.x)),1.5)*smoothstep(0.,.18,vQ.y)*smoothstep(1.,.45,vQ.y);gl_FragColor=vec4(vec3(1.,.62,.34)*a*to*.24*uLit,1.);}',
})

/** The last crowns of the wood, flat shapes that only serve from far off: nobody who comes near them or rises over the wood sees them. */
export const farWood = () => finish('far wood', new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide, envMapIntensity: 0.6 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;varying float vFar,vEye;attribute vec2 metres;', '#include <project_vertex>': '#include <project_vertex>\nvM=metres;vFar=length(mvPosition.xyz)/length(modelViewMatrix[0].xyz);vEye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).y;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying float vFar,vEye;${NOISE}`,
    '#include <color_fragment>': '#include <color_fragment>\n{float some=h21(floor(gl_FragCoord.xy));if(vFar<105.+20.*some||vEye>17.+8.*some)discard;}diffuseColor.rgb*=.62+.5*vn(vM*.9)+.3*vn(vM*2.7);',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.014,.012,.018);', // the air between, for their backs are to the sun
  },
})

/** All that a car is made of, in one: its steel, glass that mirrors the sky, bright metal, rubber, and its lamps. Each face says with the first of its `metres` which it is. */
export const coach = (uLit: Shared[string]) => finish('coach', new MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.2, envMapIntensity: 1.25 }), {
  uniforms: { uLit },
  vertex: { '#include <common>': '#include <common>\nvarying float vWhat;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvWhat=metres.x;' },
  fragment: {
    '#include <common>': '#include <common>\nvarying float vWhat;uniform float uLit;bool what(float n){return abs(vWhat-n)<.5;}',
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=what(0.)?.2:what(1.)?.04:what(2.)?.16:what(3.)?.8:.2;',
    '#include <metalnessmap_fragment>': '#include <metalnessmap_fragment>\nmetalnessFactor=what(0.)?.35:what(1.)?.92:what(2.)?.9:0.;',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=(what(4.)?vColor.rgb*vec3(.2,.15,.09):what(5.)?vec3(.34,.012,.006):vec3(0.))*uLit;',
  },
})

/** The soft ball of light about a lamp, which always faces the lens. It never shrinks to less than a few dots, so that a lit window is seen through a whole wood. */
export const halo = (uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uLit },
  vertexShader: `varying vec2 vQ;varying float vFar;uniform float uLit;void main(){vQ=position.xy;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(modelViewMatrix[0].xyz);vFar=-p.z/s;
    p.xy+=position.xy*s*(.62+min(3.2,vFar*.016));p.z+=s*.3;gl_Position=projectionMatrix*p;}`,
  fragmentShader: 'varying vec2 vQ;varying float vFar;uniform float uLit;void main(){float d=length(vQ);float a=pow(max(0.,1.-d),2.6)*mix(.42,1.,smoothstep(40.,140.,vFar))*uLit;gl_FragColor=vec4(vec3(1.,.6,.27)*a,a);}',
})
