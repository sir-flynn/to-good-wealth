import type { Ground } from './wetten'

const prop = (name: string, { soak, shine, beads }: { soak: number; shine: number; beads: number }): Ground => ({
  name,
  glsl: /* glsl */ `
WaterGround waterGround(vec3 place, vec3 face, float rise) {
  return WaterGround(1., 0., 0., ${soak.toFixed(3)}, ${shine.toFixed(3)}, ${beads.toFixed(1)}, 1.5);
}`,
})

/** Paint, metal and ivory take no water in: it stands on them in drops. Smaller things need smaller drops. */
export const wetPiece = prop('piece', { soak: 0.1, shine: 0.45, beads: 30 })
export const wetGlobe = prop('globe', { soak: 0.12, shine: 0.45, beads: 26 })
/** Water running down a pane shows as brighter threads in it. */
export const wetGlass: Ground = {
  ...prop('glass', { soak: 0, shine: 0.5, beads: 0 }),
  after: 'diffuseColor.a = min(diffuseColor.a + .3 * waterRun, 1.);',
}
