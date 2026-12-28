import type { Ground } from '../../environment/rainwater/wetten'
import { GLOBE, RINGS } from '../layout'
import { ICON_OFFSET, ICON_SHARE } from './geometry'

const glsl = (value: number) => value.toFixed(4)
const { inner, outer } = RINGS

/** Which tile a point of the paving is on, and how far it is from the joints round it and the icon set in it. */
const TILES = /* glsl */ `
/** (distance to the nearest joint, how far inside the clear space round the icon, from 0 to 1). */
vec2 onTile(vec2 p, float pitch, vec2 size) {
  vec2 cell = floor(p / pitch);
  vec2 within = p - (cell + .5) * pitch;
  vec2 joint = pitch * .5 - abs(within);
  // clockwise from the near left corner, as the icons are laid
  float column = cell.x + size.x * .5, row = size.y * .5 - 1. - cell.y;
  vec2 out2 = column < .5 && row < size.y - 1.5 ? vec2(-1., 0.)
    : row > size.y - 1.5 && column < size.x - 1.5 ? vec2(0., -1.)
    : column > size.x - 1.5 && row > .5 ? vec2(1., 0.) : vec2(0., 1.);
  vec2 off = abs(within - out2 * pitch * ${glsl(ICON_OFFSET)}) / (pitch * ${glsl(ICON_SHARE / 2)});
  float corner = pow(pow(off.x, 4.) + pow(off.y, 4.), .25);
  return vec2(min(joint.x, joint.y), 1. - smoothstep(.8, 1.35, corner));
}
`

const LEVELS = /* glsl */ `
  bool inner = abs(place.y - ${glsl(inner.top)}) < .06;
  bool outer = abs(place.y - ${glsl(outer.top)}) < .06 && max(abs(place.x) / ${glsl((outer.across * outer.pitch) / 2)}, abs(place.z) / ${glsl((outer.deep * outer.pitch) / 2)}) < 1.01
    && max(abs(place.x) - ${glsl((outer.across / 2 - 1) * outer.pitch)}, abs(place.z) - ${glsl((outer.deep / 2 - 1) * outer.pitch)}) > -.02;
  vec2 tile = inner ? onTile(place.xz, ${glsl(inner.pitch)}, vec2(${glsl(inner.across)}, ${glsl(inner.deep)}))
    : outer ? onTile(place.xz, ${glsl(outer.pitch)}, vec2(${glsl(outer.across)}, ${glsl(outer.deep)})) : vec2(1., 0.);
`

/**
 * Stone paving. Slabs settle towards their joints, so water gathers there first, and stand a little proud round their icons:
 * water that mirrors the sky between the strokes would hide them from a phone's steep view.
 */
export const wetStone: Ground = {
  name: 'stone',
  glsl: /* glsl */ `${TILES}
WaterGround waterGround(vec3 place, vec3 face, float rise) {
  ${LEVELS}
  float proud = max(place.y - (inner ? ${glsl(inner.top)} : outer ? ${glsl(outer.top)} : 10.), 0.);
  float low = .17 * exp(-tile.x * tile.x / .006) - .05 * smoothstep(.1, .5, tile.x) - .45 * tile.y;
  // joints fill to the brim, kerbs shed whatever falls on them
  if (inner || outer) low += place.y < (inner ? ${glsl(inner.top)} : ${glsl(outer.top)}) - .015 ? .25 : 0.;
  float room = 1. - smoothstep(.004, .012, proud);
  return WaterGround(1., room, low, mix(.46, .36, tile.y), mix(.4, .2, tile.y), 0., 1.);
}`,
}

/** Decking: a sheen on the boards, and water standing in the gaps between them. */
export const wetDecking: Ground = {
  name: 'decking',
  glsl: /* glsl */ `${TILES}
const float BOARDS = 8.;
WaterGround waterGround(vec3 place, vec3 face, float rise) {
  ${LEVELS}
  float gap = abs(fract(vMapUv.y * BOARDS + .5) - .5) / BOARDS;
  float low = mix(-.6, .3, 1. - smoothstep(.006, .014, gap)) - .5 * tile.y;
  return WaterGround(1., 1., low, .36, mix(.4, .2, tile.y), 0., 1.);
}`,
}

/** The round steps under the globe, which are modelled in units of its radius. */
export const wetPlinth: Ground = {
  name: 'plinth',
  glsl: /* glsl */ `
WaterGround waterGround(vec3 place, vec3 face, float rise) {
  return WaterGround(1., 1., -.04, .45, .45, 0., ${glsl(GLOBE.radius)});
}`,
}
