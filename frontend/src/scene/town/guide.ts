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
  /** The camera is somewhere between a town and the board, so a town in the picture is not there to be pressed. */
  out: boolean
  /** Why nobody can be taken to a town just now, in words, or null. */
  refused: string | null
}

/** What the page knows of the towns: it says who is being visited, and asks to be taken there. */
export const useGuide = create<Guide>()(() => ({ open: false, at: null, asked: false, hint: false, missed: null, out: false, refused: null }))

/** The bar with the way to one's own town. A key that is pressed on its button is meant for that. */
export const TOWN_BAR = 'town-bar'

interface Coach { go(playerId: string, block: number | null): boolean; home(): void }
/** Whatever moves the camera, while there are towns to go to. */
export const coach: { current: Coach | null } = { current: null }

/** Takes this player to somebody's town, unless the table wants them. Nobody else is told. */
export const visitTown = (playerId: string, block: number | null = null) => coach.current?.go(playerId, block) ?? false
export const leaveTown = () => coach.current?.home()
