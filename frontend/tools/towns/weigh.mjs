// Weighs the code that draws the towns, before any of it is in the game: node tools/towns/weigh.mjs
// What draws a town is to run away from the page, in a worker with a bundle of its own, so anything it takes from three.js is sent twice.
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'

const frontend = fileURLToPath(new URL('../..', import.meta.url))
const TOWN = join(frontend, 'src/scene/town').replaceAll('\\', '/')
const PARTS = {
  worker: `export { drawTown } from '${TOWN}/draw/town'\nexport { readPlan } from '${TOWN}/plans/file'\nexport * from '${TOWN}/draw/detail'`,
  page: `export * from '${TOWN}/draw/handOver'\nexport { townMaterial } from '${TOWN}/draw/material'\nexport { describeTown } from '${TOWN}/describe'\nexport { publicTown } from '${TOWN}/publicTown'`,
}
/** What both may weigh together. The towns may have 90 KB in all (tools/budget.mjs), and their changes, visits and beacon are still to come. */
export const MOST = 80

/** Each part's weight in KB, minified and gzipped, and the files of three.js that came with it. */
export async function weigh(part) {
  const entry = 'virtual:part'
  const { output } = await build({
    configFile: false, logLevel: 'warn', root: frontend,
    plugins: [{ name: 'part', resolveId: (id) => (id === entry ? `\0${entry}` : null), load: (id) => (id === `\0${entry}` ? PARTS[part] : null) }],
    // the page has three.js already
    build: { write: false, rollupOptions: { input: entry, preserveEntrySignatures: 'strict', external: part === 'page' ? ['three'] : [], output: { codeSplitting: false } } },
  })
  const chunks = output.filter(({ type }) => type === 'chunk')
  return { kb: chunks.reduce((sum, { code }) => sum + gzipSync(code, { level: 9 }).length, 0) / 1024, three: chunks.flatMap(({ modules }) => Object.keys(modules)).filter((id) => /[\\/]three[\\/]/.test(id)) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  let all = 0
  for (const part of Object.keys(PARTS)) {
    const { kb, three } = await weigh(part)
    all += kb
    console.log(`${part}: ${kb.toFixed(1)} KB gzipped${three.length ? `, with ${three.join(', ')}` : ''}`)
  }
  console.log(`Together ${all.toFixed(1)} KB, of ${MOST}`)
}
