import { DoubleSide, MeshStandardMaterial, type MeshStandardMaterialParameters, ShaderMaterial } from 'three'
import { drawn as ofMetres } from '../../kit/finishes/drawn'
import { finish, NOISE, type Shared } from '../../kit/finishes/patch'

/** What takes its colour from its faces and a pattern over its metres. `rise` is a height in metres there, which the light finds. */
const drawn = (name: string, about: MeshStandardMaterialParameters, pixels: string, rise = '', extra = '') => ofMetres(`queensdown ${name}`, about, {
  pixels, extra: `${extra}${rise && `float riseAt(vec2 m){${rise}}`}`,
  ...(rise && { more: { '#include <normal_fragment_maps>': `{vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec2 mx=dFdx(vM),my=dFdy(vM);float h=riseAt(vM),hx=riseAt(vM+mx)-h,hy=riseAt(vM+my)-h;
      vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);float unit=length(px)/max(1e-6,length(mx));float fade=clamp(1.5-max(length(mx),length(my))*22.,0.,1.);
      if(abs(det)>1e-12)normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)*unit*fade);}` } }),
})

/** For what is laid on the ground and must win over it. */
const LAID = { polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -90 }

/** Small clay tiles made by hand: no two of a colour, each a little askew, with moss where the sun comes late. Far off they melt into soft rows. */
export const clayTiles = () => drawn('tiles', { roughness: 0.9 }, `{vec2 q=vM/vec2(.17,.1);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q),i=vec2(floor(q.x),r);float a=max(fwidth(q.x)*.6,fwidth(q.y)),near=clamp(1.35-a*1.15,0.,1.),t=h21(i),t2=h21(i.yx+3.7);
  vec3 tone=mix(vec3(.82,.76,.74),vec3(1.2,1.2,1.12),t);tone=mix(tone,vec3(.7,.6,.62),step(.86,t2));diffuseColor.rgb*=mix(vec3(.97),tone,near)*(.8+.24*vn(vM*vec2(.55,.3))+.18*vn(vM*vec2(2.1,1.3)));
  diffuseColor.rgb*=1.-.5*near*smoothstep(.2+a*.4,.0,c.y)-.22*near*smoothstep(.07,.0,min(c.x,1.-c.x));
  // far off one still sees the courses, a few at a time
  diffuseColor.rgb*=1.-.1*(1.-near)*step(.5,fract(vM.y*1.7+.3*vn(vM*.8)))*clamp(2.-fwidth(vM.y)*3.,0.,1.);
  float moss=smoothstep(.62,.9,vn(vM*.7+11.)*.7+vn(vM*3.1)*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.14,.07),moss*.24);}`,
'vec2 q=m/vec2(.17,.1);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q);float t=h21(vec2(floor(q.x),r));return .016*(1.-c.y)+.006*t*c.x+.01*c.x*(1.-c.x);')

/** Soft red bricks of no even colour, with pale joints that lie back. */
export const softBricks = (laid = false) => drawn(laid ? 'bricks in a path' : 'bricks', { roughness: 0.93, ...(laid && LAID) }, `{vec2 q=vM/vec2(.225,.075);float r=floor(q.y);q.x+=.5*mod(r,2.);vec2 c=fract(q),a=vec2(fwidth(q.x),fwidth(q.y));float near=clamp(1.25-a.y*1.5,0.,1.),t=h21(vec2(floor(q.x),r)),t2=h21(vec2(r,floor(q.x)+5.));
  float j=max(smoothstep(.13+a.y*.5,.06,min(c.y,1.-c.y)),smoothstep(.045+a.x*.5,.02,min(c.x,1.-c.x)))*near;vec3 k=diffuseColor.rgb*mix(vec3(1.),mix(mix(vec3(.74,.66,.66),vec3(1.24,1.2,1.05),t),vec3(.52,.5,.6),step(.92,t2)),near*.9)*(.7+.34*vn(vM*vec2(.5,.35))+.26*vn(vM*vec2(1.9,2.6)+7.));k=mix(k,vec3(.2,.2,.12),.45*smoothstep(.62,.9,vn(vM*vec2(.8,1.1)+3.)));
  diffuseColor.rgb=mix(mix(k,vec3(.42,.34,.28),.14*(1.-near)),vec3(.52,.46,.38),j*.7);${laid ? 'diffuseColor.rgb*=.7+.3*h21(floor(vM/vec2(.45,.3)))+.3*vn(vM*2.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.22,.07),.75*smoothstep(.6,.85,vn(vM*3.1+4.)*.6+vn(vM*9.)*.4));' : ''}}`)

/** Lime render under many coats of cream: faintly uneven where a hand float went, grey under the sills, green near the ground. */
export const render = () => drawn('render', { roughness: 0.95 }, `{float s=vn(vec2(vM.x*1.3,vM.y*.22))*.55+vn(vM*.45)*.45,g=vn(vM*8.)*clamp(1.-fwidth(vM.x)*6.,0.,1.);diffuseColor.rgb*=.93+.1*s-.03*g;
  float wet=smoothstep(.55,.95,vn(vec2(vM.x*2.6,vM.y*.16+4.)))*.16;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.68,.7,.7),wet);
  float foot=smoothstep(1.5+.9*vn(vec2(vM.x*.9,1.)),.55,vM.y);diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.72,.5),foot*(.35+.5*vn(vM*vec2(3.1,1.3))));}`, 'return .012*vn(m*1.6)+.004*vn(m*7.);')

/** What the rain has left below a sill in ninety years: soft grey runs, longest at its two ends. `vM` is nought to one across and down. */
export const stains = () => drawn('stains', { roughness: 0.95, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }, `{float x=fract(vM.x),end=smoothstep(.16,.02,min(x,1.-x)),run=.25+.6*vn(vec2(vM.x*9.,2.))+.4*end;diffuseColor.a=smoothstep(run,0.,vM.y)*(.3+.35*vn(vec2(vM.x*15.,vM.y*1.5))+.25*end)*smoothstep(0.,.06,min(x,1.-x))*.5;}`)

/** The lawn, mown in stripes away from the house, with the morning's dew on it. */
export const mown = () => drawn('lawn', { roughness: 0.93, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60 }, `{float a=length(fwidth(vM)),near=clamp(1.3-a*16.,0.,1.);float s=vM.x/2.5,e=clamp(fwidth(s)*1.5+.02,0.,.5),f=abs(fract(s*.5)-.5)*2.;float stripe=smoothstep(.5-e,.5+e,f);
  vec3 k=mix(vec3(.105,.235,.045),vec3(.195,.345,.08),stripe);k*=.86+.2*vn(vM*.33)+.14*vn(vM*1.7);k*=mix(1.,.68+.34*vn(vM*vec2(31.,13.))+.3*vn(vM*vec2(17.,43.)),near);
  float dew=clamp(1.-a*3.,0.,1.);k=mix(k,vec3(.42,.47,.4),.1*vn(vM*.21+3.)*dew);diffuseColor.rgb*=k;}`, 'return .012*vn(m*vec2(29.,17.));')

/** Rough turf of the down between the lawn and the gallop and before it, cropped short, with its dry stems and small flowers. */
export const turf = () => drawn('turf', { roughness: 0.97, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -16 }, `{float a=length(fwidth(vM)),near=clamp(1.2-a*9.,0.,1.);float n=vn(vM*.16)*.5+vn(vM*.61+4.)*.3+vn(vM*2.3)*.2;
  vec3 k=mix(vec3(.15,.235,.045),vec3(.27,.34,.09),smoothstep(.3,.72,n));k=mix(k,vec3(.4,.36,.17),.2*smoothstep(.62,.85,vn(vM*.37+9.)));k*=.92;float fine=clamp(1.5-a*21.,0.,1.);if(fine>0.){vec3 g=bladeAt(vM*13.);float lit=g.z>0.?(.5+.9*g.z)*(1.1-.35*abs(g.x)):.5;k*=mix(1.,lit*1.12,fine);k=mix(k,k*vec3(1.5,1.3,1.),fine*step(.86,g.y)*step(.001,g.z));}k*=mix(1.,.8+.4*vn(vM*17.),near);
  float mid=clamp(1.35-a*4.,0.,1.),tuft=vn(vM*4.6+vn(vM*2.1)*2.4);k*=mix(1.,.8+.4*tuft,mid*(1.-.55*fine));k=mix(k,vec3(.43,.42,.16),mid*.35*smoothstep(.6,.9,vn(vM*vec2(3.1,7.3)+3.)));
  // dew: grey where the sun has not been, and a bright drop here and there
  k=mix(k,vec3(.46,.52,.46),.16*smoothstep(.35,.8,vn(vM*.23+6.)));k+=vec3(1.5,1.4,1.1)*step(.997,h21(floor(vM*41.)))*smoothstep(.5,.1,length(fract(vM*41.)-.5))*near*near*1.6;diffuseColor.rgb*=k;}`, 'return .05*vn(m*5.3)+.012*vn(m*19.);',
// the topmost blade over a spot: how far along it, its own number, and how far up it lies
`vec3 bladeAt(vec2 p){vec2 i=floor(p),f=fract(p);vec3 top=vec3(0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)for(int n=0;n<2;n++){vec2 g=vec2(x,y),c=i+g+float(n)*57.;float own=h21(c),a=own*6.283,up=h21(c+17.3);
  vec2 d=g+vec2(h21(c+3.7),h21(c+9.1))-f;d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a));d.y+=.16*d.x*d.x;d/=vec2(.98,.1);if(abs(d.y)<1.-abs(d.x)&&up>top.z)top=vec3(d.x,own,up);}return top;}`)

/** Sand and fibre, pocked by every string that has gone over it, harrowed pale at the sides, and lost in the grass at its edge. `vM` runs across in metres from its middle and along it. */
export const gallopSand = () => drawn('sand', { roughness: 0.98, transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -30 }, `{float a=length(fwidth(vM)),near=clamp(1.25-a*7.,0.,1.),x=abs(vM.x);vec3 k=diffuseColor.rgb;k*=.84+.2*vn(vM*vec2(.9,.16))+.16*vn(vM*vec2(2.7,1.1));
  float worn=smoothstep(1.9,.5,x);k*=1.-.1*worn;k*=mix(1.,1.-.42*(1.-hoof(vM))*worn-.16*(1.-hoof(vM*1.13+7.)),near);k*=mix(1.,.82+.36*vn(vM*27.),near);k*=1.+.07*sin(vM.x*16.)*smoothstep(1.2,1.9,x)*near;
  float edge=2.25+.34*(vn(vec2(vM.y*1.3,vM.x))-.5)+.2*(vn(vec2(vM.y*6.,3.))-.5);diffuseColor=vec4(k,smoothstep(edge+.06+a,edge-.1,x));}`,
'return .07*hoof(m)*smoothstep(2.1,.9,abs(m.x))+.02*vn(m*11.);',
'float hoof(vec2 m){vec2 q=m*vec2(2.5,1.9),i=floor(q);float d=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=i+vec2(x,y);vec2 o=g+vec2(h21(g),h21(g+9.))-q;d=min(d,length(o*vec2(1.,1.25))+.25*step(.72,h21(g+4.)));}return smoothstep(.12,.42,d);}')

/** Pale flags of no one size, with moss between. */
export const flags = () => drawn('flags', { roughness: 0.86 }, `{vec2 q=vM/vec2(.95,.62);float r=floor(q.y);q.x+=.37*mod(r,3.);float i=floor(q.x);float w=.3*h21(vec2(floor(i/2.),r));q.x+=mod(i,2.)<.5?0.:0.;vec2 c=fract(q);float a=max(fwidth(q.x),fwidth(q.y)),t=h21(vec2(i,r)+w);
  float j=smoothstep(.05+a,.015,min(min(c.x*1.5,(1.-c.x)*1.5),min(c.y,1.-c.y)))*clamp(1.3-a*2.,0.,1.);diffuseColor.rgb*=(.8+.26*t)*(.88+.16*vn(vM*2.3)+.08*vn(vM*9.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.14,.07),j*.72);}`,
'vec2 q=m/vec2(.95,.62);q.x+=.37*mod(floor(q.y),3.);vec2 c=fract(q);return .012*smoothstep(0.,.06,min(min(c.x,1.-c.x),min(c.y,1.-c.y)))+.004*vn(m*5.);')

/** Loose chalk and flint: the gravel at the door and the track that comes to it. */
export const gravel = () => drawn('gravel', { roughness: 0.97, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60 }, `{float near=clamp(1.3-length(fwidth(vM))*10.,0.,1.);float t=h21(floor(vM*19.)),n=vn(vM*1.1);diffuseColor.rgb*=(.84+.2*n)*mix(1.,.66+.5*t,near);}`, 'return .02*vn(m*17.)+.01*vn(m*31.);')

/**
 * The glass of this house, with a room behind each: its walls, a picture, a pale ceiling and a lamp stand where they would, and shift as
 * one goes by. Curtains hang at the sides, and a jug of flowers stands on some sills. What sets one apart is worked out at its corners, as with the kit's windows.
 */
export const rooms = (uLit: Shared[string], uSky: Shared[string]) => finish('window on a room', new MeshStandardMaterial({ vertexColors: true, roughness: 0.08, envMapIntensity: 1.15 }), {
  uniforms: { uLit, uSky },
  vertex: {
    '#include <common>': `#include <common>\nattribute vec4 pane;attribute vec3 kind;varying vec4 vPane,vOwn;varying vec2 vQ;varying vec3 vRay;float own(float n){vec2 p=fract(vec2(kind.x,n)*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`,
    '#include <begin_vertex>': `#include <begin_vertex>\nvPane=vec4(pane.xy,kind.yz);vQ=uv;vOwn=vec4(own(3.1),own(8.7),own(1.7),own(5.));{vec3 look=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vRay=vec3(dot(look,vec3(normal.z,0.,-normal.x)),look.y,-dot(look,normal));}`,
  },
  fragment: {
    '#include <common>': `#include <common>\nuniform float uLit;uniform vec3 uSky;${NOISE}varying vec4 vPane,vOwn;varying vec2 vQ;varying vec3 vRay;float gCloth;vec3 gRoom,gSky;
      vec3 roomAt(vec2 p,vec2 s){vec3 d=normalize(vec3(vRay.xy,max(vRay.z,.03))),h=vec3(2.3,1.45,4.4),at=vec3(p.x-s.x*.5+(vOwn.x-.5)*1.4,p.y-s.y*.5+.1,0.);d.xy=mix(vec2(1e-4),d.xy,step(1e-4,abs(d.xy)));
        vec3 t=vec3((sign(d.x)*h.x-at.x)/d.x,(sign(d.y)*h.y-at.y)/d.y,h.z/d.z);float n=min(t.x,min(t.y,t.z));vec3 e=at+d*n;vec3 wall=mix(mix(vec3(.66,.58,.42),vec3(.42,.5,.44),step(.5,vOwn.y)),vec3(.62,.44,.36),step(.8,vOwn.y)),c;
        if(n==t.y)c=d.y>0.?vec3(.84,.8,.7):vec3(.26,.17,.1);else{vec2 w=n==t.z?e.xy:e.zy-vec2(2.2,0.);c=wall;vec2 m=abs(w-vec2((vOwn.w-.5)*1.3,.3))-vec2(.46,.34);float f=max(m.x,m.y);c=mix(c,vec3(.4,.27,.1),step(f,0.));c=mix(c,mix(vec3(.12,.16,.13),vec3(.42,.38,.27),vn(w*4.+vOwn.x*9.)),step(f,-.06));c*=w.y<-.95?.62:1.;}
        vec3 lamp=vec3((vOwn.z-.5)*2.4,-.1,2.9);float r=distance(e,lamp);c*=mix(.34+.5*exp(-e.z*.5),.28+1.6/(1.+r*r*.6),uLit);return c+vec3(1.,.82,.52)*smoothstep(.22,.15,length(cross(lamp-at,d)))*uLit;}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 s=vPane.xy,p=vQ*s;vec3 d=normalize(vRay);gRoom=roomAt(p,s);float edge=min(vQ.x,1.-vQ.x)*s.x;
      // somebody at the window, in the one that is numbered for it
      float own=0.;if(vPane.z>4.5&&vPane.z<5.5){vec2 q=p-vec2(s.x*.7,0.);float body=length(max(abs(q-vec2(0.,.3))-vec2(.1,.36),0.))-.1,head=length((q-vec2(0.,.96))/vec2(.095,.125))-1.,hair=length((q-vec2(.01,1.))/vec2(.125,.15))-1.;
        gRoom=mix(gRoom,vec3(.1,.17,.3),smoothstep(.015,0.,body));gRoom=mix(gRoom,vec3(.16,.08,.04),smoothstep(.1,0.,hair));gRoom=mix(gRoom,vec3(.85,.55,.4),smoothstep(.1,0.,head)*step(q.y,1.01));own=max(smoothstep(.015,0.,body),smoothstep(.1,0.,hair));}
      // a jug of flowers on some sills
      if(vPane.z<4.5&&vOwn.w>.3&&vOwn.w<.62&&s.y<2.){vec2 q=p-vec2(s.x*(.35+.3*vOwn.x),.04);float a=atan(q.y-.36,q.x);gRoom=mix(gRoom,vec3(.62,.68,.72),step(length((q-vec2(0.,.11))/vec2(.065,.12)),1.));gRoom=mix(gRoom,mix(vec3(.3,.42,.16),mix(vec3(.95,.75,.72),vec3(.95,.9,.7),step(.5,vOwn.x)),step(.45,vn(q*34.))),step(length(q-vec2(0.,.36)),.15+.03*sin(a*7.)));}
      float drawn=vPane.z>6.5?0.:1.;gCloth=drawn*max(smoothstep(.03,0.,edge-(.15+.09*vOwn.w)*(1.+.5*smoothstep(.5,1.,vQ.y)))*step(.7,s.x),step(1.-.09*step(.4,vOwn.y),vQ.y));
      vec3 cloth=mix(mix(vec3(.84,.78,.64),vec3(.66,.42,.36),step(.6,vOwn.y)),vec3(.52,.6,.5),step(.82,vOwn.y))*(.76+.24*sin(p.x*64.+sin(p.y*2.)));
      // the pane shows some of the sky, or the hills under it, and no two hang quite true
      float up=d.y+(vOwn.x-.5)*.1+.014*sin(p.y*5.+vOwn.w*9.);gSky=mix(vec3(.16,.19,.1),mix(vec3(.95,.84,.66),uSky,smoothstep(.02,.3,up)),smoothstep(-.03,.015,up))*(.1+.34*step(.55,vOwn.z)+.5*pow(1.-max(d.z,0.),3.))*(1.-.5*gCloth)*(1.-.85*own);
      diffuseColor.rgb=mix(gRoom*.3+uSky*.02,cloth*.8,gCloth*.9);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(.07,.35,gCloth);',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(gRoom,vec3(.6,.46,.3),gCloth*.8)*vec3(1.,.68,.34)*(.12+uLit*step(vOwn.z,.3+uLit*.7)*.9)+gSky*.7;',
  },
})

/** Grass and lavender that bend in the wind. Each clump is lit from above, whichever side is seen, and the sun shines through its tips. */
export const blades = (uTime: Shared[string]) => finish('leaves of grass', new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide, envMapIntensity: 0.7 }), {
  uniforms: { uTime },
  vertex: {
    '#include <common>': '#include <common>\nuniform float uTime;',
    '#include <beginnormal_vertex>': '#include <beginnormal_vertex>\nobjectNormal=normalize(vec3(normal.x*.5,1.,normal.z*.5));',
    '#include <begin_vertex>': '#include <begin_vertex>\n{vec2 w=vec2(.0);\n#ifdef USE_INSTANCING\nw=instanceMatrix[3].xz;\n#endif\nfloat bend=position.y*position.y;transformed.xz+=vec2(.16,.1)*bend*(sin(uTime*1.7+w.x*.31+w.y*.17)+.5*sin(uTime*3.9+w.x*1.3))*.7;}',
  },
  fragment: { '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;' },
})

/** Mist that lies in the hollows at this hour, in flat banks that fade at their rims, close to the lens, and for whoever looks down on them. What is drawn ten wide of its middle is steam from a cup. */
export const mist = (uTime: Shared[string], uLit: Shared[string]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime, uLit },
  vertexShader: 'attribute vec2 across;varying vec2 vQ,vW;varying vec3 vE;void main(){vQ=across;vW=position.xz;vec4 p=modelViewMatrix*vec4(position,1.);vE=(p.xyz*mat3(viewMatrix))/length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec2 vQ,vW;varying vec3 vE;uniform float uTime,uLit;${NOISE}void main(){
    if(vQ.x>5.){vec2 q=vec2(vQ.x-10.,vQ.y);float w=q.x+(vn(vec2(q.y*2.6-uTime*.5,1.))-.5)*1.5*q.y;gl_FragColor=vec4(1.,.95,.86,smoothstep(.5,.0,abs(w))*vn(vec2(q.x*3.,q.y*4.-uTime*.9))*(1.-q.y)*smoothstep(0.,.1,q.y)*.62);}else{float far=length(vE),down=abs(vE.y)/far;vec2 w=vW*.011+uTime*.004;float n=vn(w)*.55+vn(w*2.7+3.)*.3+vn(w*6.1)*.15;
    float a=smoothstep(.2,.75,n+.12)*smoothstep(1.,.35,abs(vQ.x))*smoothstep(0.,.25,vQ.y)*smoothstep(1.,.3,vQ.y)*smoothstep(50.,130.,far)*(1.-smoothstep(.1,.3,down));gl_FragColor=vec4(.98,.9,.78,a*.5*smoothstep(.02,.2,uLit));}
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
})
