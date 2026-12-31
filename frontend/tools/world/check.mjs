// What has to be true of the list of world files, and of an archive of them, before any of it is used.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { open } from '../../src/world/maps/pack.ts'
import { checkExtract } from './extract.mjs'
import { LICENCES, checkCovers, checkNotices, isExtract, isNotice, licenceOf, licencesFile, onlyInvented } from './notices.mjs'
import { APPROVED } from './sources.mjs'
import { readTar } from './tar.mjs'

export const LOCK = fileURLToPath(new URL('../../world/world.lock.json', import.meta.url))
/** Players are sent here for the OpenStreetMap data, so an archive may be nowhere but in a release of this repository. */
const RELEASES = 'https://github.com/sir-flynn/to-good-wealth/releases/download/'
const TAG = /^[A-Za-z0-9][A-Za-z0-9.-]*$/
const MOST_IN_AN_ARCHIVE = 1_000_000_000
const SHA = /^[0-9a-f]{64}$/
const DAY = /^\d{4}-\d{2}-\d{2}$/

export const hashOf = (bytes) => createHash('sha256').update(bytes).digest('hex')
/** The name a file goes by: what it is, then the beginning of its hash, so that a changed file has a new address. */
export const nameOf = (what, bytes) => `${what}-${hashOf(bytes).slice(0, 16)}.bin`
export const holdsHash = (name, hash) => name.endsWith(`-${hash.slice(0, 16)}.bin`)

export const readLock = (path = LOCK) => checkLock(JSON.parse(readFileSync(path, 'utf8')))

function isPublished(name, address) {
  const [tag, file, ...more] = address?.startsWith?.(RELEASES) ? address.slice(RELEASES.length).split('/') : []
  return TAG.test(tag ?? '') && file === name && !more.length
}

/** Every file has its sources, and every source its licence, address, day it was read and the words it asks for. */
export function checkLock(lock) {
  for (const [id, source] of Object.entries(lock.sources)) {
    const approved = APPROVED[id]
    if (!approved) throw new Error(`"${id}" is not on the list of sources we may use`)
    for (const field of ['title', 'licence', 'terms', 'address', 'wording']) {
      if (!source[field]?.trim()) throw new Error(`"${id}" has no ${field}`)
      if (source[field] !== approved[field]) throw new Error(`The ${field} of "${id}" is not the one agreed`)
    }
    if (!DAY.test(source.read ?? '')) throw new Error(`"${id}" does not say on which day it was read`)
  }
  const seen = new Set()
  for (const { name, bytes, sha256, address, files, extracts = [] } of lock.archives) {
    if (!(bytes > 0 && bytes <= MOST_IN_AN_ARCHIVE) || !SHA.test(sha256)) throw new Error(`"${name}" has no proper size or hash`)
    if (address !== null && !isPublished(name, address)) throw new Error(`"${name}" has no proper address`)
    for (const from of extracts) if (!from.address?.startsWith('https://') || !SHA.test(from.sha256)) throw new Error(`"${name}" does not say properly which extracts it was made from`)
    if (!files.length) throw new Error(`"${name}" lists no files`)
    for (const file of files) {
      const notice = isNotice(file)
      const known = notice ? `${name} ${file.name}` : file.name // every archive may have a LICENCES.txt of its own
      if (seen.has(known)) throw new Error(`"${file.name}" is listed twice`)
      seen.add(known)
      if (!SHA.test(file.sha256) || !(file.bytes > 0)) throw new Error(`"${file.name}" has no proper size or hash`)
      if (!notice && !holdsHash(file.name, file.sha256)) throw new Error(`The name of "${file.name}" does not hold its hash`)
      if (!file.sources?.length) throw new Error(`"${file.name}" does not say where it came from`)
      for (const id of file.sources) if (!lock.sources[id]) throw new Error(`"${file.name}" came from "${id}", which is not described`)
    }
    checkCovers(files)
    if (address !== null) checkNotices(name, files)
  }
  return lock
}

const same = (a, b) => a.length === b.length && [...a].sort().every((value, i) => value === [...b].sort()[i])

/** Opens one file as the page will. Its pictures are measured without being unpacked. */
export function checkFile({ name, bytes }, sources) {
  if (!holdsHash(name, hashOf(bytes))) throw new Error(`"${name}" does not match the hash in its name`)
  let told
  try {
    ({ told } = open(bytes))
  } catch (error) {
    throw new Error(`"${name}": ${error.message}`)
  }
  if (sources && !same(told.sources, sources)) throw new Error(`"${name}" names other sources than the list does`)
  if (told.kind === 'site') {
    const due = licenceOf(told.parts)
    if ((told.sources.includes('openstreetmap') && !due) || !isDeepStrictEqual(told.licence, due)) throw new Error(`"${name}" does not carry the licence of its OpenStreetMap layers. If it is an old one, run npm run world again. If the credit has changed, make a new archive: see relicence.mjs`)
  }
  return told
}

/** The licences in an archive have to be what they would be if it were made today, or an old credit would go out unnoticed. */
function checkLicences({ name, files: listed }, files) {
  if (onlyInvented(listed)) return
  const others = files.filter((file) => file.name !== LICENCES).map((file) => ({ ...listed.find((each) => each.name === file.name), bytes: file.bytes }))
  const there = files.find((file) => file.name === LICENCES)
  if (!there?.bytes.equals(licencesFile(others).bytes)) throw new Error(`The ${LICENCES} of "${name}" does not say what it should by now. Make the archive again under a new name: see relicence.mjs`)
}

/** Takes an archive apart, in memory, and gives back its files only if every one of them is right. */
export function checkArchive(tar, listed) {
  if (tar.length !== listed.bytes) throw new Error(`"${listed.name}" is ${tar.length} bytes, not ${listed.bytes}`)
  if (hashOf(tar) !== listed.sha256) throw new Error(`"${listed.name}" does not match its hash`)
  const files = readTar(tar)
  for (const file of files) {
    const expected = listed.files.find(({ name }) => name === file.name)
    if (!expected) throw new Error(`"${listed.name}" holds "${file.name}", which is not on the list`)
    if (file.bytes.length !== expected.bytes || hashOf(file.bytes) !== expected.sha256) throw new Error(`"${file.name}" is not the file that was listed`)
    if (isExtract(expected)) checkExtract(file)
    else if (!isNotice(expected)) checkFile(file, expected.sources)
  }
  const missing = listed.files.find(({ name }) => !files.some((file) => file.name === name))
  if (missing) throw new Error(`"${listed.name}" has no "${missing.name}"`)
  checkLicences(listed, files)
  return files
}
