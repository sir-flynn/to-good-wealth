import type { Vector3 } from 'three'

interface Seat { position: Vector3; target: Vector3; shiftX: number; shiftY: number }

/**
 * Set while a journey or a visit to a town has the board's camera, which then moves it and puts it back. Nothing else may touch it meanwhile. `seat` is
 * where the board wants it by now, which may be somewhere else than where it was taken from. Null when it is to go back to just there.
 */
export const loan: { lent: boolean; seat: (() => Seat | null) | null } = { lent: false, seat: null }
