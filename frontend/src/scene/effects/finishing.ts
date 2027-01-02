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
 * `what` is missing for as long as it does not come: for the first picture that is the whole board.
 * A level is shown only once this has settled, so that no picture is ever drawn without its finish.
 */
export async function fetchFinish(wanted: Pick<Finishes, 'ao' | 'bloom' | 'antialias'>, what = 'finish'): Promise<void> {
  if (!finishes(wanted)) return
  const [{ composeFinish }, smoother] = await untilThere(what, () => Promise.all([import('./composeFinish'), wanted.antialias === 'smaa' ? import('./smoother') : null]))
  fetched.compose = composeFinish
  if (smoother) fetched.Smoother = smoother.Smoother
}
