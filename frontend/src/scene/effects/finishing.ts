import type { composeFinish } from './composeFinish'
import type { Preset } from '../../settings/presets'
import { untilThere } from '../../spare'

export type Finishes = Pick<Preset, 'ao' | 'bloom' | 'antialias' | 'oversample' | 'lighting' | 'samples'>
export type Finish = ReturnType<typeof composeFinish>

export const finishes = ({ ao, bloom, antialias }: Pick<Finishes, 'ao' | 'bloom' | 'antialias'>) => Boolean(ao || bloom) || antialias !== 'none'

/** The finish of the level that the scene is made for, for whoever prepares its shaders. Null on the lowest level, which has none. */
export const finishing: { next: Finish | null } = { next: null }

/** The code of the finishing passes, as far as it has been fetched. */
export const fetched: { compose?: typeof composeFinish; Smoother?: typeof import('./smoother').Smoother } = {}

/**
 * Fetches what the finish of a level needs: nothing on the lowest, and only where edges are smoothed once more the large pictures for that.
 * A level is shown only once this has settled, so that no picture is ever drawn without its finish.
 */
export async function fetchFinish(wanted: Pick<Finishes, 'ao' | 'bloom' | 'antialias'>): Promise<void> {
  if (!finishes(wanted)) return
  const [{ composeFinish }, smoother] = await untilThere('finish', () => Promise.all([import('./composeFinish'), wanted.antialias === 'smaa' ? import('./smoother') : null]))
  fetched.compose = composeFinish
  if (smoother) fetched.Smoother = smoother.Smoother
}
