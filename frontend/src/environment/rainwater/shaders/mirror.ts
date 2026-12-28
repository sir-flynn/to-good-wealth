/**
 * Runs once the light on the dry surface is known. Real water mirrors only a fiftieth of what is straight above it. From the
 * steep view of a phone that would be a dark stain, so a puddle gives back more than that, and nearly everything along its surface.
 */
export const waterMirror = /* glsl */ `
#if WATER_GRADE > 1
const float WATER_LEAST = .3;
#else
const float WATER_LEAST = .45; // with no picture of the scene to show, only plain sky tells it from a stain
#endif
if (uRainwater.x + uRainwater.y > .002) {
  vec3 waterEye = normalize(vViewPosition);
  float waterFacing = saturate(dot(normal, waterEye));
  // seen from above, sun on wet stone is a grey glare that hides the icons; from the side it is the glint one expects
  reflectedLight.directSpecular *= 1. - .8 * waterDamp * smoothstep(.45, .75, waterFacing);
  // the film is a clear coat over everything it covers, and thickest where it runs off a roof
  float waterSloped = smoothstep(.15, .35, waterLevel) * smoothstep(.97, .92, waterLevel);
  float waterCoat = waterDamp * waterGloss * min(1., pow(1. - waterFacing, 4.) + .14 * waterSloped + .5 * waterRun);
  if (waterPond > .001 || waterCoat > .01) {
    // overhead the evening sky is nearly black, so from above a puddle then takes some of its colour from lower down, with the
    // violet of the lake, which rain takes out of the sky
    float waterGloom = smoothstep(.2, .04, dot(radiance, vec3(.3, .6, .1)));
    vec3 waterSky = mix(radiance, uSkyline * vec3(.8, .5, .84), waterPond * .6 * waterGloom * smoothstep(.45, .85, waterFacing));
    vec3 mirrored = waterSky;
#if WATER_GRADE > 0
    // looked at from above, the film shows too little to be worth following a ray for
    float worth = max(waterPond, smoothstep(.06, .12, waterCoat) * .75);
    if (waterLevel > .9 && (waterPond > .001 || worth * float(WATER_GRADE - 1) > .1)) {
      vec3 waterAt = cameraPosition - inverseTransformDirection(vViewPosition, viewMatrix) * length(vViewPosition);
      vec3 waterRay = inverseTransformDirection(reflect(-waterEye, normal), viewMatrix);
#if WATER_GRADE > 1
      vec4 seen = cameraPosition.y > 0. ? waterSeen(waterAt, waterRay, waterPond > .5) : vec4(0.);
#else
      vec4 seen = vec4(0.);
#endif
      if (waterPond > .001 && seen.a >= 0. && seen.a < .99) mirrored = mix(mirrored, waterNeighbours(waterAt, waterRay, waterSky), waterPond);
      mirrored = mix(mirrored, seen.rgb, max(seen.a, 0.) * worth);
    }
#endif
    // each ring is lit on the side that leans towards the sky's light, and dark on the other
    float ringed = dot(waterSlope, vec2(.6, -.8));
    mirrored = mirrored * max(.25, 1. + 3.2 * ringed) + waterSky * (.8 * max(ringed, 0.) + .55 * waterLip);
    float share = mix(WATER_LEAST, 1., pow(1. - waterFacing, 2.6)) * waterPond;
    reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular + mirrored * waterCoat, mirrored * share, waterPond);
    share = max(share, waterCoat);
    reflectedLight.directDiffuse *= 1. - share;
    reflectedLight.indirectDiffuse *= 1. - share;
  }
}
`
