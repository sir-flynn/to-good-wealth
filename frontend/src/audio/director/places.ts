import type { Dream, PlaceCategory } from '../../net/protocol'

/** The background heard while a card shows a real place. */
export const PLACE_SOUNDS: Record<PlaceCategory, string> = {
  restaurant: 'amb-restaurant', hotel: 'amb-hotel', bar: 'amb-bar', club: 'amb-club', harbour: 'amb-harbour',
  airfield: 'amb-airfield', store: 'amb-store', landmark: 'amb-concert-hall',
}

/** The background heard on reaching a dream. */
export const DREAM_SOUNDS: Record<Dream['id'], string> = {
  'vegas-modest': 'amb-pool',
  starbonne: 'amb-pool',
  aqualot: 'amb-yacht',
  'invisible-house': 'amb-high-desert',
  'equestrian-estate': 'amb-stables',
  'finca-cortesin': 'amb-courtyard',
  'grandvenor-house': 'amb-club',
  'queensdown-house': 'amb-stables',
  'young-founders': 'amb-park',
  'race-crew': 'amb-yacht',
  'film-festival': 'amb-harbour',
  'lake-cabin': 'amb-lake',
  'namesake-park': 'amb-park',
  'town-hall': 'amb-harbour',
  'raise-the-roof': 'amb-high-desert',
  'alpine-winter': 'amb-alpine',
  'top-table': 'amb-restaurant',
  'fund-the-cure': 'amb-office',
  'seven-wonders': 'amb-high-desert',
  'ocean-watch': 'amb-yacht',
  'year-of-jets': 'amb-airfield',
  'fairway-tour': 'amb-wind-high',
  'childrens-library': 'amb-library',
  'island-escape': 'amb-lagoon',
  'founders-abroad': 'amb-park',
  'mediterranean-summer': 'amb-harbour',
  'city-farm': 'amb-city-farm',
  'photo-safari': 'amb-savannah',
  'ancient-forest': 'amb-rainforest',
  'stadium-box': 'amb-stadium',
  'ancient-cities': 'amb-desert-morning',
}
