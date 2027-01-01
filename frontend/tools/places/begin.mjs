// Makes the folder of a place from the small house in src/world/places/starter.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { frontend } from '../serve.mjs'
import { isPlain } from './names.mjs'

const places = join(frontend, 'src/world/places')
export const readSites = () => JSON.parse(readFileSync(join(frontend, 'world/sites.json'), 'utf8')).sites

/** Where somebody lives nothing may be found out, so what the usual words ask for must not be there. */
const OF_A_HOME = `// A home, and so all of it is invented, in metres from its middle: u is east, v is south, y is up. Somebody lives near here. Name no source, no true
// measure, no position, no street and nobody's name, here or anywhere else in this folder.
`
/** The land that only homes begin with, in place of the usual one. */
const [HOME, USUAL] = ['homeCountry.ts', 'country.ts']

/** Writes the folder and returns where it is. */
export function begin(id, { sites = readSites(), from = join(places, 'starter'), into = join(places, 'built') } = {}) {
  const site = sites.find((each) => each.id === id)
  assert(isPlain(id ?? '') && site, 'Say which place, by its id in world/sites.json')
  const to = join(into, id)
  assert(!existsSync(to), `${to} is there already`)
  mkdirSync(to)
  for (const name of readdirSync(from).filter((each) => !each.includes('.test.') && each !== (site.home ? USUAL : HOME))) {
    const text = readFileSync(join(from, name), 'utf8').replaceAll("'../built/", "'../").replaceAll("'../kit/", "'../../kit/")
    writeFileSync(join(to, name === HOME ? USUAL : name), site.home && name === 'measures.ts' ? text.replace(/^(\/\/.*\n)+/, OF_A_HOME) : text)
  }
  return to
}
