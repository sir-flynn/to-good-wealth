import type { PlanPoint } from '../../sculpt/prism'

export const CHURCH_Z = -0.08
/** Half the length and half the width of the arms: an equal-armed cross. */
export const REACH = 0.6
export const ARM = 0.265

export function cross(reach: number, arm: number): PlanPoint[] {
  const r = reach
  const a = arm
  return ([[a, r], [a, a], [r, a], [r, -a], [a, -a], [a, -r], [-a, -r], [-a, -a], [-r, -a], [-r, a], [-a, a], [-a, r]] as const)
    .map(([x, z]) => [x, z + CHURCH_Z])
}

export interface Face {
  x: number
  z: number
  angle: number
  width: number
  /** The end of an arm, rather than one of its flanks. */
  isEnd: boolean
  /** Which arm it belongs to: 0 front, then anticlockwise from above. */
  arm: number
}

/** The twelve wall faces of a cross-shaped building. */
export const FACES: Face[] = [0, 1, 2, 3].flatMap((arm) => {
  const turn = (arm * Math.PI) / 2
  const place = (x: number, z: number, angle: number, width: number, isEnd: boolean): Face => ({
    x: x * Math.cos(turn) + z * Math.sin(turn), z: z * Math.cos(turn) - x * Math.sin(turn) + CHURCH_Z, angle: angle + turn, width, isEnd, arm,
  })
  const flank = REACH - ARM
  return [
    place(0, REACH, 0, ARM * 2, true),
    place(ARM, ARM + flank / 2, Math.PI / 2, flank, false),
    place(-ARM, ARM + flank / 2, -Math.PI / 2, flank, false),
  ]
})
