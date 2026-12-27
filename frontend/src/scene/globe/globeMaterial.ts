import { MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import type { Preset } from '../../settings/quality'
import { closeUp } from '../board/closeUp'
import type { Pictures } from '../textures/sets'

/** The finest globe is varnished: hills and coasts stand out under a smooth clear coat. */
export function createGlobeMaterial(surface: Preset['surface'], pictures: Pictures): MeshStandardMaterial {
  if (surface === 'plain') return new MeshStandardMaterial({ ...pictures, roughness: 0.55 })
  if (surface === 'fine') return new MeshStandardMaterial({ ...pictures, bumpScale: 1.2, roughness: 0.8 })
  const varnished = new MeshPhysicalMaterial({ ...pictures, roughness: 0.8, clearcoat: 0.55, clearcoatRoughness: 0.16 })
  return closeUp(varnished, { depth: 0.014 })
}
