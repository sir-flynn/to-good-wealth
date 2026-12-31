/** What we make up where a map has nothing to stand for the place. */
export type OursKind = 'villa' | 'manor' | 'estate' | 'cabin' | 'yacht' | 'motorboat' | 'sailing' | 'ship' | 'pavilions' | 'camp' | 'jet' | 'barn'
/** These lie on the water. */
export const AFLOAT: readonly OursKind[] = ['yacht', 'motorboat', 'sailing', 'ship']

/** What our own drawing of a place needs that no map tells. */
export interface Told {
  /** As the board calls it, and where it is. */
  name: string
  where: string
  /** How true it is: the real place with buildings of ours, or something invented on ground that suits it. */
  grade: 'setting' | 'plot'
  /** What stands there where the map has nothing to stand for it, or where somebody lives. */
  ours?: OursKind
  /** Somebody's private home has given the idea. Nothing but the ground is shown, and one building we made up. world/sites.json marks the same places for the baker. */
  home?: true
  /** The style its own building is finished in. */
  style?: 'carved' | 'tiers' | 'spire'
  /** How the houses round about look. */
  town?: TownLook
  /** How many of its tall trees are firs. */
  firs?: number
}

/** The colours of walls and roofs, and whether houses have pitched roofs, chimneys and churches with spires, and streets have lamps. */
export interface TownLook { walls: readonly string[]; roofs: readonly string[]; pitched: number; chimneys?: true; spires?: true; lamps?: true }

const STONE: TownLook = { walls: ['#c3ab88', '#b0977a', '#cbb698', '#b99f80'], roofs: ['#5d5a59', '#66615f', '#565457'], pitched: 0.75, chimneys: true, spires: true, lamps: true }
const CITY: TownLook = { ...STONE, walls: ['#cdb897', '#bda384', '#d6c5a6', '#b18e72', '#c4ad8c'], pitched: 0.45 }
const SUNNY: TownLook = { walls: ['#e2d0ae', '#dcbf98', '#e8dcc2', '#d9ab86', '#dfc89d'], roofs: ['#a8694a', '#b27553', '#9a5f45'], pitched: 0.7, spires: true, lamps: true }
const ALPINE: TownLook = { walls: ['#a98a68', '#d3c3a6', '#8f7052', '#c2a884'], roofs: ['#6d655f', '#5b5450', '#777069'], pitched: 1, spires: true, lamps: true }
const DRY: TownLook = { walls: ['#c98f6c', '#d3a17d', '#bd8262'], roofs: ['#a87a5c', '#96694e'], pitched: 0 }
const UPLAND: TownLook = { walls: ['#c9a07c', '#b98d6c', '#d8bd98'], roofs: ['#8b7466', '#9a6a52', '#7c7571'], pitched: 0.9, lamps: true }
const WHITE: TownLook = { ...CITY, walls: ['#d9cdb8', '#cfc0a4', '#c1a88a', '#b99478'], pitched: 0.1, chimneys: undefined }

const setting = (name: string, where: string, more: Partial<Told> = {}): Told => ({ name, where, grade: 'setting', town: STONE, ...more })
const plot = (name: string, where: string, more: Partial<Told> = {}): Told => ({ name, where, grade: 'plot', town: STONE, ...more })
const home = (name: string, where: string, ours: OursKind): Told => ({ name, where, grade: 'plot', ours, home: true })

/** The places drawn from a pack alone, by the id of their site. A place is offered once its maps are in the build as well. */
export const TOLD: Readonly<Record<string, Told>> = {
  'vegas-modest': home('001 Vegas Modest', 'Las Vegas area, Nevada', 'villa'),
  starbonne: home('882 Starbonne', 'Bel Air, California', 'villa'),
  'invisible-house': home('Invisible House', 'Joshua Tree, California', 'villa'),
  'grandvenor-house': home('Grandvenor House', 'St Gorgeous Hill, Surrey', 'manor'),
  'queensdown-house': home('Queensdown House', 'The Berkshire Downs, England', 'manor'),
  'equestrian-estate': plot('The equestrian estate', 'The Cotswolds, England', { ours: 'estate' }),
  'finca-cortesin': setting('Finca Cortesin', 'Casares, Andalusia', { town: { ...SUNNY, walls: ['#efe6d4', '#eadcc4', '#e4d2b4'] } }),
  'lake-cabin': plot('The cabin on the lake', 'Flathead Lake, Montana', { ours: 'cabin', firs: 0.92 }),
  aqualot: plot('Aqualot', 'Off Monaco', { ours: 'yacht', town: SUNNY }),
  'mediterranean-summer': setting('A summer on the Med', 'Portofino, Italy', { ours: 'motorboat', town: SUNNY }),
  'race-crew': plot('The race crew', 'Off Fremantle, Western Australia', { ours: 'sailing' }),
  'ocean-watch': plot('Ocean watch', 'The Azores, Portugal', { ours: 'ship' }),
  'island-escape': setting('Two months on the island', 'Bora Bora, French Polynesia', { ours: 'pavilions', town: { ...SUNNY, roofs: ['#8d7350', '#7f6747'] } }),
  'seven-wonders': setting('Seven wonders, one trip', 'Petra, Jordan', { style: 'carved', town: DRY }),
  'ancient-cities': setting('Lost cities of Asia', 'Bagan, Myanmar', { style: 'tiers', town: DRY }),
  'photo-safari': plot('The photo safari', 'The Serengeti, Tanzania', { ours: 'camp', town: DRY }),
  'alpine-winter': setting('A winter in the Alps', 'Zermatt, Switzerland', { style: 'spire', town: ALPINE, firs: 0.85 }),
  'fairway-tour': setting('The great golf tour', 'St Andrews, Scotland'),
  'year-of-jets': setting('A year with your own jet', 'Farnborough, England', { ours: 'jet', firs: 0.4 }),
  'film-festival': setting('A fortnight at the festival', 'Cannes, France', { town: SUNNY }),
  'top-table': setting('Dinner at the top table', 'Washington, DC', { town: WHITE }),
  'town-hall': setting('Mayor of somewhere', 'Whitby, England', { town: { ...STONE, roofs: ['#a8694a', '#5d5a59', '#9a5f45', '#66615f'] } }),
  'stadium-box': setting('The box at the stadium', 'Wembley, London', { town: CITY }),
  'young-founders': plot('The young founders school', 'Manchester, England', { town: CITY }),
  'founders-abroad': plot('Business without borders', 'Kigali, Rwanda', { town: UPLAND }),
  'childrens-library': setting("The children's library", 'Aarhus, Denmark', { town: { ...CITY, roofs: ['#a8694a', '#6b5a52', '#8f5a45'] } }),
  'fund-the-cure': plot('The research centre', 'Cambridge, England'),
  'raise-the-roof': setting('Raise the roof', 'Lalibela, Ethiopia', { town: { ...UPLAND, lamps: undefined } }),
  'namesake-park': plot('The park with your name on it', 'Glasgow, Scotland', { town: CITY }),
  'city-farm': plot('The city farm', 'East London, England', { ours: 'barn', town: CITY }),
  'ancient-forest': setting('The forest you saved', 'Hoh Rainforest, Washington', { ours: 'cabin', firs: 0.9 }),
  'claridge-s': setting("Claridge's", 'Mayfair, London', { town: CITY }),
  'the-balmoral': setting('The Balmoral', 'Edinburgh, Scotland', { town: CITY }),
}

const APART = 'Not connected with or approved by this place.'
export const toldOf = ({ grade, home: lived, where }: Told) => {
  if (lived) return `An invented house in this part of the country. Only the land and its picture from the air are real.`
  if (grade === 'plot') return `Our own idea of it, on real ground: ${where}. ${APART}`
  return `The real place; the buildings are ours. ${APART}`
}
