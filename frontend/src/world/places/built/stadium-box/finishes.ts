import { AdditiveBlending, DoubleSide, MeshStandardMaterial, ShaderMaterial } from 'three'
import { finish, NOISE } from '../../kit/finishes/patch'

// What only a stadium is made of. The floodlight itself is a wash, which falls on all of these.

type Uniform = { value: number }

/** Everything that shines by itself once the lamps are on, in the colours of its faces. */
export const lit = (uLit: Uniform) => finish('lit', new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), {
  uniforms: { uLit },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*max(uLit,.6);' },
})

/** The sheets on top of the roof. Nothing washes light over a finish whose name begins with water, and the floodlight must stay under these. */
export const sheets = () => finish('water runs off these', new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: { '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}`, '#include <color_fragment>': '#include <color_fragment>\n{vec2 q=vM/3.,a=fwidth(q);vec2 c=abs(fract(q)-.5);diffuseColor.rgb*=(.9+.12*h21(floor(q)))*(1.-.3*clamp((max(c.x,c.y)-.48)/max(a.x,a.y)+.5,0.,1.)*clamp(1.-max(a.x,a.y)*3.,0.,1.));}' },
})

/** The steel of the arch, lit from its feet: in the colours of its faces, which cool towards the top. */
export const arch = (uLit: Uniform) => finish('arch', new MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), {
  uniforms: { uLit },
  fragment: { '#include <common>': '#include <common>\nuniform float uLit;', '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*uLit*.42;' },
})

/** Clear glass that hides nothing behind it. */
export const clear = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.08, transparent: true, opacity: 0.13, side: DoubleSide, depthWrite: false })

/** The glass front of a great hall: panes between fins, a floor every five metres with its row of lamps, and moving stairs that climb across it. `metres` run along it and up. */
export const hall = (uLit: Uniform) => finish('hall', new MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.3, envMapIntensity: 1.3 }), {
  uniforms: { uLit },
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;vec3 gIn;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 p=vM,a=fwidth(vM)+.002;vec2 q=p/vec2(3.,5.),c=fract(q);float r=h21(floor(q));
      float bar=max(clamp(.5+(.1-min(c.x,1.-c.x)*3.)/a.x,0.,1.),clamp(.5+(.35-min(c.y,1.-c.y)*5.)/a.y,0.,1.));bar=mix(bar,.2,clamp(a.x-.4,0.,1.));
      float deep=smoothstep(.0,.85,c.y);vec3 room=mix(vec3(.22,.16,.1),vec3(.9,.72,.48),deep*deep)*(.35+.65*vn(vec2(p.x*.07,floor(q.y)*3.)))*(.8+.2*r);
      float stair=abs(fract((p.y+abs(mod(p.x,60.)-30.)*.58)/15.)-.5)*15.;room+=vec3(1.,.9,.72)*clamp(.5+(.45-stair)/max(a.y,a.x),0.,1.)*.9;
      gIn=room*vColor.rgb*(1.-bar);diffuseColor.rgb=mix(vColor.rgb*vec3(.11,.145,.17)*(.8+.4*r),vec3(.5,.51,.52),bar*.8);}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gIn*uLit*.5;',
  },
})

/** A net of white cord, in squares; `metres` run over it. Far off it is a faint veil. */
export const netting = () => finish('netting', new MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: DoubleSide, transparent: true, depthWrite: false }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: { '#include <common>': '#include <common>\nvarying vec2 vM;', '#include <color_fragment>': '#include <color_fragment>\n{vec2 q=vM/.12,a=fwidth(q)+.001;vec2 d=abs(fract(q)-.5);vec2 l=clamp((d-.5+.09)/a+.5,0.,1.);diffuseColor.a=mix(max(l.x,l.y)*.9,.3,clamp(max(a.x,a.y)*1.6-.4,0.,1.));}' },
})

/** What rises from something hot. Its `across` runs from -1 to 1 over it and from 0 to 1 up it. */
export const steam = (uTime: Uniform) => new ShaderMaterial({
  transparent: true, depthWrite: false, side: DoubleSide, uniforms: { uTime },
  vertexShader: 'attribute vec2 across;varying vec2 vQ;varying float vN;void main(){vQ=across;vN=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 vQ;varying float vN;uniform float uTime;${NOISE}void main(){float n=vn(vec2(vQ.x*1.6+vN*7.,vQ.y*3.-uTime*.9));float a=smoothstep(.3,.8,n)*(1.-vQ.x*vQ.x)*smoothstep(0.,.15,vQ.y)*(1.-vQ.y);gl_FragColor=vec4(1.,.95,.86,a*.5);}`,
})

/** The soft cold halo of a cluster of floodlights. Its `across` runs from -1 to 1 either way. */
export const glare = (uLit: Uniform) => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uLit },
  vertexShader: 'varying vec2 vQ;void main(){vQ=position.xy;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(modelViewMatrix[0].xyz);p.xy+=position.xy*s*length(instanceMatrix[0].xyz);p.z+=s*1.5;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec2 vQ;uniform float uLit;void main(){float d=length(vQ);float a=(pow(max(0.,1.-d),4.)*.5+.5*exp(-d*d*60.))*uLit;gl_FragColor=vec4(vec3(.86,.92,1.)*a,a);}',
})

/** The faint shade a player throws under each of the four sides of lights. */
export const shade = () => new ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: 'varying vec2 vQ;void main(){vQ=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec2 vQ;void main(){float a=smoothstep(.5,.12,abs(vQ.x-.5))*smoothstep(1.,.2,vQ.y)*smoothstep(0.,.06,vQ.y);gl_FragColor=vec4(.008,.03,.015,a*.25);}',
})

/** Mown turf with its lines, worked out dot by dot so that they stay sharp close by and even far off. `metres` are counted from the centre spot. */
export const pitch = () => finish('pitch', new MeshStandardMaterial({ roughness: 0.95 }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;${NOISE}
      float gLine(float d,float a){return clamp(.5+(.06-abs(d))/a,0.,1.)*min(1.,.12/a*1.5+.1);}
      float gBox(vec2 p,vec2 h,float a){vec2 d=abs(p)-h;return max(d.x,d.y);}`,
    '#include <color_fragment>': `{vec2 p=vM,q=abs(p);float a=max(length(fwidth(p))*.75,.004);bool inside=q.x<52.5&&q.y<34.;
      float s=(p.x+52.5)/5.8333;float w=fwidth(s);float band=smoothstep(-w,w,abs(fract(s*.5)*2.-1.)-.5);
      vec3 c=mix(vec3(.04,.142,.026),vec3(.076,.222,.042),q.x<57.5?band:.35);
      float blades=clamp(1.-a*7.,0.,1.);c*=.88+.16*vn(p*.22)+.12*vn(p*1.3)+blades*.35*(vn(p*vec2(31.,13.))-.5);
      float worn=smoothstep(.5,.85,vn(p*1.7))*(exp(-dot(p-vec2(50.*sign(p.x),0.),p-vec2(50.*sign(p.x),0.))*.06)+.5*exp(-dot(p,p)*.12));c=mix(c,vec3(.16,.19,.06),worn*.4);
      float l=max(gLine(gBox(p,vec2(52.5,34.),a),a),q.y<34.?gLine(p.x,a):0.);l=max(l,gLine(length(p)-9.15,a));l=max(l,clamp((.22-length(p))/a+.5,0.,1.));
      vec2 g=vec2(52.5-q.x,q.y);if(inside){l=max(l,g.x<16.56&&g.y<20.22?gLine(gBox(g,vec2(16.5,20.16),a),a):0.);l=max(l,g.x<5.56&&g.y<9.22?gLine(gBox(g,vec2(5.5,9.16),a),a):0.);
      l=max(l,clamp((.22-length(g-vec2(11.,0.)))/a+.5,0.,1.));l=max(l,g.x>16.5?gLine(length(g-vec2(11.,0.))-9.15,a):0.);l=max(l,gLine(length(vec2(g.x,34.-q.y))-1.,a));}
      diffuseColor.rgb=mix(c,vec3(.8,.82,.78),l*.92);}`,
  },
})

/**
 * Tip-up seats and whoever sits in them, drawn on thin upright sheets: one along each row, and others across the rows, so that there is somebody to
 * be seen from every side. `seat` counts seats along the row and rows up the tier, with the height over the step, and which sort of sheet it is;
 * `tone` is how light it is there, the share of cream among the scarves, how full it is, and how high a step is.
 */
export const crowd = (uTime: Uniform, uLit: Uniform) => finish('crowd', new MeshStandardMaterial({ roughness: 0.9, side: DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), {
  uniforms: { uTime, uLit },
  vertex: { '#include <common>': '#include <common>\nattribute vec4 seat,tone;varying vec4 vSeat,vTone;', '#include <begin_vertex>': '#include <begin_vertex>\nvSeat=seat;vTone=tone;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec4 vSeat,vTone;uniform float uLit;uniform float uTime;float gTel;
      float who(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.2*(1.-uLit)+vec3(1.5,1.7,2.)*gTel;',
    '#include <normal_fragment_begin>': '#include <normal_fragment_begin>\nif(!gl_FrontFacing)normal=-normal;',
    '#include <color_fragment>': `{bool side=vSeat.w>.5;vec2 id=floor(vSeat.xy);float across=side?vSeat.y:vSeat.x;float f=fract(across);float x=(f-.5)*(side?.8:.5);float h=vSeat.z+(side?f*vTone.w:0.);
      float a=max(fwidth(across)*(side?.8:.5),fwidth(vSeat.z))*.8+.004;float far=smoothstep(.16,.4,a);
      float r=who(id+3.7),r2=who(id*1.7+9.1),r3=who(id.yx*2.3+1.9),r4=who(id*.77+31.);bool back=!side&&!gl_FrontFacing;
      bool here=r<vTone.z,ends=vTone.y>.9||vTone.y<.1;float up=r2<.3?.4:0.;up+=(r2<.3?.05:.012)*sin(uTime*(2.+r3*2.)+r*40.);
      float lean=(r3-.5)*.08;vec2 p=vec2(x-lean*(side?0.:1.),h-up);
      float head=length((p-vec2(side?-.02:0.,1.2))*vec2(1.,.82))-.105;float neck=max(abs(p.x)-.05,abs(p.y-1.06)-.06);
      float half_=(side?.13:.215)*sqrt(clamp((1.07-p.y)/.13,0.,1.));float body=max(abs(p.x)-half_,max(p.y-1.07,.1-h));
      if(side)body=min(body,max(abs(x+.16)-.2,abs(h-(up>.2?.3:.5))-.1));
      float arm=r4<.16?max(abs(abs(p.x)-.19-.12*(p.y-1.))-.045,abs(p.y-1.22)-.26):1.;float man=here?min(min(head,neck),min(body,arm)):1.;
      float held=ends&&here&&who(id*1.3+71.)<.3?max(abs(p.x)-.25,abs(p.y-1.56-.03*sin(p.x*9.+r*20.+uTime*(1.+r)))-.06):1.;man=min(man,held);
      float chair=side?max(abs(x-.19+.1*(h-.6))-.035,abs(h-.62)-.24):max(abs(x)-.225,abs(h-.62)-.235);
      float shape=clamp(.5-min(man,chair)/a,0.,1.);
      bool inFront=!side&&(back||!here);bool isChair=inFront?chair<a*.5:man>a*.5;
      vec3 red=vec3(.42,.012,.016);vec3 seat_=red*(back?.75:1.)*(side||back?1.:.62+.38*smoothstep(.0,.03,max(abs(x)-.17,abs(h-.58)-.15)));
      vec3 team=r3<vTone.y?vec3(.5,.43,.31):vec3(.06,.022,.085);float pick=who(id*3.1+5.);if(ends)pick*=.55;
      vec3 coat=pick<.24?team:pick<.5?vec3(.018,.023,.04):pick<.7?vec3(.014):pick<.8?vec3(.11,.115,.13):pick<.86?vec3(.22,.02,.02):pick<.93?vec3(.05,.08,.14):vec3(.28,.26,.23);
      vec3 skin=mix(vec3(.56,.3,.2),vec3(.16,.075,.04),r4*r4);vec3 hair=mix(vec3(.02,.014,.01),vec3(.2,.13,.07),who(id+77.)*.8);if(who(id+55.)<.14)hair=vec3(.4);
      bool scarf=pick>.24&&r4>.55&&abs(p.y-1.05)<.045&&abs(p.x)<.1;
      vec3 man_=head<a*.3?(back||p.y>1.262-4.*p.x*p.x||(side&&p.x>.02)?hair:skin):p.y>1.05&&abs(p.x)<.055&&!scarf?(back?hair:skin):arm<.01&&p.y>1.38?skin:scarf?team*1.1:side&&h<.45?vec3(.02,.022,.035):coat*(1.-.25*smoothstep(.1,.2,abs(p.x)));
      if(held<a*.5)man_=mix(vec3(.5,.43,.31),vec3(.09,.03,.13),step(.5,fract(p.x*9.+r)));
      vec3 c=(isChair?seat_:man_)*(back?.5:1.);gTel=here&&who(id*.91+13.)<.012&&!back?clamp(.5-(length(vec2(x-.16,h-up-1.02))-.05)/a,0.,1.)*(1.+far):0.;
      float full=vTone.z;vec3 mean=mix(red*.8,here?mix(coat,skin,.22):red*.8,.85);if(ends&&here)mean=mix(mean,team,.3);
      float top=here?1.2+up:.84;float cover=smoothstep(top+.1,top-.12,h)*(h>1.?.62:.9);
      c=mix(c,mean,far);shape=mix(shape,cover,far);if(shape<.02)discard;
      diffuseColor.rgb=c*vTone.x*mix(.42,1.,smoothstep(.15,1.05,h-(up>.2?.3:0.)));diffuseColor.a=shape;}`,
  },
})

/** A ring of rooms behind glass, each with its lamps, its pictures and somebody in it. `metres` run along the wall and up from the floor; the faces' colour is that of their light. */
export const lounge = (uLit: Uniform) => finish('lounge', new MeshStandardMaterial({ vertexColors: true, roughness: 0.3 }), {
  uniforms: { uLit },
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;uniform float uLit;vec3 gRoom;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{const float W=4.5;float n=floor(vM.x/W);vec2 p=vec2(fract(vM.x/W)*W,vM.y);float a=max(fwidth(vM.x),fwidth(vM.y))+.003;float r=h21(vec2(n,3.));
      vec3 room=mix(vec3(.5,.3,.13),vec3(.95,.66,.36),smoothstep(0.,3.,p.y))*(.45+.55*r);room*=.55+.5*exp(-3.*pow(abs(p.x-W*.5)/W*2.,2.));
      vec2 l=vec2(mod(p.x,1.5)-.75,p.y-2.65);room+=vec3(1.3,1.,.62)*exp(-dot(l,l)*26.);
      float art=max(abs(p.x-1.2-r*1.6)-.55,abs(p.y-1.7)-.36);room*=art<0.?vec3(.55,.42,.5):vec3(1.);
      for(int i=0;i<3;i++){float k=h21(vec2(n*3.+float(i),9.));vec2 q=p-vec2(.6+float(i)*1.3+k*.6,0.);float s=k<.72?min(length((q-vec2(0.,1.62))*vec2(1.,.85))-.12,max(abs(q.x)-.2*sqrt(clamp((1.5-q.y)/.14,0.,1.)),q.y-1.5)):1.;room*=1.-.86*clamp(.5-s/a,0.,1.);}
      float bar=max(clamp(.5+(.05-min(p.x,W-p.x))/a,0.,1.),clamp(.5+(.02-abs(abs(p.x-W*.5)-.75))/a,0.,1.)*.8);room*=1.-bar*.9;
      gRoom=room*vColor.rgb*clamp(vM.y*3.,0.,1.);diffuseColor.rgb=mix(vec3(.03,.032,.04),gRoom*.25,.6);}`,
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gRoom*max(uLit,.45)*.8;',
  },
})

/**
 * Cloth, skin, hair and leather of whoever sits near, by the kind that `spot` carries last: see KIND in clay.ts. The rest of it is where on the
 * thing one is. Weave and strands are worked out dot by dot and fade before they are finer than the picture; eyes and mouths stay sharp.
 */
export const cloth = (uLit: Uniform) => finish('cloth', new MeshStandardMaterial({ vertexColors: true, roughness: 0.94 }), {
  uniforms: { uLit },
  vertex: { '#include <common>': '#include <common>\nattribute vec4 spot;varying vec4 vS;', '#include <begin_vertex>': '#include <begin_vertex>\nvS=spot;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec4 vS;uniform float uLit;float gH;float gR;${NOISE}
      vec3 bumped(vec3 n,float h){vec3 p=-vViewPosition,a=dFdx(p),b=dFdy(p),r=cross(b,n),s=cross(n,a);float d=dot(a,r);return normalize(abs(d)*n-sign(d)*(dFdx(h)*r+dFdy(h)*s)*.1);}
      float ink(float d,float a){return clamp(.5-d/a,0.,1.);}`,
    '#include <color_fragment>': `#include <color_fragment>
      {vec3 p=vS.xyz;float k=vS.w,a=length(fwidth(p))+1e-5;gH=0.;gR=.95;float fine=clamp(1.4-a*260.,0.,1.);vec3 c=diffuseColor.rgb;
      if(k<.5){c*=.93+.1*vn(p.xy*70.+p.z*50.)+.12*fine*(vn(p.xy*900.+p.zx*700.)-.5);float back=step(p.z,-.06)*ink(abs(p.x)-.0012,a);c*=1.-.5*back;gH=-.001*back;if(k>.1){vec2 q=abs(fract(p.xy/.05)-.5);float on=clamp(1.5-a*60.,0.,1.);c*=1.-on*(.42*step(.3,q.x)+.42*step(.3,q.y));c=mix(c,vec3(.5,.42,.3),on*.5*step(max(.5-.035,0.),max(q.x,q.y)));}}
      else if(k<1.5){float th=atan(p.x,p.z);float rib=p.y<.065?cos(th*34.):cos(th*26.)*.55+.45*cos(th*13.)*sin(p.y*130.+cos(th*13.)*1.5);float on=clamp(1.5-a*90.,0.,1.);gH=rib*.0035*on;c*=1.+.17*rib*on;c*=.95+.1*fine*sin(p.y*900.+abs(fract(th*26.)-.5)*9.);}
      else if(k<2.5){gR=.6;c*=.96+.08*vn(p.xy*60.+p.z*40.);}
      else if(k<3.8){gR=.58;float s=abs(p.x);float f=step(.03,p.z);vec3 skin=c;
        c=mix(c,c*vec3(1.1,.78,.74),f*(.5*exp(-dot(vec2(s-.04,p.y+.024),vec2(s-.04,p.y+.024))*3200.)+.4*exp(-dot(vec2(s,p.y+.022),vec2(s,p.y+.022))*9000.)));
        vec2 e=vec2(s-.0305,p.y-.0075-.05*(s-.03));float lid=max(length(vec2(e.x,e.y+.0085))-.0152,length(vec2(e.x,e.y-.0095))-.0158);
        float near_=clamp(1.3-a*60.,0.,1.);c*=1.-.3*f*exp(-max(lid,0.)*260.);vec3 eye=vec3(.55,.52,.48);float w=p.x>0.?1.:-1.;
        float iris=length(vec2(p.x-w*.0305,p.y-.0078));eye=mix(eye,vec3(.11,.06,.035),ink(iris-.0062,a));eye=mix(eye,vec3(.008),ink(iris-.003,a));eye+=.6*ink(length(vec2(p.x-w*.0305+.002,p.y-.0102))-.0012,a);
        c=mix(c,eye,f*ink(lid,a));c=mix(c,skin*.16,f*ink(abs(lid)-.0009-.0011*step(0.,e.y),a)*.9);
        float brow=abs(p.y-.0265-.2*(.0305-s)*step(.0305,s)*-1.+18.*(s-.028)*(s-.028))-.0032*(1.-smoothstep(.02,.052,s));c=mix(c,skin*.13,f*ink(max(brow,max(.011-s,s-.05)),a)*(.75+.25*sin(p.x*2600.)*fine));
        float open=k>3.2?1.:0.;float mouth=p.y+.061+.12*s*s*30.*(open>.5?-1.:-1.5);float lip=max(abs(mouth)-(open>.5?.0115:.0062)*(1.-pow(s/.023,2.)),s-.023);
        c=mix(c,skin*vec3(.72,.34,.32)+vec3(.03,0.,0.),f*ink(lip,a)*.8);
        float gap=max(abs(mouth)-(open>.5?.0072:.0008)*(1.-pow(s/.021,2.)),s-.021);c=mix(c,open>.5&&mouth>.002?vec3(.55,.52,.47):vec3(.05,.012,.012),f*ink(gap,a));
        c*=1.-.35*f*ink(length(vec2(s-.0075,p.y+.032))-.003,a);}
      else if(k<4.5){gR=.5;float th=atan(p.x,-p.z);float s=vn(vec2(th*26.,p.y*9.))*.6+.4*vn(vec2(th*90.,p.y*14.));float on=clamp(1.5-a*130.,0.,1.);c*=mix(1.,.5+s,on*.95);gH=s*.003*on;c*=.85+.3*smoothstep(-.05,.1,p.y);}
      else if(k<5.5){gR=.5;float g=vn(p.xy*260.+p.z*170.)*.6+.4*vn(p.yz*520.);float e=clamp(1.4-a*200.,0.,1.);float pipe=exp(-p.x*p.x*9e4);float seam=exp(-pow((p.x-.03)/.0022,2.));float stitch=seam*step(.35,fract(p.y*90.));
        gH=g*.0007*fine+(pipe*.0035-seam*.0016)*e;c*=.9+.2*vn(p.xy*17.);c=mix(c,c*1.9+.012,smoothstep(.014,.0,p.x)*.55*vn(vec2(p.y*21.,3.)));c*=1.-.45*seam*e;c+=.1*stitch*e*clamp(1.6-a*330.,0.,1.);}
      else if(k<6.5){float n=fract(p.y/.16);float e=fwidth(p.y)/.16;float band=smoothstep(0.,e+.001,n)*(1.-smoothstep(.5,.5+e+.001,n));c=mix(vec3(.62,.52,.37),vec3(.085,.022,.14),band)*(c.r/.0685);float on=clamp(1.5-a*150.,0.,1.);float v=sin(p.x*900.)*sin(p.y*1100.);gH=(abs(fract(p.x*55.)-.5)*.0026+v*.0004)*on;c*=.95+.16*on*(abs(fract(p.x*55.)-.5)*2.-.5);}
      else if(k<7.5){float d=fine*(vn(vec2((p.x+p.z+p.y)*900.,(p.y-p.x)*300.))-.5);c*=.88+.3*vn(p.xy*22.+p.zx*12.)+.3*d;float s=abs(p.x);
        float seam=p.y>1.?1.:min(abs(p.y-.055),p.z<0.?min(abs(p.y-.4),p.y<.4?abs(s-.05-.12*p.y):1.):p.z>.07?min(abs(s-.012),abs(p.y-.36)):1.);
        c=mix(c,c*.55,ink(seam-.0016,a));c=mix(c,vec3(.34,.2,.07),.55*ink(abs(seam-.006)-.0011,a)*clamp(1.5-a*160.,0.,1.));}
      else if(k<8.5){float g=sin(p.x*2400.)*sin(p.z*2400.+p.y*2400.);c*=.97+.06*fine*g+.05*vn(p.xz*vec2(160.,11.));}
      else gR=.14;
      diffuseColor.rgb=c;}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=gR;',
    '#include <emissivemap_fragment>': '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.16*(1.-uLit);',
    '#include <normal_fragment_maps>': '#include <normal_fragment_maps>\nif(gH!=0.)normal=bumped(normal,gH);',
  },
})

/** Paving after rain: slabs, puddles that lie where chance has them, and in both the lamps of the walk, drawn out towards whoever looks. `metres` are counted from the foot of the steps. */
export const wet = (uLit: Uniform) => finish('wet', new MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), {
  uniforms: { uLit },
  vertex: { '#include <common>': '#include <common>\nattribute vec2 metres;varying vec2 vM;varying vec3 vTo;', '#include <begin_vertex>': '#include <begin_vertex>\nvM=metres;vTo=position-(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vM;varying vec3 vTo;uniform float uLit;float gWet;${NOISE}`,
    '#include <color_fragment>': `#include <color_fragment>\n{vec2 q=vM/vec2(1.2,.6);q.x+=.5*mod(floor(q.y),2.);vec2 a=fwidth(q),c=abs(fract(q)-.5);float fade=clamp(1.3-max(a.x,a.y)*2.5,0.,1.);
      diffuseColor.rgb*=(.86+.2*h21(floor(q))*fade)*(1.-.4*fade*clamp((max(c.x-.485,(c.y-.47)))/max(a.x,a.y)+.5,0.,1.));
      gWet=.35+.65*smoothstep(.42,.62,vn(vM*.16)*.6+vn(vM*.5)*.4);diffuseColor.rgb*=1.-.6*gWet;}`,
    '#include <roughnessmap_fragment>': '#include <roughnessmap_fragment>\nroughnessFactor=mix(.6,.16,gWet);',
    '#include <emissivemap_fragment>': `#include <emissivemap_fragment>\n{vec3 r=normalize(vTo);r.y=abs(r.y)+.004;float d=length(vTo);vec3 glow=vec3(0.);float drift=(vn(vM*vec2(3.,1.2))-.5)*2.;
      for(int i=0;i<4;i++){float x=i%2==0?-1.:1.;bool low=i>1;vec2 h=vM+r.xz/r.y*(low?2.4:11.9);h.x+=drift*(low?.4:1.);float z=mod(h.y+(low?31.-3.*x:9.5)+19.5,39.)-19.5;float w=1.+length(h-vM)*.025;
        glow+=smoothstep(12.,-6.,h.y)*smoothstep(-500.,-440.,h.y)*(low?vec3(.6,.32,.13):vec3(.72,.47,.24))*exp(-pow((h.x-x*(low?13.:15.4))/((low?1.1:1.6)*w),2.)-pow(z/((low?3.:9.)*w),2.));}
      if(r.z>0.){float s=(72.-vM.y)/r.z,y=s*r.y,x=vM.x+r.x*s+drift*3.;glow+=vec3(.06,.05,.04)*smoothstep(75.,25.,abs(x))*smoothstep(4.,9.,y)*smoothstep(48.,40.,y);}
      totalEmissiveRadiance+=glow*uLit*(.06+.5*gWet)*(.55+.45*clamp(40./d,0.,1.));}`,
  },
})

/** People on upright sheets that turn to whoever looks. `seat` is how far aside and up a corner is, a chance number, and whether they come or go. */
export const throng = () => finish('throng', new MeshStandardMaterial({ roughness: 0.95, alphaTest: 0.4, alphaToCoverage: true, side: DoubleSide }), {
  vertex: { '#include <common>': '#include <common>\nattribute vec4 seat;varying vec2 vP;flat varying vec2 vWho;', '#include <begin_vertex>': '#include <begin_vertex>\n{vec3 to=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz-position;vec2 w=normalize(to.xz);transformed+=vec3(w.y*seat.x,seat.y,-w.x*seat.x);vP=seat.xy;vWho=seat.zw;}' },
  fragment: {
    '#include <common>': `#include <common>\nvarying vec2 vP;flat varying vec2 vWho;${NOISE}`,
    '#include <normal_fragment_begin>': '#include <normal_fragment_begin>\nif(!gl_FrontFacing)normal=-normal;',
    '#include <color_fragment>': `{vec2 p=vP;float s=floor(vWho.x*900.)+.5,a=max(fwidth(p.x),fwidth(p.y))*.8+.002;float r=h21(vec2(s,1.)),r2=h21(vec2(s,2.)),r3=h21(vec2(s,3.)),r4=h21(vec2(s,4.));bool back=vWho.y<.5;
      float step_=(r-.5)*.34;float head=length((p-vec2((r2-.5)*.03,1.63))*vec2(1.,.8))-.092;float neck=max(abs(p.x)-.048,abs(p.y-1.5)-.06);
      float w=mix(.2,.235,r3)*sqrt(clamp((1.52-p.y)/.13,0.,1.))*(1.-.14*smoothstep(1.3,1.08,p.y)*smoothstep(.85,1.05,p.y));float low=r4<.3?.68:.86;float body=max(abs(p.x)-w,max(p.y-1.52,low-p.y));
      float arm=max(abs(abs(p.x)-.235-.03*(1.4-p.y))-.045,abs(p.y-1.12)-.27);if(r2<.1)arm=min(arm,max(abs(p.x-.26-.12*(p.y-1.4))-.04,abs(p.y-1.68)-.3));
      float t=clamp((.9-p.y)/.85,0.,1.);float legs=max(min(abs(p.x-.08-step_*t*.5)-.075+.03*t,abs(p.x+.08+step_*t*.5)-.075+.03*t),max(p.y-.92,.03-p.y+max(0.,abs(step_)*.25*sign(p.x*step_))));
      float d=min(min(head,neck),min(body,min(arm,legs)));float shape=clamp(.5-d/a,0.,1.);if(shape<.02)discard;
      vec3 coat=r<.2?vec3(.075,.025,.12):r<.3?vec3(.5,.43,.31):r<.5?vec3(.02,.026,.05):r<.66?vec3(.018):r<.76?vec3(.13,.13,.145):r<.84?vec3(.2,.03,.03):r<.92?vec3(.05,.08,.15):vec3(.1,.085,.05);
      vec3 skin=mix(vec3(.56,.3,.2),vec3(.16,.075,.04),r4*r4),hair=r2<.15?vec3(.34):mix(vec3(.02,.014,.01),vec3(.2,.12,.06),r3*r3);
      vec3 c=p.y<low+.02&&body>0.&&arm>0.?(r3<.5?vec3(.05,.07,.13):vec3(.025,.026,.032))*(p.y<.1?.4:1.):coat*(.8+.35*vn(p*vec2(16.,9.)+s));
      if(arm<0.&&(p.y<.9||p.y>1.9))c=skin;if(neck<0.||head<0.)c=head<0.&&(back||p.y>1.67-3.*p.x*p.x)?hair:skin;
      if(r4>.45){float b=max(abs(p.x)-.11,abs(p.y-1.5)-.045);if(r4>.7)b=min(b,max(abs(p.x-.07)-.06,abs(p.y-1.24)-.25));if(b<0.)c=mix(vec3(.5,.43,.31),vec3(.085,.03,.13),step(.5,fract(p.y*7.+p.x*4.+r)));}
      diffuseColor.rgb=c*mix(.55,1.1,smoothstep(0.,1.6,p.y))*(1.-.35*smoothstep(.09,.24,abs(p.x)));diffuseColor.a=shape;}`,
  },
})
