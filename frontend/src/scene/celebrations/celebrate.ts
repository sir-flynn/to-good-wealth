import type { Celebration } from './celebration'

interface Host { play(celebration: Celebration): void; clear(): void }

/** Whatever is drawing the board, once it is. */
export const host: { current: Host | null } = { current: null }

/** Sets off a celebration now, for whoever is looking on. Does nothing while no board is drawn. */
export const celebrate = (celebration: Celebration) => host.current?.play(celebration)

/** Puts out everything still going, for a scene that jumps to another moment. */
export const clearCelebrations = () => host.current?.clear()
