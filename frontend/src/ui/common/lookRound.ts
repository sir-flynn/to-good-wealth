import { lookBack, lookWide } from '../../scene/store'

/** Back to the board as it is played, from the whole bay or from whatever they have gone to look at, or else the whole bay. */
export function lookRound(out: boolean) {
  if (out) lookBack()
  lookWide(!out)
}
