// Makes an archive again, under another name, with the licences of today in it and every map and all the data as it was:
//   node tools/world/relicence.mjs --from <old archive> --to <new archive>
// The new one takes the old one's place in world.lock.json. The old file is only read. It adds no data from OpenStreetMap: which maps an extract
// is behind is known only to whatever drew them, so an archive that lacks one is made by the tool that made its maps.
import { readFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { LIMITS, inflate, open } from '../../src/world/maps/pack.ts'
import { LOCK, hashOf } from './check.mjs'
import { reworded } from './extract.mjs'
import { LICENCES, isExtract } from './notices.mjs'
import { named, packSite, writeArchive } from './pack.mjs'
import { readTar } from './tar.mjs'

/** A place's file with the licence in its description, and its data the same to the byte. */
export async function relicensed(file) {
  const { told, part } = open(file)
  const { parts, version, ...description } = told
  const layers = {}
  for (const { name, sources } of parts) layers[name] = { sources, data: JSON.parse(Buffer.from(await inflate(part.get(name), LIMITS.layer)).toString()) }
  const made = packSite({ ...description, layers })
  const now = open(made).part
  for (const { name } of parts) if (!Buffer.from(now.get(name)).equals(part.get(name))) throw new Error(`The layer "${name}" of "${told.id}" would change`)
  return made
}

/** The files of an old archive, ready for a new one. `listed` are their lines in the list, which say what each extract is behind. */
export const again = (files, listed = []) => Promise.all(files.filter(({ name }) => name !== LICENCES).map(async ({ name, bytes }) => {
  const line = listed.find((each) => each.name === name)
  if (line && isExtract(line)) return { name, kind: line.kind, covers: line.covers, bytes: reworded(bytes), sources: line.sources }
  if (!name.endsWith('.bin')) throw new Error(`"${name}" is not in the list, so nobody can say what it is behind`)
  return named(open(bytes).told.kind === 'site' ? await relicensed(bytes) : bytes)
}))

/** Throws unless the new archive has every map of the old one under the same name with the same bytes, and nothing more but places and notices. */
export function sameMaps(before, after) {
  const mapsOf = (files) => files.filter(({ name, bytes }) => name.endsWith('.bin') && open(bytes).told.kind === 'map')
  const [was, now] = [mapsOf(before), mapsOf(after)]
  if (was.length !== now.length) throw new Error(`There were ${was.length} maps, and now there are ${now.length}`)
  for (const { name, bytes } of was) if (!now.find((file) => file.name === name)?.bytes.equals(bytes)) throw new Error(`"${name}" is not as it was`)
  return was.map(({ name, bytes }) => ({ name, sha256: hashOf(bytes) }))
}

/** Writes the new archive beside the list's other ones, and gives back its line and the maps that are the same in both. */
export async function renew({ from, to, lockPath = LOCK }) {
  const tar = readFileSync(from)
  const listed = JSON.parse(readFileSync(lockPath, 'utf8')).archives.find(({ name }) => name === basename(from)) // unchecked, as its credits may be old
  if (!listed || hashOf(tar) !== listed.sha256) throw new Error(`"${basename(from)}" is not the archive in the list`)
  const old = readTar(tar)
  const files = await again(old, listed.files)
  sameMaps(old, files)
  const entry = writeArchive({ name: basename(to), files, folder: dirname(to), instead: listed.name, extracts: listed.extracts, lockPath })
  return { entry, same: sameMaps(old, readTar(readFileSync(to))) } // and once more, from the disk
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { values: { from, to } } = parseArgs({ options: { from: { type: 'string' }, to: { type: 'string' } } })
  const { entry, same } = await renew({ from: resolve(from), to: resolve(to) })
  for (const { name, sha256 } of same) console.log(`the same: ${name} ${sha256}`)
  console.log(`${entry.name}: ${entry.files.length} files, ${entry.bytes} bytes, ${entry.sha256}`)
}
