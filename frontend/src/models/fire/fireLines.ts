import type { SculptureId } from '../dreams/load/loadDream'

/** A level surface that hides the fire from whatever lies on its other side. */
export interface Shade { y: number; z: readonly [from: number, to: number] }

/** One long gas burner running along x, in the units of the sculpture it belongs to. */
export interface FireLine {
  /** The middle of the bed that the flames stand on. */
  at: readonly [x: number, y: number, z: number]
  length: number
  /** Room for the tallest tongue, and for the flames to lean from front to back. */
  height: number
  depth: number
  shades: readonly Shade[]
}

/** Along the sill of the great picture frame, as thirty feet of fire run on the house that it is modelled on. */
export const FRAME_FIRE: FireLine = {
  at: [-0.12, 0.742, 0.022],
  length: 0.85,
  height: 0.13,
  depth: 0.05,
  shades: [
    { y: 0.739, z: [0.002, 0.044] }, // the trough itself
    { y: 0.7, z: [-1.1, 0.066] }, // the sill, and the floor behind it
    { y: 0.99, z: [-1.1, -0.16] }, // the floor above
    { y: 1.42, z: [-1.18, 0.066] }, // the top of the frame, and the roof
  ],
}

/** The sculptures with an open fire. Its trough is part of the sculpture; its flames are drawn live beside it. */
export const FIRE_LINES: Partial<Record<SculptureId, FireLine>> = { starbonne: FRAME_FIRE }
