// What OpenStreetMap knows of a place, taken from a downloaded extract and kept without names, addresses or notes.
import { fromEarth } from '../../../src/world/maps/where.ts'
import { mergeExtracts } from '../extract.mjs'
import { inside } from './homes.mjs'

const WIDE = 3200 // metres each way: the whole of the nearest map
const CLOSE = 500 // about each place, for hedges and single trees

const WANTED = [
  [WIDE, { natural: /^(water|wood|scrub|heath|sand|beach|coastline|grassland|bare_rock|glacier|reef|wetland)$/, landuse: /^(forest|grass|farmland|meadow|residential|orchard|vineyard|cemetery|recreation_ground|quarry)$/, leisure: /^(park|garden|pitch|golf_course|swimming_pool|marina)$/, waterway: /^(river|stream|canal|riverbank|dock)$/, aeroway: /^(runway|taxiway|apron)$/, man_made: /^(pier|breakwater|quay)$/, amenity: /^parking$/, place: /^square$/, highway: /./, golf: /./, building: /./ }],
  [CLOSE, { barrier: /^hedge$/ }],
]

/** Metres from a spot within which a thing is wanted, or 0. */
export function reachOf({ type, tags }) {
  if (type === 'node') return tags.natural === 'tree' ? CLOSE : 0
  return Math.max(...WANTED.map(([reach, wanted]) => (Object.entries(wanted).some(([key, fits]) => tags[key] && fits.test(tags[key])) ? reach : 0)))
}

const pointsOf = ({ geometry, members, lat, lon }) => (geometry ?? members?.flatMap((each) => each.geometry) ?? [{ lat, lon }]).filter(Boolean)

/** Of everything in an extract, what is drawn on a map with its middle here. The finest things are only wanted about the `sites` on it. */
export function aboutMap(map, { osm3s, elements }, sites) {
  return trimmed({ osm3s, elements: elements.filter((each) => {
    const reach = reachOf(each)
    const spots = reach === CLOSE ? sites.map(({ lat, lng }) => ({ lat, lng, turn: 0 })) : [map]
    return reach && pointsOf(each).some(({ lat, lon }) => spots.some((spot) => {
      const [x, up] = fromEarth(spot, lat, lon)
      return Math.max(Math.abs(x), Math.abs(up)) < reach
    }))
  }) })
}

/** The thing a site was found by: where the middle of it is, and what it is called. Its names are looked at once, and not packed. */
export function thingBy(id, { elements }) {
  const found = elements.find((each) => `${each.type}/${each.id}` === id)
  if (!found) return null
  const points = pointsOf(found)
  const middle = (key) => (Math.min(...points.map((point) => point[key])) + Math.max(...points.map((point) => point[key]))) / 2
  return { lat: middle('lat'), lng: middle('lon'), tags: Object.fromEntries(Object.entries(found.tags).filter(([key]) => /^((alt|official|old)_)?name(:|$)/.test(key))) }
}

/** Besides WORDS, the only tags that are kept. None of them all is a name, an address or a note. */
const NUMBERS = ['height', 'building:levels', 'roof:levels', 'width', 'layer']
/**
 * Every value that is kept of the others. What people write there is free text, and now and then the name of a house, so whatever is not one
 * of these words is not passed on, however plain it looks.
 */
const WORDS = Object.fromEntries(Object.entries({
  highway: `footway service residential cycleway steps primary path unclassified tertiary pedestrian trunk secondary track corridor trunk_link primary_link
    motorway motorway_link living_street construction proposed platform tertiary_link secondary_link busway bridleway elevator bus_guideway raceway road`,
  natural: 'tree wood scrub water grassland bare_rock wetland heath beach coastline sand reef glacier shrubbery',
  landuse: 'grass residential forest recreation_ground farmland meadow cemetery orchard vineyard quarry military commercial retail industrial brownfield religious',
  leisure: 'garden pitch swimming_pool park sports_centre fitness_centre golf_course marina bandstand slipway sports_hall nature_reserve common stadium playground',
  golf: 'bunker tee green fairway hole cartpath rough path water_hazard lateral_water_hazard driving_range clubhouse',
  waterway: 'stream canal river riverbank dock weir dam',
  water: 'pond basin river canal wastewater lake reservoir lock reflecting_pool harbour stream moat pool fountain',
  aeroway: 'taxiway apron hangar terminal runway aerodrome',
  man_made: 'pier breakwater quay storage_tank silo tower bridge chimney gasometer water_tower lighthouse windmill watermill observatory',
  amenity: `parking place_of_worship restaurant pub cafe community_centre shelter theatre fountain library school bank clinic police arts_centre courthouse
    university hospital college kindergarten townhall fire_station marketplace post_office conference_centre cinema bus_station`,
  place: 'square neighbourhood city_block islet island village',
  building: `yes house apartments residential garage detached semidetached_house retail commercial terrace shed office industrial roof allotment_house school
    university service garages church hotel dormitory warehouse static_caravan carport hospital construction train_station greenhouse public college hut tent
    civic houseboat government kiosk stilt_house farm_auxiliary kindergarten guardhouse pavilion pub no bungalow chapel mews parking transportation
    sports_centre castle toilets ruins stadium bridge flats tower container data_center bunker grandstand barn stable fire_station viaduct cabin storage_tank
    silo shelter clinic conservatory mosque outbuilding museum supermarket cathedral hangar boathouse military temple theatre glasshouse substation synagogue
    gatehouse depot bank ship farm barracks library sports_hall religious community_centre monastery shrine villa minaret chimney water_tower cooling_tower`,
  barrier: 'fence hedge wall kerb retaining_wall block gate',
  'roof:shape': 'gabled flat hipped gambrel skillion double_saltbox half-hipped pyramidal quadruple_saltbox side_hipped saltbox mansard many round side_half-hipped butterfly dome onion sawtooth cone',
  tunnel: 'building_passage yes culvert covered passage no flooded',
  service: 'driveway parking_aisle alley emergency_access drive-through',
  location: 'outdoor underground roof indoor surface overground',
  intermittent: 'yes no',
}).map(([name, words]) => [name, new Set(words.split(/\s+/))]))

/** What is kept of a thing's tags. A building, a street or a part of a golf course stays one if it is of no kind we know. */
export function plainTags(tags) {
  const kept = {}
  for (const name of [...Object.keys(WORDS), ...NUMBERS]) {
    const value = String(tags[name] ?? '').slice(0, 24)
    if (!value) continue
    if (WORDS[name] ? value.split(/[;,]/).every((word) => WORDS[name].has(word)) : /^-?[\d.,:;'" -]+(m|ft|feet)?$/.test(value)) kept[name] = value
    else if (/^(building|highway|golf)$/.test(name)) kept[name] = 'yes'
    else if (name === 'tunnel') kept[name] = 'covered' // nobody sees what is in one of any kind
  }
  return kept
}

export function trimmed({ osm3s, elements }) {
  const line = (geometry) => geometry.filter(Boolean).map(({ lat, lon }) => [lat, lon])
  return {
    read: osm3s?.timestamp_osm_base?.slice(0, 10),
    things: elements.map(({ type, id, tags = {}, geometry, members, lat, lon }) => ({
      id: `${type}/${id}`,
      tags: plainTags(tags),
      ...(geometry ? { line: line(geometry) } : members ? { rings: ringsOf(members, line) } : { line: [[lat, lon]] }),
    })),
  }
}

/** Joins the ways of a lake or a courtyard end to end into closed rings, the outer ones first. */
function ringsOf(members, line) {
  const out = []
  for (const role of ['outer', 'inner']) {
    const left = members.filter((each) => each.geometry && (role === 'inner') === (each.role === 'inner')).map(({ geometry }) => line(geometry)).filter(({ length }) => length > 1)
    const same = (a, b) => a[0] === b[0] && a[1] === b[1]
    while (left.length) {
      const ring = left.shift()
      for (;;) {
        const end = ring.at(-1)
        const i = same(end, ring[0]) ? -1 : left.findIndex((each) => same(each[0], end) || same(each.at(-1), end))
        if (i < 0) break
        const [next] = left.splice(i, 1)
        ring.push(...(same(next[0], end) ? next : next.reverse()).slice(1))
      }
      out.push({ role, ring })
    }
  }
  return out
}

const AREAS = [
  // kind, and what of the map it is; the first that fits is taken
  ['fairway', (t) => t.golf === 'fairway'], ['green', (t) => t.golf === 'green'], ['tee', (t) => t.golf === 'tee'], ['bunker', (t) => t.golf === 'bunker'], ['rough', (t) => t.golf === 'rough'],
  ['pool', (t) => t.leisure === 'swimming_pool'], ['tennis', (t) => t.leisure === 'pitch'], ['parking', (t) => t.amenity === 'parking'],
  ['paved', (t) => /^(runway|taxiway|apron)$/.test(t.aeroway) || /^(pier|breakwater|quay)$/.test(t.man_made) || t.place === 'square' || (t.highway === 'pedestrian' || t.highway === 'footway')],
  ['wood', (t) => t.natural === 'wood' || t.landuse === 'forest' || t.landuse === 'orchard'], ['scrub', (t) => t.natural === 'scrub'], ['heath', (t) => t.natural === 'heath'],
  ['sand', (t) => t.natural === 'sand' || t.natural === 'beach'], ['reef', (t) => t.natural === 'reef'],
  ['park', (t) => t.leisure === 'park' || t.leisure === 'garden' || t.landuse === 'grass' || t.landuse === 'cemetery' || t.landuse === 'recreation_ground' || t.natural === 'grassland'],
  ['field', (t) => t.landuse === 'farmland' || t.landuse === 'meadow'], ['vines', (t) => t.landuse === 'vineyard'], ['course', (t) => t.leisure === 'golf_course'], ['village', (t) => t.landuse === 'residential'],
]
const WIDTHS = { motorway: 22, trunk: 14, primary: 10, secondary: 9, tertiary: 7, unclassified: 6, residential: 6, living_street: 5, pedestrian: 5, service: 4.5, track: 3, cycleway: 2.2, bridleway: 2, footway: 2.2, path: 1.5, steps: 2 }
const RUNWAY = { runway: 45, taxiway: 18 }

const closed = (ring) => ring.length >= 8 && Math.hypot(ring[0] - ring.at(-2), ring[1] - ring.at(-1)) < 0.5
/** Whether one closed outline lies in another, going by most of its corners and the middles of its sides, as the two may touch. */
const within = (outer, ring) => {
  let more = 0
  for (let i = 2; i < ring.length; i += 2) {
    const [ax, az, bx, bz] = ring.slice(i - 2, i + 2)
    for (const [x, z] of [[ax, az], [(ax + bx) / 2, (az + bz) / 2]]) more += inside(outer, x, z) ? 1 : -1
  }
  return more > 0
}
/** Each outer ring with the inner ones that lie in it: a lake may be in two parts, and a hotel have three courtyards. */
const parts = (outlines) => {
  const [outer, inner] = ['outer', 'inner'].map((wanted) => outlines.filter(({ role, ring }) => role === wanted && closed(ring)).map(({ ring }) => ring))
  return outer.map((ring) => [ring, ...inner.filter((each) => within(ring, each))])
}

/**
 * Everything in metres about a spot, x to the right and z down, sorted into what the pictures and the site pack draw. A stretch of water,
 * and each area of a kind, is its outline and then what is cut out of it: islands, or the clearings of a wood.
 */
export function sortOut({ things }, spot) {
  const flat = (line) => line.flatMap(([lat, lng]) => {
    const [x, up] = fromEarth(spot, lat, lng)
    return [x, -up]
  })
  const out = { buildings: [], water: [], areas: {}, lines: [], hedges: [], trees: [], coast: [], streams: [] }
  for (const { id, tags: given, line, rings } of things) {
    const tags = plainTags(given)
    const outlines = (rings ?? [{ role: 'outer', ring: line }]).map(({ role, ring }) => ({ role, ring: flat(ring) })).filter(({ ring }) => ring.length)
    if (!outlines.length) continue
    const whole = outlines[0].ring
    const area = parts(outlines)
    if (tags.building) {
      if (tags.location !== 'underground' && !isArch(tags)) for (const rings of area) {
        const [ring, ...yards] = rings.map((each) => each.slice(0, -2))
        out.buildings.push({ id, tags, ring, yards })
      }
    } else if (tags.natural === 'coastline') out.coast.push(whole)
    else if (tags.natural === 'tree') out.trees.push(whole)
    else if (tags.barrier === 'hedge') out.hedges.push(whole)
    else if ((tags.natural === 'water' || tags.waterway === 'riverbank' || tags.waterway === 'dock') && area.length) {
      if (tags.intermittent !== 'yes') out.water.push(...area)
    } else if (/^(river|stream|canal)$/.test(tags.waterway)) {
      // one that runs only after rain is a dry bed in the picture from space, and best left as it is there
      if (!tags.tunnel && tags.intermittent !== 'yes') out.streams.push([parseFloat(tags.width) || { river: 12, canal: 9, stream: 2 }[tags.waterway], ...whole])
    } else if (tags.highway && !(area.length && /^(pedestrian|footway)$/.test(tags.highway))) {
      if (tags.tunnel !== 'yes' && tags.location !== 'underground' && !(Number(tags.layer) < 0)) out.lines.push([WIDTHS[tags.highway.replace('_link', '')] ?? 4, tags.service === 'parking_aisle' ? 1 : 0, ...whole])
    } else if (RUNWAY[tags.aeroway] && !area.length) out.lines.push([parseFloat(tags.width) || RUNWAY[tags.aeroway], 0, ...whole])
    else if (area.length) {
      const kind = AREAS.find(([, fits]) => fits(tags))?.[0]
      if (kind) (out.areas[kind] ??= []).push(...area)
    }
  }
  return out
}

/** Metres to the eaves and to the ridge, and whether the map says so or the baker supposes it. */
const USUAL = { church: 14, cathedral: 28, mosque: 12, temple: 14, hotel: 13, apartments: 14, office: 18, commercial: 14, retail: 8, industrial: 9, warehouse: 9, hangar: 14, stadium: 32, grandstand: 12, garage: 2.8, garages: 2.8, shed: 2.6, hut: 2.8, roof: 4, greenhouse: 3, barn: 7, farm_auxiliary: 5, house: 7, detached: 7.5, terrace: 8.5, bungalow: 4.2, cabin: 4.5 }
const FLAT = /^(flat|)$/
const SLENDER = /tower|minaret|chimney|apartments|residential|office|commercial|hotel|church|cathedral|mosque|chapel/
/** One great room, or a roof over nothing, is as high as it says however few its floors. */
const HALL = /^(church|cathedral|mosque|temple|stadium|hangar|roof|warehouse|industrial|train_station|sports_hall)$/
const metresIn = (text) => parseFloat(text) * (/^\s*[\d.]+\s*('|ft|feet)/.test(text) ? 0.3048 : 1)
/** Something tall without a floor, such as the arch over Wembley. As a block it would be a wall. */
const isArch = (tags) => parseFloat(tags['building:levels']) === 0 && metresIn(tags.height) > 20
const storeyed = (storeys) => storeys * 3.1 + 0.6

/** What a list of places says of its main building: `{ metres }` or `{ storeys }`, from somewhere better than the map. Counted storeys are still a guess in metres. */
export function heightTold({ metres, storeys }) {
  const ridge = metres ?? storeyed(storeys)
  return { ridge, eaves: ridge, guess: metres ? 0 : 1 }
}

/**
 * `side` is how wide the building is. A height that would make a pillar of a plain building was meant for something else near it. One
 * far beyond its storeys is that of its tower or its dome, so the rest is reckoned from the storeys, which are high ones in such houses.
 */
export function heightOf(tags, usual = 7, side = Infinity) {
  const told = metresIn(tags.height)
  const storeys = parseFloat(tags['building:levels'])
  const likely = told <= 20 || told < side * 3 || SLENDER.test(tags.building)
  if (storeys > 0 && told > storeys * 7.5 + 6 && told < 900 && !HALL.test(tags.building) && !/^(conference_centre|theatre)$/.test(tags.amenity)) {
    return { ridge: storeys * 4.5, eaves: storeys * 4.5, guess: 1 }
  }
  const known = told > 1.5 && told < 900 && likely ? told : storeys > 0 && storeys < 200 ? storeyed(storeys) : 0
  const ridge = known || USUAL[tags.building] || usual
  const pitched = tags['roof:shape'] ? !FLAT.test(tags['roof:shape']) : ridge < 12
  return { ridge, eaves: pitched ? ridge * 0.68 : ridge, guess: known ? 0 : 1 }
}

/** What was done to the data of OpenStreetMap before anything was drawn from it, for whoever has it from us. */
const CHANGES = 'Only what lies about one place was taken, and of its tags only those that the maps draw by, and of what they say only numbers and a list of plain words: no names, addresses or notes. The ways that make one outline were joined end to end.'

const OF_AN_ESTATE = 'Of a private estate only the streets, the golf course, the club courts, the water and the wide open ground were taken: its houses, gardens and woods were left out.'

/** What a nearest map was drawn from, in the form in which OpenStreetMap hands its data out, for extractFile to offer with the maps. */
export function offered({ read, things, leftOut }) {
  const at = ([lat, lon]) => ({ lat, lon })
  const elements = things.filter(({ line, rings }) => line?.length || rings?.length).map(({ id, tags, line, rings }) => {
    const [type, number] = id.split('/')
    const thing = { type, id: Number(number), tags: plainTags(tags) } // again, as some were taken before the words were chosen
    if (rings) return { ...thing, members: rings.map(({ role, ring }) => ({ type: 'way', role, geometry: ring.map(at) })) }
    return type === 'node' ? { ...thing, ...at(line[0]) } : { ...thing, geometry: line.map(at) }
  })
  return { ...mergeExtracts([{ osm3s: { timestamp_osm_base: read }, elements }]), ...(leftOut ? { leftOut } : {}), changes: leftOut ? `${CHANGES} ${OF_AN_ESTATE}` : CHANGES }
}
