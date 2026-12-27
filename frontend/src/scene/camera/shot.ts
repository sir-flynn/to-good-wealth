import type { Insets, View } from './framing'

/** Where the introductory reel stands the camera, in place of the usual framing. */
export interface Shot {
  view: View
  /** What is in front of the picture. */
  insets: Insets
  /** Pixels at the top of the window to leave to the sky. */
  headroom?: number
  /** The edges of the part of the window where fireworks look best, if that is not all of what is clear. */
  fireworks?: Insets
  /** How long it takes to get there. */
  seconds: number
  /** Goes along with a piece on the move. */
  follow?: boolean
  /** The share of the distance to close each second, once there. */
  creep?: number
}

/** What the camera has to keep the subject clear of. */
export const cameraInsets = ({ insets, headroom = 0 }: Shot): Insets => ({ ...insets, top: Math.max(insets.top, headroom) })

/** Where to celebrate: a shot knows what stands in front of it, and otherwise the panels of the screen do. */
export const displayInsets = (shot: Shot | null, screen: Insets): Insets => shot?.fireworks ?? shot?.insets ?? screen
