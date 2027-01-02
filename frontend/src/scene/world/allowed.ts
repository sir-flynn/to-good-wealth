export interface Circumstances {
  /** Whether this build has a map of the whole world. */
  there: boolean
  /** The player wants no movement, so there will be no journey, and stills are shown instead. */
  reducedMotion: boolean
  /** The browser has been asked to spare its connection. */
  savesData: boolean
  /** There is no graphics card, or the one there is has given up once already. */
  noCard: boolean
  /** The player has said in the settings that nothing of the world is to be fetched. */
  refused?: boolean
}

/** Whether anything of the world may be fetched without being asked for. */
export const mayFetchWorld = ({ there, reducedMotion, savesData, noCard, refused }: Circumstances) => there && !refused && !reducedMotion && !savesData && !noCard

/** How this player can see the world: not at all, in stills, by flying, or by flying once they have been told that it may be slow. */
export type Way = 'none' | 'still' | 'ask' | 'fly'
export function wayFor(now: Omit<Circumstances, 'noCard'> & { /** Everything is drawn by the processor. */ software: boolean; /** They want it all the same. */ slowly: boolean; lost: boolean }): Way {
  if (!now.there || now.refused) return 'none'
  if (now.reducedMotion || now.savesData || now.lost) return 'still'
  return now.software && !now.slowly ? 'ask' : 'fly'
}

type Connection = Navigator & { connection?: { saveData?: boolean } }
export const savesData = () => Boolean((navigator as Connection).connection?.saveData)
