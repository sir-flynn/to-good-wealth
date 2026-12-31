// Makes one map, fine and light, from what was gathered for it and from the finished map round it.
import { fromEarth } from '../../../src/world/maps/where.ts'
import { open } from '../../../src/world/maps/pack.ts'
import { packMap } from '../pack.mjs'
import { drawClosest } from './closest.mjs'
import { mendClouds } from './clouds.mjs'
import { chartedSea } from './drawing.mjs'
import { pictureFaults } from './faults.mjs'
import { LIGHT, crisp, greys, picture, reader, smaller } from './fields.mjs'
import { dotsOn, whereOn } from './gather.mjs'
import { gradeNear, gradeWide, raiseWoods, spareLamps } from './grade.mjs'
import { LEVELS, SIZE } from './levels.mjs'
import { sortOut } from './osm.mjs'
import { reliefOf } from './relief.mjs'
import { sharp } from './sharp.mjs'
import { TILES } from './tiles.mjs'

const GREY = { water: 60, lights: 60 }

/** Reads a finished map at the dots of the one within it. */
async function around(file, map) {
  const { told, part } = open(file)
  const bytes = async (name) => sharp(part.get(name)).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const [colour, water, lights] = await Promise.all(['colour', 'water', 'lights'].map(bytes))
  const read = ({ data, info }) => ({ at: reader(data, info.width, info.height, info.channels), k: info.width / SIZE })
  const linear = { data: Float32Array.from(colour.data, (value) => LIGHT[value]), info: colour.info }
  const [c, w, l] = [linear, water, lights].map(read)
  const where = dotsOn(map, told)
  const spot = [0, 0]
  const from = ({ at, k }, x, y, part_) => {
    where(x, y, spot)
    return at((spot[0] + 0.5) * k - 0.5, (spot[1] + 0.5) * k - 0.5, part_)
  }
  return { colour: (x, y, k) => from(c, x, y, k), water: (x, y) => from(w, x, y, 0) / 255, lamp: (x, y) => from(l, x, y, 0) / 255 }
}

/** `homes` are the private homes that stand on this map. Gives back the two files, and what is wrong with what they were made from. */
export async function make(map, { from, up, homes = [], cloudy, mend }) {
  const { id, level, half } = map
  const { steep, step, quality } = LEVELS[level]
  const size = SIZE
  const { colour, height, cover, lights, osm, canopy } = from
  if (mend) mendClouds({ colour, cover, size })
  const faults = level > 1 ? pictureFaults({ id, colour, height, cover, size, cloudy }) : []
  const credits = ['blue-marble', 'black-marble', ...from.surveys]
  let graded
  if (level === 1) {
    credits.push('natural-earth')
    const where = whereOn(map)
    graded = gradeWide({ colour, lights, charted: await chartedSea(map, size), size, latitude: (x, y) => where(x, y)[0] })
  } else {
    credits.push(TILES[from.source].credit)
    if (level > 4) crisp(colour, size, level === 6 ? 1.5 : 0.8, level === 6 ? 2 : 1)
    if (cover) credits.push('worldcover')
    else credits.push('natural-earth')
    graded = gradeNear({ level, half, colour, height, cover, charted: cover ? null : await chartedSea(map, size), lights, up: await around(up, map), size, cloudy: mend })
  }
  if (level === 5) raiseWoods({ ...graded, height, cover, metres: 9 })
  if (level === 6) {
    const found = osm ? sortOut(osm, map) : null
    if (found) credits.push('openstreetmap')
    if (canopy) credits.push('canopy-height')
    await drawClosest({ size, half, ...graded, height, found, canopy, homes: homes.map(({ lat, lng }) => {
      const [x, y] = fromEarth(map, lat, lng)
      return [x, -y]
    }) })
  }
  spareLamps(graded.lamp, size, level)
  const { land, span, picture: relief } = reliefOf(height, size, step)
  const wide = level === 1 ? size : size / 2
  const pictures = {
    colour: [picture(graded.out), size, 3, quality.colour],
    water: [greys(smaller(graded.water, size, wide)), wide, 1, GREY.water],
    lights: [greys(smaller(graded.lamp, size, size / 2)), size / 2, 1, GREY.lights],
    relief: [relief, size, 1, quality.relief],
  }
  const files = {}
  for (const detail of ['fine', 'light']) {
    const packed = {}
    for (const [name, [dots, across, channels, best]] of Object.entries(pictures)) packed[name] = await squeeze(dots, across, channels, best, detail === 'light')
    files[detail] = packMap({ id, detail, level, half, lat: map.lat, lng: map.lng, turn: map.turn ?? 0, steep, span, sources: credits, pictures: packed, land })
  }
  return { files, faults }
}

async function squeeze(dots, across, channels, quality, half) {
  const whole = sharp(Buffer.from(dots.buffer, dots.byteOffset, dots.byteLength), { raw: { width: across, height: across, channels } })
  const sized = half ? whole.resize(across / 2, null, { kernel: 'lanczos3' }) : whole
  const made = await (channels === 1 ? sized.toColourspace('b-w') : sized).webp({ quality, effort: 5, smartSubsample: channels === 3 }).toBuffer()
  return made
}

