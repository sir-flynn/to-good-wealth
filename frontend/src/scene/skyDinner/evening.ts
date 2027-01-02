import { create } from 'zustand'
import { drawsInSoftware } from '../../settings/device'
import { useSettings } from '../../settings/store'
import { director } from '../camera/director'
import type { Insets } from '../camera/framing'
import { useBoard } from '../store'
import { savesData } from '../world/allowed'

/** `making`: the scene is being built, and the board is still in view. From `up` to `home` the picture is away from the board. */
export type DinnerStage = 'making' | 'up' | 'table' | 'after' | 'home'

interface Evening {
  /** The scene may be fetched: an invitation has come, or somebody is going. */
  wanted: boolean
  /** Whose invitation this player has gone on. Null at the board. */
  id: string | null
  stage: DinnerStage | null
  /** Pressed on the way up: to be at the table at once. */
  skip: boolean
  /** To be home at once, from any stage. */
  hurry: boolean
  /** It could not be made, so the page shows a picture. It stays until somebody sets off again. */
  failed: boolean
  /** The graphics card has given up there, so nobody goes again. */
  lost: boolean
  /** What the page has over the picture. */
  cover: Insets | null
}

/** Whether this player is at dinner, for the page and the scene alike. The game goes on without the picture, and nobody else is told. */
export const useEvening = create<Evening>()(() => ({ wanted: false, id: null, stage: null, skip: false, hurry: false, failed: false, lost: false, cover: null }))

/** How it is at the board. */
const AT_HOME = { id: null, stage: null, skip: false, hurry: false, cover: null } as const

/** Whoever has waited this long for the lift gets a picture instead. */
export const PATIENCE_MS = 15_000
let patience: ReturnType<typeof setTimeout> | undefined

/** An invitation has come, so the scene may be fetched. Nothing is built or drawn. */
export function prepareDinner(): void {
  if (!useEvening.getState().wanted && wayToDinner() === 'fly') useEvening.setState({ wanted: true })
}

/** Takes this player there. False if it cannot be: see `wayToDinner`, or something has the camera. */
export function goToDinner(id: string): boolean {
  if (useEvening.getState().stage || wayToDinner() === 'still' || !director.free) return false
  useEvening.setState({ ...AT_HOME, wanted: true, id, stage: 'making', failed: false })
  clearTimeout(patience)
  patience = setTimeout(() => { if (useEvening.getState().stage === 'making') endEvening({ failed: true }) }, PATIENCE_MS)
  return true
}

/** They are seated, and the reply is there to read: the last slow look, and then home by itself. */
export function satDown(): void {
  if (useEvening.getState().stage === 'table') useEvening.setState({ stage: 'after' })
}

/** To be at the table at once. Only on the way up. */
export function skipToTable(): void {
  if (useEvening.getState().stage === 'up') useEvening.setState({ skip: true })
}

/** Home, at once, from any stage. While it is made: never mind. */
export function leaveDinner(): void {
  const { stage } = useEvening.getState()
  if (stage === 'making') endEvening()
  else if (stage) useEvening.setState({ hurry: true })
}

/** What the page has over the picture, which is framed beside it. */
export function setDinnerCover(cover: Insets | null): void {
  useEvening.setState({ cover })
}

/** For the scene alone: the board is drawn again, or the evening never began. Once more without harm. */
export function endEvening(how: Partial<Pick<Evening, 'failed' | 'lost'>> = {}): void {
  clearTimeout(patience)
  useEvening.setState({ ...AT_HOME, wanted: false, ...how })
}

export const isAwayAtDinner = ({ stage }: Evening): boolean => stage !== null && stage !== 'making'

/** By the lift, or in a picture: with less motion, a line to be spared, no picture of the board, or a card that is not there or has given up. */
export const wayToDinner = (): 'fly' | 'still' =>
  useSettings.getState().reducedMotion || savesData() || useBoard.getState().picture === 'failed' || useEvening.getState().lost || drawsInSoftware() ? 'still' : 'fly'
