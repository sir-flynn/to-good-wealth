// The swell of the open Atlantic, which the water, the whales and all that floats ride together. It comes from 280 degrees, a smaller one
// from 320 crosses it, and both are gone by the edge of the sheet that the ship lies in, where the flat sea begins.

/** Metres round the ship to which the sheet with the swell in it reaches. */
export const SHEET = 1500

/** GLSL: how high the water stands at a spot of the ship's axes, and with `z` its slopes. */
export const SWELL = `
vec3 swell(vec2 p,float t){float far=1.-smoothstep(150.,${SHEET - 560}.,length(p));vec3 s=vec3(0.);
  {vec2 k=vec2(.0777,.0449);float a=dot(k,p)-t*.94;s+=vec3(sin(a),k*cos(a))*.46;}
  {vec2 k=vec2(.0598,.1464);float a=dot(k,p)-t*1.25+1.;s+=vec3(sin(a),k*cos(a))*.13;}
  {vec2 k=vec2(.2700,.0420);float a=dot(k,p)-t*1.64+2.;s+=vec3(sin(a),k*cos(a))*.06;}
  return s*far;}`

/** A whale is too heavy to follow all of it: crests wash over her and troughs lay her bare. */
export const LAGS = 0.7

/** GLSL: the wind's waves, ten sizes of them from sixteen metres to less than one, each its own way. Gives their slopes, and what of them is too
 * fine to be seen one by one, which is left to the gloss. Under a metre they are ripples, which have no order. `f` is how p changes from dot to dot, `calm` the share of them that slick water takes. */
export const CHOP = `
vec3 chop(vec2 p,float t,vec4 f,float calm,float gust){vec2 s=vec2(0.);float k=.39,rest=0.;vec2 q=p;p+=vec2(vn(p*.13),vn(p*.13+7.))*3.+vec2(vn(p*.47+3.),vn(p*.47+9.))*.9;
  for(int i=0;i<10;i++){float n=float(i),a=.52+1.5*sin(n*2.3+.6);vec2 d=vec2(cos(a),sin(a));float x=dot(d,p)*k-t*sqrt(9.8*k)+n*4.1,w=exp(sin(x)-1.),g=w*cos(x);
    float wide=(abs(dot(d,f.xy))+abs(dot(d,f.zw)))*k,seen=exp(-wide*wide*.22),steep=.105*gust*(1.-calm*smoothstep(0.,4.,n))*(1.-.035*n);
    s+=d*g*steep*seen;rest+=steep*steep*.16*(1.-seen*seen);p-=d*g/k*.42;k*=1.41;}
  float seen=exp(-dot(f,f)*60.);rest+=.0011*gust*gust*(1.-seen);if(seen>.02){seen*=gust*(1.-calm*.6);for(int i=0;i<3;i++){float m=i==0?2.3:i==1?5.1:11.;vec2 o=q*m-vec2(1.1,.6)*t*(1.+float(i)*.6)+float(i)*13.;o=mat2(.8,.6,-.6,.8)*o;float h=vn(o);
    vec2 g=vec2(vn(o+vec2(.2,0.))-h,vn(o+vec2(0.,.2))-h)*5.;s+=vec2(g.x*.8+g.y*.6,g.y*.8-g.x*.6)*.055*seen;}}
  return vec3(s,rest);}`

/** The same for whatever is set down on it. Seconds as the finishes have them. */
const rides = (share: number) => ({ '#include <common>': `#include <common>\nuniform float uTime;varying vec3 vG;attribute vec2 metres;varying vec2 vM;varying float vDry;${SWELL}`,
  '#include <begin_vertex>': `#include <begin_vertex>\nvG=position;vM=metres;{float y=swell(position.xz,uTime).x;transformed.y+=y*${share.toFixed(2)};vDry=vG.y-y*${(1 - share).toFixed(2)};}` })
export const RIDES = rides(1)
/** For the whales; `vDry` is how many metres each spot stands over the water. */
export const LIES = rides(LAGS)
