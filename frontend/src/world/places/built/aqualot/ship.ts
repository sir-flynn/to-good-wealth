import type { Spot } from '../../kit/building/Faces'
import { LENGTH, outline } from './lines'

/** Where the middle of the place lies along her, which is the nought of u. */
export const MIDSHIPS = LENGTH / 2
export const COLOURS = { hull: '#e9e6df', house: '#ebe7dc', shade: '#cfcabf', teak: '#ad9070', boot: '#26303a', rim: '#d9d2c4', linen: '#ded5c3', pool: '#58b7c4', steel: '#c9ccce', strip: '#fff0d8', dark: '#1c2227' }

/** The outline of a deck in u and v, all the way round. */
export function deck(...how: Parameters<typeof outline>): Spot[] {
  const own = outline(...how)
  return [...own.map(([x, w]): Spot => [x - MIDSHIPS, -w]), ...own.toReversed().map(([x, w]): Spot => [x - MIDSHIPS, w])]
}

/** Whether there is room for her rails, her furniture and the finest of her curves: everywhere but at Low. */
export const rich = ({ detail }: { detail: { shadows: false | number; garden: string } }) => detail.garden === 'whole' || detail.shadows !== false
