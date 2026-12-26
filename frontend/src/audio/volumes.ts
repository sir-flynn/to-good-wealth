import type { Choices } from '../settings/defaults'

export interface BusLevels { master: number; music: number; ambience: number; effects: number }

/** Hearing is roughly logarithmic, so squaring makes the middle of a slider sound like the middle. */
const curve = (value: number) => Math.min(1, Math.max(0, value)) ** 2

export const busLevels = (s: Pick<Choices, 'master' | 'music' | 'musicOn' | 'ambience' | 'effects' | 'muted'>): BusLevels => ({
  master: s.muted ? 0 : curve(s.master),
  music: s.musicOn ? curve(s.music) : 0,
  ambience: curve(s.ambience),
  effects: curve(s.effects),
})
