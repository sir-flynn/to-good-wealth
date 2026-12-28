/**
 * What the solid material gains at the finest surface: colour and relief worked out at every point, in the model's own space.
 * Each layer fades to its average before it is finer than a pixel, so nothing shimmers, and is not worked out at all from there on.
 */
export const FINEST_HEAD = /* glsl */ `
uniform mat3 normalMatrix;

/** Turned off square, or the grid under the noise would line up with every wall. */
const mat3 ASKEW = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);

/** Noise from 0 to 1, and which way and how steeply it rises. */
vec4 rising(vec3 at) {
  vec3 p = ASKEW * at;
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * f * (f * (f * 6. - 15.) + 10.), du = 30. * f * f * (f * (f - 2.) + 1.);
  float a = hash3(i), b = hash3(i + vec3(1, 0, 0)), c = hash3(i + vec3(0, 1, 0)), d = hash3(i + vec3(1, 1, 0));
  float e = hash3(i + vec3(0, 0, 1)), g = hash3(i + vec3(1, 0, 1)), h = hash3(i + vec3(0, 1, 1)), k = hash3(i + vec3(1, 1, 1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
  return vec4(
    a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    (du * vec3(k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z, k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x, k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y)) * ASKEW);
}

/** 1 while a pattern repeating this often is well over a pixel across, 0 once it is not. */
float visible(float often, float pixel) { return 1. - smoothstep(.2, .55, often * pixel); }

/** A thin line at every whole number, as wide as asked but never thinner than a pixel, only fainter. */
float lines(float at, float width) {
  float pixel = fwidth(at), wide = max(width, pixel);
  float line = 1. - smoothstep(wide * .5, wide * .5 + pixel, abs(fract(at - .5) - .5));
  return mix(line * width / wide, width, smoothstep(.25, .6, pixel));
}

/** Bright threads of light, as the ripples above a pool gather it on the floor. */
float threads(vec2 at, float t) {
  vec2 p = mod(at, 6.28318) - 250., i = p; // the sums below only balance this far out
  float sum = 1.;
  for (int n = 1; n < 5; n++) {
    float s = t * (1. - 3.5 / float(n));
    i = p + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x));
    sum += 1. / length(vec2(p.x / (sin(i.x + s) / .005), p.y / (cos(i.y + s) / .005)));
  }
  return pow(abs(1.17 - pow(sum / 4., 1.4)), 8.);
}
`

export const FINEST_COLOUR = /* glsl */ `
vec3 lift = vec3(0.);
float worn = 0., thin = 0.;
{
  vec3 at = vLocal * uGrain, out3 = normalize(vLocalNormal);
  // the lake, seen by an eye below it, blurs whatever is finer than this
  float pixel = length(fwidth(at)) * (cameraPosition.y < 0. ? 2.5 : 1.);
  bool upward = abs(out3.y) > .7;
  if (pattern == 1 || pattern == 8 || pattern == 9) {
    if (pattern == 8 && upward) {
      // flagstones, each row laid half a stone along from the last
      vec2 flags = at.xz / vec2(.56, .38);
      flags.x += .5 * mod(floor(flags.y), 2.);
      diffuseColor.rgb *= (.93 + .14 * hash3(vec3(floor(flags), 5.))) * (1. - .42 * max(lines(flags.x, .024), lines(flags.y, .035)));
    }
    if (pattern == 9) {
      float along = dot(at, upward ? vec3(1., 0., 0.) : normalize(cross(vec3(0., 1., 0.), out3)));
      vec2 bricks = vec2(along / .1, (upward ? at.z : at.y) / .036);
      bricks.x += .5 * mod(floor(bricks.y), 2.);
      float clear = visible(1. / .036, pixel);
      float mortar = max(lines(bricks.x, .07), lines(bricks.y, .17));
      diffuseColor.rgb *= 1. + (hash3(vec3(floor(bricks), 9.)) - .5) * .5 * clear;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.56, .46, .50), mortar * .62);
      worn = mortar;
    }
    float coarse = visible(24., pixel), fine = visible(75., pixel);
    if (coarse > 0.) {
      // honed smooth: the grain is more in the colour than in the relief. The second layer lies across the first and breaks up its rows
      vec4 n = rising(at * 17.), m = rising(at.yzx * 39. + n.x * 1.7);
      lift += (n.yzw * .035 + m.wyz * .03) * coarse;
      diffuseColor.rgb *= 1. + (n.x * .6 + m.x * .4 - .5) * .26 * coarse;
      worn = max(worn, m.x * .5 * coarse);
    }
    if (fine > 0.) {
      vec4 n = rising(at.zxy * 83. + 5.);
      float pore = smoothstep(.76, .9, n.x);
      lift += n.zwy * (.05 - pore * .3) * fine;
      diffuseColor.rgb *= 1. + ((n.x - .5) * .16 - pore * .3) * fine;
      worn = max(worn, pore * fine);
    }
  }
  else if (pattern == 2) {
    // boards run along x underfoot and upright on a wall, as their gaps do
    vec2 board = upward ? vec2(at.z, at.x) : vec2(at.x + at.z, at.y);
    float strip = floor(board.x * 7.), clear = visible(60., pixel);
    if (clear > 0.) {
      float fibre = board.x * 95. + 1.6 * sin(board.y * 2.6 + strip * 4.);
      vec4 n = rising(vec3(fibre, board.y * 3.2, strip * 7.3) * ASKEW);
      float ring = smoothstep(.42, .8, n.x);
      diffuseColor.rgb *= 1. + (.09 - ring * .3) * clear;
      lift += (upward ? vec3(0., 0., 1.) : normalize(vec3(1., 0., 1.))) * (ASKEW * n.yzw).x * -.22 * clear;
      worn = ring * .5 * clear;
    }
    diffuseColor.rgb *= .93 + .14 * hash3(vec3(strip, 21., 4.));
  }
  else if (pattern == 6 || pattern == 7) {
    // foliage gathers in clumps with dark between them; mown grass is finer and flatter
    vec3 blades = pattern == 6 ? at * 11. : at * vec3(17., 5., 17.);
    float often = pattern == 6 ? 11. : 17., depth = pattern == 6 ? 1. : .35;
    float coarse = visible(often, pixel), fine = visible(often * 3.7, pixel);
    if (coarse > 0.) {
      vec4 n = rising(blades);
      float shade = smoothstep(.15, .75, n.x);
      diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.6, .64, .7), vec3(1.26, 1.22, .98), shade), coarse * mix(.45, 1., depth));
      lift += n.yzw * -.55 * depth * coarse;
    }
    if (fine > 0.) {
      vec4 n = rising(blades * 3.7 + 11.);
      diffuseColor.rgb *= 1. + (n.x - .5) * .75 * mix(.7, 1., depth) * fine;
      lift += n.yzw * -.5 * mix(.5, 1., depth) * fine;
    }
    thin = pattern == 6 ? .42 : .12;
  }
  else if (pattern == 3) {
    vec2 q = vLocal.xz * uGrain;
    float clear = visible(5., pixel);
    float light = max(threads(q * 5.2 + 40., uTime * .5 + 23.), .65 * threads(q.yx * 3.7 - 17., uTime * .38 + 9.));
    caustic = mix(1., .62 + 1.5 * min(light, 1.3), clear);
    diffuseColor.rgb = vColor.rgb * .7 * mix(vec3(.62, .7, .86), vec3(1.05, 1.12, 1.1), clamp(caustic * .5, 0., 1.));
  }
  else if ((pattern == 0 || pattern == 10) && vSurface.x > .55 && vSurface.y < .2) {
    float coarse = visible(30., pixel), fine = visible(90., pixel);
    if (coarse > 0.) {
      vec4 n = rising(at * 30.);
      lift += n.yzw * .045 * coarse;
      diffuseColor.rgb *= 1. + (n.x - .5) * .07 * coarse;
    }
    if (fine > 0.) lift += rising(at * 90.).yzw * .08 * fine;
  }
}
`

export const FINEST_ROUGHNESS = /* glsl */ `
roughnessFactor = pattern == 3 ? .05 : clamp(roughnessFactor + worn * .25, .04, 1.);
`

export const FINEST_NORMAL = /* glsl */ `
if (pattern == 3 && vLocalNormal.y > .5) {
  // small waves crossing at every angle, over the long swell above
  vec2 q = vLocal.xz * uGrain, tilt = vec2(0.);
  float often = 9., steep = .02, angle = .7;
  float pixel = length(fwidth(q)), all = visible(7., pixel);
  // bent out of step, or the few waves that can be seen from afar would cross in a grid
  q += .16 * sin(q.yx * 2.7 + uTime * .13) + .07 * sin(q.yx * vec2(6.1, 7.9) + 1.7);
  for (int i = 0; i < 6; i++) {
    vec2 way = vec2(cos(angle), sin(angle));
    tilt += way * cos(dot(q, way) * often + uTime * sqrt(often) * .55 + tilt.x * 9.) * steep * all * visible(often * .16, pixel);
    often *= 1.55;
    angle += 2.4;
  }
  normal = normalize(normal + (viewMatrix * vec4(tilt.x, 0., tilt.y, 0.)).xyz);
}
else if (pattern != 4 && pattern != 3) {
  vec3 out3 = normalize(vLocalNormal);
  normal = normalize(normal - normalMatrix * (lift - out3 * dot(lift, out3)));
}
`

/** Leaves let some of the light behind them through, warmer and greener than it went in. */
export const FINEST_LIGHT = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
if (thin > 0.) {
  float behind = max(0., dot(-normal, directionalLights[0].direction)) + .35 * max(0., dot(-normalize(vViewPosition), -directionalLights[0].direction));
  reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.15, 1.2, .55) * directionalLights[0].color * behind * thin * RECIPROCAL_PI;
}
#endif
`
