/** The deals a card may come from, which say how much of a block it fills. */
export type Deal = 'small' | 'big' | 'good'

/** The kind of building that stands for a card. Most cards share one, and the drawing adds what is theirs alone. */
export type Base =
  | 'garage' | 'garage-mews' | 'flat' | 'flat-over-shop' | 'terrace-house' | 'terrace-row' | 'caravan' | 'hut' | 'cabin' | 'chalet' | 'cottage' | 'cottages'
  | 'barn' | 'student-house' | 'court' | 'guest-house' | 'grand-guest-house' | 'mansion-block' | 'mansion-court' | 'machine-kiosk' | 'post-house'
  | 'food-van' | 'food-yard' | 'laundrette' | 'works' | 'car-wash' | 'storage-yard' | 'storage-hall' | 'cafe'
  // these thirteen are like nothing else in the game
  | 'station' | 'cinema' | 'bus-station-offices' | 'library' | 'lighthouse' | 'mill' | 'ski-lodge' | 'fire-station' | 'islet' | 'viaduct' | 'terminal'
  | 'dock-warehouse' | 'print-works'
  // for a kind of thing this page has never heard of
  | 'house' | 'workshop'

const SMALL: Partial<Record<Base, string[]>> = {
  garage: ['Lock-up garage', 'Pair of garages', 'Row of garages', 'Garage with a workbench', 'Four garages and a tap', 'Garage in a prime location', 'Extra-long garage'],
  flat: ['Studio flat', 'Flat with potential', 'Off-plan flat', 'Flat with a service charge', 'Basement flat', 'Top-floor flat', 'Flat with a loft room'],
  'flat-over-shop': ['Flat above a chippy', 'One-bed flat', 'Flat over a dance school'],
  'terrace-house': ['Two-up two-down', 'End terrace', 'Bargain at auction', 'Terrace with a cellar'],
  caravan: ['Static caravan'],
  hut: ["Shepherd's hut", 'Beach hut, inland'],
  cabin: ['Cabin in the woods'],
  chalet: ['Timeshare fortnight'],
  'machine-kiosk': ['Three vending machines', 'Vending round', 'Hot drinks round', 'Exclusive vending territory'],
  'post-house': ['Dog bandana shop', 'Spreadsheet templates', 'Small pyjamas', 'Knitting pattern shop', 'Six-figure course reseller'],
  'food-van': ['Toastie trailer', 'Soup van', 'Jacket potato van'],
}

const BIG: Partial<Record<Base, string[]>> = {
  'terrace-row': ['Refurbished terrace', 'Pair of terraces', 'Three terraces in a row'],
  'student-house': ['House by the campus', 'Five-bed student house', 'Six-bed student house', 'Eight-bed student house', 'House miles from campus'],
  cottage: ['Harbour cottage', 'Clifftop cottage'],
  barn: ['Converted barn'],
  station: ['Old railway station'],
  'guest-house': ['Seaside guest house', 'Tired guest house', 'Moorland guest house', 'Historic guest house', 'Guest house by the old road'],
  'mansion-block': ['Block of six flats', 'Block of eight flats', 'Block of twelve flats', 'Half-finished flats', 'Flats with a cladding letter', 'Flats with a roof garden', 'Flats over a row of shops'],
  laundrette: ['Corner laundrette', 'Two laundrettes', 'Laundrette by the river', 'Laundrette by the bus stop'],
  'car-wash': ['Hand car wash', 'Robot car wash', 'Jet wash on the ring road'],
  'storage-yard': ['Container storage'],
  'storage-hall': ['Self-storage yard', 'Riverside storage'],
  cinema: ['Storage in an old cinema'],
  cafe: ['Station cafe', 'Garden centre cafe', 'Cafe by the swimming baths', 'Concept cafe', 'Cafe with a famous cake'],
  'print-works': ['The Plain Bill'], // kept as a business after a turn of fame
}

const GOOD: Partial<Record<Base, string[]>> = {
  'bus-station-offices': ['Offices over a bus station'],
  'terrace-row': ['A street of twelve terraces'],
  court: ['Halls by the university', 'Student rooms over a bakery'],
  library: ['Flats above a library'],
  cottages: ['Nine cottages on a bay'],
  lighthouse: ['A lighthouse with rooms'],
  mill: ['Forty flats in an old mill'],
  'garage-mews': ['Thirty garages behind a square'],
  'ski-lodge': ['A lodge at the top of a ski lift'],
  'grand-guest-house': ['Thirty rooms on the sea front'],
  'mansion-court': ['Sixty flats by a canal'],
  'fire-station': ['Six flats in a fire station'],
  islet: ['A small island with cottages'],
  works: ['A hotel laundry'],
  viaduct: ['Nine cafes on one railway line'],
  'storage-hall': ['Six hundred storage units'],
  'car-wash': ['Five car washes near the coast'],
  'post-house': ['Hats for large heads'],
  terminal: ['Forty snack machines at an airport'],
  'food-yard': ['Twelve festival food trucks'],
  'dock-warehouse': ['A cold store by the docks'],
  laundrette: ['Eleven laundrettes in one town'],
  cafe: ['A garden cafe with peacocks'],
}

export interface CardBuilding { deal: Deal; base: Base }

const byTitle = new Map(Object.entries({ small: SMALL, big: BIG, good: GOOD }).flatMap(([deal, bases]) =>
  Object.entries(bases).flatMap(([base, titles]) => titles.map((title) => [title, { deal, base } as CardBuilding] as const))))

/** For a card written after this page was: what the others of its class are, on the small side. */
const BY_CLASS: Record<string, CardBuilding> = {
  garage: { deal: 'small', base: 'garage' },
  flat: { deal: 'small', base: 'flat' },
  terrace: { deal: 'small', base: 'terrace-house' },
  'holiday let': { deal: 'small', base: 'cottage' },
  'vending round': { deal: 'small', base: 'machine-kiosk' },
  'online shop': { deal: 'small', base: 'post-house' },
  'food truck': { deal: 'small', base: 'food-van' },
  'student house': { deal: 'big', base: 'student-house' },
  'guest house': { deal: 'big', base: 'guest-house' },
  'block of flats': { deal: 'big', base: 'mansion-block' },
  laundrette: { deal: 'big', base: 'laundrette' },
  'car wash': { deal: 'big', base: 'car-wash' },
  'self storage': { deal: 'big', base: 'storage-hall' },
  cafe: { deal: 'big', base: 'cafe' },
  'own idea': { deal: 'big', base: 'print-works' },
}

/** What stands for something a player owns. Always something. */
export const buildingFor = ({ name, class: sort, kind }: { name: string; class: string; kind: 'property' | 'business' }): CardBuilding =>
  byTitle.get(name) ?? (Object.hasOwn(BY_CLASS, sort) ? BY_CLASS[sort] : { deal: 'small', base: kind === 'property' ? 'house' : 'workshop' })

/** Every card this page knows, for the tests and for sheets of pictures. */
export const cardTitles = [...byTitle.keys()]
