import type { Box } from './places'
import type { Laid } from './usePlaces'

/** For a sheet that leaves the board in view, as what it changes is seen there: at the right, and on an upright phone at the foot. */
export function besidePicture({ width, height, places: { form, sheet } }: Laid): Box {
  if (form === 'laptop') return [width - 492, 72, width - 32, height - 32]
  return form === 'side' ? [Math.max(0, width - 580), 0, width, height] : [sheet[0], Math.round(height * 0.32), sheet[2], height]
}
