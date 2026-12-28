import { HOLLOWS_SPAN } from '../hollows'
import { waterBeadsGlsl } from './beads'
import { waterNeighboursGlsl } from './neighbours'
import { waterNoiseGlsl } from './noise'
import { waterReflectionGlsl } from './reflection'
import { waterRingsGlsl } from './rings'
import { waterStreaksGlsl } from './streaks'

export const waterVertexHead = /* glsl */ `
varying vec3 vWaterPlace;
varying vec3 vWaterFace;
#if WATER_GRADE > 0
varying vec2 vWaterTurn;
#endif
`

export const waterVertexBody = /* glsl */ `
vWaterPlace = position;
vWaterFace = normal;
#if WATER_GRADE > 0
// a die can land with its own x axis bolt upright, which points no way at all across the ground
vWaterTurn = normalize(modelMatrix[0].xz + vec2(1e-6, 0.));
#endif
`

/** What a kind of surface says about itself, and the tools it may say it with. */
export const waterHead = /* glsl */ `
uniform vec4 uRainwater;
uniform vec3 uWindowLight, uSkyline;
uniform sampler2D uHollows;
varying vec3 vWaterPlace;
varying vec3 vWaterFace;
struct WaterGround {
  float open;    // 0 under a roof, 1 under the sky
  float room;    // 0 to 1: how much standing water it can hold
  float low;     // added to the hollows: above 0 fills early, below 0 late
  float soak;    // how much it darkens
  float shine;   // how much of its roughness the film takes away, and how clear a coat it lays
  float beads;   // drops standing on it, for paint and metal
  float scale;   // a place on it times this is in the units of the board
};
${waterNoiseGlsl}
#if WATER_GRADE > 0
varying vec2 vWaterTurn;
/** From the model's own directions to the lens's, for anything that stands upright. */
vec3 waterToView(vec3 way) {
  return mat3(viewMatrix) * vec3(way.x * vWaterTurn.x - way.z * vWaterTurn.y, way.y, way.x * vWaterTurn.y + way.z * vWaterTurn.x);
}
${waterRingsGlsl}${waterBeadsGlsl}${waterNeighboursGlsl}
#endif
#if WATER_GRADE > 1
${waterStreaksGlsl}${waterReflectionGlsl}
#endif
`

/** Runs once colour, roughness, metalness and normal are all known, whatever set them. */
export const waterSurface = /* glsl */ `
float waterPond = 0.;
vec2 waterSlope = vec2(0.);
float waterLip = 0.;
float waterRun = 0.;
float waterDamp = 0.;
float waterGloss = 0.;
float waterLevel = 0.;
vec2 waterPixel = vec2(0.);
if (uRainwater.x + uRainwater.y > .002) {
  // asked for here, since a graphics card can only compare neighbouring pixels that are all doing the same thing
  waterPixel = fwidth(vWaterPlace.xz);
  vec3 waterAcross = dFdx(-vViewPosition), waterDown = dFdy(-vViewPosition), waterUp = viewMatrix[1].xyz;
  waterLevel = dot(nonPerturbedNormal, waterUp);
  WaterGround ground = waterGround(vWaterPlace, vWaterFace, waterLevel);
  waterGloss = ground.shine;
  float film = uRainwater.x * ground.open * mix(smoothstep(-.4, 0., waterLevel) * .6, 1., smoothstep(0., .5, waterLevel));
  float rim = 0.;
#if WATER_GRADE > 0
  // below the lake is the eye of its mirror, which sees none of this but the walls
  if (cameraPosition.y > 0.) {
    vec2 plan = vWaterPlace.xz * ground.scale;
    float footprint = max(waterPixel.x, waterPixel.y) * ground.scale;
    float room = ground.room * ground.open * smoothstep(.93, .985, waterLevel);
    float over = -1.;
    if (uRainwater.y > .002) over = textureGrad(uHollows, plan / ${HOLLOWS_SPAN}., dFdx(plan) / ${HOLLOWS_SPAN}., dFdy(plan) / ${HOLLOWS_SPAN}.).r + ground.low - mix(.75, .36, uRainwater.y);
    // clean at the edge however near it is
    vec2 climb = vec2(dFdx(over), dFdy(over));
    float steps = abs(climb.x) + abs(climb.y), edge = clamp(steps, .002, .05);
    if (over > -.1 && room > .01) {
      waterPond = smoothstep(-edge, edge, over) * room;
      rim = smoothstep(-.09, 0., over) * room * smoothstep(0., .1, uRainwater.y);
      if (waterPond > .01) waterSlope = waterRings(plan, footprint, uRainwater.z, uRainwater.w);
      // deeper water shows less of the ground
      diffuseColor.rgb *= 1. - waterPond * (.3 + .4 * smoothstep(0., .2, over));
      totalEmissiveRadiance *= 1. - .35 * waterPond;
#if WATER_GRADE > 1
      if (waterPond > .01) {
        // the edge of the water is rounded like a drop's, which bends what it mirrors into a line of light. From afar
        // only the light is drawn, a pixel wide, and not in the joints and gaps, where it would break up into dots
        float near = 1. - smoothstep(.007, .02, footprint);
        float line = max(.009, footprint * mix(2.2, 1.3, near)), inwards = over * footprint / max(steps, footprint * .4);
        waterLip = smoothstep(line, line * .4, abs(inwards - line * .6)) * mix(.6 * smoothstep(3., 1.5, steps / footprint), .009 / line, near);
        waterUp = waterBend(waterAcross, waterDown, waterUp, climb * max(0., 1. - max(over, 0.) / .04) * near * .45 / ground.scale);
      }
#endif
    }
#if WATER_GRADE > 1
    // threads of water thinner than a pixel are not worth working out
    if (film > .01 && abs(waterLevel) < .94 && footprint < .06) {
      vec2 side = normalize(vec2(-vWaterFace.z, vWaterFace.x) + 1e-5);
      vec2 run = waterStreaks(dot(vWaterPlace.xz, side) * ground.scale * 5.5, vWaterPlace.y * ground.scale, uRainwater.w);
      run *= film * (1. - smoothstep(.025, .06, footprint)) * ground.shine;
      waterRun = run.y;
      vec2 tilt = side * run.x;
      normal = normalize(normal + waterToView(vec3(tilt.x, 0., tilt.y)) * .35);
      diffuseColor.rgb *= 1. - .22 * run.y;
      roughnessFactor *= 1. - .6 * run.y;
    }
#endif
    if (ground.beads > 0.) {
      vec3 facing = abs(vWaterFace);
      vec2 flat2 = facing.y > max(facing.x, facing.z) ? vWaterPlace.xz : facing.x > facing.z ? vWaterPlace.zy : vWaterPlace.xy;
      float bead = waterBeads(flat2 * ground.beads, film) / ground.beads;
      vec3 bent = waterBend(waterAcross, waterDown, normal, vec2(dFdx(bead), dFdy(bead)));
      float seen = film * (1. - smoothstep(.15, .5, length(fwidth(flat2)) * ground.beads));
      normal = normalize(mix(normal, bent, seen));
      roughnessFactor = mix(roughnessFactor, .08, seen * step(1e-5, bead));
    }
  }
#endif
  waterDamp = max(film, rim);
  diffuseColor.rgb *= 1. - ground.soak * waterDamp;
  roughnessFactor *= 1. - ground.shine * waterDamp;
#if WATER_GRADE > 0
  roughnessFactor = mix(roughnessFactor, .03, waterPond);
  metalnessFactor *= 1. - waterPond;
  normal = normalize(mix(normal, waterUp + waterToView(vec3(waterSlope.x, 0., waterSlope.y)) * .5, waterPond));
#endif
}
`
