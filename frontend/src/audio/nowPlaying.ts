import { create } from 'zustand'

interface NowPlaying {
  /** The name of the track being heard, or null in silence. */
  title: string | null
  /** Whether there is anything else to skip to. */
  hasNext: boolean
}

export const useNowPlaying = create<NowPlaying>()(() => ({ title: null, hasNext: false }))
