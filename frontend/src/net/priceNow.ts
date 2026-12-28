import type { Dream } from './protocol'

/** What a dream costs today. Its points always go by its full price. */
export const priceNow = ({ price, now }: Pick<Dream, 'price' | 'now'>) => now ?? price
