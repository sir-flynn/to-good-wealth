import { create } from 'zustand'
import type { Told } from '../logic/telling'

const KEY = 'tgw-tips'

/** What somebody new is told, each once on a device. */
export type TipId = 'steps' | 'deal' | 'loan' | 'board'

interface Kept {
  /** Turned off by the player. */
  off: boolean
  /** Where each was told, so that a reload does not take it away, or `true` once there is no need of it. */
  told: Partial<Record<TipId, Told | true>>
}

/** Storage throws in some private windows, where the worst that can happen is being told again in the next game. */
function recall(): Kept | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Kept> | null
    return kept && { off: kept.off === true, told: kept.told && typeof kept.told === 'object' ? kept.told : {} }
  } catch {
    return null
  }
}

export const useTips = create<Kept>()(() => recall() ?? { off: false, told: {} })

/** Starts from what is stored by now, since another tab may be another player. */
function keep(change: (kept: Kept) => Partial<Kept>) {
  const kept = recall() ?? useTips.getState()
  const next = { ...kept, ...change(kept) }
  useTips.setState(next)
  try {
    localStorage.setItem(KEY, JSON.stringify({ off: next.off, told: next.told }))
  } catch {
    // Nothing to do: see recall.
  }
}

export const noteTold = (id: TipId, told: Told | true) => keep((kept) => ({ told: { ...kept.told, [id]: told } }))

/** Turning them on again begins them again, or there might be none left to see. */
export const setTips = (on: boolean) => keep(() => (on ? { off: false, told: {} } : { off: true }))
