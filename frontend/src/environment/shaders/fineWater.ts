/**
 * Still water for a close look. Ripples are sums of drifting noise whose slope is exact; those too small for a pixel are left out
 * and widen the blur instead, so nothing shimmers. Each reflected ray travels as far as the thing it meets, which keeps a wall sharp
 * where it stands in the water and lets its top waver.
 */
export const fineWaterGlsl = /* glsl */ `
uniform sampler2D tDepth;
uniform mat4 toMirror, fromMirror;
const float SKY_AWAY = 4000.;

/** Noise in x, and its slope in yz. */
vec3 rippled(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6. - 15.) + 10.), du = 30. * f * f * (f * (f - 2.) + 1.);
  float a = hash(i), b = hash(i + vec2(1, 0)), c = hash(i + vec2(0, 1)), d = hash(i + vec2(1, 1)), k = a - b - c + d;
  return vec3(a + (b - a) * u.x + (c - a) * u.y + k * u.x * u.y, du * (vec2(b - a, c - a) + k * u.yx));
}

/** The slope of the water, and in z how rough it stays below the size of a pixel. */
vec3 ripples(vec2 at) {
  float pixel = max(length(dFdx(at)), length(dFdy(at)));
  // Breaths of wind: some of the water lies glassy while the rest is ruffled.
  float ruffled = .35 + 1.1 * smoothstep(.3, .75, noise(at * .055 + flow * .12));
  float height = (.0033 + .055 * wind * wind) * ruffled;
  vec2 slope = vec2(0.);
  float lost = 0., size = .42;
  mat2 turn = mat2(.8, .6, -.6, .8), turned = mat2(1.);
  vec2 p = at * vec2(.8, 1.25);
  for (int i = 0; i < 5; i++) {
    float shown = 1. - smoothstep(.08, .3, pixel * size);
    slope += rippled(p * size + flow * (1. + float(i) * .45) + float(i) * 17.3).yz * turned * height * shown;
    lost += height * height * (1. - shown * shown);
    p = turn * p;
    turned = turn * turned;
    size *= 2.13;
    height *= .62;
  }
  return vec3(slope, sqrt(lost + 1e-7));
}

/** Where on the mirror a ray of some length from this point of the water ends. Past the edge it folds back: stopping there would draw the edge out into bars. */
vec2 meets(vec3 ray, float away) {
  vec4 p = toMirror * vec4(world + ray * away, 1.);
  return clamp(1. - abs(1. - abs(p.xy / p.w * .5 + .5)), vec2(.002), vec2(.998));
}

float distanceOf(vec2 q, float depth) {
  if (depth > .999999) return SKY_AWAY;
  vec4 p = fromMirror * vec4(vec3(q, depth) * 2. - 1., 1.);
  float away = distance(p.xyz / p.w, world);
  return away < SKY_AWAY ? away : SKY_AWAY;
}

float distanceAt(vec2 q) { return distanceOf(q, textureLod(tDepth, q, 0.).x); }

/** To the nearest thing within a pixel of here. Along an outline the picture holds a blend of both sides, which must not pass for the far one. */
float nearestAt(vec2 q) {
  vec2 e = .8 / vec2(textureSize(tDepth, 0));
  return distanceOf(q, min(textureLod(tDepth, q + e, 0.).x, textureLod(tDepth, q - e, 0.).x));
}

vec3 bounced(vec3 view, vec2 slope) {
  vec3 ray = reflect(-view, normalize(vec3(-slope.x, 1., -slope.y)));
  ray.y = max(ray.y, .004);
  return normalize(ray);
}

/**
 * Follows the ray over the mirror until it passes behind something, so that a ripple near an edge shows one side of it or the other.
 * Returns how far it goes and, in y, how near a thing may be and still belong in its picture.
 */
vec2 follow(vec3 ray) {
  float before = 0., reach = .12;
  for (int i = 0; i < 14; i++) {
    float away = distanceAt(meets(ray, reach));
    // Nearer than the ray has already been: it went over the top, and what lies beyond is hidden. What was last in view stands in.
    if (away <= reach) return away < before ? vec2(before, before) : vec2(away, away * .5);
    if (reach >= SKY_AWAY) break;
    before = reach;
    // On to the thing in view, or a few times further if that is less, so that nothing thin is stepped over.
    reach = min(reach * 3.2, away * 1.01);
  }
  return vec2(SKY_AWAY, 100.);
}

vec3 mirrorAt(vec3 view, vec2 slope, float rough) {
  vec2 found = follow(bounced(view, slope));
  // Unseen ripples tilt the ray mostly up and down: the long streak below a lamp at the water's edge.
  vec2 along = normalize(view.xz + 1e-5) * rough * 1.2;
  float total = .02;
  // Where every tap below lands on something in the way, what a flat mirror would show stands in.
  vec3 sum = min(textureLod(tDiffuse, meets(bounced(view, vec2(0.)), .001), 0.).rgb, vec3(12.)) * total;
  for (int i = -TAPS; i <= TAPS; i++) {
    float x = float(i) / float(TAPS), k = exp(-2. * x * x);
    vec2 q = meets(bounced(view, slope + along * x), found.x);
    float least = min(found.y, 100.);
    k *= smoothstep(least * .7, least * 1.05, nearestAt(q)) + 1e-4; // not what stands in front of the thing being looked at
    sum += min(textureLod(tDiffuse, q, 0.).rgb, vec3(12.)) * k;
    total += k;
  }
  return sum / total;
}

/** Eases a light too strong for the board beside it down to a limit, with no edge where the limit is met. */
vec3 eased(vec3 light, float limit) {
  float most = max(light.r, max(light.g, max(light.b, 1e-4)));
  return light * limit * (1. - exp(-most / limit)) / most;
}

/** Which way the small waves lean that throw the light about, too slight to bend the picture in the water. */
vec2 chop(vec2 p) {
  return rippled(p + flow * 3.).yz * .6 + rippled(p * 2.1 + 31. - flow * 2.).zy * .4;
}

/** The same at any distance: further off, where a pixel covers more, larger waves take over, or the light would break up finer than one. */
vec2 choppy(vec2 at, float pixel) {
  vec2 p = at * vec2(2.4, 4.4);
  float size = max(0., log2(pixel * 10.4)), whole = floor(size);
  return mix(chop(p * exp2(-whole)), chop(p * exp2(-whole - 1.)), size - whole);
}

/** How much of the water within a pixel is tilted just so as to throw the light at the eye. */
vec3 glint(vec3 view, vec3 light, vec2 slope, float rough, vec2 at) {
  vec3 between = normalize(view + light);
  // the ripples count for more than they are, or on still water the moon would lie as one smooth pool of light
  vec2 off = -between.xz / max(between.y, .05) - slope * 16.;
  float path = exp(-dot(off, off) / .2), pixel = sqrt(length(dFdx(at)) * length(dFdy(at)));
  if (path < .004) return vec3(0.);
  vec2 points = off - choppy(at, pixel) * .3;
  float tight = rough * rough * 9. + .0006, wide = .03;
  return sparkle * (exp(-dot(off, off) / (2. * tight)) * min(.0022 / tight, 1.2) + exp(-dot(off, off) / (2. * wide)) * .08 + path * exp(-dot(points, points) / .004) * 1.5);
}`
