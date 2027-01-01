import type { ReactNode } from 'react'
import type { GameState, Mine } from '../../src/net/protocol'

/** One thing to look at, with a state made up for it. Each piece of the work brings a file of them: moments/<letter>.tsx. */
export interface Drawn {
  /** Short, and the same for good: the picture is called after it. */
  name: string
  state: GameState
  mine?: Mine
  /** Everything on the page. It may be a whole `Table`, or an old part on dusk. */
  show: () => ReactNode
  /** The sizes it is drawn at, as "390x664". All of them, unless it says so. */
  at?: string[]
  /** Something in the sheet has been pressed already, and may have taken the focus with it. */
  pressed?: true
  /** A drawing that it is held against, by size, as tools/table/drawn.mjs has it, and what of it stands elsewhere, with why: by the name of a thing, or of a thing and a size. */
  drawing?: Record<string, string>
  apart?: Record<string, string>
}
