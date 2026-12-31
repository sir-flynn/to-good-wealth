// Puts maps and outlines into the files the page reads, and those into an archive with its line in world.lock.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deflateRawSync } from 'node:zlib'
import { MAGIC, VERSION, open, pictureSize } from '../../src/world/maps/pack.ts'
import { LOCK, checkLock, hashOf, nameOf } from './check.mjs'
import { licencesFile, onlyInvented } from './notices.mjs'
import { APPROVED } from './sources.mjs'
import { writeTar } from './tar.mjs'

/** Parts are { name, type, content, ... }. The sizes are worked out here. */
function packFile(description, parts) {
  const told = JSON.stringify({ version: VERSION, ...description, parts: parts.map(({ content, ...part }) => ({ ...part, bytes: content.length })) })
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
  return packFile({ kind: 'map', ...description }, [...parts, { name: 'land', type: 'heights', width, height, step: land.step, content: land.content }])
}

/** The Open Database Licence wants its name and address in the data itself, for each layer that OpenStreetMap had a part in. */
function licenceOf(parts) {
  const layers = parts.filter(({ sources }) => sources.includes('openstreetmap')).map(({ name }) => name)
  const { licence: name, terms, wording } = APPROVED.openstreetmap
  return layers.length ? { licence: { name, terms, wording, layers } } : {}
}

/** `layers` are { sources, data } by name. */
export function packSite({ layers, ...description }) {
  const parts = Object.entries(layers).map(([name, { sources, data }]) => ({ name, type: 'layer', sources, content: deflateRawSync(JSON.stringify(data), { level: 9 }) }))
  return packFile({ kind: 'site', ...description, sources: [...new Set(parts.flatMap(({ sources }) => sources))], ...licenceOf(parts) }, parts)
}

/** Heights, each less what its neighbours foretell, which packs small. */
export function packHeights(metres, [width, height], step) {
  const units = Int16Array.from(metres, (value) => Math.round(value / step))
  const bytes = Buffer.alloc(units.length * 2)
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const left = x ? units[i - 1] : 0
      const above = y ? units[i - width] : 0
      const extra = units[i] - (x && y ? left + above - units[i - width - 1] : left || above)
      bytes[i] = extra & 255
      bytes[i + units.length] = (extra >> 8) & 255
    }
  }
  return { grid: [width, height], step, content: deflateRawSync(bytes, { level: 9 }) }
}

/** The file a description names, ready for a folder or an archive. */
export function named(file) {
  const { told } = open(file)
  return { name: nameOf(told.kind === 'map' ? `${told.id}-${told.detail}` : `${told.id}-site`, file), bytes: file, sources: told.sources }
}

const load = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { sources: {}, archives: [] })
const save = (path, lock) => writeFileSync(path, `${JSON.stringify(checkLock(lock), null, 2)}\n`)
const describe = (lock, ids, read) => {
  for (const id of new Set(ids)) lock.sources[id] = { ...APPROVED[id], read: read[id] ?? read.all }
}

/** Puts sources in the list that no archive has, for maps that are kept in git. */
export function addSources(ids, read, path = LOCK) {
  const lock = load(path)
  describe(lock, ids, read)
  save(path, lock)
}

/**
 * Writes the archive, with its licences, and puts it in the list, in the place of the one it stands `instead` of. A new one has no
 * address: it is published only on purpose, later. One that is there already is never replaced by another.
 */
export function writeArchive({ name, files: given, folder, read, instead, lockPath = LOCK }) {
  const files = onlyInvented(given) ? given : [...given, licencesFile(given)]
  const tar = writeTar(files)
  const path = join(folder, name)
  if (existsSync(path) && !readFileSync(path).equals(tar)) throw new Error(`There is another "${name}" already. Give the new one a name of its own`)
  const lock = load(lockPath)
  describe(lock, files.flatMap(({ sources }) => sources), read)
  const entry = {
    name, bytes: tar.length, sha256: hashOf(tar), address: null,
    files: files.map(({ name: file, bytes, sources, kind }) => ({ name: file, ...(kind && { kind }), bytes: bytes.length, sha256: hashOf(bytes), sources })),
  }
  lock.archives = [...lock.archives.filter((other) => other.name !== name && other.name !== instead), entry]
  save(lockPath, lock)
  writeFileSync(path, tar)
  return entry
}
