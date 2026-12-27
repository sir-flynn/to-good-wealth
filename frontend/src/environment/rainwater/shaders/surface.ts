import { waterBeadsGlsl } from './beads'
import { waterNeighboursGlsl } from './neighbours'
import { waterNoiseGlsl } from './noise'
import { waterRingsGlsl } from './rings'
import { waterStreaksGlsl } from './streaks'

export const waterVertexHead = /* glsl */ `
varying vec3 vWaterPlace;
varying vec3 vWaterFace;
varying vec2 vWaterTurn;
`

export const waterVertexBody = /* glsl */ `
vWaterPlace = position;
vWaterFace = normal;
vWaterTurn = normalize(modelMatrix[0].xz);
`

/** What a kind of surface says about itself, and the tools it may say it with. */
export const waterHead = /* glsl */ `
uniform vec4 uRainwater;
uniform float uWaterGrade;
uniform vec3 uWindowLight;
varying vec3 vWaterPlace;
varying vec3 vWaterFace;
varying vec2 vWaterTurn;
struct WaterGround {
  float open;    // 0 under a roof, 1 under the sky
  float room;    // 0 to 1: how much standing water it can hold
  float low;     // added to the hollows: above 0 fills early, below 0 late
  float soak;    // how much it darkens
  float shine;   // how much of its roughness the film takes away
  float beads;   // drops standing on it, for paint and metal
  float scale;   // a place on it times this is in the units of the board
};
${waterNoiseGlsl}${waterRingsGlsl}${waterStreaksGlsl}${waterBeadsGlsl}${waterNeighboursGlsl}
`

/** Runs once colour, roughness, metalness and normal are all known, whatever set them. */
export const waterSurface = /* glsl */ `
float waterPond = 0.;
vec2 waterSlope = vec2(0.);
float waterLip = 0.;
float waterRun = 0.;
float waterDamp = 0.;
vec2 waterPixel = fwidth(vWaterPlace.xz);
if (uRainwater.x + uRainwater.y > .002) {
  vec3 waterUp = viewMatrix[1].xyz;
  float waterRise = dot(nonPerturbedNormal, waterUp);
  WaterGround ground = waterGround(vWaterPlace, vWaterFace, waterRise);
  float film = uRainwater.x * ground.open * mix(smoothstep(-.4, 0., waterRise) * .6, 1., smoothstep(0., .5, waterRise));
  float rim = 0.;
  if (uWaterGrade > .5) {
    vec2 plan = vWaterPlace.xz * ground.scale;
    float footprint = max(waterPixel.x, waterPixel.y) * ground.scale;
    float room = ground.room * ground.open * smoothstep(.93, .985, waterRise);
    if (room > .01 && uRainwater.y > .002) {
      float over = waterHollows(plan) + ground.low - mix(.75, .38, uRainwater.y);
      float edge = .012 + footprint * .6;
      waterPond = smoothstep(-edge, edge, over) * room;
      rim = smoothstep(-.09, 0., over) * room * smoothstep(0., .1, uRainwater.y);
      if (waterPond > .01) waterSlope = waterRings(plan, footprint, uRainwater.z, uRainwater.w);
      // the edge of the water curves, which catches a line of light round it
      if (uWaterGrade > 1.5) waterLip = smoothstep(-.004, .012, over) * smoothstep(.034, .012, over);
      // deeper water shows less of the ground
      diffuseColor.rgb *= 1. - waterPond * (.12 + .36 * smoothstep(0., .25, over));
      totalEmissiveRadiance *= 1. - .35 * waterPond;
    }
    if (uWaterGrade > 1.5 && film > .01 && abs(waterRise) < .5) {
      vec2 side = normalize(vec2(-vWaterFace.z, vWaterFace.x) + 1e-5);
      vec2 run = waterStreaks(dot(vWaterPlace.xz, side) * ground.scale * 9., vWaterPlace.y * ground.scale, uRainwater.w);
      run *= film * (1. - smoothstep(.04, .09, footprint)) * ground.shine;
      waterRun = run.y;
      vec2 tilt = side * run.x;
      normal = normalize(normal + mat3(viewMatrix) * vec3(tilt.x * vWaterTurn.x - tilt.y * vWaterTurn.y, 0., tilt.x * vWaterTurn.y + tilt.y * vWaterTurn.x) * .35);
      diffuseColor.rgb *= 1. - .22 * run.y;
      roughnessFactor *= 1. - .6 * run.y;
    }
    if (ground.beads > 0.) {
      vec3 facing = abs(vWaterFace);
      vec2 flat2 = facing.y > max(facing.x, facing.z) ? vWaterPlace.xz : facing.x > facing.z ? vWaterPlace.zy : vWaterPlace.xy;
      float bead = waterBeads(flat2 * ground.beads, film) / ground.beads;
      vec3 bent = waterBend(vViewPosition, normal, bead);
      float seen = film * (1. - smoothstep(.15, .5, length(fwidth(flat2)) * ground.beads));
      normal = normalize(mix(normal, bent, seen));
      roughnessFactor = mix(roughnessFactor, .08, seen * step(1e-5, bead));
    }
  }
  float damp = waterDamp = max(film, rim);
  diffuseColor.rgb *= 1. - ground.soak * damp;
  roughnessFactor *= 1. - ground.shine * damp;
  roughnessFactor = mix(roughnessFactor, .03, waterPond);
  metalnessFactor *= 1. - waterPond;
  vec3 waterFlat = vec3(waterSlope.x * vWaterTurn.x - waterSlope.y * vWaterTurn.y, 0., waterSlope.x * vWaterTurn.y + waterSlope.y * vWaterTurn.x) * .5;
  normal = normalize(mix(normal, waterUp + mat3(viewMatrix) * waterFlat, waterPond));
}
`

/**
 * Real water mirrors only a fiftieth of what is straight above it. From the steep view of a phone that would be a dark
 * stain, so a puddle gives back as much of the sky as the lake round the board does.
 */
export const waterMirror = /* glsl */ `
// seen from above, sun on wet stone is a grey glare that hides the icons; from the side it is the glint one expects
reflectedLight.directSpecular *= 1. - .8 * waterDamp * smoothstep(.45, .75, dot(normal, normalize(vViewPosition)));
if (waterPond > .001) {
  vec3 waterAt = cameraPosition - inverseTransformDirection(vViewPosition, viewMatrix) * length(vViewPosition);
  vec3 waterRay = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
  vec3 mirrored = waterNeighbours(waterAt, waterRay, radiance) * (1. + 2.6 * dot(waterSlope, vec2(.6, -.8)) + .3 * waterLip);
  float share = (.32 + .68 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.)) * waterPond;
  reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, mirrored * share, waterPond);
  reflectedLight.directDiffuse *= 1. - share;
  reflectedLight.indirectDiffuse *= 1. - share;
}
`
