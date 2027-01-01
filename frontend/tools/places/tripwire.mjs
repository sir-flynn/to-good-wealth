// Reads every folder of src/world/places/built before anything in it has run: npm run world:folders. What is in one runs with all the rights
// of whoever draws or tests it. This is a tripwire for what nobody needs who builds a place, and not a fence: read a stranger's folder first.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseSync } from 'vite'
import { frontend } from '../serve.mjs'
import { unhooked } from './hooked.mjs'

const PLACES = 'src/world/places'
/** What reaches the network, the page, the computer or code that is not in the file. */
const REFUSED = new Set(['fetch', 'WebSocket', 'Worker', 'eval', 'Function', 'globalThis', 'window', 'document', 'process', 'localStorage', 'sessionStorage',
  'SharedWorker', 'XMLHttpRequest', 'EventSource', 'importScripts', 'navigator', 'location', 'self', 'postMessage', 'indexedDB', 'caches', 'setTimeout', 'setInterval', 'require', 'Reflect'])
/** Parts of three.js that fetch, and the way from any value to a function made from words. */
const isReach = (name) => name === 'constructor' || /Loader$/.test(name)

/** Every node of a parsed file, each with the one that holds it and under what name. */
function* nodes(node, held, as) {
  if (Array.isArray(node)) for (const each of node) yield* nodes(each, held, as)
  else if (node && typeof node === 'object') {
    if (node.type) yield [node, held, as]
    for (const [key, value] of Object.entries(node)) if (key !== 'parent') yield* nodes(value, node.type ? node : held, key)
  }
}

/** What is wrong with the text of one file, in words. `inside` says whether a path that it imports is one it may. */
export function amiss(text, inside) {
  const { program, errors } = parseSync('place.ts', text, { lang: 'ts', sourceType: 'module' })
  if (errors.length) return ['cannot be read']
  const found = new Set()
  for (const [node, held, as] of nodes(program)) {
    const { type } = node
    if (type === 'ImportExpression' || type === 'TSImportType') found.add('uses import(')
    else if (type === 'TSImportEqualsDeclaration') found.add('uses require')
    else if (type === 'MetaProperty' && node.meta?.name === 'import') found.add('uses import.meta')
    else if (/^(Import|ExportNamed|ExportAll)Declaration$/.test(type) && node.source) {
      const from = node.source.value
      if (from !== 'three' && !(/^\.\.?\//.test(from) && inside(from))) found.add(`imports ${JSON.stringify(from)}`)
    } else if (type === 'Identifier') {
      // what another thing calls its own is no reach to the page: a mood has a colour for its window
      const own = !held?.computed && ((held?.type === 'MemberExpression' && as === 'property') || (/^(Property|PropertyDefinition|MethodDefinition|TSPropertySignature|TSMethodSignature)$/.test(held?.type) && as === 'key' && !held.shorthand))
      if (isReach(node.name) ? held?.type !== 'MethodDefinition' : REFUSED.has(node.name) && !own) found.add(`uses ${node.name}`)
    } else if (type === 'Literal' && typeof node.value === 'string' && held?.type === 'MemberExpression' && as === 'property' && (REFUSED.has(node.value) || isReach(node.value))) found.add(`uses ${node.value}`)
  }
  return [...found]
}

/** What is wrong in the folders of the places, each with its file. */
export function tripped(root = frontend) {
  const places = resolve(root, PLACES)
  const built = join(places, 'built')
  const here = (path) => relative(root, path).split(sep).join('/')
  const look = (folder) => readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name)
    if (entry.isDirectory()) return look(path)
    if (!entry.isFile()) return [`${here(path)}: a link`]
    if (!/^[\w-]+\.ts$/.test(entry.name)) return [`${here(path)}: not a .ts file`]
    const inside = (from) => /^[\w./-]+$/.test(from) && resolve(dirname(path), from).startsWith(places + sep)
    return amiss(readFileSync(path, 'utf8'), inside).map((why) => `${here(path)}: ${why}`)
  })
  return !existsSync(built) ? [] : readdirSync(built, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? look(join(built, entry.name)) : entry.isFile() ? [] : [`${here(join(built, entry.name))}: a link`]))
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const found = tripped()
  for (const each of found) console.error(each)
  console.log(found.length ? 'A place is built from .ts files that import only three and what is in src/world/places. See docs/PLACES.md.' : 'The folders of the places hold nothing but places.')
  const bare = unhooked(frontend)
  if (bare) console.log(bare)
  if (found.length) process.exitCode = 1
}
