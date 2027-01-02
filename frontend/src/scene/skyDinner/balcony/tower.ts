import { BufferAttribute, BufferGeometry, ShaderMaterial } from 'three'
import { box } from '../../../models/sculpt/box'
import { finish } from '../../../models/sculpt/finish'
import type { Sculptor } from '../../../models/sculpt/Sculptor'
import type { Clock } from '../city/materials'
import { AIR } from '../light/air.glsl'
import { brass } from '../light/solid'
import { DOOR, TOWER } from './frame'

const { x, z, wide, deep, foot, top, storey, sill } = TOWER
const pale = finish('#a08a70', 0.42, { metalness: 0.55 })
const stone = finish('#8d8490', 0.75)
const BAY = 1.5

/** The bones of the tower: a fin at every window, and a band at every floor. */
export function bones(s: Sculptor) {
  for (let along = 0; along <= deep; along += BAY) {
    const at = z + along
    if (at > DOOR[0] - 0.3 && at < DOOR[1] + 0.3) { // it stops for the door
      box(s, [x - 0.16, x], [foot + 7, sill - 0.3], [at - 0.03, at + 0.03], pale)
      box(s, [x - 0.16, x], [sill + 3, top], [at - 0.03, at + 0.03], pale)
    } else box(s, [x - 0.16, x], [foot + 7, top], [at - 0.03, at + 0.03], pale)
  }
  for (let along = 0; along <= wide; along += BAY) box(s, [x + along - 0.03, x + along + 0.03], [foot + 7, top], [z - 0.16, z], pale)
  for (let y = sill; y > foot + 7; y -= storey) band(s, y)
  for (let y = sill + storey; y < top; y += storey) band(s, y)
  box(s, [x - 0.2, x + 0.1], [foot, top], [z - 0.2, z + 0.1], brass, { bevel: 0.03 }) // the corner itself
  // the hall at its foot: a tall storey of stone piers under a canopy of brass
  for (let along = 0; along <= deep; along += BAY * 4) box(s, [x - 0.5, x + 0.1], [foot, foot + 7], [z + along - 0.4, z + along + 0.4], stone, { bevel: 0.05 })
  for (let along = BAY * 4; along <= wide; along += BAY * 4) box(s, [x + along - 0.4, x + along + 0.4], [foot, foot + 7], [z - 0.5, z + 0.1], stone, { bevel: 0.05 })
  box(s, [x - 0.7, x + 0.1], [foot + 6.6, foot + 7.5], [z - 0.7, z + deep], stone, { bevel: 0.06 })
  box(s, [x - 0.1, x + wide], [foot + 6.6, foot + 7.5], [z - 0.7, z + 0.1], stone, { bevel: 0.06 })
  box(s, [x - 4.2, x], [foot + 4.4, foot + 4.62], [z + 3.6, z + 11.4], brass, { bevel: 0.04 })
  for (const at of [z + 4, z + 11]) box(s, [x - 4, x - 3.86], [foot, foot + 4.4], [at - 0.07, at + 0.07], brass, { bevel: 0.02 })
}

function band(s: Sculptor, y: number) {
  const near = Math.abs(y - sill) < 1
  const spans = near ? [[z, DOOR[0]], [DOOR[1], z + deep]] : [[z, z + deep]]
  for (const [from, to] of spans) box(s, [x - 0.07, x], [y - 0.42, y - 0.04], [from, to], pale)
  box(s, [x, x + wide], [y - 0.42, y - 0.04], [z - 0.07, z], pale)
}

/** The glass of its two sides that are ever seen. */
export function skin(): BufferGeometry {
  const shape = new BufferGeometry()
  const west = [[z, foot], [z + deep, foot], [z + deep, top], [z, top]].map(([at, y]) => [x, y, at])
  const north = [[x + wide, foot], [x, foot], [x, top], [x + wide, top]].map(([at, y]) => [at, y, z])
  shape.setAttribute('position', new BufferAttribute(new Float32Array([...west, ...north].flat()), 3))
  shape.setAttribute('normal', new BufferAttribute(new Float32Array([...Array(4).fill([-1, 0, 0]), ...Array(4).fill([0, 0, -1])].flat()), 3))
  shape.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7])
  return shape
}

const n = (value: number) => value.toFixed(3)

/** Windows with rooms behind them, each worked out from where the eye meets its walls, so that they turn as one goes by. Some people are still at work. */
export const roomsMaterial = (uTime: Clock) => new ShaderMaterial({
  uniforms: { uTime },
  vertexShader: 'varying vec3 vAt, vFace; void main() { vAt = position; vFace = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: /* glsl */ `varying vec3 vAt, vFace; uniform float uTime;
    ${AIR}
    float person(vec2 p, float who) { // standing at the middle, in metres
      float sway = who > .8 ? sin(uTime * 3.2) * .22 : sin(uTime * .7 + who * 20.) * .03;
      p.x -= sway * smoothstep(.2, 1.5, p.y);
      float head = length((p - vec2(0., 1.62)) * vec2(1.1, .9)) - .115;
      float body = max(abs(p.x) - mix(.13, .23, smoothstep(.3, 1.35, p.y)), abs(p.y - .74) - .72);
      float arm = 9.;
      if (who > .8) { vec2 a = vec2(abs(p.x) - .22, p.y - 1.3), b = vec2(.3, .32 + .2 * sin(uTime * 3.2)); arm = length(a - b * clamp(dot(a, b) / dot(b, b), 0., 1.)) - .05; }
      return 1. - smoothstep(-.02, .03, min(min(head, body), arm));
    }
    /** What the glass mirrors: the sky, and the rest of the city as dark shapes with a few lamps. */
    vec3 opposite(vec3 d) {
      vec3 c = d.y > 0. ? min(cloudsAt(d), vec3(2.5)) : airAt(d) * .8;
      float round_ = atan(d.x, d.z);
      for (int i = 0; i < 2; i++) {
        float many = i == 0 ? 34. : 21., id = floor(round_ * many), top_ = (i == 0 ? .05 : -.1) - .26 * hash(vec2(id, float(i)));
        if (d.y < top_) c = airAt(d) * mix(1., i == 0 ? .74 : .55, smoothstep(0., .012, top_ - d.y));
      }
      return c;
    }
    void main() {
      vec3 look = normalize(vAt - cameraPosition), face = normalize(vFace);
      bool west = face.x < -.5;
      // across, up and into the building
      vec3 p = west ? vec3(vAt.z - ${n(z)}, vAt.y - ${n(sill)}, 0.) : vec3(vAt.x - ${n(x)}, vAt.y - ${n(sill)}, 0.);
      vec3 d = west ? vec3(look.z, look.y, look.x) : vec3(look.x, look.y, look.z);
      vec3 size = vec3(${n(BAY * 3)}, ${n(storey)}, 6.);
      vec2 id = floor(p.xy / size.xy);
      vec3 q = vec3(p.xy - id * size.xy, 0.);
      vec3 to = (step(0., d) * size - q) / (d + sign(d) * 1e-5);
      to.z = size.z / max(d.z, 1e-3);
      float far = min(min(to.x, to.y), to.z);
      vec3 h = q + d * far;
      float who = hash(id + (west ? 3. : 57.)), floor_ = hash(vec2(id.y, 9.));
      bool home = west && id.y == 0.;
      float on = home ? 1. : step(.42, who * .6 + floor_ * .5);
      vec3 lamp = mix(vec3(1.25, .78, .42), vec3(.95, .86, .80), home ? 0. : step(.55, floor_)); // where the dinner comes from it is warm
      vec3 wall = mix(vec3(.42, .33, .36), vec3(.55, .47, .42), fract(who * 7.));
      vec3 c;
      if (far == to.y) c = d.y > 0. ? vec3(.4) + lamp * 3. * step(abs(fract(h.x / 1.5) - .5), .1) * step(abs(h.z - 3.), 2.) : vec3(.23, .155, .135) * (.9 + .2 * noise(vec2(floor(h.x * 5.) * 7.3 + who * 40., h.z * .6)));
      else if (far == to.z) {
        c = wall;
        vec2 art = abs(h.xy - vec2(size.x * (.3 + .4 * fract(who * 31.)), 1.75)) - vec2(.55, .4);
        if (max(art.x, art.y) < 0.) c = mix(vec3(.5, .2, .24), vec3(.16, .26, .42), fract(who * 53.)) * (.6 + .8 * noise(h.xy * 5. + who * 90.));
      } else c = wall * (h.y < 1. ? .42 : .8) + vec3(1.2, .7, .34) * .9 * exp(-dot(h.yz - vec2(1.9, 2.6), h.yz - vec2(1.9, 2.6)) * 1.6); // a lamp on the wall
      c *= .45 + .55 * smoothstep(7., 0., length(h - vec3(size.x * .5, size.y * .9, 2.5)));
      // desks, and whoever is there, on one sheet across the middle of the room
      float mid = 2.3 / max(d.z, 1e-3);
      vec2 m = q.xy + d.xy * mid;
      if (mid < far) {
        float desk = step(abs(m.y - .74), .035) * step(abs(fract(m.x / 2.25) - .5), .36) + step(abs(m.y - .37), .37) * step(abs(abs(fract(m.x / 2.25) - .5) - .34), .012);
        float screen = step(abs(m.y - 1.02), .16) * step(abs(fract(m.x / 2.25) - .5), .11);
        float level_ = home ? 0. : smoothstep(-.07, .02, look.y); // from above one would see that they are flat
        desk *= level_;
        screen *= level_;
        c = mix(c, vec3(.13, .08, .09), clamp(desk, 0., 1.));
        c = mix(c, vec3(.30, .42, .62) * .7, screen * step(.3, fract(who * 17.)));
        float there = fract(who * 71.);
        if (there > .5 || home) c = mix(c, mix(vec3(.07, .05, .10), vec3(.28, .10, .15), step(.75, there)), person(m - vec2(size.x * (.25 + .5 * fract(who * 13.)), 0.), home ? .5 : there > .9 ? 1. : .6 * there));
      }
      c *= mix(vec3(.035, .032, .055), lamp * .34, on);
      vec3 off = reflect(look, face);
      float skin = .11 + .89 * pow(1. - abs(dot(look, face)), 3.2);
      c = mix(c, opposite(normalize(off + vec3(0., (noise(vAt.zy * .35 + vAt.x) - .5) * .03, 0.))), skin);
      float up = vAt.y - STREETS;
      if (up < 7.) c = mix(c, vec3(1.2, .72, .36) * (.5 + .5 * noise(p.xy * .8)), .6) * (.7 + .3 * step(.06, abs(fract(p.x / 3.) - .5)));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})
