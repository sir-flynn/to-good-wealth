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

/** Archives that were never published, and may not be: they have a private home closer than the list has it now or elsewhere, or ground left out about it in another shape. */
export const WITHDRAWN = {
  'world-places-1.tar': ['2d29723903f5bb466eb6e7fd271bb0e270e24dc7e01c5485ca6bd2d1049bc084', 'ce521ec9242e987025048de985e90d82f344cf444532d2179b6293a853608763', '3f428811606682f6386797dbfbd6ce8a9987703181833924851e0c08ae50aead'],
  'world-places-2.tar': ['7b73092265b6c27b2dbb3e76f13688dff9f3bfbd6f89549b9cd4781a20730bd5'],
  'world-places-3.tar': ['4e3d02d92a8aae99a758c744922331f1ff6e04a2ae9130df654dfaec3515379c'],
  'world-dreams-31-1.tar': ['20d6ade0faceffedf591d1cb9f3cefa1ada2bbb4a1a3a0a7fdb41aac102bbbeb'],
  'world-dreams-31-2.tar': ['e7f9cf04d2b10f270ea7c368ebbd0504b6ba112be7d8747f21f260983783de1e'],
  'world-dreams-31-3.tar': ['81fc1bb1e0b288c85da41154e4585ffcd5a0bf413d532dea825660293904bd09'],
  'world-dreams-33-1.tar': ['1540a713dad9ec4f6e6191740af68aec69d41c008fd51a6f6a798f681d2ade8b'],
  'world-dreams-33-2.tar': ['fbf46940f12007d81c7286cd8bd29174b2f2641cb777d8cf4f1e24f79c7fe3b2'],
}
/** By what is in them too, as a file can be given any name. */
const WITHDRAWN_SHA = new Set(Object.values(WITHDRAWN).flat())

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
    if (Object.hasOwn(WITHDRAWN, name) || WITHDRAWN_SHA.has(sha256)) throw new Error(`"${name}" tells too closely where a private home is, and must not be used: bring back the newer list`)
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
