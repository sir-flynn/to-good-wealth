// Has a card make every shader of every place built by hand, and draw with it: npm run world:shaders. Each place is drawn once at Low and once at
// High, from where somebody arrives, on the land that stands in for its own, and any error or warning of the card fails it. A test without a
// browser only sees that the words of a shader are put together, and not whether a card takes them.
//   node tools/shaders.mjs lake-cabin,aqualot    only these
//   --level ultra                                at other levels
//   --part 1/2                                   the first half of them, for machines that share the work
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { openStudio } from './places/studioPage.mjs'
import { tripped } from './places/tripwire.mjs'
import { readSites } from './places/begin.mjs'
import { frontend, workFolder } from './serve.mjs'

const { values: { level, part }, positionals: [named] } = parseArgs({ allowPositionals: true, options: { level: { type: 'string', default: 'low,high' }, part: { type: 'string', default: '1/1' } } })
const [which, of] = part.split('/').map(Number)
assert(which >= 1 && which <= of, '--part is such as 1/2')
const all = readdirSync(join(frontend, 'src/world/places/built'), { withFileTypes: true }).filter((each) => each.isDirectory()).map(({ name }) => name).sort()
const ids = named ? named.split(',') : all.filter((_, i) => i % of === which - 1)
assert(ids.length && ids.every((id) => all.includes(id)), 'There is no such place')
assert.deepEqual(tripped(), [], 'Nothing is drawn while a folder holds what no place needs')
/** Small, as it is not for looking at. */
const [WIDE, HIGH] = [480, 300]
const sites = readSites()
const work = workFolder('tgw-shaders-')
process.on('exit', work.remove)
const began = Date.now()
const studio = await openStudio({ work: work.path, patience: 120_000 })
const wrong = []
try {
  for (const id of ids) for (const each of level.split(',')) {
    const problems = []
    const tab = await studio.tab(problems)
    const site = sites.find((one) => one.id === id)
    try {
      const { ms } = await tab.evaluate((ask) => window.studio.open(ask), { id, level: each, lat: site?.lat ?? 40, mapped: false, look: site?.look, width: site?.width })
      const { calls } = await tab.evaluate((ask) => window.studio.draw(...ask), [{ name: 'door', turn: 0, tilt: 0, zoom: 1 }, 'dusk', WIDE, HIGH])
      if (await tab.evaluate(() => window.studio.error())) problems.push('The graphics card complained')
      console.log(`${id} at ${each}: ready in ${(ms / 1000).toFixed(1)} s and drawn in ${calls} goes${problems.length ? ', with problems' : ''}`)
    } catch (error) {
      problems.push(error.message)
    }
    wrong.push(...problems.map((problem) => `${id} at ${each}: ${problem}`))
    await tab.close()
  }
} finally {
  await studio.close()
}
if (wrong.length) {
  console.error(wrong.join('\n'))
  process.exitCode = 1
} else console.log(`A card takes every shader of ${ids.length} places. Done in ${((Date.now() - began) / 1000).toFixed(0)} s.`)
