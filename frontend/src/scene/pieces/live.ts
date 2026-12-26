import { Vector3 } from 'three'

/** Where the piece on the move is right now. Written and read inside the frame loop, so it never renders React. */
export const live = { travelling: false, position: new Vector3() }
