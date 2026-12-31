import type { GameState, Landmark, LandmarkId } from '../../net/protocol'

/** Whether a landmark is working for everybody. */
export const isFinished = ({ landmarks = [] }: Pick<GameState, 'landmarks'>, id: LandmarkId): boolean => landmarks.some((landmark) => landmark.id === id && Boolean(landmark.done))

/** Those that parts can be bought of today. */
export const onOffer = ({ landmarks = [] }: Pick<GameState, 'landmarks'>): Landmark[] => landmarks.filter(({ open }) => open)
