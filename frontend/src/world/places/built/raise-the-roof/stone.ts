import { DoubleSide, FrontSide, MeshStandardMaterial, ShaderMaterial, type Side } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'

// The red rock, and what else here has to be drawn dot by dot. In the rock the colours of the points are none: what they say stands in rock.ts.

/** Noise in the rock: x is its value, and the rest its slope, so that a light from the side finds the grain. What is hollowed out gives its depth in x, and its slope for each metre of its own measure in y and z. */
const IN_ROCK = `${NOISE}varying vec3 vP,vFace;uniform mat3 normalMatrix;vec3 gSlope;float gWet;
  const mat3 TURNED=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
  vec4 n3(vec3 p){vec3 i=floor(p),f=p-i,u=f*f*(3.-2.*f),d=6.*f*(1.-f);vec2 q=i.xy+i.z*vec2(37.,17.),r=q+vec2(37.,17.);
    float a=h21(q),b=h21(q+vec2(1,0)),c=h21(q+vec2(0,1)),e=h21(q+vec2(1,1)),g=h21(r),h=h21(r+vec2(1,0)),k=h21(r+vec2(0,1)),m=h21(r+vec2(1,1));
    float x=b-a,y=c-a,z=g-a,xy=a-b-c+e,yz=a-c-g+k,zx=a-b-g+h,xyz=-a+b+c-e+g-h-k+m;
    return vec4(a+x*u.x+y*u.y+z*u.z+xy*u.x*u.y+yz*u.y*u.z+zx*u.z*u.x+xyz*u.x*u.y*u.z,d*vec3(x+xy*u.y+zx*u.z+xyz*u.y*u.z,y+yz*u.z+xy*u.x+xyz*u.z*u.x,z+zx*u.x+yz*u.y+xyz*u.x*u.y));}
  vec4 t3(vec3 p){vec4 n=n3(TURNED*p);return vec4(n.x,n.yzw*TURNED);}
  // round holes, one to a mesh, in some of them
  vec3 dots(vec2 p,float share){vec2 i=floor(p),f=p-i;if(h21(i+.5)>share)return vec3(0.);float w=.08+.24*h21(i+31.),l=.35+.65*h21(i+53.);vec2 d=(f-.34-.32*vec2(h21(i+11.),h21(i+23.)))*vec2(1.,.75+.6*h21(i+41.));float r=length(d),t=clamp((w-r)/(w*.7),0.,1.);return l*vec3(t*t*(3.-2.*t),-6.*t*(1.-t)/(w*.7)*d/max(r,1e-3));}
  // what a pick leaves: short slanting strokes in rows, a few rows one way and then the other
  vec3 picks(vec2 p,float high){float y=p.y/high,row=floor(y);y-=row;float way=h21(vec2(floor(row*.25),7.))<.5?-.7:.7,x=(p.x+way*(y-.5)*high)/high*2.6+h21(vec2(row,3.))*9.,c=floor(x),own=h21(vec2(c,row)),d=x-c-.5,t=clamp((.5-abs(d)-.3*own*own)/.26,0.,1.),by=smoothstep(0.,.2,y)*smoothstep(1.,.7,y)*(.35+.65*own);if(own<.34)return vec3(0.);return by*vec3(t*t*(3.-2.*t),-6.*t*(1.-t)/.26*sign(d)*2.6/high*vec2(1.,way));}
  // stones of no order: how far it is to the next one, and which one this is
  vec2 split(vec2 p){vec2 i=floor(p),f=p-i,to=vec2(0.),own=to;float d=9.;for(int k=0;k<9;k++){vec2 g=vec2(k%3-1,k/3-1),r=g+vec2(h21(i+g),h21(i+g+19.))*.9-f;float l=dot(r,r);if(l<d){d=l;to=r;own=i+g;}}
    d=9.;for(int k=0;k<9;k++){vec2 g=vec2(k%3-1,k/3-1),r=g+vec2(h21(i+g),h21(i+g+19.))*.9-f,w=r-to;if(dot(w,w)>1e-4)d=min(d,dot(.5*(to+r),normalize(w)));}return vec2(d,h21(own+3.));}`

const rock = (name: string, pixels: string, side: Side = FrontSide) => finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 0.93, side, shadowSide: DoubleSide, envMapIntensity: 0.95 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec3 vP,vFace;', '#include <begin_vertex>': '#include <begin_vertex>\nvP=position;vFace=normal;' },
  fragment: {
    '#include <common>': `#include <common>\n${IN_ROCK}`,
    '#include <color_fragment>': `{gWet=0.;gSlope=vec3(0.);vec3 told=vColor.rgb;float across_=length(dFdx(vP)),up_=length(dFdy(vP)),dot_=mix(min(across_,up_),max(across_,up_),.4)*1.35;${pixels}}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.07,gWet);',
    // ten metres go to a unit of the scene, and so the slopes come out ten times too long
    '#include <normal_fragment_maps>': '{vec3 g=normalMatrix*gSlope*.1*(1.-gWet);normal=normalize(normal-g+dot(g,normal)*normal);}',
  },
})

/** Single stones set down by hand, each with a grain and a broken face of its own. */
export const rubbleStones = () => finish('rubble stones', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.9 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec3 vP;', '#include <begin_vertex>': '#include <begin_vertex>\nvP=position;\n#ifdef USE_INSTANCING\nvP=(instanceMatrix*vec4(position,1.)).xyz;\n#endif' },
  fragment: {
    '#include <common>': `#include <common>\n${IN_ROCK.replace('vP,vFace', 'vP')}`,
    '#include <color_fragment>': `#include <color_fragment>
      {float dot_=max(length(dFdx(vP)),length(dFdy(vP))),near=clamp(1.5-dot_*14.,0.,1.),close_=clamp(1.5-dot_*50.,0.,1.);vec4 big=t3(vP*6.),grain=t3(vP*17.+big.yzw*.6),fine=t3(vP*47.);
      diffuseColor.rgb*=(.62+.76*mix(.5,big.x*.5+grain.x*.5,near))*(.8+.4*mix(.5,fine.x,close_));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.4,.32),smoothstep(.66,.78,big.x*.7+grain.x*.3)*.5*near);
      gSlope=(big.yzw*.3+grain.yzw*.28)*near+fine.yzw*.26*close_;}`,
    '#include <normal_fragment_maps>': '{vec3 g=normalMatrix*gSlope*.1;normal=normalize(normal-g+dot(g,normal)*normal);}',
  },
})

/** How much is seen of what is so many metres wide. */
const seen = (wide: number) => `clamp(1.5-dot_*${(2.6 / wide).toFixed(1)},0.,1.)`
/** Where a wall is looked at from in front: metres along it and up. */
const FLAT = 'bool aside=abs(vFace.x)>abs(vFace.z);vec2 flat_w=vec2(aside?vP.z:vP.x,vP.y);'
const BACK = '(aside?vec3(0.,g.y,g.x):vec3(g.x,g.y,0.))'
const LICHEN = `vec3 gold=mix(vec3(.45,.3,.1),vec3(.5,.22,.07),smoothstep(.6,.8,patch_.x));`

/** What masons cut with their picks and the weather has pitted since: the church itself. */
export const hewn = () => rock('hewn', `float near=${seen(0.3)},close_=${seen(0.1)};${FLAT}vec4 big=n3(vP*vec3(.5,.34,.5)),patch_=t3(vP*1.15+5.),grain=t3(vP*3.3),fine=t3(vP*9.+grain.yzw*1.1);
  float upright=1.-smoothstep(.55,.85,abs(vFace.y)),run=vn(vec2(flat_w.x*2.3+grain.x*.5,vP.y*.13))*.6+vn(vec2(flat_w.x*6.1,vP.y*.24+4.))*.4;
  vec3 k=mix(vec3(.30,.108,.062),vec3(.45,.185,.112),big.x*.5+patch_.x*.5);k=mix(k,vec3(.56,.41,.335)*(.84+.24*patch_.x)*(.9+.2*fine.x),(1.-upright)*.92);k*=1.-.46*smoothstep(.5,.78,run+told.b*.34-.1)*mix(.5,1.,told.b)*upright;
  ${LICHEN}float grows=smoothstep(.1,-.07,patch_.x*.42+grain.x*.24+fine.x*.3+run*.12-told.r*1.02);k=mix(k,gold*(.66+.6*fine.x),grows*.8);
  vec3 cut=picks(flat_w+grain.yz*.02,.17)*${seen(0.07)}*upright,some=dots(flat_w*5.+patch_.x,.3)*${seen(0.07)}*.7,small=vec3(0.);if(${seen(0.03)}>0.)small=dots(flat_w*15.,.45)*${seen(0.03)}*.6;
  diffuseColor.rgb=k*(.84+.32*mix(.5,grain.x,near))*(.88+.24*mix(.5,fine.x,close_))*(1.-.34*min(1.,some.x+small.x))*(1.-.16*cut.x)*told.g;vec2 g=-.011*cut.yz-(.016*5.)*some.yz-(.006*15.)*small.yz;
  gSlope=patch_.yzw*.05+grain.yzw*.1*near+fine.yzw*.07*close_+${BACK}*upright;`, DoubleSide)

/** The rock it was cut from, where it goes down: lifts and strokes of the picks, black streaks where the water runs, and what grows on it. */
export const bedrock = () => rock('bedrock', `float near=${seen(0.45)},close_=${seen(0.14)};${FLAT}vec4 big=n3(vP*vec3(.16,.3,.16)),patch_=t3(vP*.7),grain=t3(vP*2.3),fine=t3(vP*7.3+grain.yzw);
  float stands=smoothstep(.75,.4,abs(vFace.y)),run=vn(vec2(flat_w.x*1.1+patch_.x*.6,vP.y*.06))*.55+vn(vec2(flat_w.x*3.7+grain.x*.5,vP.y*.1+4.))*.45;
  vec3 k=mix(vec3(.20,.077,.049),vec3(.40,.17,.107),big.x*.45+patch_.x*.35+grain.x*.2);k=mix(k,vec3(.43,.25,.175),smoothstep(.62,.8,grain.x*.6+big.x*.4)*.5);k=mix(k,vec3(.34,.205,.155)*(.6+.5*patch_.x+.3*grain.x),(1.-stands)*.85);
  k=mix(k,k*vec3(.3,.34,.38),smoothstep(.44,.6,run+told.b*.22)*stands*(.75+.25*fine.x));k=mix(k,vec3(.26,.22,.13),smoothstep(.66,.82,run+.16*grain.x+.14*(fine.x-.5))*stands*.3);
  ${LICHEN}float grows=smoothstep(.1,-.07,patch_.x*.42+grain.x*.24+fine.x*.3+run*.12-told.r);k=mix(k,gold*(.6+.6*fine.x),grows*.75);
  vec3 cut=picks(flat_w+patch_.yz*.05,.3)*${seen(0.12)}*stands*smoothstep(.25,.5,big.x*.5+patch_.x*.5),some=dots(flat_w*2.3+grain.x,.3)*${seen(0.16)}*.7,small=vec3(0.);if(${seen(0.06)}>0.)small=dots(flat_w*8.,.45)*${seen(0.06)}*.6;float bed=vP.y*.74+patch_.x*.3+grain.x*.08,ledge=smoothstep(.014+dot_,.0,abs(fract(bed)-.5))*near*stands*smoothstep(.35,.6,vn(vec2(flat_w.x*.8,floor(bed)*7.)));
  diffuseColor.rgb=k*(.8+.4*mix(.5,grain.x,near))*(.86+.28*mix(.5,fine.x,close_))*(1.-.4*min(1.,some.x+small.x))*(1.-.2*cut.x)*(1.-.35*ledge)*told.g;vec2 g=-.02*cut.yz-(.05*2.3)*some.yz-(.015*8.)*small.yz;
  vec4 grit=vec4(0.);if(${seen(0.035)}>0.)grit=t3(vP*27.+fine.yzw)*${seen(0.035)};diffuseColor.rgb*=.86+.28*mix(.5,grit.x,${seen(0.035)});
  // close to, one sees the chips that were struck off
  float by=${seen(0.06)};if(by>0.){vec2 chip=split(flat_w*vec2(6.5,3.6)+grain.yz*.5+fine.yz*.22);diffuseColor.rgb*=mix(1.,(.84+.32*chip.y)*(1.-.12*smoothstep(.1,.0,chip.x)),by*stands);g+=(vec2(chip.y,fract(chip.y*7.))-.5)*.5*by;}gSlope=patch_.yzw*.2+grain.yzw*.3*near+fine.yzw*.2*close_+grit.yzw*.12+${BACK}*stands;`)

/** Where it lies open: a grey skin that the weather has left on red tuff, broken by long cracks, pitted, with grit in the hollows, and worn pale where people walk. */
export const bareRock = () => rock('bare rock', `float near=${seen(0.45)},close_=${seen(0.14)};vec2 p=vP.xz;vec4 big=n3(vP*vec3(.14,.3,.14)),patch_=t3(vP*.62),grain=t3(vP*2.1),fine=t3(vP*7.9+grain.yzw);float flat_=smoothstep(.5,.85,vFace.y),tool=told.r,worn=told.b;
  vec2 bend=(patch_.yw*.34+grain.yw*.13)+vec2(vn(p*.3),vn(p*.3+9.))*2.2;vec2 q=mat2(.82,.57,-.57,.82)*(p+bend),s=split(q*vec2(.14,.27));
  float wide=.5+.9*vn(p*.4+3.),gape=s.x*4.6,crack=smoothstep(.05*wide+dot_*.7,.012*wide,gape)*smoothstep(.34,.5,vn(p*.23+40.))*mix(1.,.3,worn),thin=min(abs(vn(q*.5+11.)-.5),abs(vn(q.yx*.62+31.)-.5))*2.,hair=smoothstep(.02+dot_*.7,.0,thin)*smoothstep(.45,.6,vn(p*.5+70.))*near*(1.-worn);
  float skin=smoothstep(-.03,.045,big.x*.35+patch_.x*.4+grain.x*.25+(fine.x-.5)*.22+(s.y-.5)*.2-.4-worn*.45-tool*.12);
  vec3 red=mix(vec3(.265,.157,.122),vec3(.37,.243,.195),patch_.x*.6+grain.x*.4),grey=mix(vec3(.205,.172,.155),vec3(.355,.298,.265),big.x*.4+grain.x*.6);vec3 k=mix(red,grey,skin)*(.9+.2*s.y);k=mix(k,vec3(.45,.37,.315)*(.86+.28*grain.x),worn*.52);
  float hollow=vn(p*.31+3.)*.62+vn(p*.93)*.24+grain.x*.14,sand=smoothstep(.5,.6,hollow+.06*(fine.x-.5))*flat_*(1.-.6*tool),damp=smoothstep(.6,.66,hollow+(fine.x-.5)*.06)*flat_,pool=smoothstep(.735,.75+dot_*.1,hollow+(fine.x-.5)*.02)*smoothstep(.95,.98,vFace.y)*(1.-worn)*(1.-tool);
  vec4 grit=vec4(0.);if(${seen(0.03)}>0.)grit=t3(vP*33.+fine.yzw)*${seen(0.03)};float speck=h21(floor(p*38.)),beds=(patch_.x*.5+grain.x*.22+vn(p*.33+60.)*.9+fine.x*.05)*6.5,broad=fwidth(beds),bed=fract(beds),flake=smoothstep(.05+broad*1.3,.0,bed)*clamp(1.5-broad*3.,0.,1.)*(1.-worn)*(1.-sand);k*=mix(1.,.86+.28*h21(vec2(floor(beds),4.)),(1.-.7*worn)*flat_);k=mix(k,mix(vec3(.36,.19,.12),vec3(.5,.34,.25),speck*${seen(0.03)}+.5*(1.-${seen(0.03)})),sand*.62);
  // and it is mottled all over, as tuff is, with what was in the ash
  vec4 ash=t3(vP*5.1+grain.yzw*.5);k*=1.-.2*smoothstep(.56,.74,ash.x)*${seen(0.16)}*(1.-.5*worn);k=mix(k,vec3(.5,.42,.36),smoothstep(.34,.24,ash.x)*${seen(0.16)}*.2);
  // lichen grows in rounds: most of it black, some pale and some yellow
  float soot=dots(p*.9+grain.yw*.1,.5).x*.9+dots(p*2.3+fine.yw*.05+7.,.42).x;soot*=smoothstep(.3,.52,fine.x*.6+grain.x*.5)*skin*(1.-sand);k=mix(k,vec3(.085,.07,.062),min(1.,soot)*.72);
  float pale=dots(p*1.7+30.+fine.yw*.06,.3).x*smoothstep(.28,.5,fine.x)*(1.-sand)*(1.-worn);k=mix(k,h21(floor(p*1.7+30.))<.14?vec3(.52,.37,.12):vec3(.46,.44,.36),pale*.62);
  float rough_=(1.-.75*worn)*(1.-sand)*smoothstep(.3,.62,vn(p*.6+50.));vec3 some=dots(p*2.1+grain.yw*.08,.4)*${seen(0.2)}*rough_,small=dots(p*6.5+patch_.x,.45)*${seen(0.08)}*.8*rough_,least=vec3(0.),cut=vec3(0.);if(${seen(0.027)}>0.)least=dots(p*19.,.5)*${seen(0.027)}*.6*(1.-.6*worn);if(tool>0.)cut=picks(mat2(.94,.34,-.34,.94)*p,.24)*tool*smoothstep(.3,.6,vn(p*.9+80.))*${seen(0.1)}*(1.-.5*worn);
  float gone=max(crack,hair*.7)*flat_;k=mix(k,vec3(.33,.3,.12),smoothstep(.1,.03,gape)*crack*smoothstep(.55,.68,vn(p*.7+20.))*.6);
  diffuseColor.rgb=k*(.84+.32*mix(.5,grain.x,near))*(.76+.48*mix(.5,fine.x,close_))*(1.-.38*min(1.,some.x+small.x+least.x))*(1.-.14*cut.x)*(.9+.2*grit.x+.1*(1.-${seen(0.03)}))*(1.-.62*gone)*(1.-.24*flake*flat_)*mix(1.,.84,damp)*told.g;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.3+vec3(.085,.096,.11),pool);gWet=max(pool,damp*.3);
  gSlope=(patch_.yzw*.1+grain.yzw*.12*near+fine.yzw*.13*close_+grit.yzw*.09)*(1.-.6*sand);vec2 g=-(.05*2.1)*some.yz-(.018*6.5)*small.yz-(.005*19.)*least.yz-.016*(cut.yz*mat2(.94,.34,-.34,.94));gSlope+=vec3(g.x,0.,g.y)*flat_;`)

/** Water that has stood in the shade for a long time. */
export const oldWater = () => new MeshStandardMaterial({ color: '#1f2b16', roughness: 0.16, envMapIntensity: 0.55 })

/** New timber, sawn and laid in layers; its colours are its own. */
export const timber = () => finish('timber', new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float a=fwidth(vM.y),near=clamp(1.2-a*26.,0.,1.);float n=vn(vec2(vM.x*1.3,vM.y*34.))*.6+vn(vec2(vM.x*.5+7.,vM.y*90.))*.4;float q=vM.y/.083;float j=smoothstep(.1+a*8.,0.,abs(fract(q)-.5)-.4)*0.+smoothstep(.07,.0,min(fract(q),1.-fract(q)))*near;
      diffuseColor.rgb*=(.9+.2*mix(.5,n,near))*(1.-.16*j)*(.92+.16*h21(vec2(floor(q),floor(vM.x/2.3))));}`,
  },
})

/** Cotton, skin, leather, leaves of grass: whatever is soft, from either side. */
export const soft = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.93, side: DoubleSide, envMapIntensity: 0.9 })

/** Rain that hangs from the clouds far off: of its colours red runs across it, green up it, and blue says how thick. Where blue is 2 it is the last drops falling from an eave. `sun` is the way to the sun in the place's own axes: its light comes through under the clouds, and opposite to it stands the foot of a rainbow. */
export const rain = (uTime: { value: number }, sun: readonly [number, number, number]) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime },
  vertexShader: 'attribute vec3 color;varying vec3 vQ,vW;void main(){vQ=color;vW=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 vQ,vW;uniform float uTime;${NOISE}void main(){
    if(vQ.z>1.5){float q=vQ.x*9.,c=floor(q),wide=fwidth(q),own=h21(vec2(c,3.));float fall=fract(own*7.+uTime*(.5+.3*own));float y=1.-fall*fall,drop=.035+.07*fall;float a=step(.45,own)*smoothstep(.05+wide,.0,abs(fract(q)-.5))*smoothstep(drop,0.,abs(vQ.y-y))*clamp(1.4-wide*1.6,0.,1.);gl_FragColor=vec4(.8,.86,.92,a*.42);}
    else{float lean=vQ.x*9.-vQ.y*1.1,n=vn(vec2(lean,vQ.y*.5))*.62+vn(vec2(lean*2.7+4.,vQ.y*.9+uTime*.02))*.38,fine=vn(vec2(lean*11.,vQ.y*1.3+uTime*.03)),ends=smoothstep(0.,.3,vQ.x)*smoothstep(1.,.65,vQ.x);
    float a=ends*smoothstep(1.,.55,vQ.y)*(.3+.75*n)*(.86+.28*fine)*vQ.z;
    // the sun gets in under the cloud and lights the lower half of it
    float lit=smoothstep(.72,.1,vQ.y)*smoothstep(.34,.72,n*.75+fine*.25);vec3 k=mix(vec3(.075,.1,.15),vec3(.74,.5,.3),lit*.62);
    float off=degrees(acos(clamp(dot(normalize(vW),vec3(${sun.map((each) => each.toFixed(4)).join()})),-1.,1.))),t=(off-40.3)/2.2;vec3 bow=clamp(vec3(1.5-abs(t-1.05)*2.6,1.4-abs(t-.55)*3.,1.4-abs(t-.05)*2.8),0.,1.);
    k+=bow*vec3(.5,.36,.42)*ends*smoothstep(.75,.3,vQ.y);gl_FragColor=vec4(k,min(.9,a));}
    #include <colorspace_fragment>
  }`,
})

/** Corrugated iron in sheets, some of them gone to rust. */
export const ironSheets = () => finish('iron sheets', new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.45, envMapIntensity: 1.2 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float s=floor(vM.x/.8),near=clamp(1.2-fwidth(vM.x)*9.,0.,1.);diffuseColor.rgb*=(.82+.3*h21(vec2(s,3.)))*(1.+near*.22*sin(vM.x*82.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.13,.07),smoothstep(.6,.85,vn(vM*vec2(1.1,.6)+s*3.))*.6);}`,
  },
})

/** Rubble laid dry: stones of every length in rows that are not quite level, with the dark between them. */
export const drystone = () => finish('drystone', new MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }), {
  vertex: { '#include <common>': '#include <common>\nvarying vec2 vM;attribute vec2 metres;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    // the nearest two stones to a spot: how far apart they are there is the joint between them
    '#include <color_fragment>': `#include <color_fragment>\n{float a=max(fwidth(vM.x),fwidth(vM.y)),near=clamp(1.3-a*6.,0.,1.);vec2 p=vM/vec2(.36,.19)+vec2(vn(vM*2.3),vn(vM.yx*2.9+4.))*.5;vec2 i=floor(p),f=fract(p);float one=9.,two=9.;vec2 own=vec2(0.);
      for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;vec2 d=(g+.12+.76*vec2(h21(c),h21(c+17.))-f)*vec2(1.,1.15);float l=max(abs(d.x)*.8+abs(d.y)*.35,abs(d.y)*.9+abs(d.x)*.3);if(l<one){two=one;one=l;own=c;}else two=min(two,l);}
      float t=h21(own+5.),gap=smoothstep(.11+a*2.,.015,two-one)*near;diffuseColor.rgb*=mix(1.,.6+.75*t,max(near,.3))*(1.-.74*gap)*(1.16-.42*one)*(.8+.38*vn(vM*11.));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.1,1.,.88),step(.5,h21(own+9.))*.6);}`,
  },
})
