import { create } from 'zustand'

/** What the board may leave out of a picture while a journey passes over it. Whoever changes these puts them back. */
export const thrift = {
  /** Whether the sea takes a new reflection. */
  reflection: true,
  /** Whether the graphics card has something to make ready, for which a board at rest can wait a little between pictures. */
  busy: false,
}

interface Dots {
  /** How long each side of the board's picture is, beside its usual size. Below 1 its edges are not smoothed again either. */
  side: number
  /** The same for a card that cannot keep up with all of its dots: see settings/LowResolution. It counts on top of the other, and edges stay as smooth. */
  kept: number
  /** Whether more may still be let go of, so that nothing is known yet of how the card copes with the level. */
  settling: boolean
}
/** Set only before something moves and once it has come to rest, for every picture the finishing passes draw on is then made again. */
export const useDots = create<Dots>(() => ({ side: 1, kept: 1, settling: false }))
