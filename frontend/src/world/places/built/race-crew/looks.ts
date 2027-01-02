import { DoubleSide, type IUniform, type Material, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'
import { num, SWELL } from './swell'
import { LONG } from './measures'

// What only this place is made of: varnish and teak, sailcloth, and whatever else rides on its sea. The sea itself is in sea.ts.

type Time = IUniform<number>
type Changes = Record<string, string>

/**
 * Something afloat. It goes up and down with the water under it, and its bow with the water there. The shadows were drawn before it moved,
 * so they are looked up where it was then.
 */
const riding = <T extends Material>(name: string, uTime: Time, material: T, { vertex = {}, fragment = {}, uniforms = {} }: { vertex?: Changes; fragment?: Changes; uniforms?: Record<string, IUniform> } = {}) => finish(name, material, {
  uniforms: { uTime, ...uniforms },
  vertex: {
    ...vertex,
    '#include <common>': `#include <common>\nattribute vec4 ride;attribute vec2 metres;uniform float uTime;varying vec2 vM;varying vec3 vG;${SWELL}
      vec3 ridden(vec3 p){float a=swell(ride.xy+vec2(6.,0.),uTime).x,b=swell(ride.xy-vec2(6.,0.),uTime).x;vec2 q=p.xz-ride.xy;float s=(a-b)/12.*ride.w,r=(.016*sin(uTime*.9+ride.y)+(a+b)*.012)*ride.w;
        return p+vec3(-p.y*s,(a+b)*.5*ride.z+q.x*s-q.y*r,p.y*r);}`,
    '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vG=position;',
    '#include <project_vertex>': 'vec3 still=transformed;transformed=ridden(transformed);\n#include <project_vertex>\ntransformed=still;',
  },
  fragment: { ...fragment, '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG;uniform float uTime;${SWELL}${fragment['#include <common>'] ?? ''}` },
})

/** Her sides. `metres` is how far along and how high: red under the water, a white line, then varnish over planks, or white paint, and teak at the top; wet low down from the waves that pass. */
export const hull = (uTime: Time) => riding('boat hull', uTime, new MeshStandardMaterial({ vertexColors: true, roughness: 0.2, envMapIntensity: 1.1 }), {
  fragment: {
    '#include <common>': 'float gUnder,gWet;',
    '#include <color_fragment>': `#include <color_fragment>\n{float x=vM.x,y=vM.y,w=fwidth(y)+.004;float varnish=step(vColor.b*2.,vColor.r);
      float top=1.12+.34*smoothstep(.35,1.,x/${num(LONG)})+.04*(1.-x/${num(LONG)});float q=(top-y)/.115;float near=clamp(1.25-fwidth(q)*2.2,0.,1.);
      float plank=floor(q),seam=smoothstep(.07,.0,abs(fract(q)-.5)-.43)*near;float grain=vn(vec2(x*1.1+plank*7.,y*46.))*.6+vn(vec2(x*5.+plank*3.,y*120.))*.4;
      vec3 wood=diffuseColor.rgb*(.72+.5*mix(.5,grain,near)+.16*(h21(vec2(plank,3.))-.5)*near);wood=mix(wood,wood*.36,seam*.8);
      float butt=step(.992,fract(x*.19+h21(vec2(plank,9.))))*near;wood*=1.-.28*butt;
      diffuseColor.rgb=mix(diffuseColor.rgb*(.96+.04*vn(vec2(x*.7,y*3.))),wood,varnish);
      vec3 red=vec3(.195,.042,.051)*(.8+.35*vn(vec2(x*.9,y*5.)));vec3 line=vec3(.84,.79,.71);
      diffuseColor.rgb=mix(line,diffuseColor.rgb,smoothstep(.2-w,.2+w,y));diffuseColor.rgb=mix(red,diffuseColor.rgb,smoothstep(.04-w,.04+w,y));
      float cove=smoothstep(.02+w,.02,abs(y-top+.2));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.4,.13),cove*.75);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.22,.105),smoothstep(top-.12-w,top-.12+w,y));gUnder=smoothstep(.06,.0,y);
      gWet=smoothstep(.75,.1,y+(vn(vec2(x*.8+uTime*.5,uTime*.3))-.5)*.7);float run=smoothstep(.55,.9,vn(vec2(x*3.+uTime*2.,y*9.+x*.6))*.6+vn(vec2(x*11.+uTime*3.,y*22.))*.4)*smoothstep(.5,-.1,y)*near;diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.22*gWet),vec3(.6,.6,.6),run*.16);}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.22,.13,gWet),.42,gUnder);',
    // no plank lies quite like the next
    '#include <normal_fragment_maps>': `#include <normal_fragment_maps>\n{float q=floor(vM.y/.115);vec2 m=vM*vec2(1.3,1.);normal=normalize(normal+(viewMatrix*vec4((vn(m+q*3.)-.5)*.05,(h21(vec2(q,4.))-.5)*.05+(vn(m.yx*vec2(9.,2.))-.5)*.06,(vn(m*2.3+q)-.5)*.05,0.)).xyz);}`,
    // light thrown up by the water wanders over her side
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{vec2 q=flow(vec2(vG.x,vG.y*2.3),uTime*.6);float a=abs(vn(q*1.5+uTime*.7)-.5),b=abs(vn(q.yx*2.1-uTime*.5)-.5);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.55)*pow(max(0.,1.-a*b*13.),3.)*.07*smoothstep(1.5,.2,vM.y);}`,
  },
})

/** Narrow planks of teak with dark seams between them, running fore and aft. */
export const teak = (uTime: Time) => riding('boat teak', uTime, new MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), {
  fragment: {
    '#include <color_fragment>': `#include <color_fragment>\n{float q=vM.y/.055;float near=clamp(1.3-fwidth(q)*1.6,0.,1.),n=floor(q);float line=smoothstep(.36,.47,abs(fract(q)-.5))*near;
      diffuseColor.rgb*=.86+.26*mix(.5,h21(vec2(n,floor(vM.x*.35+n*.37))),near)+.12*(vn(vec2(vM.x*2.,vM.y*30.))-.5)*near;diffuseColor.rgb*=1.-.72*line;diffuseColor.rgb*=.93+.14*vn(vM*vec2(.7,1.1));}`,
  },
})
export const wood = (uTime: Time) => riding('boat wood', uTime, new MeshStandardMaterial({ vertexColors: true, roughness: 0.38 }))
export const metal = (uTime: Time) => riding('boat metal', uTime, new MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.35, envMapIntensity: 1.2 }))
export const crew = (uTime: Time) => riding('boat crew', uTime, new MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), {
  fragment: { '#include <color_fragment>': '#include <color_fragment>\ndiffuseColor.rgb*=.9+.2*vn(vG.xy*23.+vG.zz*17.);' },
})
export const glow = (uTime: Time, uLit: Time) => riding('boat glow', uTime, new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), {
  uniforms: { uLit },
  fragment: { '#include <common>': 'uniform float uLit;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.78,.5)*(uLit*2.4+.05);' },
})

/**
 * Cream sailcloth. `metres` is how far from luff to leech, 2 more on the headsail, and how far from foot to head. What is not struck by the sun lets it through.
 * `pull` is how the cloth is drawn: folds that run out from the corners, and ripples along the luff. On it lie seams, three thin stripes by which its shape is
 * judged, battens in their pockets, and the class's own mark, a 12 over a bar, which reads the right way round from either side.
 */
export const sail = (uTime: Time) => riding('boat sail', uTime, new MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: DoubleSide, envMapIntensity: 0.9 }), {
  // cloth has no thickness to keep its own shade off it: the shade is looked up half a metre nearer to the sun
  vertex: { '#include <shadowmap_vertex>': '#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0\nworldPosition.xyz-=normalize(vec3(directionalShadowMatrix[0][0][2],directionalShadowMatrix[0][1][2],directionalShadowMatrix[0][2][2]))*.055;\n#endif\n#include <shadowmap_vertex>' },
  fragment: {
    '#include <common>': `float stroke(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
      float gCloth;
      float pull(vec2 m){float u=m.x>1.5?m.x-2.:m.x,v=m.y;vec2 c=vec2((1.-u)*8.,v*22.);float r=length(c),a=atan(c.y,c.x);float f=sin(a*23.)*.035*exp(-r*.35)*smoothstep(.1,.8,r);
        vec2 h=vec2(u*3.,(1.-v)*22.);f+=sin(atan(h.y,h.x+.4)*31.)*.03*exp(-length(h)*.3);f+=.014*(vn(vec2(u*9.,v*34.)+uTime*.25)-.5)+.02*sin(u*40.+v*9.)*smoothstep(.14,.0,u)*(.4+.6*vn(vec2(v*13.,2.)));return f;}`,
    '#include <color_fragment>': `#include <color_fragment>\n{float head=step(1.5,vM.x);float flag=step(5.,vM.x);float u=vM.x-2.*head,v=vM.y;gCloth=1.-flag;if(flag<.5){
      float tall=mix(22.2,17.8,head);float y=v*tall+u*mix(.35,1.3,head);float w=fwidth(y)+.003;
      float n=y/mix(1.92,2.15,head);float panel=floor(n);
      float edge=abs(fract(n+.5)-.5)*mix(1.92,2.15,head);float seam=(1.-smoothstep(.018,.03+w,edge))*clamp(.06/(.03+w),0.,1.);
      diffuseColor.rgb*=.965+.05*h21(vec2(panel,head+2.))+.03*(vn(vec2(u*5.,v*60.))-.5);
      diffuseColor.rgb*=1.-.3*seam;
      float leech=(1.-u)*mix(mix(7.4,.3,v),mix(10.,.1,v),head);diffuseColor.rgb*=1.-.16*smoothstep(.16+w,.12,leech)-.14*smoothstep(.02,.0,u);
      float s=1e3;for(int i=0;i<3;i++){float at=mix(.235,.27,head)+float(i)*mix(.225,.24,head);s=min(s,abs(v-at)*tall);}
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.09,.05),smoothstep(.055+w*.6,.055-w*.6,s)*.9);
      if(head<.5){
        float b=1e3;b=min(b,abs(v-.16));b=min(b,abs(v-.36));b=min(b,abs(v-.58));b=min(b,abs(v-.8));float pocket=smoothstep(.1+w,.08,b*tall)*smoothstep(.655,.665,u);diffuseColor.rgb*=1.-.06*pocket;
        float side=gl_FrontFacing?1.:-1.;vec2 q=vec2((side>0.?u-.3:.74-u)/.44*1.06,(v-.745)/.055*1.25);float k=.085;
        float m=stroke(q,vec2(.16,.3),vec2(.16,1.25));m=min(m,stroke(q,vec2(.02,1.08),vec2(.16,1.25)));
        m=min(m,stroke(q,vec2(.46,1.25),vec2(.96,1.25)));m=min(m,stroke(q,vec2(.96,1.25),vec2(.96,.84)));m=min(m,stroke(q,vec2(.96,.84),vec2(.46,.36)));m=min(m,stroke(q,vec2(.46,.3),vec2(1.,.3)));m=min(m,stroke(q,vec2(.0,-.02),vec2(1.06,-.02)));
        float e=fwidth(q.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.075,.045),smoothstep(k+e*.6,k-e*.6,m)*.93);}}}`,
    '#include <normal_fragment_maps>': `#include <normal_fragment_maps>\nif(gCloth>.5){float e=.004,o=pull(vM);vec2 g=vec2(pull(vM+vec2(e,0.))-o,pull(vM+vec2(0.,e))-o)/e*vec2(.13,.045)*clamp(1.2-fwidth(vM.y)*60.,0.,1.);
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec2 mx=dFdx(vM),my=dFdy(vM);float det=mx.x*my.y-mx.y*my.x;if(abs(det)>1e-12){vec3 T=normalize((dx*my.y-dy*mx.y)*sign(det)),B=normalize((dy*mx.x-dx*my.x)*sign(det));normal=normalize(normal-(T*g.x+B*g.y)*1.);}}`,
    '#include <lights_fragment_end>': `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
      {float through=max(0.,dot(-normal,directionalLights[0].direction));reflectedLight.directDiffuse+=through*directionalLights[0].color*diffuseColor.rgb*diffuseColor.rgb*RECIPROCAL_PI*vec3(.72,.6,.46);}
      #endif`,
  },
})

/** Water thrown up: drops and mist that fly and fall, each facing whoever looks. `puff` is which corner, how large, and a number of its own; `way` how fast it leaves, and how long it lasts. */
export const spray = (uTime: Time, uLit: Time) => new ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uTime, uLit },
  vertexShader: `attribute vec4 puff,way;uniform float uTime;varying vec2 vQ;varying vec3 vOwn;${SWELL}
    void main(){float age=fract(uTime/way.w+puff.w*7.31),t=age*way.w;float n=floor(uTime/way.w+puff.w*7.31);vec2 foot=vec2(position.x,position.z);
      float push=smoothstep(-.1,.45,swell(foot+vec2(2.,0.),uTime-t).x);vec3 p=position+way.xyz*t*(.45+.75*push);p.y-=4.9*t*t*.72;p.x-=2.2*t*t;p.y+=swell(foot,uTime).x*.3;
      vQ=puff.xy;vOwn=vec3(fract(puff.w*13.7+n*.37),age,(.35+.65*push)*smoothstep(0.,.12,age)*smoothstep(1.,.45,age)*smoothstep(-.5,.2,p.y+.6));
      vec4 c=modelViewMatrix*vec4(p,1.);float s=length(modelViewMatrix[0].xyz);float a=vOwn.x*6.28;vec2 k=mat2(cos(a),sin(a),-sin(a),cos(a))*puff.xy;c.xy+=k*puff.z*(.45+1.1*age)*s;gl_Position=projectionMatrix*c;}`,
  fragmentShader: `varying vec2 vQ;varying vec3 vOwn;uniform float uTime,uLit;${SWELL}
    void main(){float d=length(vQ);if(d>1.)discard;vec2 q=vQ*2.1+vOwn.x*57.;float n=vn(q)*.5+vn(q*2.9)*.3+vn(q*7.3)*.2;float mist=smoothstep(.95,.15,d+(n-.5)*1.5);
      vec2 g=vQ*(6.+vOwn.x*5.)+vOwn.x*31.;vec2 i=floor(g);vec2 c=fract(g)-.5-(vec2(h21(i),h21(i+5.))-.5)*.6;float drops=smoothstep(.2,.06,length(c))*step(.5,h21(i+9.))*smoothstep(1.,.5,d);
      float a=clamp(mist*mist*.95*n*1.5+drops*.9,0.,1.)*vOwn.z;vec3 light=mix(vec3(.9,.94,.97),vec3(1.,.8,.64),uLit*.9)*(.78+.34*n);gl_FragColor=vec4(light,a);}`,
})

/** The white water that leans on her bow and runs along her side: thick at its foot and torn at its edge. `metres` runs aft and outwards, 0 to 1. */
export const froth = (uTime: Time) => riding('spray froth', uTime, new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, transparent: true, depthWrite: false, side: DoubleSide }), {
  fragment: {
    '#include <color_fragment>': `#include <color_fragment>\n{float s=vM.x,t=vM.y;vec2 q=vec2(s*15.-uTime*2.6,t*3.);float n=vn(q)*.45+vn(q*2.3+4.)*.3+vn(q*5.7)*.25;
      diffuseColor.a=smoothstep(.0,.3,n-.28-(t-.25)*.62-s*.34+.2*smoothstep(.3,.0,s))*smoothstep(1.,.75,t)*smoothstep(0.,.04,s);diffuseColor.rgb*=.72+.5*n;}`,
  },
})

/** Land, port and ships far off. `metres` tells land (0, 99) and rough stone (0, 55) from the rest: all over the land lie roofs among trees. */
export const shore = () => finish('shore', new MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: DoubleSide, envMapIntensity: 0.7 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vG;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres.x==0.?metres:vec2(0.);vG=position;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vG;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\ndiffuseColor.rgb*=.86+.28*vn(vG.xz*.05+vG.y*.21);
      if(vM.y>50.&&vM.y<60.)diffuseColor.rgb*=.5+.95*vn(vec2(vG.x+vG.z,vG.x-vG.z)*.31+vG.y*.5);
      if(vM.y>90.&&vG.y>4.5){vec2 q=vG.xz/vec2(21.,17.);vec2 i=floor(q),c=abs(fract(q)-.5);float own=h21(i),park=smoothstep(.34,.5,vn(vG.xz*.0035+3.));float roof=step(c.x,.33)*step(c.y,.3)*step(own,.72*park+.05);
        float seen=clamp(1.5-max(fwidth(q.x),fwidth(q.y))*.8,0.,1.);vec3 green=mix(vec3(.05,.068,.036),vec3(.135,.14,.085),vn(vG.xz*.02));vec3 tile=own<.25?vec3(.42,.17,.09):own<.5?vec3(.62,.61,.57):vec3(.34,.35,.35);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(green,vec3(.24,.22,.17),.32*park),mix(green,tile,roof),seen),.85);}`,
  },
})

/** Lamps too far off to be more than a dot: each is at least a dot and a half across, whatever the distance. */
export const sparks = (uLit: Time) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: 2, uniforms: { uLit },
  vertexShader: `attribute vec4 puff;attribute vec3 color;varying vec2 vQ;varying vec3 vC;void main(){vQ=puff.xy;vC=color;vec4 c=modelViewMatrix*vec4(position,1.);float s=length(modelViewMatrix[0].xyz);
    c.xy+=puff.xy*max(puff.z*s,-c.z*.0042/projectionMatrix[1][1]*1.6);gl_Position=projectionMatrix*c;}`,
  fragmentShader: 'varying vec2 vQ;varying vec3 vC;uniform float uLit;void main(){float d=length(vQ);float a=(pow(max(0.,1.-d),2.5)*.8+smoothstep(.42,.2,d)*.9)*uLit;gl_FragColor=vec4(vC*a,a);}',
})
