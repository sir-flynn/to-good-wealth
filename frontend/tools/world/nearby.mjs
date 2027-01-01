// Whether a text says where something is that lies beside a private home. The list may say where a home is thought to be, and nothing else may
// say another spot near it, in whatever file and however it is written: each one more leaves less ground to look in.
/** Kilometres from the listed spot within which any other position is refused. */
const BESIDE = 5
const KM_A_DEGREE = 111.32
/** A longitude stands within so many signs of its latitude, on either side, and with at most so many other numbers between them. */
const [REACH, BETWEEN] = [120, 2]
const ANY = /\d+(?:\.\d+)?/g
/** One of the two says this much at least: a pair with a single decimal is as wide as a county, and as often two lengths in metres. */
const FINE = /\.\d\d/
const TURNED = /(\d{1,3}) ?(?:°|º|&deg;|deg\b) ?(\d{1,2}(?:\.\d+)?) ?(?:['’′]|&prime;)(?: ?(\d{1,2}(?:\.\d+)?) ?(?:["”″]|''|’’|&Prime;))?/g

/** Every number that could be one of these, give or take `off`. Without its sign, as west is written in many ways. */
function looksLike(value, off) {
  const [least, most] = [Math.abs(value) - off, Math.abs(value) + off].map((each) => Math.floor(Math.max(0, each)))
  const wholes = Array.from({ length: most - least + 1 }, (_, i) => least + i)
  return new RegExp(String.raw`(?<![\d.])0{0,2}(?:${wholes.join('|')})(?:\.\d+)?(?!\.?\d)`, 'g')
}

/** Ready to look for anything beside one of these homes, each with its `lat` and `lng`. Gives back the lines, counted from 1, and never what is in them. */
export function besides(homes) {
  const about = homes.filter(({ lat, lng }) => Number.isFinite(lat) && Number.isFinite(lng)).map(({ lat, lng }) => {
    const wide = Math.cos((lat * Math.PI) / 180)
    const [up, along] = [BESIDE / KM_A_DEGREE, BESIDE / KM_A_DEGREE / wide]
    return { lat: Math.abs(lat), lng: Math.abs(lng), up, along, wide, lats: looksLike(lat, up), lngs: looksLike(lng, along) }
  })
  return (said) => {
    // degrees, minutes and seconds are read as the one number they are
    const text = /°|º|deg/.test(said) ? said.replace(TURNED, (_, whole, minutes, seconds = 0) => String(+whole + minutes / 60 + seconds / 3600)) : said
    const found = new Set()
    for (const { lat, lng, up, along, wide, lats, lngs } of about) {
      for (const one of text.matchAll(lats)) {
        const north = +one[0] - lat
        if (Math.abs(north) > up) continue
        const [from, end] = [Math.max(0, one.index - REACH), one.index + one[0].length]
        for (const other of text.slice(from, end + REACH).matchAll(lngs)) {
          const at = from + other.index
          const between = at >= end ? text.slice(end, at) : at + other[0].length <= one.index ? text.slice(at + other[0].length, one.index) : null
          if (between === null || (between.match(ANY)?.length ?? 0) > BETWEEN) continue
          if (!FINE.test(one[0]) && !FINE.test(other[0])) continue
          const east = +other[0] - lng
          if (Math.abs(east) > along || (north === 0 && east === 0) || Math.hypot(north, east * wide) * KM_A_DEGREE > BESIDE) continue
          found.add(text.slice(0, one.index).split('\n').length)
        }
      }
    }
    return [...found].sort((a, b) => a - b)
  }
}
