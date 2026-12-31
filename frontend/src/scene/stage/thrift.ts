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
}
/** Set only before something moves and once it has come to rest, for every picture the finishing passes draw on is then made again. */
export const useDots = create<Dots>(() => ({ side: 1 }))
