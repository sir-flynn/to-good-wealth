import { NOISE } from '../../kit/finishes/patch'
import { BOATS, MARK, off, RAD } from './measures'

// The sea that the south-wester raises on a summer afternoon: short, steep, about a metre from trough to crest, and running across the
// boats' bows. Everything that floats asks the same lines of shader how high the water stands.

/** Metres round the boats to which the sheet with the waves in it reaches. */
export const SHEET = 1400
/** Metres a second at which the water runs past them towards their sterns. */
const FLOW = 2.4
export const num = (value: number) => value.toFixed(4)

/** Length and height in metres, and degrees off the way the wind blows. */
const WAVES = [[17.5, 0.74, 0], [12.6, 0.42, 24], [9.1, 0.26, -31], [6.3, 0.15, 12]] as const
const [windU, windV] = off(45, 1)
/** The way the wind blows, in the place's own axes. */
export const WIND = `vec2(${num(windU)},${num(windV)})`
const wave = WAVES.map(([long, high, aside], i) => {
  const turn = Math.atan2(windV, windU) + aside * RAD
  const k = 2 * Math.PI / long
  return `{vec2 k=vec2(${num(Math.cos(turn) * k)},${num(Math.sin(turn) * k)});float a=dot(k,p)-t*${num(Math.sqrt(9.8 * k) * 0.8)}+${num(i * 1.9)};float e=exp(sin(a)-1.)*${num(high)};s+=vec3(e-${num(high * 0.45)},k*cos(a)*e);}`
}).join('\n  ')

/** What the boats do to it. Her water line is an oval 16.7 metres long, a little to leeward of her middle; at her speed the water heaps up at bow and stern and lies hollow between. */
const each = (line: (u: string, v: string) => string) => BOATS.map(({ at: [u, v] }) => line(num(u), num(v))).join('')

/** GLSL. `swell` is the height of the open water and its slopes; `surface` the same with the boats in it; `hullOff` how far from the nearest hull, and where along it. */
export const SWELL = `${NOISE}
vec2 flow(vec2 p,float t){return p+vec2(${num(FLOW)}*t,0.);}
vec3 swell(vec2 q,float t){vec2 p=flow(q,t);vec3 s=vec3(0.);
  ${wave}
  return s*(.55+.75*vn(p*.027))*(1.-smoothstep(180.,${SHEET - 500}.,length(q)));}
float girth(float x){float a=(x+1.)/8.35;return 1.76*pow(max(0.,1.-a*a),.66);}
vec2 hullOff(vec2 p){vec2 w=vec2(1e3,0.);${each((u, v) => `{vec2 q=p-vec2(${u},${v}-.27);float d=length(vec2(max(abs(q.x+1.)-8.35,0.),max(abs(q.y)-girth(q.x),0.)))-max(0.,min(girth(q.x)-abs(q.y),3.));if(d<w.x)w=vec2(d,q.x);}`)}return w;}
float heap(vec2 p){vec2 w=hullOff(p);if(w.x>9.)return 0.;float d=max(0.,w.x);return (.19*cos((w.y-6.4)*.462)*smoothstep(-15.,-8.,w.y)*smoothstep(10.5,7.6,w.y))*exp(-d*.42);}
float calm(vec2 p){return mix(.22,1.,smoothstep(.3,7.,hullOff(p).x));}
vec3 surface(vec2 p,float t){vec3 s=swell(p,t);if(length(p-vec2(0.,-7.))<36.){float c=calm(p),h=heap(p);vec2 e=vec2(.3,0.);
  s.yz=s.yz*c+vec2(heap(p+e)-h,heap(p+e.yx)-h)/.3;s.x=s.x*c+h;}return s;}`

export const [markU, markV] = MARK.map(num)
