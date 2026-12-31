export interface Circumstances {
  /** Whether this build has a map of the whole world. */
  there: boolean
  /** The player wants no movement, so there will be no journey, and stills are shown instead. */
  reducedMotion: boolean
  /** The browser has been asked to spare its connection. */
  savesData: boolean
  /** There is no graphics card, or the one there is has given up once already. */
  noCard: boolean
}

/** Whether anything of the world may be fetched without being asked for. */
export const mayFetchWorld = ({ there, reducedMotion, savesData, noCard }: Circumstances) => there && !reducedMotion && !savesData && !noCard

type Connection = Navigator & { connection?: { saveData?: boolean } }
export const savesData = () => Boolean((navigator as Connection).connection?.saveData)
