// Works out the ground plans of the towns from the sketches in ./plans, and says what is wrong with any of them:
//   node tools/towns/make.mjs [--look <folder>] [harbour-1 ...]
// It writes src/scene/town/plans/<id>.json. With --look it also draws each from above, to be checked by eye before it is kept.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { runnerImport } from 'vite'
import { frontend } from '../serve.mjs'
import { png } from './png.mjs'

const [flag, folder] = process.argv.slice(2)
const look = flag === '--look' ? folder : null
const { module: { make, SKETCHES } } = await runnerImport(join(frontend, 'tools/towns/plans/all.ts'), { configFile: false, logLevel: 'warn' })
const wanted = process.argv.slice(look ? 4 : 2)
let wrong = 0
for (const id of wanted.length ? wanted : Object.keys(SKETCHES)) {
  const { json, problems, covered, picture } = make(id)
  writeFileSync(join(frontend, 'src/scene/town/plans', `${id}.json`), `${json}\n`)
  if (look) { mkdirSync(look, { recursive: true }); writeFileSync(join(look, `${id}.png`), png(picture())) }
  console.log(`${id}: ${(json.length / 1024).toFixed(1)} KB, plots on ${Math.round(covered * 100)}% of the land${problems.length ? `\n  ${problems.join('\n  ')}` : ''}`)
  wrong += problems.length
}
process.exitCode = wrong ? 1 : 0
