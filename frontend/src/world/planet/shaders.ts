import { ShaderChunk } from 'three'
import { patchShader } from '../../scene/patchShader'
import { EARTH, ENAMEL } from '../globe/enamel'
import { READ_LAND } from '../maps/upload'
import { LIE } from '../maps/where'

const R = EARTH.toFixed(1)
/** three's own curves for light, as the board and a place use them, but with the exposure given at each call. */
const TONE = patchShader(ShaderChunk.tonemapping_pars_fragment, 'uniform float toneMappingExposure;', '').replaceAll('toneMappingExposure', '1.0')
const NOISE = 'float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*37.);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}'
/**
 * What the board's finishing passes do to a picture after its tone, so that the planet can lie over them unseen. It follows gradeShader.ts,
 * where the lowest level has no contrast added, and the finest has more and colours of its own.
 */
const FINISH = `
  uniform float uContrast,uCinema;
  vec3 finished(vec3 c){c=mix(c,c*c*(3.-2.*c),uContrast);if(uCinema<.5)return c;
    float light=dot(c,vec3(.25,.62,.13)),most=max(c.r,max(c.g,c.b)),dull=1.-(most-min(c.r,min(c.g,c.b)));c=mix(vec3(light),c,1.+.1*dull);
    c+=vec3(.001,-.006,.02)*(1.-smoothstep(.0,.38,light))*smoothstep(.0,.10,light);return c*mix(vec3(1.),vec3(1.02,1.,.985),smoothstep(.45,.95,light));}`

/** Where a point about the place lies on each of the maps, which may have been made about somewhere else: metres right and down of its middle. */
const ON_MAP = `uniform vec4 uStride0,uStride1,uStride2,uStride3,uAtX,uAtZ,uBends;uniform mat3 uBall0,uBall1,uBall2;${LIE}
  vec2 onMap(int i,vec2 about,vec3 up){
    if(i==0)return uBends.x>.5?onBall(up,uBall0):onFlat(about,vec2(uAtX.x,uAtZ.x),uStride0);if(i==1)return uBends.y>.5?onBall(up,uBall1):onFlat(about,vec2(uAtX.y,uAtZ.y),uStride1);
    if(i==2)return uBends.z>.5?onBall(up,uBall2):onFlat(about,vec2(uAtX.z,uAtZ.z),uStride2);return onFlat(about,vec2(uAtX.w,uAtZ.w),uStride3);}`

/**
 * The approved planet, and nothing in it is to be changed without looking at it beside the approved pictures. Everything is measured from the
 * place itself and drawn in units of the distance left to go, so that numbers stay small and nothing trembles.
 */
export const VERTEX = /* glsl */ `precision highp float;precision highp sampler2D;
  uniform float uScale,uRise,uDatum;uniform vec3 uAim;uniform vec4 uHalf,uShow;uniform float uWorld,uInner;uniform sampler2D uL0,uL1,uL2,uL3;uniform mat3 uBack;
  varying vec2 vG;varying vec3 vN,vP;varying float vH;${READ_LAND}${ON_MAP}
  float lay(sampler2D t,float half_,float show,vec2 m,float was){if(show<.001)return was;float e=max(abs(m.x),abs(m.y))/half_,w=show*(1.-smoothstep(.8,.97,e));if(w<=0.)return was;return mix(was,landAt(t,m/half_*.5+.5),w);}
  void main(){
    float r=position.z<uInner?0.:position.z,a=r/${R},s=sin(a),k=sin(a*.5);vec2 g=position.xy*r,q=vec2(g.x,-g.y);
    vec3 up=vec3(s*position.x,cos(a),-s*position.y);float h=0.;
    if(uWorld>.5){vec3 e=uBack*up;h=max(0.,landAt(uL0,vec2(atan(-e.z,e.x)/6.2831853+.5,.5-asin(clamp(e.y,-1.,1.))/3.14159265)));}else h=lay(uL0,uHalf.x,1.,onMap(0,q,up),0.);
    h=lay(uL1,uHalf.y,uShow.y,onMap(1,q,up),h);h=lay(uL2,uHalf.z,uShow.z,onMap(2,q,up),h);h=lay(uL3,uHalf.w,uShow.w,onMap(3,q,up),h);
    vec3 p=vec3(${R}*s*position.x,-2.*${R}*k*k,-${R}*s*position.y)+up*(h-uDatum)*uRise;
    vG=g;vN=up;vP=(p-uAim)*uScale;vH=h;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.);
  }`

export const FRAGMENT = /* glsl */ `precision highp float;precision highp sampler2D;
  uniform sampler2D uA0,uA1,uA2,uA3,uB0,uB1,uB2,uB3,uCloud;uniform vec4 uHalf,uShow,uSteep;uniform float uWorld,uScale;uniform mat3 uBack;
  uniform vec3 uEye,uSun,uSunCol,uSkyCol,uSoil,uKey,uFog,uAir;uniform float uReal,uSeaReal,uLandReal,uWire,uHome,uBump,uNight,uClouds,uExposure,uRim,uGrain,uViolet,uMade;uniform vec3 uFront;uniform vec2 uAcross;uniform vec3 uFogAt;
  varying vec2 vG;varying vec3 vN,vP;varying float vH;
  #include <common>
  ${TONE}${NOISE}${ENAMEL}${FINISH}${ON_MAP}
  // a web of streets: where two hills of noise are level with one another
  float web(vec2 p){float a=abs(n2(p*.9+vec2(13.,7.))-n2(p*.9+vec2(41.,3.))),b=abs(n2(p*1.7+5.)-n2(p*1.7+vec2(2.,29.)));return max(1.-smoothstep(.0,.085,a),.6*(1.-smoothstep(.0,.07,b)))*(.45+.75*n2(p*2.9));}
  // the building's own windows, along its front, seen from far above: never smaller than a dot of the screen, and growing all the way down
  vec3 home(float foot){float s=max(9.,foot*1.1),a=0.;for(int i=0;i<6;i++){float t=float(i)/5.*2.-1.;vec2 q=vec2(dot(vG,uAcross),dot(vG,vec2(-uAcross.y,uAcross.x)))-vec2(t*uFront.x,t*t*uFront.y-uFront.z);a+=exp(-dot(q,q)/(s*s));}float w=max(150.,foot*7.);return vec3(1.,.5,.17)*(min(a,1.6)*1.7+.20*exp(-dot(vG,vG)/(w*w)));}
  // colour and slopes of one level, over what is still uncovered. It comes into view as a circle round the place, wherever the middle of the map is
  vec2 onPlace(vec2 s,vec4 stride){return vec2(s.x*stride.x-s.y*stride.y,s.y*stride.w-s.x*stride.z);}
  // the pictures have north at the top, and so do their slopes
  vec2 onPicture(int i,vec3 up){vec2 m=onMap(i,vec2(vG.x,-vG.y),up);return vec2(m.x,-m.y);}
  vec4 sumA;vec3 sumG;float left,texel,town;
  void level(sampler2D A,sampler2D B,float half_,float show,float steep,vec2 m,vec4 stride,vec3 e1,vec3 e2){
    vec2 dx=dFdx(m),dy=dFdy(m);if(show<.001)return;float e=max(abs(m.x),abs(m.y))/half_,w=left*show*(1.-smoothstep(mix(.3,.84,show*show),.985,max(e,mix(length(vG)/half_,e,show*show))));if(w<.002)return;
    vec2 uv=m/half_*.5+.5,ux=dx/half_*.5,uy=dy/half_*.5;vec4 a=textureGrad(A,uv,ux,uy);vec2 s=textureGrad(B,uv,ux,uy).rg*2.-1.00392;s*=inversesqrt(max(.06,1.-dot(s,s)))/steep;
    if(uNight>.01){vec2 wide=vec2(7./2048.,0.);town+=max(0.,1.-2.*textureGrad(A,uv,max(abs(ux),abs(uy)).x>wide.x?ux:wide,max(abs(ux),abs(uy)).y>wide.x?uy:wide.yx).a)*w;}s=onPlace(s,stride);sumA+=a*w;sumG+=(e1*s.x+e2*s.y)*w;texel+=half_/1024.*w;left-=w;}
  vec3 srgbOf(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
  void main(){
    vec3 n=normalize(vN),V=normalize(uEye-vP);vec2 dx=dFdx(vG),dy=dFdy(vG);
    // which way east and north on the pictures run at this point of the ball
    float r=max(length(vG),1e-3),a=r/${R},ca=cos(a),stretch=a<1e-3?1.:a/max(.05,sin(a));vec2 t=vG/r;vec3 er=vec3(t.x*ca,-sin(a),-t.y*ca),et=vec3(t.y,0.,t.x)*stretch;
    vec3 e1=er*t.x+et*t.y,e2=er*t.y-et*t.x;
    sumA=vec4(0.);sumG=vec3(0.);left=1.;texel=0.;town=0.;
    level(uA3,uB3,uHalf.w,uShow.w,uSteep.w,onPicture(3,n),uStride3,e1,e2);level(uA2,uB2,uHalf.z,uShow.z,uSteep.z,onPicture(2,n),uStride2,e1,e2);level(uA1,uB1,uHalf.y,uShow.y,uSteep.y,onPicture(1,n),uStride1,e1,e2);
    vec2 m0=onPicture(0,n),mx=dFdx(m0)/uHalf.x*.5,my=dFdy(m0)/uHalf.x*.5;vec3 E=uBack*n;vec2 wuv=vec2(atan(-E.z,E.x)/6.2831853+.5,asin(clamp(E.y,-1.,1.))/3.14159265+.5),wx=dFdx(wuv),wy=dFdy(wuv);wx.x-=floor(wx.x+.5);wy.x-=floor(wy.x+.5);
    if(left>.002){if(uWorld>.5){vec4 c=textureGrad(uA0,wuv,wx,wy);vec2 s=textureGrad(uB0,wuv,wx,wy).rg*2.-1.00392;s*=inversesqrt(max(.06,1.-dot(s,s)))/uSteep.x;
        vec3 east=normalize(cross(vec3(0.,1.,0.),E)+vec3(1e-5,0.,0.)),north=cross(E,east);sumA+=c*left;sumG+=(east*uBack*s.x+north*uBack*s.y)*left;texel+=9800.*left;}
      else{float w=left;vec2 uv=m0/uHalf.x*.5+.5;vec4 c=textureGrad(uA0,uv,mx,my);vec2 s=textureGrad(uB0,uv,mx,my).rg*2.-1.00392;s*=inversesqrt(max(.06,1.-dot(s,s)))/uSteep.x;s=onPlace(s,uStride0);sumA+=c*w;sumG+=(e1*s.x+e2*s.y)*w;texel+=uHalf.x/1024.*w;}}
    vec3 alb=lin3(sumA.rgb);float mark=sumA.a,water=wetness(mark),lamp=max(0.,1.-2.*mark);town+=lamp*left;
    // where the picture is stretched, grain at its own scale keeps it crisp
    float foot=max(length(dx),length(dy)),big=clamp(texel/max(foot,1e-3)-.8,0.,2.5)*.4;vec2 q=vG/max(texel,1e-3);
    if(big>.01){float g=n2(q*1.7)*.4+n2(q*4.1+9.)*.35+n2(q*9.3+4.)*.25-.5;alb*=1.+g*big*uGrain*(1.-water*.75);sumG+=(e1*(n2(q*1.9+3.)-.5)+e2*(n2(q*1.9+17.)-.5))*big*.06*(1.-water)/max(1.,uBump);}
    // fields with their hedges, where the picture from space is too coarse to show them
    {float f=smoothstep(14.,40.,texel)*(1.-smoothstep(45.,120.,foot))*(1.-water)*(1.-smoothstep(.10,.28,length(sumG)))*(1.-uViolet*.5);if(f>.01){vec2 p=mat2(.93,-.36,.36,.93)*vG/vec2(430.,330.),ip=floor(p),fp=fract(p),id=vec2(0.);float d1=9.,d2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),q=o+.12+.76*vec2(h2(ip+o+3.),h2(ip+o+19.))-fp;q=abs(q);float e=max(q.x*.8+q.y*.35,q.y*.8+q.x*.35);if(e<d1){d2=d1;d1=e;id=ip+o;}else d2=min(d2,e);}float t=h2(id+.5);alb*=1.+f*((t-.5)*.5-.22*(1.-smoothstep(.02,.07,d2-d1)));alb=mix(alb,alb*mix(vec3(1.22,1.06,.74),vec3(.84,1.1,.84),h2(id+2.1)),f*.6);}}
    float steep=length(sumG)*uBump;vec3 N=normalize(n-sumG*uBump*mix(1.,mix(.42,.05,uSeaReal),water));
    vec3 colour=vec3(0.);
    if(uReal>.001){
      float e=dot(n,uSun),up=smoothstep(-.12,.10,e),d=max(0.,dot(N,uSun));vec3 warm=mix(vec3(1.,.42,.22),vec3(1.),smoothstep(-.02,.34,e));
      vec3 lightIn=uSunCol*warm*d*up+mix(uSoil,uSkyCol,.5+.5*dot(N,n)*1.)*mix(.32,1.,smoothstep(-.3,.15,e));
      vec3 A=alb*mix(vec3(1.),mix(vec3(.55),vec3(1.7,.42,.66),uViolet),water);A=mix(A,A*vec3(1.12,.92,1.10),uViolet);
      vec3 real=A*lightIn;
      vec3 H=normalize(uSun+V);float shine=pow(max(0.,dot(normalize(mix(N,n,.4)),H)),90.)*1.1+pow(max(0.,dot(n,H)),14.)*.10;real+=water*uSunCol*warm*up*shine*.32;
      float fres=pow(1.-max(0.,dot(n,V)),3.);real+=water*uSkyCol*(fres*.8+.42*uHome);
      if(lamp+town>.004){lamp=mix(lamp,town,.7);float z0=log2(max(foot,.5)*11.),z1=floor(z0),zf=z0-z1,street=mix(web(vG/exp2(z1)),web(vG/exp2(z1+1.)),zf);float night=min(1.,uNight*1.6);real*=mix(vec3(1.),vec3(.42,.36,.42),smoothstep(0.,.3,lamp)*night);real+=vec3(1.,.40,.10)*(lamp*.10+lamp*lamp*.42+(vec3(1.,1.15,1.3)*lamp*sqrt(lamp)*street*.95))*uNight;}
      if(uHome>.001)real+=home(foot)*uHome;
      if(uClouds>.004){
        vec3 at=normalize(n+V*.0022/max(.25,dot(n,V)));vec3 C=uBack*at;vec2 cv=vec2(atan(-C.z,C.x)/6.2831853+.5,asin(clamp(C.y,-1.,1.))/3.14159265+.5);
        float k=textureGrad(uCloud,cv,wx,wy).r,s=textureGrad(uCloud,cv+vec2(-.0035,.002),wx,wy).r;vec2 z=vG/52000.;float f=n2(z)*.5+n2(z*2.3+5.)*.3+n2(z*5.1+2.)*.2;
        float open=smoothstep(2.5e5,2.4e6,r);k=smoothstep(.16,1.1,k+(f-.5)*.8*step(.02,k))*open*uClouds;s=s*open*uClouds;
        real*=1.-.45*s*(1.-k);real=mix(real,(uSunCol*warm*up*(.35+.65*max(0.,e))*.62+uSkyCol*.75*mix(.25,1.,up))*(.8+.35*f),k*.8);}
      float rim=pow(1.-max(0.,dot(n,V)),2.6)*uRim;real=mix(real,uAir*(.25+.75*up)*1.2,clamp(rim,0.,.85));
      float far=clamp((-(viewMatrix*vec4(vP,1.)).z/uScale-uFogAt.x)/(uFogAt.y-uFogAt.x),0.,1.);real=mix(real,uFog,far*uFogAt.z);
      colour=ACESFilmicToneMapping(real*uExposure);}
    float kept=max(1.-mix(uLandReal,uSeaReal,water),uWire);
    if(kept>.001){
      float puff=0.;{vec4 cl=vec4(0.);float cA=textureGrad(uCloud,wuv,wx,wy).r,cB=textureGrad(uCloud,wuv+vec2(-.0035,.002),wx,wy).r;puff=smoothstep(.16,1.,cA)*(1.-uReal);alb*=1.-.25*smoothstep(.2,1.,cB)*(1.-uReal);}
      float metal,rough,wire=1.-smoothstep(.0,1.,abs(mark-.75)/max(.03,fwidth(mark)*1.6));wire*=step(.002,fwidth(mark));
      wire=max(wire,.6*lines(wuv,wx,wy));vec3 c=enamel(alb,water,steep*1.3,wire,metal,rough);c=mix(c,vec3(.62,.45,.6),puff*CLOUD*(1.-wire));metal*=1.-puff*CLOUD;float d=max(0.,dot(N,uKey));vec3 H=normalize(uKey+V);
      vec3 made=c*(vec3(.50,.40,.62)*(.62+.38*N.y)+vec3(1.,.74,.62)*d*1.25);made+=mix(vec3(.05),c,metal)*vec3(1.,.8,.66)*pow(max(0.,dot(N,H)),mix(120.,22.,rough))*(1.3+metal);
      made+=vec3(.42,.26,.46)*pow(1.-max(0.,dot(n,V)),3.)*.5;made+=vec3(1.,.56,.22)*lamp*lamp*1.5;
      vec3 g=AgXToneMapping(made*uMade);g=srgbOf(clamp(g,0.,1.));g=finished(g);colour=mix(g,srgbOf(clamp(colour,0.,1.)),min(mix(uLandReal,uSeaReal,water),1.-wire*uWire));}
    else colour=srgbOf(clamp(colour,0.,1.));
    colour+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.007;
    gl_FragColor=vec4(colour,1.);
  }`
