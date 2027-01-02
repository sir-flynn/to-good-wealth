import type { ReactNode } from 'react'
import type { GameState, Player } from '../../../net/protocol'
import type { Lying } from '../places'

export interface FaceProps { state: GameState; me: Player; lies: Lying }

/** What one of a player's things shows while it is closed. */
export interface Face {
  /** Its name and figure, as they are read out: "Bank book, £640,000". */
  nameOf: (state: GameState, me: Player) => string
  Shown: (props: FaceProps) => ReactNode
}
