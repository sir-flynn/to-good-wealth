// Makes an archive again, under another name, with its licences in it and every map as it was:
//   node tools/world/relicence.mjs --from <old archive> --to <new archive> --place gleneagles --extract <answer from OpenStreetMap> --extract <another>
// The new one takes the old one's place in world.lock.json. The old file is only read.
import { readFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { LIMITS, inflate, open } from '../../src/world/maps/pack.ts'
import { hashOf } from './check.mjs'
import { extractFile, mergeExtracts } from './extract.mjs'
import { LICENCES, drawnFromMap } from './notices.mjs'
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

/** The files of an old archive, ready for a new one. */
export const again = (files) => Promise.all(files.filter(({ name }) => name.endsWith('.bin')).map(async ({ bytes }) => named(open(bytes).told.kind === 'site' ? await relicensed(bytes) : bytes)))

/** Throws unless the new archive has every map of the old one under the same name with the same bytes, and nothing more but places and notices. */
export function sameMaps(before, after) {
  const mapsOf = (files) => files.filter(({ name, bytes }) => name.endsWith('.bin') && open(bytes).told.kind === 'map')
  const [was, now] = [mapsOf(before), mapsOf(after)]
  if (was.length !== now.length) throw new Error(`There were ${was.length} maps, and now there are ${now.length}`)
  for (const { name, bytes } of was) if (!now.find((file) => file.name === name)?.bytes.equals(bytes)) throw new Error(`"${name}" is not as it was`)
  return was.map(({ name, bytes }) => ({ name, sha256: hashOf(bytes) }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const text = { type: 'string' }
  const { values: { from, to, place, extract } } = parseArgs({ options: { from: text, to: text, place: text, extract: { ...text, multiple: true } } })
  const old = readTar(readFileSync(resolve(from)))
  const made = await again(old)
  const files = [...made, extractFile(place, mergeExtracts(extract.map((path) => JSON.parse(readFileSync(resolve(path), 'utf8')))), drawnFromMap(made))]
  sameMaps(old, files)
  const { bytes, sha256 } = writeArchive({ name: basename(to), files, folder: dirname(resolve(to)), read: { all: '2026-12-31' }, instead: basename(from) })
  const written = readTar(readFileSync(resolve(to))) // and once more, from the disk
  for (const { name, sha256: hash } of sameMaps(old, written)) console.log(`the same: ${name} ${hash}`)
  console.log(`${basename(to)}: ${written.length} files, ${bytes} bytes, ${sha256}\n\n${written.find(({ name }) => name === LICENCES).bytes}`)
}
