import { crossing, ringCanal } from './canal'
import { sandyBay, strand } from './fishing'
import { finish } from './finish'
import { picture } from './fromAbove'
import { crescent, gardenSquare } from './garden'
import { basin, longQuay } from './harbour'
import { mount, terraces } from './hill'
import { highStreet, marketSquare } from './market'
import { readPlan } from '../../../src/scene/town/plans/file'

/** Two plans of each character. The file of each is called by its character and its number. */
export const SKETCHES = {
  'harbour-1': basin, 'harbour-2': longQuay, 'hill-1': terraces, 'hill-2': mount, 'canal-1': crossing, 'canal-2': ringCanal,
  'garden-1': crescent, 'garden-2': gardenSquare, 'fishing-1': strand, 'fishing-2': sandyBay, 'market-1': marketSquare, 'market-2': highStreet,
}

export function make(id: keyof typeof SKETCHES) {
  const { file, problems, covered } = finish(SKETCHES[id]())
  return { problems, covered, json: JSON.stringify(file), picture: () => picture(readPlan(file), 5) }
}
