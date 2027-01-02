// What the guard reads in a picture, a sound or a film. All of them are put together here, and nothing in them is real.
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { APPROVED, strays } from './guard.mjs'
import { mapFile } from './fixtures.mjs'
import { picturesIn } from './pictures.mjs'

let root
beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'tgw-pictures-')) })
afterEach(() => rmSync(root, { recursive: true, force: true }))

function put(name, content) {
  mkdirSync(dirname(join(root, name)), { recursive: true })
  writeFileSync(join(root, name), content)
  return name
}
/** What the guard says of these bytes, under a name that tells it nothing. */
const said = (bytes) => strays(root, [put('docs/images/a.dat', bytes)])
const all = (...parts) => Buffer.concat(parts.map((part) => (typeof part === 'string' ? Buffer.from(part, 'latin1') : Buffer.from(part))))
const four = (n) => { const bytes = Buffer.alloc(4); bytes.writeUInt32BE(n); return bytes }

const chunk = (kind, words = 'abc') => all(four(words.length), kind, words, four(0))
const png = (...chunks) => all('\x89PNG\r\n\x1a\n', chunk('IHDR'), ...chunks, chunk('IDAT'), chunk('IEND', ''))

const part = (kind, words) => all([0xff, kind, 0, words.length + 2], words)
const JFIF = part(0xe0, `JFIF\0${'\0'.repeat(9)}`)
const SCAN = all(part(0xda, 'x'), [1, 0xff, 0, 0xff, 0xd3, 0xe1])
const jpeg = (...parts) => all('\xff\xd8', JFIF, ...parts, part(0xdb, 'x'), part(0xc2, 'x'), part(0xc4, 'x'), SCAN, part(0xc4, 'x'), SCAN, '\xff\xd9')

const blocks = (...words) => all(...words.flatMap((each) => [[each.length], each]), [0])
/** With both tables of colours, and `21 FE` in each of them and in what is drawn. */
const COLOURS = '\x21\xfe\x21\xfe\x21\xfe'
const drawn = (flags = 0x80) => all([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, flags], flags ? COLOURS : '', [2], blocks('\x21\xfeab', '\x21\xff\x0b'))
const gif = (...parts) => all('GIF89a', [1, 0, 1, 0, 0x80, 0, 0], COLOURS, ...parts, drawn(), drawn(0), ';')
const extra = (label, ...words) => all([0x21, label], blocks(...words))
const LOOPS = '\x01\0\0'

it('walks a GIF block by block, and takes nothing in its colours or what is drawn for a comment', () => {
  for (const fine of [gif(), gif(extra(0xff, 'NETSCAPE2.0', LOOPS)), gif(extra(0xff, 'ANIMEXTS1.0', LOOPS), extra(0xf9, '\0\0\0\0')), all('GIF87a', [1, 0, 1, 0, 0, 0, 0], drawn(0), ';')]) expect(said(fine)).toEqual([])
  const telling = [
    gif(extra(0xfe, 'by me')), gif(extra(0xfe)), gif(extra(0x01, '\0'.repeat(12), 'by me')), gif(extra(0xff, 'XMP DataXMP', '<x')), gif(extra(0xff, 'ICCRGBG1012', 'x')),
    gif(extra(0xff, 'NETSCAPE2.0', LOOPS, 'by me')), gif(extra(0xff, 'NETSCAPE2.0', 'by me')), gif(extra(0xf9, '\0\0\0\0', 'by me')), gif(extra(0x77, 'x')),
    all(gif(), 'more'), all(gif(), ';'), gif().subarray(0, -1), gif().subarray(0, 40), all('GIF89a'), gif('more'),
  ]
  for (const [i, bytes] of telling.entries()) expect(said(bytes), `${i}`).toEqual([expect.stringContaining('a picture that carries')])
})

it('lets by only the chunks of a PNG that say how it is drawn', () => {
  for (const kind of ['PLTE', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT', 'bKGD', 'pHYs', 'acTL', 'fcTL', 'fdAT']) expect(said(png(chunk(kind))), kind).toEqual([])
  for (const kind of ['eXIf', 'tEXt', 'zTXt', 'iTXt', 'sPLT', 'gIFx', 'caBX', 'prVW', 'zzZz', 'idat']) expect(said(png(chunk(kind))), kind).toEqual([expect.stringContaining('a picture that carries')])
  const whole = png()
  for (const wrong of [whole.subarray(0, -12), whole.subarray(0, -3), whole.subarray(0, 8), all(whole, 'x'), all('\x89PNG\r\n\x1a\n', four(0xffffffff), 'IDAT', 'abc')]) expect(said(wrong)).toHaveLength(1)
})

it('lets by only the parts of a JPEG that say how it is drawn, with nothing between them', () => {
  for (const fine of [jpeg(), jpeg(part(0xe2, 'ICC_PROFILE\0\x01\x01')), jpeg(part(0xdd, '\0\x01')), jpeg([0xff, 0xff])]) expect(said(fine)).toEqual([])
  const telling = [
    part(0xe1, 'x'), part(0xe2, 'MPF\0'), part(0xe2, 'FPXR\0'), part(0xe0, 'JFXX\0x'), part(0xe0, `JFIF\0${'\0'.repeat(9)}by me`), part(0xe3, 'x'), part(0xeb, 'JP'), part(0xed, 'x'), part(0xee, 'Adobe'), part(0xef, 'x'),
    part(0xfe, 'by me'), part(0xf0, 'x'), all('by me'), [0], [0xff, 0xd3],
  ]
  for (const [i, each] of telling.entries()) expect(said(jpeg(each)), `${i}`).toEqual([expect.stringContaining('a picture that carries')])
  for (const wrong of [jpeg().subarray(0, -2), jpeg().subarray(0, 30), all(jpeg(), 'x'), all(jpeg(), jpeg())]) expect(said(wrong)).toHaveLength(1)
})

const OTHERS = {
  ICO: '\0\0\x01\0\x01\0', cursor: '\0\0\x02\0\x01\0', 'JPEG XL': '\xff\x0a\x01', 'JPEG XL in boxes': '\0\0\0\x0cJXL \r\n\x87\n', 'JPEG 2000': '\0\0\0\x0cjP  \r\n\x87\n', 'its bare stream': '\xff\x4f\xff\x51\0',
  TIFF: 'II*\0', 'TIFF the other way': 'MM\0*', BigTIFF: 'II+\0', 'BigTIFF the other way': 'MM\0+', PDF: '%PDF-1.7\n', 'PDF after an empty line': '\n%PDF-1.7\n',
  MP4: '\0\0\0\x18ftypisom', MOV: '\0\0\0\x14ftypqt  ', 'old MOV': '\0\0\0\x08wide\0\0\0\x08mdat', 'MOV from its index': '\0\0\x10\0moov', M4A: '\0\0\0\x18ftypM4A ', '3GP': '\0\0\0\x18ftyp3gp4',
  WebM: '\x1a\x45\xdf\xa3\x01', AVI: 'RIFF\x04\0\0\0AVI ', WAV: 'RIFF\x04\0\0\0WAVE', 'large WAV': 'RF64\xff\xff\xff\xffWAVE', Ogg: 'OggS\0', FLAC: 'fLaC\0', AIFF: 'FORM\0\0\0\x04AIFF',
  WMV: '\x30\x26\xb2\x75\x8e\x66\xcf\x11', FLV: 'FLV\x01\x05', MPEG: '\0\0\x01\xba\x44', 'bare MPEG': '\0\0\x01\xb3\x14', 'MPEG in packets': `G\x40${'\0'.repeat(186)}G\x40${'\0'.repeat(186)}G\x40`, AAC: '\xff\xf1\x50\x80',
}
it.each(Object.entries(OTHERS))('refuses what can carry a place, by how it begins and not by its name: %s', (_, start) => {
  const bytes = all(start, '\0'.repeat(64))
  expect(said(bytes)).toEqual([expect.stringMatching(/^docs\/images\/a\.dat: an? .*, which can carry a place$/)])
  expect(strays(root, [put('frontend/public/icons/icon.png', bytes)])).toHaveLength(1)
})

it('takes no words for one of them', () => {
  for (const words of ['the free one', 'the wide one', 'MM and II', 'Go on: GIF, FLAC and %PDF-', 'RIFF and FORM', 'BM', 'ID', 'To mdat']) expect(said(words)).toEqual([])
})

it('lets one of them by for its name and SHA-256 together, once somebody has looked at it', () => {
  const [name, bytes] = ['docs/images/a.ico', all(OTHERS.ICO, 'x')]
  put(name, bytes)
  expect(strays(root, [name])).toHaveLength(1)
  APPROVED.set(name, createHash('sha256').update(bytes).digest('hex'))
  try {
    expect(strays(root, [name])).toEqual([])
    expect(strays(root, [put('docs/images/b.ico', bytes)])).toHaveLength(1)
    expect(strays(root, [put(name, all(bytes, 'x'))])).toHaveLength(1)
  } finally {
    APPROVED.delete(name)
  }
})

/** Frames of 128 kbit/s at 44.1 kHz, of 417 bytes each. */
const frames = (n) => all(...Array.from({ length: n }, () => all([0xff, 0xfb, 0x90, 0xc4], '\0'.repeat(413))))
const size = (n) => [n >> 21, (n >> 14) & 127, (n >> 7) & 127, n & 127]
const tagged = (...parts) => { const body = all(...parts); return all('ID3', [4, 0, 0], size(body.length), body) }
const frame = (kind, words) => all(kind, size(words.length), [0, 0], words)
const MADE_BY = frame('TSSE', '\x03Lavf1.2.3\0')

it('lets a sound by that carries the sound and the program that wrote it, and nothing else', () => {
  for (const fine of [frames(3), all(tagged(MADE_BY), frames(3)), all(tagged(MADE_BY, '\0'.repeat(20)), frames(1))]) expect(said(fine)).toEqual([])
  const telling = [
    all(tagged(frame('TIT2', '\x03At home')), frames(2)), all(tagged(MADE_BY, frame('GEOB', 'x')), frames(2)), all(tagged(frame('TSSE', '\x03By me, at home\0')), frames(2)), all(tagged(MADE_BY, '\0\0by me'), frames(2)),
    all(frames(2), 'TAG', ' '.repeat(125)), all(frames(2), 'APETAGEX'), all(frames(1), 'by me', frames(1)), all(tagged(MADE_BY), 'by me', frames(2)), all(tagged(MADE_BY), tagged(MADE_BY), frames(1)),
    frames(2).subarray(0, -1), tagged(MADE_BY), all('ID3', [3, 0, 0], size(0), frames(1)), all('ID3', [4, 0, 0x40], size(0), frames(1)),
  ]
  for (const [i, bytes] of telling.entries()) expect(said(bytes), `${i}`).toEqual([expect.stringContaining('a sound with something besides')])
})

it('reads a picture that is written into a text as the picture that it is, and says the line', () => {
  const as = (bytes, kind = 'png') => `data:image/${kind};base64,${bytes.toString('base64')}`
  const svg = (at) => `<svg xmlns="http://www.w3.org/2000/svg">\n  <image href="${at}"/>\n</svg>\n`
  const one = (text, name = 'docs/images/a.svg') => strays(root, [put(name, text)])
  for (const [bytes, kind] of [[png(), 'png'], [jpeg(), 'jpeg'], [gif(), 'gif']]) expect(one(svg(as(bytes, kind)))).toEqual([])
  const bad = png(chunk('tEXt', 'by me, and by somebody else besides'))
  const found = [expect.stringMatching(/^docs\/images\/a\.svg:2: (?:a picture written into it: )+a picture that carries/)]
  const url = as(bad)
  const ways = [
    url, as(bad, 'jpeg'), url.replace('data:image/png;base64', 'DATA:Image/PNG;Base64'), url.replace(';base64', ';charset=utf-8;base64'), url.replace(/=+$/, ''),
    url.replace(/(.{30})/g, '$1\n    '), url.replace(/(.{60})/g, '$1&#10;'), url.replaceAll('+', '%2B').replaceAll('/', '%2F').replace('data:image%2F', 'data:image/').replaceAll('=', '%3D'), url.replaceAll('/', '\\/'),
    as(Buffer.from(svg(url)), 'svg+xml'), as(Buffer.from(`\ufeff${svg(url)}`, 'utf16le'), 'svg+xml'), as(all('II*\0', '\0'.repeat(9))),
  ]
  for (const [i, each] of ways.slice(0, -1).entries()) expect(one(svg(each)), `${i}`).toEqual(found)
  expect(one(svg(ways.at(-1)))).toEqual([expect.stringMatching(/^docs\/images\/a\.svg:2: .*which can carry a place$/)])
  expect(one(svg(as(mapFile())))).toEqual([expect.stringContaining('a packed map')])
  for (const name of ['docs/a.md', 'docs/a.html', 'frontend/src/a.ts', 'frontend/src/a.css', 'docs/a.json']) expect(one(`x\n"${url}"`, name), name).toEqual([expect.stringContaining(`${name}:2: `)])
  expect(one(`"${as(png())}"\n"${as(png())}"\n"${url}"`, 'docs/a.md')).toEqual([expect.stringContaining('docs/a.md:3: ')])
  expect(one('`data:image/png;base64,${image}` and "data:image/png;base64," in words', 'docs/a.md')).toEqual([])
})

it('is as quick with many of them as with none', () => {
  for (const piece of ['data:image/', 'data:image/png;base64,', 'data:image/;', 'data:image/png;base64,AAAA ', 'A', '%', '&#', ' ']) {
    const start = performance.now()
    Array.from(picturesIn(`data:image/png;base64,${piece.repeat(400_000 / piece.length)}`))
    expect(performance.now() - start, piece).toBeLessThan(2000)
  }
})
