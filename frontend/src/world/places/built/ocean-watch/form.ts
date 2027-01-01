import { smooth } from '../../kit/noise'
import { type Whale, WHALES } from './measures'

// A sperm whale's form, for a length of one: t runs from the root of her tail at nought to her blunt front at one. It is written down twice, for
// the worker, which builds the skin, and for the sea, which has to know where she breaks the surface and how she looks below it. Keep the two alike.

const RAD = Math.PI / 180
const bell = (t: number, at: number, wide: number) => Math.exp(-(((t - at) / wide) ** 2))

/** The huge blunt front, rounded at all its edges. */
const blunt = (t: number) => (t > 0.91 ? Math.max(0, 1 - ((t - 0.91) / 0.09) ** 2.9) ** 0.42 : 1)
/** How high her back is over the line through her middle: a low step behind the head, and the back rising again to the hump. */
const top = (t: number) => 0.02 + 0.06 * smooth(0, 0.5, t) + 0.013 * smooth(0.64, 0.77, t) - 0.011 * bell(t, 0.645, 0.04)
/** The thick low hump two thirds of the way back, gentle before and steep behind, and the knuckles from there to the tail. */
const ridge = (t: number) => 0.028 * (t > 0.345 ? 1 - smooth(0.345, 0.47, t) : smooth(0.275, 0.345, t))
  + [0.262, 0.222, 0.185, 0.151, 0.12].reduce((sum, at, i) => sum + (0.0115 - i * 0.0016) * bell(t, at, 0.0125), 0)
const keel = (t: number) => 0.024 + 0.072 * smooth(0, 0.5, t) - 0.022 * smooth(0.68, 0.8, t)
const wide = (t: number) => 0.012 + 0.066 * smooth(0.02, 0.5, t) - 0.003 * bell(t, 0.65, 0.05) - 0.006 * smooth(0.78, 1, t)
/** Her tail hangs, and her brow bows a little. */
const line = (t: number) => -0.062 * (Math.max(0, 0.34 - t) / 0.34) ** 1.6 - 0.006 * smooth(0.84, 1, t)
const rolled = (w: Whale, t: number) => (w.roll[0] + (w.roll[1] - w.roll[0]) * smooth(0.2, 0.72, t)) * RAD

/** A spot on her skin in the ship's axes, `round` running from her back over her right side, and `out` metres off it. */
export function skinAt(w: Whale, t: number, round: number, out = 0): readonly [number, number, number] {
  const a = round * Math.PI * 2
  const [c, d] = [Math.cos(a), Math.sin(a)]
  const square = 1.1 - 0.5 * smooth(0.64, 0.76, t) // her back is a little peaked, and her head close to a box
  const shape = (n: number) => Math.sign(n) * Math.abs(n) ** square
  const crest = Math.max(0, (c - 0.72) / 0.28) ** 1.5
  const more = out / w.long
  const y = shape(c) * (c > 0 ? top(t) : keel(t)) * blunt(t) + crest * ridge(t) + c * more
  const z = shape(d) * wide(t) * blunt(t) + d * more
  const [r, h] = [rolled(w, t), w.heading * RAD]
  const [up, aside, ahead] = [y * Math.cos(r) - z * Math.sin(r), z * Math.cos(r) + y * Math.sin(r), (t - 0.5) * w.long]
  const across = aside * w.long
  return [w.at[0] + Math.cos(h) * ahead - Math.sin(h) * across, (up + line(t) + (t - 0.5) * w.rise - w.deep) * w.long, w.at[1] + Math.sin(h) * ahead + Math.cos(h) * across]
}

const num = (value: number) => value.toFixed(4)
/** GLSL: `pod(p)` is how many metres a spot is from the nearest whale with her jaw and flukes, where along her that is (one more at the jaw), and how far from
 * her body alone. `p.y` is counted from the water's face. */
export const POD = `
  float bell(float t,float a,float w){t=(t-a)/w;return exp(-t*t);}
  vec3 whale(vec3 q,float wl,float rise,vec2 roll,float L){q/=L;float x=q.x+.5,t=clamp(x,0.,1.);q.y+=wl-(t-.5)*rise+.062*pow(max(0.,.34-t)/.34,1.6)+.006*smoothstep(.84,1.,t);
    vec2 a=vec2(x+.04,q.z),e=a/vec2(.05,.15);float l=length(e),fl=length(vec2(max(l*(l-1.)/max(length(e/vec2(.05,.15)),1e-3),0.),max(abs(q.y)-.008,0.)))-.004;float r=mix(roll.x,roll.y,smoothstep(.2,.72,t)),c=cos(r),s=sin(r);q.yz=vec2(q.y*c+q.z*s,q.z*c-q.y*s);
    float b=t>.91?pow(max(1.-pow((t-.91)/.09,2.9),0.),.42):1.,m=smoothstep(0.,.5,t);
    float h=q.y>0.?.02+.06*m+.013*smoothstep(.64,.77,t)-.011*bell(t,.645,.04)+.022*bell(t,.35,.055):.024+.072*m-.022*smoothstep(.68,.8,t),w=.012+.066*smoothstep(.02,.5,t)-.003*bell(t,.65,.05)-.006*smoothstep(.78,1.,t);
    h=h*b+.002;w=w*b+.002;float d=(length(vec2(q.y/h,q.z/w))-1.)*min(h,w);d=length(vec2(max(d,0.),x-t))+min(d,0.);
    float g=clamp(q.x,.19,.42),j=length(vec3(q.x-g,q.y+.08+.12*(g-.19),q.z))-.012+.02*(g-.19);return vec3(min(min(d,j),fl)*L,t+smoothstep(-.008,.028,d-j),d*L);}
  vec3 pod(vec3 p){vec3 n=vec3(1e3,0.,1e3);${WHALES.map(({ at: [u, v], heading, long, deep, rise, roll }) => {
    const [c, s] = [Math.cos(heading * RAD), Math.sin(heading * RAD)]
    return `{vec2 o=p.xz-vec2(${num(u)},${num(v)});if(dot(o,o)<${num((long * 0.62 + 6) ** 2)}){vec3 w=whale(vec3(o.x*${num(c)}+o.y*${num(s)},p.y,o.y*${num(c)}-o.x*${num(s)}),${num(deep)},${num(rise)},vec2(${num(roll[0] * RAD)},${num(roll[1] * RAD)}),${num(long)});if(w.x<n.x)n=w;}}`
  }).join('')}return n;}`
