import type { SpaceKind } from '../../net/protocol'

export type Finish = 'polished' | 'light' | 'honed' | 'dark' | 'deck' | 'base'

export const LAMP = '#ffb469'

const FINISH: Partial<Record<SpaceKind, Finish>> = {
  payday: 'polished', dream: 'polished', splurge: 'deck', visit: 'deck', bill: 'dark', setback: 'dark', redundancy: 'dark',
  market: 'light', company: 'light', giving: 'light', baby: 'light',
}

export const finishOf = (kind: SpaceKind): Finish => FINISH[kind] ?? 'honed'

/** Pale stone takes a dark inlay; everything else takes a pale one. */
export const hasDarkInlay = (kind: SpaceKind) => ['polished', 'light'].includes(finishOf(kind))
