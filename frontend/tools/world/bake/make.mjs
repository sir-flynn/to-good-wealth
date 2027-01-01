// Makes one map, fine and light, from what was gathered for it and from the finished map round it.
import { open } from '../../../src/world/maps/pack.ts'
import { packMap } from '../pack.mjs'
import { drawClosest } from './closest.mjs'
import { mendClouds } from './clouds.mjs'
import { chartedSea } from './drawing.mjs'
import { estatesAbout, estatesOn, treesOf, withoutHouses, withoutPonds } from './estates.mjs'
import { pictureFaults } from './faults.mjs'
import { LIGHT, crisp, greys, picture, reader, smaller } from './fields.mjs'
import { dotsOn, whereOn } from './gather.mjs'
import { gradeNear, gradeWide, raiseWoods, spareLamps } from './grade.mjs'
import { homesAbout, homesOn, withoutHomes } from './homes.mjs'
import { LEVELS, MOST, SIZE } from './levels.mjs'
import { sortOut } from './osm.mjs'
import { reliefOf } from './relief.mjs'
import { sharp } from './sharp.mjs'
import { TILES } from './tiles.mjs'

const GREY = { water: 60, lights: 35 }
/** How much quality each picture gives up at a time, if a file is too large even so. */
const TIGHTER = { colour: 3, water: 0, lights: 3, relief: 2 }
const TIGHTEST = 8

/** Reads a finished map at the dots of the one within it. */
async function around(file, map, size) {
  const { told, part } = open(file)
  const dots = told.parts.find(({ name }) => name === 'colour').width
  const bytes = async (name) => sharp(part.get(name)).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const [colour, water, lights] = await Promise.all(['colour', 'water', 'lights'].map(bytes))
  const read = ({ data, info }) => ({ at: reader(data, info.width, info.height, info.channels), k: info.width / dots })
  const linear = { data: Float32Array.from(colour.data, (value) => LIGHT[value]), info: colour.info }
  const [c, w, l] = [linear, water, lights].map(read)
  const where = dotsOn(map, told, size, dots)
  const spot = [0, 0]
  const from = ({ at, k }, x, y, part_) => {
    where(x, y, spot)
    return at((spot[0] + 0.5) * k - 0.5, (spot[1] + 0.5) * k - 0.5, part_)
  }
  return { colour: (x, y, k) => from(c, x, y, k), water: (x, y) => from(w, x, y, 0) / 255, lamp: (x, y) => from(l, x, y, 0) / 255 }
}

/**
 * Everything a map shows, before any of it is squeezed: light, water, lamps and metres for each dot. `homes` are the private homes, on it
 * or not, and `estates` the places on an estate that is drawn with care.
 */
export async function draw(map, { from, up, homes = [], estates = [], cloudy, mend, size = SIZE }) {
  const { id, level, half } = map
  const { colour, height, lights, osm, canopy } = from
  const dots = size / 2 / half
  const spoilt = homesAbout(map, map.spoilt ?? []).map(([x, z, metres]) => [(x + half) * dots, (z + half) * dots, metres * dots])
  if (mend) mendClouds({ colour, cover: from.cover, size, spoilt })
  const near = homesAbout(map, homesOn(map, homes))
  const quiet = estatesAbout(map, estatesOn(map, estates))
  const cover = level > 3 ? withoutPonds(from.cover, { size, half, homes: near, estates: quiet }) : from.cover
  const faults = level > 1 ? pictureFaults({ id, colour, height, cover, size, cloudy }) : []
  const credits = ['blue-marble', 'black-marble', ...from.surveys]
  let graded
  if (level === 1) {
    credits.push('natural-earth')
    const where = whereOn(map, size)
    graded = gradeWide({ colour, lights, charted: await chartedSea(map, size), size, latitude: (x, y) => where(x, y)[0] })
  } else {
    credits.push(TILES[from.source].credit)
    if (level > 4) crisp(colour, size, level === 6 ? 1.5 : 0.8, level === 6 ? 2 : 1)
    if (cover) credits.push('worldcover')
    if (level === 2 || !cover) credits.push('natural-earth')
    graded = gradeNear({ level, half, colour, height, cover, charted: level === 2 || !cover ? await chartedSea(map, size) : null, lights, up: await around(up, map, size), size, cloudy: mend, homes: near, estates: quiet })
  }
  if (level === 5) raiseWoods({ ...graded, height, cover, metres: 9, half, homes: near, estates: quiet })
  if (level === 6) {
    const told = osm && withoutHouses(withoutHomes(osm, homes), estates)
    const found = told ? sortOut(told, map) : null
    const trees = found ? treesOf(canopy, map, { size, step: (2 * half) / size, sites: estates, osm: told, lines: found.lines }) : canopy
    if (found) credits.push('openstreetmap')
    if (canopy) credits.push('canopy-height')
    await drawClosest({ size, half, ...graded, height, found, canopy: trees, homes: near, estates: quiet })
  }
  spareLamps(graded.lamp, size, level)
  return { ...graded, height, credits, faults }
}

/** Gives back the two files of a map, and what is wrong with what they were made from. */
export async function make(map, { size = SIZE, ...options }) {
  const { id, level, half } = map
  const { steep, step, quality } = LEVELS[level]
  const { out, water, lamp, height, credits, faults } = await draw(map, { size, ...options })
  const { land, span, picture: relief } = reliefOf(height, size, step, size / 4)
  const wide = level === 1 ? size : size / 2
  const pictures = {
    colour: [picture(out), size, 3, quality.colour],
    water: [greys(smaller(water, size, wide)), wide, 1, GREY.water],
    lights: [greys(smaller(lamp, size, size / 2)), size / 2, 1, GREY.lights],
    relief: [relief, size, 1, quality.relief],
  }
  const files = {}
  for (const detail of ['fine', 'light']) {
    // a great city has so much in it that it is packed a little tighter, step by step, until it is no larger than a file may be
    for (let tighter = 0; tighter <= TIGHTEST; tighter++) {
      const packed = {}
      for (const [name, [dots, across, channels, best]] of Object.entries(pictures)) packed[name] = await squeeze(dots, across, channels, best - tighter * TIGHTER[name], detail === 'light')
      files[detail] = packMap({ id, detail, level, half, lat: map.lat, lng: map.lng, turn: map.turn ?? 0, steep, span, sources: credits, pictures: packed, land })
      if (files[detail].length <= MOST[detail]) break
    }
    if (files[detail].length > MOST[detail]) faults.push(`${id} is too large, ${files[detail].length} bytes for the ${detail} one`)
  }
  return { files, faults }
}

async function squeeze(dots, across, channels, quality, half) {
  const whole = sharp(Buffer.from(dots.buffer, dots.byteOffset, dots.byteLength), { raw: { width: across, height: across, channels } })
  const sized = half ? whole.resize(across / 2, null, { kernel: 'lanczos3' }) : whole
  const made = await (channels === 1 ? sized.toColourspace('b-w') : sized).webp({ quality, effort: 6, smartSubsample: channels === 3 }).toBuffer()
  return made
}

