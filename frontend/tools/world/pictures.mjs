// What a picture or a sound carries besides what it shows or plays. A camera writes where it stood into one, and programs write words of their own:
// see guard.mjs. What may be in a PNG, a JPEG or a GIF is listed here. All else is refused, as is one that ends too early to be read.
/** What any sort of picture may have somewhere in it, when it tells of itself in EXIF, in Adobe's way or in Photoshop's. */
const ANYWHERE = ['Exif\0\0', 'http://ns.adobe.com/x', '<x:xmpmeta', 'W5M0MpCehiHzreSzNTczkc9d', 'Photoshop 3.0']
const PNG = '\x89PNG\r\n\x1a\n'
/** How it is drawn, its colours, its frames and, in tIME, when it was last changed. */
const PNG_MAY = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT', 'bKGD', 'pHYs', 'tIME', 'acTL', 'fcTL', 'fdAT'])
const WEBP_SAYS = { EXIF: 'EXIF', 'XMP ': 'XMP' }
const WEBP_MAY = new Set(['VP8 ', 'VP8L', 'VP8X', 'ALPH', 'ANIM', 'ANMF', 'ICCP'])

const AFTER = 'something after its end'
const BETWEEN = 'something between its parts'
const SHORT = 'no end'

function* inPNG(bytes) {
  for (let at = PNG.length; at + 12 <= bytes.length;) {
    const kind = bytes.latin1Slice(at + 4, at + 8)
    if (!PNG_MAY.has(kind)) yield `a chunk "${kind.replace(/[^a-z]/gi, '?')}"`
    at += 12 + bytes.readUInt32BE(at)
    if (kind !== 'IEND' || at > bytes.length) continue
    if (at < bytes.length) yield AFTER
    return
  }
  yield SHORT
}

function* inWebP(bytes) {
  const end = Math.min(bytes.length, 8 + bytes.readUInt32LE(4))
  for (let at = 12; at + 8 <= end;) {
    const [kind, size] = [bytes.latin1Slice(at, at + 4), bytes.readUInt32LE(at + 4)]
    if (!WEBP_MAY.has(kind)) yield WEBP_SAYS[kind] ?? `a chunk "${kind.replace(/[^a-z]/gi, '?')}"`
    at += 8 + size + (size % 2)
  }
  if (bytes.length > end + 1) yield AFTER
}

/** The sorts of drawing that every browser knows, its tables, and how often it starts again. */
const JPEG_MAY = new Set([0xc0, 0xc1, 0xc2, 0xc4, 0xda, 0xdb, 0xdd])
/** What JFIF says takes fourteen bytes, and only a small picture makes it longer. */
const mayBeIn = (kind, words) => JPEG_MAY.has(kind) || (kind === 0xe0 && words.startsWith('JFIF\0') && words.length <= 14) || (kind === 0xe2 && words.startsWith('ICC_PROFILE\0'))

/** In a JPEG a part begins with FF and its kind. What is drawn follows some of them, where FF stands before 0 or one of eight marks of its own. */
function* inJPEG(bytes) {
  let drawn = false
  for (let at = 2; at + 2 <= bytes.length;) {
    const kind = bytes[at + 1]
    if (bytes[at] !== 0xff || kind === 0 || (kind >= 0xd0 && kind <= 0xd7)) {
      if (!drawn) yield BETWEEN
      at++
      continue
    }
    if (kind === 0xff) { at++; continue }
    if (kind === 0xd9) {
      if (at + 2 < bytes.length) yield AFTER
      return
    }
    if (at + 4 > bytes.length) break
    const end = at + 2 + bytes.readUInt16BE(at + 2)
    if (!mayBeIn(kind, bytes.toString('latin1', at + 4, end))) yield kind === 0xe1 ? 'EXIF or XMP' : kind === 0xed || kind === 0xfe ? 'text' : `a part of the kind ${kind.toString(16)}`
    drawn = kind === 0xda
    at = end
  }
  yield SHORT
}

/** What has it start again: eleven letters, then a 1 and how often. */
const LOOPS = /^\x0b(?:NETSCAPE2\.0|ANIMEXTS1\.0)\x03\x01[^]{2}\0$/

function* inGIF(bytes) {
  const colours = (flags) => (flags & 0x80 ? 3 * 2 ** ((flags & 7) + 1) : 0)
  /** Where the pieces that begin here have ended. Each says how long it is, and the last is empty. */
  const past = (at) => {
    while (bytes[at] > 0) at += 1 + bytes[at]
    return at + 1
  }
  for (let at = 13 + colours(bytes[10]); at < bytes.length;) {
    const [kind, label] = [bytes[at], bytes[at + 1]]
    if (kind === 0x3b) {
      if (at + 1 < bytes.length) yield AFTER
      return
    }
    if (kind === 0x2c) {
      at = past(at + 11 + colours(bytes[at + 9]))
    } else if (kind === 0x21) {
      const end = past(at + 2)
      if (label === 0xfe || label === 1) yield 'text'
      else if (label === 0xf9 ? bytes[at + 2] !== 4 || end !== at + 8 : label !== 0xff || !LOOPS.test(bytes.toString('latin1', at + 2, end))) yield 'a block that is not for drawing'
      at = end
    } else {
      yield BETWEEN
      return
    }
  }
  yield SHORT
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

/** What nobody reads here and may say where it was made, by how each begins. No text of ours begins like one. */
const OTHERS = [
  ['an icon or a cursor', /^\0\0[\x01\x02]\0/],
  ['a JPEG XL', /^(?:\xff\x0a|\0\0\0\x0cJXL )/],
  ['a JPEG 2000', /^(?:\xff\x4f\xff\x51|\0\0\0\x0cjP {2})/],
  ['a TIFF', /^(?:II[*+]\0|MM\0[*+])/],
  ['a PDF', /^(?:\xef\xbb\xbf)?\s*%PDF-/],
  ['a film or a sound', /^[\0-\x08][^]{3}(?:ftyp|styp|moov|moof|mdat|wide|free|skip|pnot)/], // MP4, MOV, M4A and 3GP
  ['a film or a sound', /^(?:\x1a\x45\xdf\xa3|(?:RIFF|RIFX|RF64|BW64)[^]{4}(?:AVI |WAVE|RMID)|FORM[^]{4}AIF[FC]|OggS\0|fLaC[\0\x80]|caff\0|FLV\x01|\x30\x26\xb2\x75)/], // WebM, AVI, WAV, AIFF, Ogg, FLAC, CAF, FLV and WMV
  ['a film', /^(?:\0\0\x01[\xb3\xba]|(?=[^]*\0)(?:G[^]{187}G[^]{187}G|[^]{4}G[^]{191}G[^]{191}G))/], // MPEG, by itself or in packets
  ['a sound', /^\xff[\xf0\xf1\xf8\xf9]/], // AAC
]
const MP3 = /^(?:ID3[\0-\x08]|\xff[\xe0-\xef\xf2-\xf7\xfa-\xfd\xff])/
/** Thousands of bits a second, and thousands of samples, for the newest sort of MP3 and the two older ones. */
const BITS = [[32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]]
const SAMPLES = { 3: [44.1, 48, 32], 2: [22.05, 24, 16], 0: [11.025, 12, 8] }

/** Where the sound begins, or null if there is more before it than the name of the program that wrote it. */
function afterTag(bytes) {
  if (bytes.latin1Slice(0, 3) !== 'ID3') return 0
  const sizeAt = (at) => bytes.subarray(at, at + 4).reduce((sum, each) => sum * 128 + each, 0)
  const end = bytes.length < 10 ? Infinity : 10 + sizeAt(6)
  if (end > bytes.length || bytes[3] !== 4 || bytes[5]) return null
  let at = 10
  while (at + 10 <= end && bytes[at]) {
    const next = at + 10 + sizeAt(at + 4)
    if (next > end || !/^TSSE[^]{4}\0\0\x03Lavf[\d.]+\0?$/.test(bytes.toString('latin1', at, next))) return null
    at = next
  }
  return bytes.subarray(at, end).every((each) => !each) ? end : null
}

/** Whether an MP3 is one piece of sound after another to its last byte. */
function isOnlySound(bytes) {
  let at = afterTag(bytes)
  if (at === null || at === bytes.length) return false
  while (at + 4 <= bytes.length) {
    const [first, kind, how] = bytes.subarray(at, at + 3)
    const newest = (kind & 0x18) === 0x18
    const bits = BITS[newest ? 0 : 1][(how >> 4) - 1]
    const samples = SAMPLES[(kind >> 3) & 3]?.[(how >> 2) & 3]
    if (first !== 0xff || (kind & 0xe6) !== 0xe2 || !bits || !samples) return false
    at += Math.floor(((newest ? 144 : 72) * bits) / samples) + ((how >> 1) & 1)
  }
  return at === bytes.length
}

/** What a file is that is no picture we read and can say where it was made, or null. An MP3 that is nothing but its sound is let by. */
export function otherIn(start, all) {
  if (readerFor(start)) return null
  if (MP3.test(start)) return isOnlySound(all()) ? null : 'a sound with something besides'
  const found = OTHERS.find(([, begins]) => begins.test(start))
  return found ? `${found[0]}, which can carry a place` : null
}

const WRITTEN = /data:image(?:\\?\/|%2f)[^,"'()<>\s]{0,200}?;\s*base64\s*,/gi
/** What ends such a picture. It may go over several lines, and each of them may begin with spaces. */
const STOP = /[^\w+/=\-%&#;\\\s]|&(?!#)|(?<!\s)[ \t]+(?!\s)/g
/** Signs that were written in another way, for an address, in XML or in code. */
const plainly = (text) => text.replace(/%([0-9a-f]{2})|&#x([0-9a-f]{1,5});|\\(?:x|u00)([0-9a-f]{2})|&#(\d{1,6});/gi, (_, a, b, c, d) => String.fromCodePoint(d ? +d : parseInt(a ?? b ?? c, 16))).replace(/\\[nrt]|\\|\s/g, '')

/** The pictures that are written into a text in base64, each with its line, counted from 1. */
export function* picturesIn(text) {
  let [line, counted] = [1, 0]
  for (const { 0: { length }, index } of text.matchAll(WRITTEN)) {
    for (; counted < index; counted++) if (text[counted] === '\n') line++
    STOP.lastIndex = index + length
    const end = STOP.exec(text)?.index ?? text.length
    const bytes = Buffer.from(plainly(text.slice(index + length, end)).match(/^[\w+/-]*/)[0], 'base64')
    if (bytes.length) yield { line, bytes }
  }
}
