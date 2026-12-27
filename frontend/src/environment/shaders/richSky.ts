/**
 * The finest sky, used in place of the plainer parts it replaces: clouds with a lit side and a shaded one, stars of every
 * size with the Milky Way among them, and a sunset whose fire hugs the horizon.
 */
export const richSkyGlsl = /* glsl */ `
/** How thick the cloud is over a spot. */
float cloudDepth(vec2 p, int octaves) {
  float sum = 0., weight = .52;
  for (int i = 0; i < octaves; i++) { sum += noise(p) * weight; p = mat2(1.7, 1.25, -1.25, 1.7) * p + 11.3; weight *= .5; }
  return smoothstep(.70 - cloud * .40, .98 - cloud * .34, sum);
}

vec3 richClouds(vec3 c, vec3 up, float toGlow, vec3 lights) {
  if (up.y < .005) return c + lights;
  vec2 p = up.xz / (up.y + .16) * vec2(.95, 1.5) + drift;
  p += (vec2(noise(p * .9 + 4.1), noise(p * .9 + 17.7)) - .5) * 1.1; // folded by the wind into billows rather than smudges
  float depth = cloudDepth(p, CLOUD_OCTAVES);
  // a thin high veil, combed out by the wind
  vec2 q = up.xz / (up.y + .3);
  float veil = smoothstep(.45, 1., noise(vec2(q.x * .8 + q.y * .5, q.y * 5. - q.x * 1.6) + drift * .6) * .65 + noise(q * vec2(3., 11.) + drift) * .4) * cloud * .5;
  vec3 warm = mix(horizon, glow, toGlow * glowAmount);
  // the sun is low, so it reaches a cloud from beneath and from one side: whatever lies between puts the rest in shade
  vec2 towards = glowDir.xz * .16;
  float between = cloudDepth(p + towards * 1.5, 3);
  float lit = exp(-between * 2.6) * (1. - overcast * .8);
  float edge = pow(toGlow, 6.) * exp(-depth * 3.) * glowAmount * (1. - overcast);
  vec3 shade = mix(zenith, middle, .45) * mix(1., .72, depth);
  vec3 cloudy = mix(shade, warm * mix(1.05, 1.5, toGlow), lit) + glow * edge * .6;
  float thin = smoothstep(.0, .1, up.y);
  c = mix(c, mix(middle, warm * 1.25, .35 + .65 * toGlow), veil * thin * .55);
  float cover = depth * thin * (.82 + .12 * overcast);
  return mix(c, cloudy, cover) + lights * (1. - cover * .75) * 1.5;
}

/** One layer of stars, no smaller than a pixel so that none of them crawl. */
vec3 starLayer(vec2 p, float share, float size) {
  vec2 cell = floor(p);
  float pick = hash(cell);
  if (pick > share) return vec3(0.);
  vec2 at = vec2(hash(cell + 7.), hash(cell + 19.)) * .7 + .15;
  float kind = hash(cell + 31.), grain = max(size * (.6 + kind * .7), length(fwidth(p)) * .55);
  float twinkle = .8 + .2 * sin(skyTime * (.6 + kind) + kind * 300.);
  float power = .12 + pow(kind, 6.) * 2.4;
  return mix(vec3(1., .82, .68), vec3(.74, .82, 1.), fract(kind * 57.)) * power * twinkle * smoothstep(grain, grain * .25, length(p - cell - at)) * 1.6;
}

vec3 richStars(vec3 n) {
  vec2 p = n.xz / (1. + n.y);
  // the Milky Way leans across the sky behind the house
  float across = dot(n, normalize(vec3(.62, .55, .42)));
  float dust = noise(p * 5.) * .6 + noise(p * 13. + 3.) * .4;
  float band = exp(-across * across * 16.) * (.35 + .9 * dust) * (1. - .75 * smoothstep(.45, .7, noise(p * 7. + 21.)) * exp(-across * across * 90.));
  vec3 c = starLayer(p * 62., .16, .07) + starLayer(p * 150. + 40., .10 + band * .3, .09) * .7;
  return c + mix(vec3(.34, .30, .62), vec3(.62, .48, .6), dust) * band * .16;
}

/** The last of the sun lying along the horizon, and opposite it the rose band above the shadow of the earth. */
vec3 embers(vec3 up, float toGlow) {
  float low = exp(-max(up.y - .015, 0.) * 11.);
  vec3 fire = glow * vec3(1.3, .70, .34) * pow(toGlow, 6.) * low * 1.3 * (1. - .75 * smoothstep(.0, .3, sunDir.y));
  vec3 rose = middle * vec3(1.1, .72, .85) * pow(1. - toGlow, 2.) * exp(-pow((up.y - .2) * 7., 2.)) * .22;
  return (fire + rose) * glowAmount * glowAmount * (1. - overcast);
}
`
