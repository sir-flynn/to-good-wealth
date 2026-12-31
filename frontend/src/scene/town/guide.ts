import { create } from 'zustand'

interface Guide {
  /** The towns stand, and can be gone to. */
  open: boolean
  /** Whose town the camera is at, or on its way to. */
  at: string | null
  /** They went there of their own accord, so they may look round and stay. */
  asked: boolean
  /** They are being told, once, that they can go back and look closer. */
  hint: boolean
  /** Something has happened that they were not taken to see. */
  missed: { playerId: string; block: number | null } | null
  /** There are none yet, as this window does not show them until somebody asks. Then they come. */
  toCome: boolean
  /** Where somebody has asked to go, who is taken there as soon as it stands. */
  wish: { playerId: string; block: number | null } | null
}

/** What the page knows of the towns: it says who is being visited, and asks to be taken there. */
export const useGuide = create<Guide>()(() => ({ open: false, at: null, asked: false, hint: false, missed: null, toCome: false, wish: null }))

interface Coach { go(playerId: string, block: number | null): boolean; home(): void }
/** Whatever moves the camera, while there are towns to go to. */
export const coach: { current: Coach | null } = { current: null }

/** Takes this player to somebody's town, unless the table wants them. Nobody else is told. */
export const visitTown = (playerId: string, block: number | null = null) => {
  if (coach.current) return coach.current.go(playerId, block)
  if (!useGuide.getState().toCome) return false
  useGuide.setState({ wish: { playerId, block } })
  return true
}
export const leaveTown = () => coach.current?.home()
