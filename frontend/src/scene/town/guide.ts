import { create } from 'zustand'
import { useGame } from '../../net/store'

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
  /** There are none yet, as this window does not show them until somebody asks. Then they come. */
  toCome: boolean
  /** Where somebody has asked to go, who is taken there as soon as it stands. */
  wish: { playerId: string; block: number | null } | null
  /** Where somebody asked to go who could not be taken there, as the towns could not be had. */
  failed: { playerId: string; block: number | null } | null
  /** How often anybody has asked while there were none. What could not be fetched is asked for again each time. */
  asks: number
}

/** What the page knows of the towns: it says who is being visited, and asks to be taken there. */
export const useGuide = create<Guide>()(() => ({ open: false, at: null, asked: false, hint: false, missed: null, out: false, refused: null, toCome: false, wish: null, failed: null, asks: 0 }))

export const CUT_OFF = 'The connection is lost.'
const isCutOff = ({ status }: { status: string }) => status !== 'open'

/** Why nobody can be taken to a town just now, in words, or null. Before there are any, nothing else would say that the connection is lost. */
export function useRefusal() {
  const cutOff = useGame(isCutOff)
  const refused = useGuide((s) => s.refused)
  return cutOff ? CUT_OFF : refused
}

/** The bar with the way to one's own town. A key that is pressed on its button is meant for that. */
export const TOWN_BAR = 'town-bar'

interface Coach { go(playerId: string, block: number | null): boolean; home(): void }
/** Whatever moves the camera, while there are towns to go to. */
export const coach: { current: Coach | null } = { current: null }

/** Takes this player to somebody's town, unless the table wants them. Nobody else is told. */
export const visitTown = (playerId: string, block: number | null = null) => {
  if (coach.current) return coach.current.go(playerId, block)
  const { toCome, asks } = useGuide.getState()
  if (!toCome || isCutOff(useGame.getState())) return false
  useGuide.setState({ wish: { playerId, block }, failed: null, asks: asks + 1 })
  return true
}

/** The towns, or what takes anybody there, could not be fetched or never stood. Whoever was waiting is told, and may ask again. */
export const giveUp = () => useGuide.setState(({ wish, failed }) => ({ wish: null, failed: wish ?? failed }))

export const leaveTown = () => coach.current?.home()
