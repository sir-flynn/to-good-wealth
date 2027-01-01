import type { Material } from 'three'
import type { Preset } from '../../settings/quality'
import { digHollows } from './waterUniforms'

/** How much water is drawn: 0 a sheen, 1 puddles and rings, 2 everything. */
const GRADES: Record<Preset['surface'], number> = { plain: 0, fine: 1, finest: 2 }

let grade = 0
/** Held loosely, as many models drop their materials without a word. */
const wet = new Set<WeakRef<Material>>()

export const waterGrade = () => grade

/** Has a material's shader made again whenever the grade changes, for as long as the material is around. */
export function followWaterGrade(material: Material) {
  wet.add(new WeakRef(material))
}

/** Only for a change of level, which prepares its shaders before it is shown. Rain itself never changes a shader. */
export function setWaterGrade(surface: Preset['surface']) {
  if (grade === GRADES[surface]) return
  grade = GRADES[surface]
  if (grade > 0) digHollows()
  for (const held of wet) {
    const material = held.deref()
    if (material) material.needsUpdate = true
    else wet.delete(held)
  }
}

/** For a shader or a picture of another level than the one the page is going over to. Nothing may wait in between. Returns how to give it back. */
export function borrowWaterGrade(surface: Preset['surface']): () => void {
  const usual = grade
  grade = GRADES[surface]
  return () => { grade = usual }
}
