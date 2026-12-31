// Whether a text has the outlines of real places in it, or a list of where they are, however it is written down: see guard.mjs.
// What it still misses, because our own models, icons and tables look the same: a place in few points (under 24 of small numbers, under 8 of
// large ones, under 48 in all as short outlines), under eight numbers in degrees, a path of under 24 points or of curves, and anything in a
// file that is not text, such as a picture.
// Every pattern here is short and has one way only to match, so that no text can make the check slow.

/** What the makers of maps write, and hardly anybody else. */
const SAYS = [
  /Overpass\sAPI/, /"type": ?"(FeatureCollection|Topology)"/, /"elements": ?\[ ?\{ ?"type": ?"(node|way|relation)"/, /["']?\bcoordinates["']? ?: ?\[ ?[[\d-]/,
  /(POLYGON|LINESTRING|POINT)( ?[ZM]{1,2})? ?\([( ]{0,4}-?[\d.]{1,24} -?[\d.]/i, /<(kml|gpx|trkpt|gml:\w|wfs:\w)/,
  /\w["']? ?: ?\[ ?\[ ?(-?[\d.]{1,24}, ?){7}/, // a name with lists of coordinates under it
]
const NUMBER = /(?<![\w.])-?(?:\d{1,20}(?:\.\d{1,20})?|\.\d{1,20})(?!\.?\w)/g
/** Four decimals or more, which is how places are given in degrees and hardly ever how a shape is drawn by hand. */
const isFine = (number) => /\.\d{4}/.test(number)
/** Between two numbers of one list: a comma, a space or a quote. */
const NEXT = /^[\s,;"'`]{1,8}$/
const GROUP = /[[({]([^[\](){}]{3,240})[\])}]/g
/** Between two points of one line: at most a comma and what makes the next one of it. */
const NEXT_POINT = /^[\s,;]{0,4}(?:new )?[\w.]{0,40}$/
const NAMED = /\b(?:x|lat|latitude|e|east|easting)["']? ?: ?-?[\d.]{1,24}[^]{1,120}?\b(?:y|z|lon|lng|long|longitude|n|north|northing)["']? ?: ?-?[\d.]/i
const ONLY_NUMBERS = /^(?: ?(?:["']?\w{1,20}["']? ?: ?)?-?[\d.]{1,24} ?(?:,|$))+$/
/** More points than any shape in our own models has in one list. */
const MANY = 24
/** Above this a number is too large for a model in metres of its own, and small for a place. */
const LARGE = 100

/** The same text with every number written the plain way, one space where there was any, and no comments. */
const plainly = (text) => text
  .replace(/(?<![\w.])-?\d{1,20}\.\d{1,20}e[-+]?\d{1,2}(?!\w)/gi, (number) => Number(number).toFixed(9).replace(/0+$/, '0'))
  .replace(/(["'])(-?\d{1,20}(?:\.\d{1,20})?)\1/g, '$2')
  .replace(/\s+/g, ' ')
/** The same with the letters taken out that draw straight lines in an SVG path, or in one of our own icons. */
const unlettered = (text) => text.replace(/(?<=[\d\s"'`])[MLHVZ](?=[-.\d\s])/gi, ' ')
const uncommented = (text) => text.split('/*').map((part, i) => (i ? part.slice(part.indexOf('*/') + 2) : part)).join(' ').replace(/(?<!:)\/\/[^\n]*|(?<=\s)#\s[^\n]*/g, ' ')

const kinds = (numbers) => new Set(numbers).size
const large = (numbers) => numbers.some((number) => Math.abs(number) > LARGE)

/** Runs of things that follow one another, by what stands between each and the next. */
function runs(found, text, follows) {
  const all = []
  let end = -1
  for (const each of found) {
    if (end >= 0 && follows(text.slice(end, Math.min(each.index, end + 60)), each)) all.at(-1).push(each)
    else all.push([each])
    end = each.index + each[0].length
  }
  return all
}

/** Eight lines of a table one after another, each with two numbers or more, and with names or without. */
function isTable(text) {
  let count = 0
  for (const line of text.split('\n')) {
    const cells = line.length < 400 ? line.trim().split(/[,;\t]/).map((cell) => cell.trim().replace(/^"(.*)"$/, '$1')) : []
    const numbers = cells.filter((cell) => /^-?\d{1,20}(\.\d{1,20})?$/.test(cell)).length
    count = numbers >= 2 && cells.every((cell) => /^[\p{L}\d .'’&-]{1,80}$/u.test(cell)) ? count + 1 : 0
    if (count >= 8) return true
  }
  return false
}

/** A run of letters that begins with a quote, as an encoded line would. */
const ENCODED = /(?<![?-~])["'`]([?-~]{30,})/g
/** A line as Google and others write it, in letters: each step is a few, and all of them together stay on the globe. */
function isEncoded(letters) {
  const at = [0, 0]
  let [step, shift, count] = [0, 0, 0]
  for (const letter of letters) {
    const five = letter.charCodeAt(0) - 63
    step |= (five & 31) << shift
    if (five & 32) { shift += 5; if (shift > 25) return false; continue }
    at[count % 2] += step & 1 ? ~(step >> 1) : step >> 1
    if (Math.abs(at[count % 2]) > [9e6, 18e6][count % 2]) return false
    count++
    step = shift = 0
  }
  return shift === 0 && count >= 12 && count % 2 === 0
}

const listsIn = (text) => runs(text.matchAll(NUMBER), text, (between, [next]) => NEXT.test(between) || (!between && next.startsWith('-'))).map((run) => run.map(([number]) => number))

/** Every point in brackets: from two numbers to five, alone, with a name before each, or with what they are said beside them. */
const pointsIn = (text, places) => [...text.matchAll(GROUP)].flatMap((each) => {
  if (!ONLY_NUMBERS.test(each[1]) && (places || !NAMED.test(each[1]))) return []
  const numbers = each[1].match(NUMBER) ?? []
  return numbers.length >= 2 && numbers.length <= 5 ? [Object.assign(each, { numbers })] : []
})

function hasShape(text, places, drawn) {
  const lists = listsIn(text)
  if (!drawn && lists.some((list) => list.length >= 16 && kinds(list) >= 8)) return 'a list of numbers' // fewer than eight are the numbers of corners or of colours
  if (lists.some((list) => list.filter(isFine).length >= 8)) return 'a list in degrees'
  if (listsIn(unlettered(text)).some((list) => list.length >= 2 * MANY && kinds(list) >= 8)) return 'a path'
  const lines = runs(pointsIn(text, places), text, (between) => NEXT_POINT.test(between)).map((run) => ({ points: run.length, fine: run.filter(({ numbers }) => numbers.filter(isFine).length >= 2).length, numbers: run.flatMap(({ numbers }) => numbers) }))
  if (lines.some(({ fine }) => fine >= 4)) return 'points in degrees'
  if (lines.some(({ points, numbers }) => points >= MANY && kinds(numbers) >= 8)) return 'many points'
  if (!drawn && lines.some(({ points, numbers }) => points >= 8 && kinds(numbers) >= 8 && large(numbers))) return 'points far apart'
  const short = [...lines.filter(({ points }) => points >= 3), ...lists.filter((list) => list.length >= 6).map((numbers) => ({ points: numbers.length / 2, numbers }))]
    .filter(({ numbers }) => large(numbers) && kinds(numbers) >= 5)
  // a layer of buildings has many, no two alike
  return [...new Map(short.map((each) => [each.numbers.join(), each])).values()].reduce((sum, { points }) => sum + points, 0) >= 2 * MANY && 'many short outlines'
}

/**
 * What gives a text away as the outline of a place or as a list of places, or nothing. `places` lets by where single places are, and no more
 * than that. `drawn` lets by a few points in metres, as somebody draws a house by hand, but nothing in degrees and no line of many points.
 */
export function outlineIn(raw, { places = false, drawn = false } = {}) {
  const text = plainly(raw)
  if (SAYS.some((each) => each.test(text))) return 'the words of a map'
  if (!places && new Set((unlettered(text).match(NUMBER) ?? []).filter((number) => isFine(number) && Math.abs(number) >= 1)).size >= 8) return 'places in degrees'
  if (!places && isTable(raw)) return 'rows of a table'
  if ([...raw.matchAll(ENCODED)].some(([, letters]) => isEncoded(letters.replaceAll('\\\\', '\\').replace(/`$/, '')))) return 'an encoded line'
  return hasShape(text, places, drawn) || hasShape(plainly(uncommented(raw)), places, drawn) || ''
}
