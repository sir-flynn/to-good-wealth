import { usePlaces } from '../table/usePlaces'

/** Where a paper has the least room. `beside`: its words stand beside the figures and answers, and not over them. `low`: figures that can wait go among the words, so that the card's own words are seen first. `least`: even what the buttons say as well is left to them. `narrow`: an emblem would leave no room for the title. */
export function useTight() {
  const { places: { form }, width, height } = usePlaces()
  const beside = form === 'side'
  return { beside, low: beside || height < 700, least: beside || height < 640, narrow: beside && width < 740 }
}
