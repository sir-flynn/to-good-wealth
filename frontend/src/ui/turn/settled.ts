import { create } from 'zustand'
import type { GameState, Missed, Residency } from '../../net/protocol'

/** What the player has read or decided that the server need not know, by a key that goes out of date when there is something new. */
export const useSettled = create(() => ({ missed: '', stay: '' }))

export const missedKey = ({ code }: GameState, { turns, offers, settled = [], before, after }: Missed) => [code, turns, offers.length, settled.length, before, after].join()

/** Staying on holds until there is another month to judge. */
export const stayKey = ({ code }: GameState, { place, months }: Residency) => [code, place.name, months.length].join()
