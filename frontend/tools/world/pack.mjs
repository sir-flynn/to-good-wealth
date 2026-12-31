// Puts maps and outlines into the files the page reads, and those into an archive with its line in world.lock.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { constants, deflateRawSync } from 'node:zlib'
import { FOLDED, MAGIC, VERSION, foretold, open, pictureSize } from '../../src/world/maps/pack.ts'
import { LOCK, checkLock, hashOf, nameOf } from './check.mjs'
import { licenceOf, licencesFile, onlyInvented } from './notices.mjs'
import { APPROVED } from './sources.mjs'
import { writeTar } from './tar.mjs'

/** Parts are { name, type, content, ... }. The sizes are worked out here. */
function packFile(description, parts) {
  const told = JSON.stringify({ version: parts.some(({ folded }) => folded) ? FOLDED : VERSION, ...description, parts: parts.map(({ content, ...part }) => ({ ...part, bytes: content.length })) })
  const start = Buffer.alloc(8)
  start.write(MAGIC)
  start.writeUInt32LE(Buffer.byteLength(told), 4)
  const file = Buffer.concat([start, Buffer.from(told), ...parts.map(({ content }) => content)])
  open(file) // what is written can be read
  return file
}

/** `pictures` are WebP files by name, `land` the squeezed heights with their grid and step. */
export function packMap({ pictures, land, ...description }) {
  const parts = Object.entries(pictures).map(([name, content]) => ({ name, type: 'picture', ...pictureSize(content), content }))
  const [width, height] = land.grid
  return packFile({ kind: 'map', ...description }, [...parts, { name: 'land', type: 'heights', width, height, step: land.step, ...(land.folded && { folded: true }), content: land.content }])
}

/** `layers` are { sources, data } by name. */
export function packSite({ layers, ...description }) {
  const parts = Object.entries(layers).map(([name, { sources, data }]) => ({ name, type: 'layer', sources, content: deflateRawSync(JSON.stringify(data), { level: 9 }) }))
  return packFile({ kind: 'site', ...description, sources: [...new Set(parts.flatMap(({ sources }) => sources))], licence: licenceOf(parts) }, parts)
}

/** The ways of squeezing that suit heights best, now one and now another. */
const WAYS = [constants.Z_DEFAULT_STRATEGY, constants.Z_FILTERED, constants.Z_HUFFMAN_ONLY, constants.Z_RLE].flatMap((strategy) => [7, 8, 9].map((memLevel) => ({ level: 9, strategy, memLevel })))

/** Heights, each less what its neighbours foretell, which packs small, and `folded` smaller. See readHeights. */
export function packHeights(metres, [width, height], step, { folded = false } = {}) {
  const units = Int16Array.from(metres, (value) => Math.round(value / step))
  const bytes = Buffer.alloc(units.length * 2)
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const left = x ? units[i - 1] : 0
      const above = y ? units[i - width] : 0
      const corner = x && y ? units[i - width - 1] : 0
      const extra = ((units[i] - (!x || !y ? left || above : folded ? foretold(left, above, corner) : left + above - corner)) << 16) >> 16
      const kept = folded ? (extra << 1) ^ (extra >> 31) : extra
      bytes[i] = kept & 255
      bytes[i + units.length] = (kept >> 8) & 255
    }
  }
  if (!folded) return { grid: [width, height], step, content: deflateRawSync(bytes, { level: 9 }) }
  return { grid: [width, height], step, folded, content: WAYS.map((way) => deflateRawSync(bytes, way)).reduce((least, each) => (each.length < least.length ? each : least)) }
}

/** The file a description names, ready for a folder or an archive. */
export function named(file) {
  const { told } = open(file)
  return { name: nameOf(told.kind === 'map' ? `${told.id}-${told.detail}` : `${told.id}-site`, file), bytes: file, sources: told.sources }
}

const load = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { sources: {}, archives: [] })
const save = (path, lock) => writeFileSync(path, `${JSON.stringify(checkLock(lock), null, 2)}\n`)
const describe = (lock, ids, read) => {
  for (const id of new Set(ids)) lock.sources[id] = { ...APPROVED[id], read: read[id] ?? read.all ?? lock.sources[id]?.read }
}

/** Puts sources in the list that no archive has, for maps that are kept in git. */
export function addSources(ids, read, path = LOCK) {
  const lock = load(path)
  describe(lock, ids, read)
  save(path, lock)
}

/**
 * `read` is the day each source was read, or `all` of them; without it a source keeps the day it has. `extracts` are the downloads of
 * OpenStreetMap that it was made from, { address, sha256 }.
 * Writes the archive, with its licences, and puts it in the list, in the place of the one it stands `instead` of. A new one has no
 * address: it is published only on purpose, later. One that is there already is never replaced by another.
 */
export function writeArchive({ name, files: given, folder, read = {}, extracts, instead, lockPath = LOCK }) {
  const files = onlyInvented(given) ? given : [...given, licencesFile(given)]
  const tar = writeTar(files)
  const path = join(folder, name)
  if (existsSync(path) && !readFileSync(path).equals(tar)) throw new Error(`There is another "${name}" already. Give the new one a name of its own`)
  const lock = load(lockPath)
  describe(lock, files.flatMap(({ sources }) => sources), read)
  const entry = {
    name, bytes: tar.length, sha256: hashOf(tar), address: null,
    files: files.map(({ name: file, bytes, sources, kind, covers }) => ({ name: file, ...(kind && { kind }), ...(covers && { covers }), bytes: bytes.length, sha256: hashOf(bytes), sources })),
    ...(extracts?.length ? { extracts } : {}),
  }
  lock.archives = [...lock.archives.filter((other) => other.name !== name && other.name !== instead), entry]
  save(lockPath, lock)
  writeFileSync(path, tar)
  return entry
}
