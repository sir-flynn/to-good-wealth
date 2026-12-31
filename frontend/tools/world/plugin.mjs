// Gives the page a list of the maps that are really there, and serves them. With none, the list is empty and nothing is ever asked for.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkFile, hashOf, readLock } from './check.mjs'
import { HERE } from './fetch.mjs'
import { extractOf } from './notices.mjs'

const NAME = 'virtual:world-files'
const THERE = 'virtual:world-there'
const FOLDER = 'assets/world'

/** Opens a file only if it is on the list, or is of the invented land and so nobody's. What an old bake left behind goes into no build. */
function check(file, lock) {
  const listed = lock.archives.flatMap(({ files }) => files).find(({ name }) => name === file.name)
  if (listed && hashOf(file.bytes) !== listed.sha256) throw new Error(`"${file.name}" is not the file that was listed`)
  const told = checkFile(file, listed?.sources)
  if (!listed && !(told.sources.length === 1 && told.sources[0] === 'invented')) throw new Error(`"${file.name}" is not on the list in world.lock.json`)
  return told
}

/** Everything the page may know of a file before it asks for it. */
export function listWorld(folder, lock) {
  const maps = []
  const sites = []
  const names = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.bin')).sort() : []
  for (const name of names) {
    const bytes = readFileSync(join(folder, name))
    const { kind, id, detail, level, half, lat, lng, turn, steep, maps: within, look, width, sources } = check({ name, bytes }, lock)
    const about = { id, file: name, bytes: bytes.length, lat, lng, turn, sources, extract: extractOf(name, lock) }
    if (kind === 'map') maps.push({ ...about, detail, level, half, steep })
    else sites.push({ ...about, maps: within, look, width })
  }
  const used = new Set([...maps, ...sites].flatMap(({ sources }) => sources))
  const credits = Object.fromEntries([...used].sort().map((id) => {
    const source = lock.sources[id]
    if (!source) throw new Error(`The maps come from "${id}", which world.lock.json does not describe`)
    const { title, licence, terms, address, wording } = source
    return [id, { title, licence, terms, address, wording }]
  }))
  return { maps, sites, credits }
}

/** @param {{ folder?: string }} [options] WORLD_DIR stands in for the usual folder, .world. */
export function world({ folder = resolve(process.env.WORLD_DIR || HERE) } = {}) {
  let out
  return {
    name: 'world-files',
    configResolved(config) {
      out = resolve(config.root, config.build.outDir)
    },
    resolveId: (id) => ([NAME, THERE].includes(id) ? `\0${id}` : undefined),
    load(id) {
      if (id !== `\0${NAME}` && id !== `\0${THERE}`) return
      const list = listWorld(folder, readLock())
      const whole = (detail) => list.maps.some((map) => map.level === 0 && map.detail === detail)
      const trial = list.maps.length > 0 && Object.keys(list.credits).every((source) => source === 'invented')
      return `export default ${JSON.stringify(id.endsWith(NAME) ? list : { fine: whole('fine'), light: whole('light'), trial })}`
    },
    configureServer(server) {
      server.middlewares.use(`/${FOLDER}/`, (request, response) => {
        const name = request.url.split('?')[0].slice(1)
        const there = /^[a-z0-9.-]+\.bin$/.test(name) && existsSync(join(folder, name))
        response.statusCode = there ? 200 : 404
        if (there) response.setHeader('Content-Type', 'application/octet-stream')
        response.end(there ? readFileSync(join(folder, name)) : undefined)
      })
    },
    writeBundle: {
      order: 'post',
      handler() {
        if (!existsSync(folder)) return
        const { maps, sites } = listWorld(folder, readLock())
        const names = [...maps, ...sites].map(({ file }) => file)
        if (!names.length) return
        mkdirSync(join(out, FOLDER), { recursive: true })
        for (const name of names) copyFileSync(join(folder, name), join(out, FOLDER, name))
      },
    },
  }
}
