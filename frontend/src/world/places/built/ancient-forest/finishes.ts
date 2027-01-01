import { AdditiveBlending, Color, DoubleSide, MeshStandardMaterial, type MeshStandardMaterialParameters, ShaderChunk, ShaderMaterial } from 'three'
import { finish, loose, NOISE, patch, under } from '../../kit/finishes/patch'
import type { Shown } from '../kind'
import { GRAVEL, MOSS, SORREL, SUN } from './measures'
import { leafSheet } from './sheet'

type Given = Parameters<NonNullable<Shown['finishes']>[string]>[0]
const glsl = (hex: string) => `vec3(${new Color(hex).toArray().map((each) => each.toFixed(4)).join(',')})`
const RAD = Math.PI / 180
const TO_SUN = [Math.sin(SUN.bearing * RAD) * Math.cos(SUN.up * RAD), Math.sin(SUN.up * RAD), -Math.cos(SUN.bearing * RAD) * Math.cos(SUN.up * RAD)]

// Everything of ours in this wood is lit in one way. The crowns high above let the sun through in a few places only, and where is worked out
// here, so that Low, which has no shadows, has the same patches of sun. Between the trunks hangs a thin mist. Once the camera has climbed
// out of the trees there is neither. `vW` is a point on the map in metres.
const AIR = `varying vec3 vW;uniform float uTime;uniform vec3 uSky;${NOISE}
const vec3 toSun=vec3(${TO_SUN.map((each) => each.toFixed(4)).join(',')});
float aloft(){return smoothstep(3.,7.,cameraPosition.y);}
float fleck(vec3 w,vec3 s){vec2 q=w.xz-s.xz/max(s.y,.2)*w.y;q+=vec2(sin(uTime*.31),cos(uTime*.23))*.12;float hall=exp(-dot(q-vec2(9.,3.),q-vec2(9.,3.))/170.);
  float open=vn(q*.13+3.1)*.55+vn(q*.47+9.)*.45+hall*.1+smoothstep(4.,26.,w.y)*.3;float dapple=vn(q*1.9+uTime*.05)*.6+vn(q*4.3)*.4;
  return mix(smoothstep(.6,.74,open)*smoothstep(.28,.6,dapple+(open-.66)*1.5),.34,aloft());}
// by day, which only those see who check its shape, the sky of the kit is blue and gives half as much
vec3 shade(float y,float up){return (uSky.b>uSky.g?1.9:1.)*mix(mix(.6,1.35,smoothstep(0.,24.,y)),1.,aloft())*mix(vec3(1.05,.93,.7),vec3(1.,1.02,.74),up*.5+.5);}
float misty(float d){return (1.-exp(-pow(max(d-6.,0.)/104.,1.5)))*(1.-aloft());}
vec3 mist(vec3 way){float s=max(dot(way,toSun),0.);return dot(uSky,vec3(.3,.6,.1))*vec3(.92,1.,.66)*(.62+.5*smoothstep(-.05,.6,way.y)+.4*pow(s,3.)+.6*pow(s,14.));}
vec3 inMist(vec3 c){vec3 v=vW-cameraPosition*10.;float d=length(v);return mix(c,mist(v/d),misty(d));}`

const LIGHTS = patch(ShaderChunk.lights_fragment_begin, {
  'getDirectionalLightInfo( directionalLight, directLight );': 'getDirectionalLightInfo( directionalLight, directLight );directLight.color*=sunny(inverseTransformDirection(directLight.direction,viewMatrix));',
})
/** The sun that comes through from behind, and the light of the sky over a leaf that is seen from below. */
const THROUGH = `
#if NUM_DIR_LIGHTS > 0
{vec3 away=-geometryViewDir;float toward=pow(max(0.,dot(away,directLight.direction)),2.);float behind=max(0.,.4-dot(geometryNormal,directLight.direction));
reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.15,1.05,.42)*directLight.color*(.14*behind+.42*toward);
float over=max(0.,inverseTransformDirection(away,viewMatrix).y);reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.1,1.05,.45)*uSky*over*.3;}
#endif`

interface Drawn { attributes?: string; varyings?: string; bend?: string; extra?: string; /** Its colour. */ pixels?: string; /** A height in metres at a spot of its skin. */ bump?: string; rough?: string; sunny?: string; lights?: string; last?: string; /** Lit as it is told, from whichever side it is seen. */ flat?: boolean }
function drawn(name: string, { uTime, uSky }: Given, about: MeshStandardMaterialParameters, { attributes = 'attribute vec2 metres,coat;', varyings = 'varying vec2 vM,vCoat;', bend = 'vM=metres;vCoat=coat;', extra = '', pixels = '', bump, rough = '', sunny = 'return fleck(vW,s);', lights = '', last = '', flat = false }: Drawn) {
  return finish(name, new MeshStandardMaterial({ vertexColors: true, metalness: 0, envMapIntensity: 0.55, ...about }), {
    uniforms: { uTime, uSky },
    vertex: {
      '#include <common>': `#include <common>\n${attributes}${varyings}varying vec3 vW;uniform float uTime;`,
      '#include <begin_vertex>': `#include <begin_vertex>\n${bend}`,
      '#include <project_vertex>': `{vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvW=(modelMatrix*w).xyz*10.;}\n#include <project_vertex>`,
    },
    fragment: {
      '#include <common>': `#include <common>\n${varyings}${AIR}${extra}float sunny(vec3 s){${sunny}}${bump ? `float rise(vec2 m){${bump}}` : ''}`,
      // nothing of ours stands right before the lens, however it comes through the trees
      '#include <color_fragment>': `#include <color_fragment>\n{float near=length(vViewPosition)*10.;if(near<1.1&&near<.5+.6*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))))discard;}\n${pixels}`,
      '#include <roughnessmap_fragment>': `#include <roughnessmap_fragment>\n${rough}`,
      ...(bump && { '#include <normal_fragment_maps>': `{vec3 px=dFdx(-vViewPosition)*10.,py=dFdy(-vViewPosition)*10.;vec2 mx=dFdx(SPOT),my=dFdy(SPOT);float h=rise(SPOT),hx=rise(SPOT+mx)-h,hy=rise(SPOT+my)-h;
        vec3 r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1)*faceDirection;float fade=clamp(1.5-length(fwidth(SPOT))*16.,0.,1.);normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2)*fade);}`.replaceAll('SPOT', name === 'floor' ? 'vW.xz' : 'vM') }),
      ...(flat && { '#include <normal_fragment_begin>': 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;' }),
      '#include <lights_fragment_begin>': `${LIGHTS}${lights}`,
      '#include <lights_fragment_end>': '#include <lights_fragment_end>\n{vec3 tint=shade(vW.y,inverseTransformDirection(normal,viewMatrix).y);reflectedLight.indirectDiffuse*=tint;reflectedLight.indirectSpecular*=tint*.6;}',
      '#include <opaque_fragment>': `${last}outgoingLight=inMist(outgoingLight);\n#include <opaque_fragment>`,
    },
  })
}

/** The nearest middles of an uneven net, and a number of the nearest one's own. */
const CELLS = 'vec3 cells(vec2 p){vec2 i=floor(p),f=fract(p);vec3 b=vec3(9.,9.,0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;vec2 o=g+.5+.75*(vec2(h21(c),h21(c+17.7))-.5)-f;float d=length(o);if(d<b.x)b=vec3(d,b.x,h21(c+5.3));else if(d<b.y)b.y=d;}return b;}'
const FINE = 'float fine(float often){return clamp(1.6-length(fwidth(vM))*often,0.,1.);}'
/** Moss as it lies: clumps, a nap of short stems, gold where it is dry. */
const MOSSY = `vec3 mossy(vec2 m,float f){float k=vn(m*6.)*.45+vn(m*17.+3.)*.35+mix(.1,vn(m*53.)*.16+vn(m*121.)*.1,f);vec3 c=mix(${glsl(MOSS.shade)}*.55,${glsl(MOSS.body)}*1.08,smoothstep(.22,.72,k));return mix(c,${glsl(MOSS.dry)},smoothstep(.62,.8,vn(m*2.1+11.))*.55);}`

/** Trunks, limbs, roots and logs, and whatever else is solid: bark of its own colour, and moss over as much of it as `coat` says. */
const wood = (given: Given) => drawn('wood', given, { roughness: 0.9 }, {
  extra: `${CELLS}${FINE}${MOSSY}vec2 flakes(vec2 m){return m*vec2(21.,15.)+(vec2(vn(m*5.),vn(m*5.+9.))-.5)*1.5;}float flaky(vec2 m){vec3 c=cells(flakes(m));return .003*min(1.,(c.y-c.x)*3.)+.008*c.z*min(1.,(c.y-c.x)*4.)+.03*vn(m*2.2)+.008*vn(m*13.);}float gMoss;`,
  pixels: `{float up=inverseTransformDirection(normalize(vNormal),viewMatrix).y;float ragged=vn(vM*vec2(2.1,1.3))*.55+vn(vM*6.7)*.3+vn(vM*23.)*.15;
    gMoss=vCoat.x<.01?0.:smoothstep(.43,.57,vCoat.x*1.1+up*.2+(ragged-.5)*.95);vec3 bark=diffuseColor.rgb;float f=fine(20.);
    if(vCoat.y<.5){float r=vn(vec2(vM.x*11.+vn(vM*2.3)*2.,vM.y*1.7));bark*=mix(.9,.45+.95*r,f)*(.8+.4*vn(vM*.7));}
    else if(vCoat.y<1.5){vec3 c=cells(flakes(vM));float edge=smoothstep(.0,.3,c.y-c.x);bark*=mix(.97,(.7+.34*edge)*(.62+.72*c.z)*(.8+.38*vn(vM*41.)),fine(44.))*(.66+.66*vn(vM*vec2(1.9,.35)));bark=mix(bark,vec3(.16,.17,.13),smoothstep(.62,.82,vn(vM*vec2(1.6,.9)+30.)*.7+vn(vM*9.)*.3)*.6);bark=mix(bark,bark*vec3(.86,1.05,.9),vn(vM*1.1+5.)*.6);}
    else if(vCoat.y<2.5)bark*=mix(.94,.66+.58*vn(vec2(vM.x*34.,vM.y*2.2)),f)*(.75+.5*vn(vM*2.3));
    else if(vCoat.y<3.5)bark*=.94+.12*vn(vM*31.);
    else bark*=(.3+.5*vn(vec2(vM.y*46.,2.))+.25*vn(vM*vec2(3.,9.)));
    diffuseColor.rgb=mix(bark,mossy(vM,fine(50.)),gMoss);}`,
  rough: 'roughnessFactor=mix(vCoat.y>2.5?.9:.84,1.,gMoss);',
  bump: 'float s=vCoat.y<.5?.03*vn(vec2(m.x*11.+vn(m*2.3)*2.,m.y*1.7)):vCoat.y<1.5?flaky(m):vCoat.y<2.5?.012*vn(vec2(m.x*34.,m.y*2.2)):.001*vn(m*40.);return mix(s,.05*vn(m*6.)+.024*vn(m*17.+3.)+.012*vn(m*53.)+.005*vn(m*121.),gMoss);',
  // light caught in the nap, all round the edge
  last: '{float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2);outgoingLight*=1.+.75*rim*gMoss;}',
})

/** Ferns, leaves and hanging moss, cut from one sheet. They move a little, and glow where the sun stands behind them. */
const leaves = (given: Given) => drawn('leaves of the wood', given, { map: leafSheet(), alphaTest: 0.4, alphaToCoverage: true, roughness: 0.62, side: DoubleSide, envMapIntensity: 0.35 }, {
  attributes: 'attribute float sway;', varyings: '',
  bend: '{vec3 at=position;\n#ifdef USE_INSTANCING\nat=(instanceMatrix*vec4(at,1.)).xyz;\n#endif\ntransformed+=vec3(sin(uTime*.8+at.x*.7+at.z*.3),.25*sin(uTime*1.7+at.z),cos(uTime*.63+at.z*.6))*sway;}',
  pixels: '{vec2 dots=vMapUv*vec2(1024.,512.);float lod=max(0.,log2(max(length(dFdx(dots)),length(dFdy(dots)))));diffuseColor.rgb*=1.75;diffuseColor.a=min(1.,diffuseColor.a*(1.+lod*.17));}',
  sunny: 'return mix(fleck(vW,s)*.62,.7,smoothstep(7.,24.,vW.y))*(1.-.5*aloft());', lights: THROUGH, flat: true,
})
/** The floor: needles and rotten wood, moss, a carpet of sorrel, and where `coat` says so the gravel of the path, or wet earth. */
const floor = (given: Given) => drawn('floor', given, { roughness: 0.95 }, {
  extra: `${CELLS}float fine(float often){return clamp(1.6-length(fwidth(vW.xz))*often,0.,1.);}${MOSSY}float gPath;
    vec3 sheafAt(vec2 p){vec2 i=floor(p),f=fract(p);vec3 top=vec3(1.,0.,0.);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=i+g;float n=h21(c),a=n*6.283;
      vec2 d=g+vec2(h21(c+3.7),h21(c+9.1))-f;d=vec2(d.x*cos(a)+d.y*sin(a),d.y*cos(a)-d.x*sin(a))/vec2(.8,.56);float far=length(d),up=h21(c+17.3);if(far<1.&&up>top.z)top=vec3(far,n,up);}return top;}`,
  pixels: `{vec2 q=vW.xz;float f=fine(22.);float wide=vn(q*.21)*.6+vn(q*.83+4.)*.4;
    vec3 duff=mix(vec3(.034,.022,.012),vec3(.105,.062,.03),vn(q*3.1)*.5+mix(.25,vn(q*29.)*.5,f));vec3 moss=mossy(q,f);vec3 ground=mix(duff,moss,smoothstep(.34,.52,wide+(vn(q*5.3)-.5)*.3));
    vec3 l=sheafAt(q*15.);float leafy=l.z>0.?(.42+.8*l.z)*(1.1-.35*l.x):.2;float much=smoothstep(.5,.62,vn(q*.35+20.)*.65+vn(q*1.7)*.35);ground=mix(ground,${glsl(SORREL)}*mix(.72,leafy,f),much*.85);
    float edge=vCoat.x+(vn(q*2.3)-.5)*.5+(vn(q*9.)-.5)*.22;gPath=smoothstep(.42,.6,edge);
    vec3 c=cells(q*34.+vn(q*9.));vec3 grit=${glsl(GRAVEL)}*mix(.66,(.45+.45*c.z)*(.72+.28*smoothstep(.0,.25,c.y-c.x)),fine(34.))*(.62+.5*vn(q*1.3));grit=mix(grit,vec3(.11,.06,.028),smoothstep(.6,.78,vn(q*3.7+40.)*.6+vn(q*21.)*.4)*.7);
    ground=mix(ground,grit,gPath);ground=mix(ground,vec3(.03,.026,.016)*(.7+.6*vn(q*6.)),clamp(vCoat.y,0.,1.)*(1.-gPath));diffuseColor.rgb*=ground;
    if(vCoat.y>1.5){if(aloft()<.05+.95*h21(gl_FragCoord.xy*.37))discard;diffuseColor.rgb=vColor.rgb*vec3(.04,.062,.022)*(.45+vn(q*.9)*.7+vn(q*3.1)*.5);}}`,
  rough: 'roughnessFactor=vCoat.y>1.5?1.:mix(.95,.6+.3*vn(vW.xz*1.3),max(gPath,vCoat.y));',
  bump: 'return mix(.05*vn(m*5.3)+.02*vn(m*17.)+.012*vn(m*31.),.006*vn(m*23.)+.006*vn(m*41.),clamp(vCoat.x*1.5,0.,1.));',
})

/** The spring: clear to its pebbles, with long green weed that the water combs, and small dark fish. `metres` runs along it and across. */
const creek = (given: Given) => drawn('lagoon of the spring', given, { roughness: 0.08, envMapIntensity: 0.15 }, {
  extra: CELLS,
  pixels: `{vec2 w=vM+(vec2(vn(vM*3.+uTime*.5),vn(vM*3.7-uTime*.45))-.5)*.1;float side=abs(vM.y)/2.;vec3 c=cells(w*9.);vec3 bed=mix(vec3(.05,.045,.026),vec3(.17,.15,.1),c.z*c.z)*(.72+.34*smoothstep(0.,.3,c.y-c.x));
    float weed=smoothstep(.5,.64,vn(vec2(w.x*.42,w.y*1.7)+7.));float strand=vn(vec2(w.x*1.3-uTime*.16,w.y*26.+sin(w.x*1.9-uTime*.9)*2.2));bed=mix(bed,mix(vec3(.022,.04,.01),vec3(.12,.17,.035),strand),weed*.9);
    vec2 s=vec2(vM.x*.9+uTime*.05,vM.y*2.1),i=floor(s),p=fract(s)-.5;float fish=step(.8,h21(i+3.))*smoothstep(1.,.5,length((p+vec2(.08*sin(uTime*.7+h21(i)*9.),h21(i+8.)*.5-.25))/vec2(.085,.045)));bed=mix(bed,vec3(.012,.014,.01),fish*(1.-weed));
    diffuseColor.rgb=bed*mix(1.,.35,smoothstep(.55,1.,side))*vec3(.8,1.,.82);}`,
  sunny: 'return fleck(vW,s)*.3;',
  last: `{vec3 v=normalize(cameraPosition*10.-vW);vec2 m=vW.xz;vec2 slope=vec2(vn(m*2.1+uTime*.6)-.5,vn(m.yx*2.3-uTime*.5)-.5)*.12+vec2(vn(m*7.-uTime)-.5,vn(m.yx*7.+uTime)-.5)*.05;vec3 n=normalize(vec3(slope.x,1.,slope.y));vec3 r=reflect(-v,n);
    float gap=.6*smoothstep(.4,1.,vn(r.xz/max(r.y,.12)*1.3+2.)*.55+vn(r.xz/max(r.y,.12)*4.)*.45)*smoothstep(.1,.5,r.y);float low=1.-smoothstep(.1,.34,r.y);float stems=smoothstep(.42,.6,vn(vec2(atan(r.z,r.x)*17.,r.y*2.)));vec3 seen=mix(vec3(.035,.05,.018),mist(r)*.8,max(gap,low*(.12+.5*stems)));outgoingLight=mix(outgoingLight,seen,.07+.8*pow(1.-max(dot(n,v),0.),3.));}`,
})

/** What closes the picture between the trunks: more trunks, one row behind another in the mist, and the green over and under them. */
const wall = ({ uTime, uSky }: Given) => new ShaderMaterial({
  uniforms: { uTime, uSky }, side: DoubleSide, transparent: true,
  vertexShader: 'attribute vec2 metres;varying vec2 vM;varying vec3 vW;void main(){vM=metres;vW=(modelMatrix*vec4(position,1.)).xyz*10.;gl_Position=cameraPosition.y>5.||length(cameraPosition.xz)*10.>length(position.xz)-2.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW/10.,1.);}',
  fragmentShader: `varying vec2 vM;${AIR}
    void main(){vec3 way=vW-cameraPosition*10.;float far=length(way);way/=far;vec3 back=mist(way);float over=vn(vM*vec2(.11,.16))*.5+vn(vM*vec2(.45,.6))*.32+vn(vM*vec2(1.7,2.1))*.18;
    vec3 c=mix(vec3(.05,.07,.02),back,.9);
    for(int k=3;k>0;k--){float n=float(k),gap=3.1+n*.9;float x=vM.x/gap+n*7.3;vec2 id=vec2(floor(x),n);float off=(fract(x)-.5+(h21(id)-.5)*.6)*gap+(vM.y*.012)*(h21(id+4.)-.5);float half_=(.34+.5*h21(id+9.))*(1.-vM.y*.008);
      float dim=misty(far+n*16.-8.);float on=1.-smoothstep(half_-.06,half_+.06,abs(off));vec3 bark=mix(vec3(.05,.045,.034),vec3(.04,.055,.02),vn(vec2(vM.x*3.,vM.y*.6)+n));c=mix(c,mix(bark,back,dim),on*step(.25,h21(id+2.)));
      float green=smoothstep(.4,.7,vn(vM*vec2(.22,.3)+n*19.)*.45+vn(vM*vec2(1.1,1.5)+n*5.)*.3+vn(vM*vec2(4.3,5.1)+n*3.)*.25+smoothstep(9.,24.,vM.y)*.3+smoothstep(4.5,1.,vM.y)*.34-.06);c=mix(c,mix(vec3(.05,.085,.018)*(.6+.9*vn(vM*3.)),back,dim),green);}
    // over their heads only mist, which hides the side of the valley and thins out into the sky
    c=mix(c,back,smoothstep(-5.,9.,vM.y-18.-over*34.));gl_FragColor=vec4(c,1.-smoothstep(.5,.72,way.y));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})

/** The sun in the mist, where the crowns let it through: each a strip along its way that turns to the lens. `across` is its edge, its height and its width. */
const shaft = ({ uTime, uSky }: Given) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, uniforms: { uTime, uSky },
  vertexShader: `attribute vec3 across;varying vec3 vQ;varying vec3 vW;void main(){vQ=across;vec3 w=(modelMatrix*vec4(position,1.)).xyz;vec3 s=normalize(vec3(${TO_SUN.join(',')}));w+=normalize(cross(s,w-cameraPosition))*across.x*across.z*.1;vW=w*10.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader: `varying vec3 vQ;${AIR}void main(){vec3 v=vW-cameraPosition*10.;float d=length(v);float a=exp(-vQ.x*vQ.x*4.5)-.011;a*=smoothstep(0.,.25,vQ.y)*smoothstep(1.,.55,vQ.y)*smoothstep(2.,9.,d)*(1.-aloft());
    a*=.55+.45*vn(vec2(vQ.x*2.+vQ.z*9.,vQ.y*3.+uTime*.06));gl_FragColor=vec4(vec3(1.,.96,.62)*dot(uSky,vec3(.33))*max(a,0.)*(.07+.2*pow(max(dot(v/d,toSun),0.),2.)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})

/** Drops that fall from the moss after rain, and turn to the lens. */
const drops = ({ uTime, uSky }: Given) => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime, uSky },
  vertexShader: 'attribute vec3 across;varying vec2 vQ;uniform float uTime;void main(){vQ=across.xy;float t=mod(uTime*.9+across.z*37.,5.+across.z*6.);vec3 w=(modelMatrix*vec4(position,1.)).xyz;w.y-=min(.49*t*t,position.y*.1);vec3 v=normalize(w-cameraPosition);w+=normalize(cross(v,vec3(0.,1.,0.)))*across.x*.0011+vec3(0.,across.y*.0075,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: 'varying vec2 vQ;uniform vec3 uSky;void main(){float a=1.-smoothstep(.3,1.,length(vQ));gl_FragColor=vec4(uSky*.9,a*.5);\n#include <colorspace_fragment>\n}',
})

export const finishes: NonNullable<Shown['finishes']> = { wood, floor: (given) => under(floor(given)), foliage: (given) => loose(leaves(given)), carpet: (given) => loose(floor(given)), creek: (given) => loose(creek(given)), beyond: wall, shafts: shaft, drops }
