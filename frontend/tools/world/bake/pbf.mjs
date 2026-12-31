// Reads the parts of a downloaded OpenStreetMap extract that lie near some places. The format: https://wiki.openstreetmap.org/wiki/PBF_Format
import { closeSync, openSync, readSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

const LARGEST = 64 * 1024 * 1024
const SHORT = 'An extract of OpenStreetMap is cut short'
const text = new TextDecoder()

/** Walks the fields of a message: next() moves on, and then `field` and one of the readers tell what is there. */
class Message {
  constructor(bytes, at = 0, end = bytes.length) {
    Object.assign(this, { bytes, at, end, field: 0, kind: 0 })
  }

  next() {
    if (this.at >= this.end) return false
    const key = this.whole()
    this.field = Math.floor(key / 8)
    this.kind = key % 8
    return true
  }

  whole() {
    let value = 0
    let scale = 1
    for (;;) {
      if (this.at >= this.end || scale > 2 ** 63) throw new Error(SHORT)
      const byte = this.bytes[this.at++]
      value += (byte & 127) * scale
      if (byte < 128) return value
      scale *= 128
    }
  }

  signed() {
    const value = this.whole()
    return value % 2 ? -(value + 1) / 2 : value / 2
  }

  part() {
    const length = this.whole()
    const from = this.at
    this.at += length
    if (this.at > this.end) throw new Error(SHORT)
    return new Message(this.bytes, from, this.at)
  }

  get content() { return this.bytes.subarray(this.at, this.end) }

  skip() {
    if (this.kind === 0) this.whole()
    else if (this.kind === 2) this.part()
    else if (this.kind === 5) this.at += 4
    else if (this.kind === 1) this.at += 8
    else throw new Error('An extract of OpenStreetMap cannot be read')
  }

  list(read = 'whole') {
    const out = []
    while (this.at < this.end) out.push(this[read]())
    return out
  }

  running() {
    let sum = 0
    return this.list('signed').map((value) => (sum += value))
  }
}

function* blobs(path) {
  const file = openSync(path)
  let at = 0
  const read = (length, last = false) => {
    if (length > LARGEST) throw new Error('An extract of OpenStreetMap has a part that is too large')
    const bytes = Buffer.alloc(length)
    const got = readSync(file, bytes, 0, length, at)
    at += got
    if (got !== length && !(got === 0 && last)) throw new Error(SHORT)
    return got ? bytes : null
  }
  try {
    for (;;) {
      const start = read(4, true)
      if (!start) return
      const head = new Message(read(start.readUInt32BE()))
      let type = ''
      let size = 0
      while (head.next()) {
        if (head.field === 1) type = text.decode(head.part().content)
        else if (head.field === 3) size = head.whole()
        else head.skip()
      }
      const blob = new Message(read(size))
      while (blob.next()) {
        if (blob.field === 1) yield { type, bytes: blob.part().content }
        else if (blob.field === 3) yield { type, bytes: inflateSync(blob.part().content, { maxOutputLength: LARGEST }) }
        else blob.skip()
      }
    }
  } finally {
    closeSync(file)
  }
}

function tagsOf(keys, values, words) {
  const tags = {}
  for (let i = 0; i < keys.length; i++) tags[words(keys[i])] = words(values[i])
  return tags
}

/**
 * `boxes` are { south, west, north, east }. Gives the day the extract was made, and every tagged node, way and relation of which
 * some point is in a box, shaped as Overpass gives them. A way that leaves the box is told only as far as its points are known.
 */
export function readExtract(path, boxes) {
  const nodes = new Map()
  const ways = new Map()
  const elements = []
  let read
  const inBox = (lat, lon) => boxes.some(({ south, west, north, east }) => lat >= south && lat <= north && lon >= west && lon <= east)
  for (const { type, bytes } of blobs(path)) {
    const block = new Message(bytes)
    if (type === 'OSMHeader') {
      while (block.next()) {
        if (block.field === 32) read = new Date(block.whole() * 1000).toISOString().slice(0, 10)
        else block.skip()
      }
      continue
    }
    let strings = []
    const groups = []
    let [grain, latFrom, lonFrom] = [100, 0, 0]
    while (block.next()) {
      if (block.field === 1) {
        const table = block.part()
        while (table.next()) strings.push(table.part().content)
      } else if (block.field === 2) groups.push(block.part())
      else if (block.field === 17) grain = block.whole()
      else if (block.field === 19) latFrom = block.whole()
      else if (block.field === 20) lonFrom = block.whole()
      else block.skip()
    }
    const words = (i) => (typeof strings[i] === 'string' ? strings[i] : (strings[i] = text.decode(strings[i])))
    for (const group of groups) while (group.next()) {
      if (group.field === 2) dense(group.part(), words, (value) => (latFrom + grain * value) / 1e9, (value) => (lonFrom + grain * value) / 1e9)
      else if (group.field === 3) way(group.part(), words)
      else if (group.field === 4) relation(group.part(), words)
      else group.skip()
    }
    strings = []
  }
  return { osm3s: { timestamp_osm_base: read }, elements }

  function dense(message, words, latOf, lonOf) {
    let [ids, lats, lons, marks] = [[], [], [], []]
    while (message.next()) {
      if (message.field === 1) ids = message.part().running()
      else if (message.field === 8) lats = message.part().running()
      else if (message.field === 9) lons = message.part().running()
      else if (message.field === 10) marks = message.part().list()
      else message.skip()
    }
    let at = 0
    for (let i = 0; i < ids.length; i++) {
      const from = at
      if (marks.length) {
        while (marks[at]) at += 2
        at++
      }
      const [lat, lon] = [latOf(lats[i]), lonOf(lons[i])]
      if (!inBox(lat, lon)) continue
      nodes.set(ids[i], { lat, lon })
      if (at - from > 1) {
        const pairs = marks.slice(from, at - 1)
        elements.push({ type: 'node', id: ids[i], lat, lon, tags: tagsOf(pairs.filter((_, k) => k % 2 === 0), pairs.filter((_, k) => k % 2), words) })
      }
    }
  }

  function way(message, words) {
    let [id, keys, values, refs] = [0, [], [], []]
    while (message.next()) {
      if (message.field === 1) id = message.whole()
      else if (message.field === 2) keys = message.part().list()
      else if (message.field === 3) values = message.part().list()
      else if (message.field === 8) refs = message.part().running()
      else message.skip()
    }
    if (!refs.some((ref) => nodes.has(ref))) return
    const geometry = refs.map((ref) => nodes.get(ref) ?? null)
    ways.set(id, geometry)
    if (keys.length) elements.push({ type: 'way', id, tags: tagsOf(keys, values, words), geometry })
  }

  function relation(message, words) {
    let [id, keys, values, roles, ids, types] = [0, [], [], [], [], []]
    while (message.next()) {
      if (message.field === 1) id = message.whole()
      else if (message.field === 2) keys = message.part().list()
      else if (message.field === 3) values = message.part().list()
      else if (message.field === 8) roles = message.part().list()
      else if (message.field === 9) ids = message.part().running()
      else if (message.field === 10) types = message.part().list()
      else message.skip()
    }
    const members = ids.flatMap((ref, i) => (types[i] === 1 && ways.has(ref) ? [{ type: 'way', role: words(roles[i]), geometry: ways.get(ref) }] : []))
    if (members.length) elements.push({ type: 'relation', id, tags: tagsOf(keys, values, words), members })
  }
}
