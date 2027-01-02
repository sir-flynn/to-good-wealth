import { DoubleSide, type IUniform, ShaderMaterial } from 'three'
import { AIR } from '../light/air.glsl'
import { AVENUE, BOULEVARD, SQUARE, STREET, TIP } from './plan'

/** Seconds since the evening began, for whatever moves by itself. */
export type Clock = IUniform<number>

const n = (x: number) => x.toFixed(2)

const HOUSE_POINTS = /* glsl */ `
attribute vec3 metres; attribute float part;
#ifdef USE_INSTANCING
attribute vec4 about; // what the sun reaches, which house it is, its colour, and whether it is of glass
#else
uniform vec4 about;
#endif
varying vec3 vAt, vOwn; varying vec3 vFace; varying vec4 vAbout; varying float vPart; varying vec3 vSize;
void main() {
  vec4 at = vec4(position, 1.);
  vec3 size = vec3(1.);
  #ifdef USE_INSTANCING
  size = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
  at = instanceMatrix * at;
  #endif
  at = modelMatrix * vec4(at.xyz + metres, 1.);
  vOwn = position * size + metres;
  vSize = size; vAt = at.xyz; vFace = normal; vAbout = about; vPart = part;
  gl_Position = projectionMatrix * viewMatrix * at;
}`

const HOUSE_LOOK = /* glsl */ `
varying vec3 vAt, vOwn, vFace, vSize; varying vec4 vAbout; varying float vPart;
${AIR}
vec3 stoneOf(float k) {
  vec3 c = vec3(.47, .38, .36);
  c = mix(c, vec3(.33, .19, .18), step(.24, k)); // brick
  c = mix(c, vec3(.60, .54, .50), step(.42, k)); // pale stone
  c = mix(c, vec3(.29, .26, .31), step(.62, k)); // slate
  c = mix(c, vec3(.42, .29, .25), step(.78, k)); // sandstone
  return mix(c, vec3(.52, .47, .49), step(.92, k));
}
void main() {
  vec3 face = normalize(vFace), to = vAt - cameraPosition, look = normalize(to);
  float up = vAt.y - STREETS, seed = vAbout.y, far = length(to);
  float sunny = smoothstep(-2.5, 2.5, up - vAbout.x + (noise(vAt.xz * .11 + seed * 40.) - .5) * 9.);
  vec3 stone = stoneOf(vAbout.z) * (.84 + .32 * seed), glow = vec3(0.);
  float shine = 0.;
  if (vPart < .5) { // a wall, and its windows
    float along = abs(face.x) > .7 ? vOwn.z : vOwn.x;
    #ifdef ROUND
    along = atan(face.x, face.z) * 14. + dot(vOwn.xz, vec2(face.z, -face.x)) * step(.9, abs(face.x));
    #endif
    float glassy = vAbout.w;
    vec2 each = glassy > .5 ? vec2(3., 3.9) : vec2(2.1 + 1. * fract(seed * 7.), 3.3 + .5 * fract(seed * 13.));
    vec2 cell = vec2(along, up) / each, size = min(fwidth(cell), 40.), here = fract(cell), id = floor(cell);
    vec2 edge = glassy > .5 ? vec2(.06, .17) : vec2(.24 + .08 * fract(seed * 17.), .24);
    if (glassy < .5 && fract(seed * 23.) > .7) edge.x = .05; // windows in long bands
    vec2 soft = max(size, .02);
    vec2 cut = smoothstep(edge - soft * .5, edge + soft * .5, here) * (1. - smoothstep(1. - edge - soft * .5, 1. - edge + soft * .5, here));
    float fine = 1. - smoothstep(.35, 1.1, max(size.x, size.y)); // too small to tell apart, they are an even tone
    float pane = mix((1. - 2. * edge.x) * (1. - 2. * edge.y), cut.x * cut.y, fine);
    float who = hash(id + floor(seed * 977.) + floor(face.xz * 3.) * 31.), share = .05 + .15 * fract(seed * 5.) * fract(seed * 5.) + .07 * (1. - smoothstep(10., 90., up));
    float on = mix(share * .8, smoothstep(share, share - .04, who) * (.55 + .9 * fract(who * 91.)), fine);
    vec3 lamp = mix(vec3(1.5, .80, .38), vec3(1.35, 1.0, .68), fract(who * 37. + seed));
    vec3 sky = mirrored(reflect(look, face), .12 + .1 * (1. - fine));
    float skin = .16 + .84 * pow(1. - abs(dot(look, face)), 3.);
    vec3 dark = mix(vec3(.05, .038, .075), sky, glassy > .5 ? .25 + .6 * skin : .06 + .6 * skin);
    stone *= 1. - .25 * smoothstep(.0, .12, abs(fract(up / (each.y * 5.)) - .5) - .45) * (1. - glassy); // a course of darker stone
    if (glassy > .5) stone = vec3(.24, .21, .29);
    shine = pane;
    glow = pane * (dark * (1. - on * .6) + lamp * on * .62);
  } else if (vPart < 1.5) { // a roof, patched and stained
    stone = mix(vec3(.20, .165, .21), vec3(.40, .34, .36), step(.45, fract(seed * 3.7)) * .8 + .2 * noise(vAt.xz * .3)) * (.8 + .4 * noise(vAt.xz * .09 + seed * 9.));
  } else if (vPart < 2.5) stone = mix(vec3(.22, .165, .17), vec3(.44, .41, .44), step(.5, fract(seed * 29. + floor(vOwn.y * .2) * .3)));
  else { // gilt
    stone = vec3(.95, .60, .22);
    vec3 off = mirrored(reflect(look, face), .3);
    glow = vec3(1., .66, .28) * off * 1.1;
    shine = .62;
  }
  float sun = max(0., dot(face, SUN)) * sunny;
  vec3 light = allRound(face) * mix(.2, .74, smoothstep(0., 70., up)) + vec3(6.4, 4.1, 2.35) * sun;
  light += vec3(1., .52, .22) * .34 * exp(-up / 7.); // the lamps of the street
  vec3 c = stone * light * (1. - shine) + glow;
  // light that comes past an edge towards the lens
  c += vec3(1., .72, .48) * .14 * sunny * pow(max(0., dot(look, SUN)), 3.) * (1. - abs(dot(look, face)));
  c = hazed(c, cameraPosition, vAt);
  if (!(c.r + c.g + c.b < 40.)) c = airAt(look); // a wall seen along its edge may have no answer, and one such dot would glow over half the sky
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/** `ROUND` is for the two houses of a shape of their own, whose walls face every way. */
export const houseMaterial = (own = false) => new ShaderMaterial({
  vertexShader: HOUSE_POINTS, fragmentShader: HOUSE_LOOK, ...(own && { defines: { ROUND: 1 }, side: DoubleSide, uniforms: { about: { value: null } } }),
})

/** The land and the water in one sheet, so that nothing lies under anything else and flickers far away. */
const LAND = /* glsl */ `
varying vec3 vAt;
uniform float uTime;
${AIR}
float shore(float z) {
  float t = clamp((z + 400.) / ${n(TIP + 400)}, 0., 1.); // as halfWidth in plan.ts
  t = t * t * (3. - 2. * t);
  float w = mix(1750., 820., t) + 90. * sin(z / 610.) + 40. * sin(z / 233. + 1.);
  float e = max(0., ${n(TIP + 900)} - z) / 900.;
  return w * sqrt(max(0., 1. - e * e));
}
float band(float x, float half_, float soft) { return 1. - smoothstep(half_ - soft, half_ + soft, abs(x)); }
/** Lamps of the cars in one street: white for those that come nearer, and red for those that go. */
vec3 cars(float across, float along, float half_, float id, float wide) {
  vec3 c = vec3(0.);
  float lane = floor(across / 3.3), to = lane >= 0. ? -1. : 1.; // the right-hand side goes away from us
  if (abs(across) > half_ - 3.) return c;
  float speed = (9. + 5. * hash(vec2(lane, id))) * to, s = along - uTime * speed, each = 17. + 9. * hash(vec2(id, lane + 7.));
  float who = floor(s / each), there = step(.36, hash(vec2(who, id + lane * 13.)));
  float at = (fract(s / each) - .3 - .4 * hash(vec2(who, lane))) * each, side = (fract(across / 3.3) - .5) * 3.3;
  vec3 tone = to > 0. ? vec3(1.9, 1.5, 1.05) : vec3(1.7, .16, .10);
  float r = 1.1 + wide * .55, near = exp(-(at * at + side * side * 1.6) / (r * r)) * there;
  float pool = exp(-((at - to * 5.) * (at - to * 5.) * .05 + side * side * .4)) * there * step(0., to) * .25;
  return mix(tone * (near * 1.5 + pool), tone * .17, smoothstep(2.2, 9., wide));
}
void main() {
  vec3 to = vAt - cameraPosition, look = normalize(to);
  float x = vAt.x, z = vAt.z, far = length(to), foot = max(length(fwidth(vAt.xz)), .01), w = shore(z);
  vec3 c;
  float dry = (w - abs(x)) * step(${n(TIP)}, z);
  float over = smoothstep(.0, 1., (abs(x + 500.) - 3300. - 500. * noise(vec2(z * .0011, 3.))) / 60.) * smoothstep(-15500., -15000., z); // another shore
  if (dry > 0. || over > .5) {
    vec2 g = vec2((x - ${n(AVENUE.at)}) / ${n(AVENUE.every)}, (z - ${n(STREET.at)}) / ${n(STREET.every)});
    vec2 id = floor(g + .5), at = (g - id) * vec2(${n(AVENUE.every)}, ${n(STREET.every)});
    vec2 from = vec2(${n(BOULEVARD.from[0])}, ${n(BOULEVARD.from[1])}), run = vec2(${n(BOULEVARD.to[0])}, ${n(BOULEVARD.to[1])}) - from;
    float long_ = length(run); run /= long_;
    vec2 off = vec2(x, z) - from;
    float bAlong = dot(off, run), bAcross = dot(off, vec2(-run.y, run.x)), on = step(0., bAlong) * step(bAlong, long_);
    float s = foot * .7;
    float avenue = band(at.x, ${n(AVENUE.width / 2 - 4)}, s), street = band(at.y, ${n(STREET.width / 2 - 3)}, s), slant = band(bAcross, ${n(BOULEVARD.width / 2 - 4)}, s) * on;
    float road = max(max(avenue, street), slant);
    float pave = max(max(band(at.x, ${n(AVENUE.width / 2)}, s), band(at.y, ${n(STREET.width / 2)}, s)), band(bAcross, ${n(BOULEVARD.width / 2)}, s) * on);
    vec3 ground = mix(vec3(.115, .09, .12), vec3(.17, .135, .165), pave) * (.75 + .5 * noise(vec2(x, z) * .07));
    ground = mix(ground, vec3(.072, .058, .088), road);
    float paint = (band(abs(at.x), .16, s) * avenue + band(fract(z / 9.) - .5, .22, .05) * (band(abs(at.x) - 3.3, .1, s) + band(abs(at.x) - 6.6, .1, s)) * avenue * (1. - street)) * (1. - smoothstep(.25, 1.2, foot));
    float zebra = avenue * band(abs(at.y) - ${n(STREET.width / 2 + 2)}, 1.5, s) * step(.5, fract(x / 1.3)) * (1. - smoothstep(.4, 1.3, foot));
    ground = mix(ground, vec3(.5, .44, .46), clamp(paint * .6 + zebra * .5, 0., 1.));
    vec2 sq = vec2(x - ${n(SQUARE.x[0])}, z - ${n(SQUARE.z[0])}) / vec2(${n(SQUARE.x[1] - SQUARE.x[0])}, ${n(SQUARE.z[1] - SQUARE.z[0])});
    float green = step(0., sq.x) * step(sq.x, 1.) * step(0., sq.y) * step(sq.y, 1.);
    if (green > .5) {
      vec2 q = (sq - vec2(.5, .55)) * vec2(1.1, 1.);
      float path = max(band(abs(length(q) - .26), .012, .006), max(band(q.x - q.y * .5, .012, .006), band(q.x + q.y * .5, .012, .006)) * step(.26, length(q)));
      float pond = 1. - smoothstep(.085, .09, length((q - vec2(.05, -.06)) * vec2(1., 1.5)));
      ground = mix(mix(vec3(.10, .17, .085), vec3(.20, .25, .10), noise(vec2(x, z) * .06)), vec3(.50, .41, .36), path);
      ground = mix(ground, mirrored(reflect(look, vec3(0., 1., 0.)), .05) * 1.6, pond);
      road = pave = 0.;
    }
    c = ground * (allRound(vec3(0., 1., 0.)) * .9 + vec3(1.2, .8, .5) * green * .8);
    c += vec3(1., .5, .2) * .11 * pave * (1. - green); // lamplight on the ground
    float lit = pow(max(0., dot(look, normalize(vec3(SUN.x, -SUN.y, SUN.z)))), 6.);
    c += vec3(1.1, .74, .48) * lit * road * .55; // the low sun along the roads
    vec2 post = vec2(abs(at.x) - ${n(AVENUE.width / 2 - 3)}, (fract(z / 27.) - .5) * 27.);
    c += vec3(1.9, 1.05, .46) * mix(exp(-dot(post, post) / (.5 + foot * foot))   , .05 * pave, smoothstep(1.5, 5., foot));
    if (slant > .5) c += cars(bAcross, -bAlong, ${n(BOULEVARD.width / 2)}, 91., foot);
    else if (avenue > .5 && street < .5 + .5 * hash(id)) c += cars(at.x, z, ${n(AVENUE.width / 2)}, id.x, foot);
    else if (street > .5 && green < .5) c += cars(at.y, x, ${n(STREET.width / 2)}, id.y + 300., foot) * .8;
    if (over > .5 && dry <= 0.) c = mix(vec3(.10, .085, .12), vec3(.19, .15, .17), noise(vec2(x, z) * .006)) + vec3(1., .6, .3) * .5 * step(.985, hash(floor(vec2(x, z) / 60.)));
    c = mix(c, vec3(.5, .34, .28), band(dry - 7., 7., 3. + foot) * .5); // the promenade
  } else {
    float t = uTime * .5, swell = 1. - exp(-far * .0009);
    vec2 p = vec2(x, z);
    vec2 lean = vec2(noise(p * .045 + t * .6) - .5, noise(p * .045 + 31. - t * .5) - .5) * .09 + vec2(noise(p * .17 - t) - .5, noise(p * .17 + 17. + t) - .5) * .11 * exp(-foot * .12);
    vec3 up = normalize(vec3(lean.x, 1., lean.y));
    vec3 back = reflect(look, up); back.y = abs(back.y);
    float skin = .04 + .96 * pow(1. - max(0., dot(-look, up)), 5.);
    c = mix(vec3(.055, .065, .125), skyAt(back) , clamp(skin * 1.1 + .12, 0., 1.));
    // the sun on a thousand small waves, wider the further off they are
    vec3 wide = normalize(vec3(SUN.x, 0., SUN.z)), flat_ = normalize(vec3(look.x, 0., look.z));
    float path = pow(max(0., dot(flat_, wide)), 46.), spark = pow(noise(p * .11 + t * 1.5) * noise(p * .19 - t * 1.1), 2.);
    c += vec3(1.7, 1.18, .74) * path * (.34 + 4.5 * spark * exp(-foot * .05));
    float wake = band(fract(x * .0007 + z * .0011 + hash(floor(vec2(z * .004))) ) - .5, .004, .003) * noise(vec2(x * .01, z * .002));
    c += vec3(.5, .4, .42) * wake * .35;
  }
  gl_FragColor = vec4(hazed(c, cameraPosition, vAt), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export const landMaterial = (uTime: Clock) => new ShaderMaterial({
  uniforms: { uTime },
  vertexShader: 'varying vec3 vAt; void main() { vec4 at = modelMatrix * vec4(position, 1.); vAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }',
  fragmentShader: LAND,
})

export const skyMaterial = () => new ShaderMaterial({
  depthWrite: false,
  vertexShader: 'varying vec3 vTo; void main() { vTo = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww; }',
  fragmentShader: `varying vec3 vTo; ${AIR} void main() {
    vec3 d = normalize(vTo);
    gl_FragColor = vec4(d.y > 0. ? cloudsAt(d) : airAt(d), 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
})

export const treeMaterial = () => new ShaderMaterial({
  vertexShader: `varying vec3 vAt, vFace; varying float vOwn;
    void main() {
      vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.);
      vAt = at.xyz; vFace = normal; vOwn = fract(instanceMatrix[3].x * 7.13 + instanceMatrix[3].z * 3.7);
      gl_Position = projectionMatrix * viewMatrix * at;
    }`,
  fragmentShader: `varying vec3 vAt, vFace; varying float vOwn; ${AIR}
    void main() {
      vec3 look = normalize(vAt - cameraPosition), n = normalize(vFace);
      vec3 leaf = mix(mix(vec3(.10, .165, .075), vec3(.20, .235, .085), vOwn), vec3(.40, .23, .09), step(.86, vOwn)) * (.7 + .6 * noise(vAt.xz * .9 + vAt.y));
      vec3 c = leaf * (allRound(n) * .9 + vec3(3.4, 2.3, 1.35) * (max(0., dot(n, SUN)) + .16 * pow(max(0., dot(look, SUN)), 2.)));
      gl_FragColor = vec4(hazed(c, cameraPosition, vAt), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
})
