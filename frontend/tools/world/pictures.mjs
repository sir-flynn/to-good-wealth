// What a picture carries besides what it shows. A camera writes where it stood into one, and programs write words of their own: see guard.mjs.
/** What any sort of picture may have somewhere in it, when it tells of itself in EXIF, in Adobe's way or in Photoshop's. */
const ANYWHERE = ['Exif\0\0', 'http://ns.adobe.com/x', '<x:xmpmeta', 'W5M0MpCehiHzreSzNTczkc9d', 'Photoshop 3.0']
const PNG = '\x89PNG\r\n\x1a\n'
const PNG_SAYS = { eXIf: 'EXIF', tEXt: 'text', zTXt: 'text', iTXt: 'text' }
const WEBP_SAYS = { EXIF: 'EXIF', 'XMP ': 'XMP' }

const AFTER = 'something after its end'

function* inPNG(bytes) {
  for (let at = PNG.length; at + 12 <= bytes.length; at += 12 + bytes.readUInt32BE(at)) {
    const kind = bytes.latin1Slice(at + 4, at + 8)
    if (PNG_SAYS[kind]) yield PNG_SAYS[kind]
    if (kind !== 'IEND') continue
    if (at + 12 + bytes.readUInt32BE(at) < bytes.length) yield AFTER
    return
  }
}

function* inWebP(bytes) {
  const end = Math.min(bytes.length, 8 + bytes.readUInt32LE(4))
  for (let at = 12; at + 8 <= end;) {
    const [kind, size] = [bytes.latin1Slice(at, at + 4), bytes.readUInt32LE(at + 4)]
    if (WEBP_SAYS[kind]) yield WEBP_SAYS[kind]
    at += 8 + size + (size % 2)
  }
  if (bytes.length > end + 1) yield AFTER
}

/** In a JPEG a part begins with FF and its kind. What is drawn follows some of them, where FF stands before 0 or one of eight marks of its own. */
function* inJPEG(bytes) {
  for (let at = 2; at + 4 <= bytes.length;) {
    const kind = bytes[at + 1]
    if (bytes[at] !== 0xff || kind === 0xff || kind === 0 || (kind >= 0xd0 && kind <= 0xd7)) { at++; continue }
    if (kind === 0xd9) {
      if (at + 2 < bytes.length) yield AFTER
      return
    }
    if (kind === 0xe1) yield 'EXIF or XMP'
    if (kind === 0xed || kind === 0xfe) yield 'text'
    at += 2 + bytes.readUInt16BE(at + 2)
  }
}

function* inGIF(bytes) {
  if (bytes.includes(Buffer.from([0x21, 0xfe]))) yield 'text'
}

/** In the pictures of phones, what is besides is listed by its kind. */
function* inAVIF(bytes) {
  if (/Exif|application\/rdf\+xml/.test(bytes.toString('latin1'))) yield 'EXIF or XMP'
}

/** Which reader is for a file, by how it begins and not by what it is called. Null for what is no picture. */
function readerFor(start) {
  if (start.startsWith(PNG)) return inPNG
  if (start.startsWith('\xff\xd8\xff')) return inJPEG
  if (start.startsWith('RIFF') && start.startsWith('WEBP', 8)) return inWebP
  if (/^GIF8[79]a/.test(start)) return inGIF
  return start.startsWith('ftyp', 4) && /^(avif|avis|heic|heix|heim|heis|hevc|mif1|msf1)/.test(start.slice(8, 12)) ? inAVIF : null
}

/** What a picture says besides what it shows, or null. `start` is how the file begins. */
export function saidIn(start, all) {
  const reader = readerFor(start)
  if (!reader) return null
  const bytes = all()
  const [first] = reader(bytes)
  return first ?? (ANYWHERE.some((says) => bytes.includes(says, 0, 'latin1')) ? 'EXIF or XMP' : null)
}
