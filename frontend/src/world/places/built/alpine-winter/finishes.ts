import { AdditiveBlending, DoubleSide, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'

type Value = { value: number }

/**
 * The first sun of the morning, from a little south of east and level, in the place's own axes. It reaches only the highest rock: the edge of
 * the shadow is the skyline of the mountains in the east, thrown across the faces, and whatever stands out of a face is lit before the rest.
 */
const SUNRISE = `const vec3 FIRST=vec3(.985,.1,.14);vec3 sunrise(vec3 n,vec3 p,float out_){float sea=p.y+1750.;if(sea<3050.)return vec3(0.);float a=p.z*.985-p.x*.14;
  float edge=3470.+300.*abs(vn(vec2(a*.0017,3.))*2.-1.)+170.*(vn(vec2(a*.0061,8.))-.5)+60.*(vn(vec2(a*.021,p.y*.006))-.5)-out_;
  return mix(vec3(1.,.24,.1),vec3(1.,.4,.2),smoothstep(3600.,4300.,sea))*max(0.,dot(n,FIRST)*1.08-.02)*smoothstep(edge-26.,edge+44.,sea);}`
const ROUGH = `${NOISE}float heap(vec2 p,float f){return vn(p)*.55+mix(.5,vn(p*2.17+7.),clamp(f*1.6,0.,1.))*.28+mix(.5,vn(p*4.9+3.),clamp(f*1.3-.3,0.,1.))*.17;}`
/**
 * A wood on a slope far off. Every tree stands upright in a square of its own, and each ray goes from square to square until it meets one: so
 * they hide one another, and stand as they should from wherever one looks. `b` is the way back to the eye over the plan, `g` how much higher
 * the ray is over the slope with every metre of it and `tilt` with every metre to the side, `thick` the share of squares with a tree, `dot_` metres to a dot of the picture.
 */
const FIRS = `vec4 firs(vec2 p,vec2 b,float g,float tilt,float thick,float size,float tall,float dot_){float back=min(tall*1.15/g,13.*size);vec2 q=p/size+b*back/size,cell=floor(q),on=-b,way=sign(on),by=abs(1./(on+step(abs(on),vec2(1e-4))*1e-4)),next=(step(0.,on)-fract(q)*way)*by;
  vec3 tone=vec3(0.);float open=1.;for(int i=0;i<20;i++){float own=h21(cell+.37);if(own<thick){vec2 c=vec2(h21(cell+11.3),h21(cell+27.9));vec2 rel=(cell+.5+(c-.5)*.84)*size-p;float aside=dot(rel,vec2(-b.y,b.x)),high=tall*(.42+.72*c.y)*min(1.,.45+2.2*(thick-own)),t=(dot(rel,b)*g+aside*tilt)/high;
      if(t>-.05&&t<1.){float row=t*6.1+c.x,wide=high*.185*(1.-t)*(.66+.5*(1.-fract(row))),x=abs(aside)/max(wide,.01),here=clamp(.5+(wide-abs(aside))/dot_,0.,1.)*min(1.,2.6*wide/dot_);
        float fine=clamp(high/dot_*.09-.3,0.,1.),laid=smoothstep(.75,.2,fract(row)+.5*(vn(vec2(aside,t*high)*1.3+cell)-.5))*(1.-.5*x);float white=mix(.27,laid*.8,fine)*(.3+.95*c.x)*(.6+.6*t);
        tone+=open*here*mix(vec3(.02,.033,.038),vec3(.42,.49,.6),clamp(white,0.,1.));open*=1.-here;if(open<.04)break;}}
    if(min(next.x,next.y)*size>back+size*.5)break;if(next.x<next.y){cell.x+=way.x;next.x+=by.x;}else{cell.y+=way.y;next.y+=by.y;}}
  return vec4(tone,1.-open);}`
const PASSED = { '#include <common>': '#include <common>\nattribute vec3 lie;varying vec3 vG,vN,vL;', '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vN=normal;vL=lie;' }
const turned = 'normal=normalize((viewMatrix*vec4(mat3(uTurn)*gN,0.)).xyz);'

/**
 * Snow over the land, near and far. `lie` says how much wood stands on it, how warmly lamps light it, and how dark it lies beside walls and
 * trees. Its name begins as that of the ground, so that floodlight is not worked out for it.
 */
export const winter = (uLit: Value, turn: { value: unknown }) => finish('earth winter', new MeshStandardMaterial({ roughness: 0.85, envMapIntensity: 0.9 }), {
  uniforms: { uLit, uTurn: turn as never },
  vertex: PASSED,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vN,vL;uniform float uLit;uniform mat3 uTurn;${ROUGH}${FIRS}${SUNRISE}vec3 gN;float gSnow,gGlint,gWood=0.;`,
    '#include <color_fragment>': `{vec2 q=vG.xz;float dot_=max(length(dFdx(vG)),length(dFdy(vG))),sea=vG.y+1750.,near=1.-smoothstep(150.,420.,length(q));vec3 n=normalize(vN);
      // the shape of it, finer than its net: ribs and gullies far off, ripples of the wind close by
      float far_=smoothstep(900.,2600.,length(q)),size=mix(9.,150.,far_);vec2 e=vec2(max(.06,dot_/size),0.);vec2 p=q/size;float f_=clamp(1.3-dot_/size*2.2,0.,1.),h=heap(p,f_),lift=mix(.22,mix(.5,2.3,smoothstep(.12,.5,1.-n.y)),far_);
      n=normalize(n-vec3(heap(p+e,f_)-h,0.,heap(p+e.yx,f_)-h)/e.x*lift);
      {float soft=clamp(1.-dot_*3.5,0.,1.)*near;if(soft>0.){vec2 w=q*vec2(1.1,2.6);float a=vn(w);n=normalize(n-vec3(vn(w+vec2(.2,0.))-a,0.,vn(w+vec2(0.,.2))-a)*.55*soft);}}
      float steep=1.-n.y;
      float rock=0.;if(sea>1900.||vL.x<0.){rock=smoothstep(.3,.43,steep+max(0.,-vL.x)*.34+(vn(q*.021)-.5)*.16+(vn(vec2(vG.y*.035,q.x*.004))-.5)*.2)*smoothstep(420.,900.,length(q))*smoothstep(1950.,2350.,sea+vn(q*.006)*300.);
      float shelf=vn(vec2(vG.y*.06+vn(q*.004)*4.,q.x*.008+q.y*.006));rock*=smoothstep(.2,.5,shelf);}
      vec3 snow=vec3(.84,.885,.96)*(.95+.07*vn(q*.35));
      vec3 stone=mix(vec3(.17,.155,.15),vec3(.3,.265,.245),vn(vec2(vG.y*.05,q.x*.01)));
      // ice that breaks over a step of the rock: blue cracks that run along the slope
      if(vL.y<-.01){float split=vn(vec2(vG.y*.045+vn(q*.006)*5.,dot(q,vec2(.006,.004))))*.6+vn(vec2(vG.y*.11,dot(q,vec2(.013,-.009))))*.4;snow=mix(snow,vec3(.3,.45,.66),smoothstep(.5,.72,split)*min(1.,-vL.y)*.75);}
      // the wood: thick in gullies, thinner on ribs and towards the last trees
      float trees=0.;vec3 wood=vec3(0.);
      if(vL.x>.01){vec3 d=(vec4(vViewPosition,0.)*viewMatrix).xyz*uTurn;float l=length(d.xz);vec2 b=d.xz/max(l,1e-5);vec3 m=normalize(vN);float g=max(.2,d.y/max(l,1e-5)+dot(m.xz,b)/max(m.y,.2));
        float a=length(vViewPosition)*length(dFdx(normalize(vViewPosition)))*length(dFdx(vG))/max(length(dFdx(vViewPosition)),1e-9),far1=length(q),turn=atan(q.x,-q.y);float broad=heap(q*.0042+3.,1.),slide=vn(vec2(turn*34.+vn(q*.004)*1.4,log(far1)*2.2)),gully=vn(vec2(turn*90.,log(far1)*5.));
        float thick=clamp(vL.x*1.5-.16+(broad-.53)*2.8+(gully-.5)*.45-.9*smoothstep(.66,.84,slide),0.,.88)*smoothstep(0.,.1,vL.x);
        float size=far1+(vn(q*.02)-.5)*500.<2100.?8.5:12.5;vec4 f=firs(q,b,g,dot(m.xz,vec2(-b.y,b.x))/max(m.y,.2),thick,size,size*2.25,a);float one=smoothstep(.9,1.8,size/a),cover=thick*clamp(.55+.12/g,0.,1.);
        vec3 mean=vec3(.065,.085,.11)*(.75+.5*vn(q*.03));trees=mix(cover,f.a,one);wood=mix(mean,f.rgb/max(f.a,.01),one)*(.42+.58*uLit)*(1.3-.5*gully)*(.72+.56*vn(q*.0031+20.));snow*=1.-.45*thick;gWood=trees;}
      diffuseColor.rgb=mix(mix(snow,stone,rock),wood,trees);diffuseColor.rgb*=1.-.55*vL.z;gSnow=(1.-rock)*(1.-trees);gN=normalize(mix(n,normalize(vN),trees));
      // single crystals that catch the light, for those who stand close
      float close_=clamp(1.-dot_*26.,0.,1.);vec2 c=floor(q*34.);gGlint=close_*step(.988,h21(c))*step(.55,fract(h21(c+3.)+dot(normalize(vViewPosition),vec3(3.1,5.7,2.3))*2.));}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,1.,gWood);',
    '#include <normal_fragment_maps>': turned,
    '#include <emissivemap_fragment>': `{totalEmissiveRadiance+=diffuseColor.rgb*sunrise(gN,vG,0.)*uLit*1.05;
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.47,.15)*max(0.,vL.y)*uLit;totalEmissiveRadiance+=vec3(.5,.56,.7)*gGlint*gSnow*.6;}`,
  },
})

/** The rock of the Matterhorn: dark and pale bands that lie nearly level, with snow on every ledge and in every gully. */
export const massif = (uLit: Value, turn: { value: unknown }) => finish('earth massif', new MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.85 }), {
  uniforms: { uLit, uTurn: turn as never },
  vertex: PASSED,
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vN,vL;uniform float uLit;uniform mat3 uTurn;${ROUGH}${SUNRISE}vec3 gN;float gOut;
      // how far the rock stands out: ledges, and ribs that run down the face
      float crag(vec2 f,float y){float bed=y*.019+vn(vec2(f.x*.007,y*.006))*3.6;float ledge=abs(fract(bed)-.5)*2.;float rib=abs(vn(vec2(f.x*.015+y*.007,y*.0035))*2.-1.)+.5*abs(vn(vec2(f.x*.04-y*.012,y*.007))*2.-1.);return ledge*ledge*8.*vn(vec2(f.x*.011,y*.03))+rib*34.+vn(vec2(f.x*.05,y*.045))*12.+vn(vec2(f.x*.13,y*.11))*4.;}`,
    '#include <color_fragment>': `{float sea=vG.y+1750.;vec3 n=normalize(vN);vec3 side=normalize(vec3(n.z,0.,-n.x)+1e-4);vec2 f=vec2(dot(vG,side)*.0+vL.x,0.);float y=vG.y,dot_=max(length(dFdx(vG)),length(dFdy(vG)));
      float e=max(5.,dot_*1.5),h=crag(f,y);float ax=(crag(f+vec2(e,0.),y)-h)/e,ay=(crag(f,y+e)-h)/e;vec3 up=normalize(vec3(0.,1.,0.)-n*n.y);float soft=clamp((dot_-4.)*.05,0.,1.);vec3 m=normalize(n-(side*ax+up*ay)*1.15*(1.-.7*soft)); // what is finer than a dot of the picture melts together

      float north=smoothstep(.1,-.5,dot(n,vec3(.97,0.,.2)));float ledges=vn(vec2(f.x*.006+y*.002,y*.02+vn(f*.006)*4.))*.42+vn(vec2(f.x*.017+y*.009,y*.0045))*.36+mix(vn(vec2(f.x*.03-y*.01,y*.055)),.5,soft)*.22;
      ledges=mix(ledges,.5,soft*.6);float wide=.05+.3*soft,lies=smoothstep(-wide,wide,m.y*.55+ledges*.62+vL.y-.72+north*.14+.16*smoothstep(3300.,2950.,sea));
      float beds=vn(vec2(f.x*.0016,y*.021+vn(vec2(f.x*.004,y*.004))*2.));vec3 rock=mix(vec3(.17,.14,.12),vec3(.34,.275,.225),beds*.75+.35*vn(vec2(f.x*.04,y*.06)));rock=mix(rock,rock*vec3(.8,.94,.92),smoothstep(3450.,3250.,sea));
      float edge_=smoothstep(.3,.08,abs(dot(normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))),normalize(vViewPosition))));lies=mix(lies,.45,edge_);diffuseColor.rgb=mix(rock,vec3(.84,.885,.96),lies);gN=normalize(mix(m,n,lies*.45));gOut=(h-30.)*4.5;}`,
    '#include <normal_fragment_maps>': turned,
    '#include <emissivemap_fragment>': 'totalEmissiveRadiance+=(diffuseColor.rgb*1.1+.06)*sunrise(normalize(mix(gN,normalize(vN),.45)),vG,gOut)*uLit*1.6;',
  },
})

/** Walls of stones as they came out of the field, large and small, in rows that waver, with snow blown into the joints here and there. */
export const fieldstone = () => finish('fieldstone', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>
      {vec2 f_=fwidth(vM);float a=min(max(f_.x,f_.y),3.*min(f_.x,f_.y)+.01),fine=clamp(1.25-a*5.5,0.,1.);vec2 p=vM+(vec2(vn(vM*1.9),vn(vM*1.9+9.))-.5)*.22;float y=p.y/.36+vn(vec2(p.x*.22,4.))*.9,row=floor(y),up=fract(y);
      float wide=mix(.42,.8,h21(vec2(row,2.)));float x=p.x/wide+h21(vec2(row,7.))*9.,cell=floor(x),on=fract(x);vec2 id=vec2(cell,row);vec2 d=vec2(min(on,1.-on)*wide,min(up,1.-up)*.36);
      if(h21(id+5.)>.62){float half_=step(.5,up);d.y=min(d.y,abs(up-.5)*.36);id.y+=half_*.37;}else if(h21(id+8.)>.6){float half_=step(.55,on);d.x=min(d.x,abs(on-.55)*wide);id.x+=half_*.41;}
      float edge=min(d.x,d.y),joint=smoothstep(.04+a,.01,edge)*fine,round_=smoothstep(0.,.11,edge);float t=h21(id);
      vec3 tone=mix(vec3(.9,.95,1.02),vec3(1.08,1.,.9),h21(id+2.))*(.76+.44*t);
      diffuseColor.rgb*=mix(vec3(.93),tone*(.8+.24*round_),fine)*(.86+.24*vn(vM*.45))*(.88+.24*vn(vM*6.)*fine)*(1.-.4*joint);
      float blown=smoothstep(.6,.9,vn(vM*vec2(.5,1.3)+20.)*.6+vn(vM*9.)*.4)*(1.-smoothstep(.2,.9,up));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.75,.84),blown*.4*fine);}`,
  },
})

/** Bare rock in layers, split by frost, with snow wherever it is level enough to lie. */
export const boulder = () => finish('boulder', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), {
  vertex: {
    '#include <common>': '#include <common>\nvarying vec3 vG,vN;',
    '#include <begin_vertex>': '#include <begin_vertex>\nvG=position;vN=normal;\n#ifdef USE_INSTANCING\nvG=(instanceMatrix*vec4(position,1.)).xyz;vN=mat3(instanceMatrix)*normal;\n#endif',
  },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vG,vN;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>
      {float fine=clamp(1.3-max(length(dFdx(vG)),length(dFdy(vG)))*5.,0.,1.);float w=vn(vG.xz*.5)*1.6,bed=vn(vec2(vG.y*2.6+w*2.,w)),side=vG.x*.8+vG.z;float grit=vn(vec2(side*3.1,vG.y*5.3))*.6+vn(vec2(side*11.,vG.y*13.))*.4*fine+.2*(1.-fine);
      float crack=smoothstep(.05,.0,abs(vn(vec2(side*.9,vG.y*.55+w))-.5))*fine;diffuseColor.rgb*=mix(vec3(.66,.66,.7),vec3(1.15,1.08,1.),bed)*(.62+.62*grit)*(1.-.5*crack);
      float lies=smoothstep(.5,.62,normalize(vN).y+(vn(vG.xz*2.3)-.5)*.3+(vn(vG.xz*7.)-.5)*.16+(bed-.5)*.22);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.85,.94),lies);}`,
  },
})

/** Small panes in lead with a fire behind them. Its colour says how brightly each burns. */
export const leaded = (uLit: Value) => finish('leaded', new MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1, side: DoubleSide }), {
  uniforms: { uLit },
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;float gPane;${NOISE}`,
    '#include <color_fragment>': `{vec2 q=vec2(vM.x+vM.y*.62,vM.x-vM.y*.62)/.3;vec2 c=fract(q);float a=max(fwidth(q.x),fwidth(q.y));float lead=smoothstep(.07+a,.05,min(min(c.x,1.-c.x),min(c.y,1.-c.y)))*clamp(1.3-a*1.5,0.,1.);
      gPane=(1.-.85*lead)*(.82+.3*h21(floor(q))*clamp(1.-a,0.,1.))*(.72+.5*vn(vM*.9+3.));diffuseColor.rgb=mix(vec3(.05,.06,.08),vec3(.02),lead);}`,
    '#include <emissivemap_fragment>': 'totalEmissiveRadiance+=mix(vec3(1.,.36,.09),vec3(1.,.54,.2),vColor.g)*vColor.r*gPane*uLit*1.25;',
  },
})

/** Whatever glows by itself: embers, torches, a lamp far off. */
export const ember = (uLit: Value) => finish('ember', new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), {
  uniforms: { uLit }, fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': 'totalEmissiveRadiance+=vColor.rgb*(.25+uLit*1.9);' },
})

const sheet = { transparent: true, depthWrite: false, side: DoubleSide }
const ACROSS = 'attribute vec3 across;varying vec3 vQ;varying vec3 vAt;'

/** Flames: sheets that cross, torn upwards. `across` runs from -1 to 1, from 0 to 1 up, and gives each a number. */
export const flame = (uTime: Value, uLit: Value) => new ShaderMaterial({
  ...sheet, blending: AdditiveBlending, uniforms: { uTime, uLit },
  vertexShader: `${ACROSS}void main(){vQ=across;vAt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 vQ;uniform float uTime,uLit;${NOISE}void main(){float t=uTime*1.9+vQ.z*9.;float n=vn(vec2(vQ.x*2.6+vQ.z*7.,vQ.y*2.8-t))*.65+vn(vec2(vQ.x*6.,vQ.y*6.-t*1.8))*.35;
    float body=1.-abs(vQ.x+(n-.5)*.5*vQ.y)/(.95-.75*vQ.y);float a=smoothstep(.05,.6,body*(1.25-vQ.y)+n*.6-.42)*(1.-smoothstep(.75,1.,vQ.y));
    gl_FragColor=vec4(mix(vec3(1.,.2,.03),vec3(1.,.72,.3),smoothstep(.3,1.,a*(1.2-vQ.y)))*a*(.35+.65*uLit),a);}`,
})

/** Smoke from the chimneys, mist on the river and the cloud that flies from the summit: soft sheets that drift. `across` as for flames, its third part 0 for smoke, 1 for mist and 2 for the cloud. */
export const vapour = (uTime: Value, uLit: Value) => new ShaderMaterial({
  ...sheet, uniforms: { uTime, uLit },
  vertexShader: `${ACROSS}void main(){vQ=across;vAt=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 vQ,vAt;uniform float uTime,uLit;${NOISE}void main(){float edge=1.-smoothstep(.25,1.,abs(vQ.x));float a;vec3 c;
    if(vQ.z<.5){float n=vn(vec2(vQ.x*1.7,vQ.y*5.-uTime*.35))*.6+vn(vec2(vQ.x*4.,vQ.y*12.-uTime*.6))*.4;a=edge*smoothstep(.25,.8,n+.25*(1.-vQ.y))*(1.-vQ.y)*.42*smoothstep(0.,.06,vQ.y);c=mix(vec3(.5,.55,.68),vec3(.95,.62,.4),uLit*(1.-smoothstep(0.,.22,vQ.y))*.7);}
    else if(vQ.z<1.5){float n=vn(vAt.xz*.011+uTime*.02)*.6+vn(vAt.xz*.03-uTime*.03)*.4;a=edge*smoothstep(.2,.7,n)*(1.-smoothstep(.35,1.,vQ.y))*.3;c=vec3(.5,.6,.84);}
    else{float n=vn(vec2(vQ.y*5.-uTime*.05,vQ.x*2.+vQ.y))*.55+vn(vec2(vQ.y*13.-uTime*.09,vQ.x*5.))*.3+vn(vec2(vQ.y*29.,vQ.x*11.))*.15;a=edge*smoothstep(.3,.72,n+.22*(1.-vQ.y)-.1)*(1.-smoothstep(.45,1.,vQ.y))*smoothstep(0.,.05,vQ.y)*.75;c=mix(vec3(.82,.87,.96),vec3(1.,.63,.44),uLit*(.55+.45*vQ.x));}
    gl_FragColor=vec4(c,a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})

/** Lamps of the village, never less than a dot and a half wide, however far off. */
export const sparks = (uLit: Value) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uLit },
  vertexShader: `varying vec2 vQ;varying float vDim;void main(){vQ=position.xy;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(modelViewMatrix[0].xyz);
    float size=length(instanceMatrix[0].xyz)*s,least=-p.z*.0034;vDim=min(1.,size/least);p.xy+=position.xy*max(size,least);p.xyz*=max(.5,1.-s*1.5/length(p.xyz));gl_Position=projectionMatrix*p;}`,
  fragmentShader: 'varying vec2 vQ;varying float vDim;uniform float uLit;void main(){float d=length(vQ);float a=(pow(max(0.,1.-d),3.)*.8+smoothstep(.2,.06,d)*.9)*uLit*(.45+.55*vDim);gl_FragColor=vec4(vec3(1.,.58,.25)*a,a);}',
})

/** Two grooves that a skier has pressed into fresh snow, and the soft edge they threw up. `across` runs over the track, along it in metres, and gives its width. */
export const track = () => finish('track', new MeshStandardMaterial({ color: '#cfdcf2', roughness: 0.9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec3 across;varying vec3 vQ;', '#include <begin_vertex>': '#include <begin_vertex>\nvQ=across;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vQ;${NOISE}`,
    '#include <color_fragment>': `{float x=vQ.x*vQ.z,a=fwidth(x);float pair=abs(abs(x)-.19);float groove=clamp(.5+(.1-pair)/max(a,.03),0.,1.);float lip=clamp(1.-abs(abs(x)-.5)/.2,0.,1.);float far_=clamp(a*3.,0.,1.);
      float bed=smoothstep(.6,.25,abs(x));groove=mix(groove,bed*.55,far_);diffuseColor.rgb=mix(vec3(.8,.86,.97)*1.1,vec3(.24,.34,.6),groove);diffuseColor.a=max(groove*.9,lip*.5*(1.-far_*.5))*smoothstep(0.,4.,vQ.y);}`,
  },
})

/** A lane of packed snow: two tracks worn by sledges and electric carts, footprints between them, and what the plough has thrown aside. `across` is -1 to 1 from edge to edge, and metres along. */
export const lane = () => finish('lane', new MeshStandardMaterial({ color: '#b9c3d6', roughness: 0.8 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec3 across;varying vec3 vQ;', '#include <begin_vertex>': '#include <begin_vertex>\nvQ=across;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vQ;${NOISE}`,
    '#include <color_fragment>': `{float x=abs(vQ.x)*3.,a=max(fwidth(vQ.x)*3.,.02),near=clamp(1.4-a*1.2,0.,1.);float rut=clamp(.5+(.24-abs(x-.85))/a,0.,1.)*near;float worn=smoothstep(2.3,1.5,x);float grit=vn(vQ.xy*vec2(5.,2.2))*.6+vn(vQ.xy*vec2(17.,7.))*.4;
      diffuseColor.rgb=mix(vec3(.84,.885,.96),mix(vec3(.5,.56,.68),vec3(.36,.4,.5),.5*rut+.5*grit*near),worn);}`,
  },
})

/** A cold dark stream between banks of snow, white where it breaks over stones. */
export const stream = (uTime: Value) => finish('stream', new MeshStandardMaterial({ color: '#35465c', roughness: 0.25, metalness: 0.3 }), {
  uniforms: { uTime }, vertex: { '#include <common>': '#include <common>\nattribute vec3 across;varying vec3 vQ;', '#include <begin_vertex>': '#include <begin_vertex>\nvQ=across;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec3 vQ;uniform float uTime;${NOISE}`,
    '#include <color_fragment>': `{float soft=clamp(1.3-max(fwidth(vQ.y)*.35,fwidth(vQ.x)*3.),0.,1.);float n=vn(vec2(vQ.x*3.,vQ.y*.35-uTime*.8))*.6+vn(vec2(vQ.x*7.,vQ.y*.9-uTime*1.7))*.4;float bank=smoothstep(.55,.95,abs(vQ.x)+(vn(vec2(vQ.y*.16,sign(vQ.x)*3.))-.5)*.5);
      diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.6,.68,.8),mix(.16,smoothstep(.58,.8,n),soft)),vec3(.8,.85,.94),bank);}`,
  },
})

/** Curved glass of a cockpit, with a lamp left on inside. */
export const canopy = (uLit: Value) => finish('canopy', new MeshStandardMaterial({ color: '#10151d', roughness: 0.06, metalness: 0.5, envMapIntensity: 1.8 }), {
  uniforms: { uLit }, fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': '{float f=pow(clamp(dot(normalize(vViewPosition),normal),0.,1.),2.6);totalEmissiveRadiance+=vec3(1.,.5,.2)*f*uLit*.15;}' },
})
