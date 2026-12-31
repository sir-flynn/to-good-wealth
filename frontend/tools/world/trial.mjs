// Unpacks a place in a real browser, from the game's own server and under its security policy: npm run world:trial
// It uses the invented land unless told of real maps: --maps .world. --keep <folder> saves what they look like. A machine with a
// graphics card says which to use, as for smoke.mjs: SMOKE_ANGLE=d3d11 on Windows. Only then do its times mean anything.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { build } from 'vite'
import { frontend, startServer, workFolder } from '../serve.mjs'
import { world } from './plugin.mjs'

const { values: { maps, keep } } = parseArgs({ options: { maps: { type: 'string', default: join(frontend, 'world/test') }, keep: { type: 'string' } } })
const { SMOKE_ANGLE: angle = 'swiftshader' } = process.env
const FULL_SET = 7 // the whole world and six maps of the place

const work = workFolder('tgw-trial-')
let server
let browser
try {
  const page = join(work.path, 'dist')
  await build({
    root: join(frontend, 'tools/world/trial'), configFile: false, logLevel: 'warn', plugins: [world({ folder: resolve(maps) })],
    worker: { format: 'es' }, build: { outDir: page, emptyOutDir: true, chunkSizeWarningLimit: 2000, assetsInlineLimit: 0 },
  })
  server = await startServer({ page, work: work.path })
  browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const context = await browser.newContext({ viewport: { width: 960, height: 540 } })
  const problems = []
  const asked = []
  context.on('request', (request) => asked.push(request.url()))
  const tab = await context.newPage()
  let giveUp
  const failed = new Promise((_, reject) => { giveUp = reject })
  failed.catch(() => {})
  /** Told at once, because the page itself waits minutes before it gives up on a map. */
  const fail = (words) => {
    problems.push(words)
    giveUp(new Error(words))
  }
  tab.on('pageerror', (error) => fail(error.message))
  tab.on('console', (message) => { if (message.type() === 'error' || message.text().startsWith('Could not get the map')) fail(message.text()) })
  await tab.goto(server.url)
  await tab.waitForFunction(() => window.trial)
  assert.equal(asked.filter((url) => url.includes('/assets/world/')).length, 0, 'A map was asked for before anybody wanted one')

  const lies = await tab.evaluate(() => window.trial.lies())
  console.log(`The shader and the page find the same spot on a shared map to ${Math.max(...lies.map(({ off }) => off)).toFixed(3)} of a dot`)
  assert(lies.length === 6 && lies.every(({ off }) => off < 0.5), `The shader finds other spots on a shared map than the page does: ${JSON.stringify(lies)}`)

  for (const [detail, squeezed] of [['fine', true], ['light', true], ['light', false]]) {
    const told = await Promise.race([failed, tab.evaluate(([detail, squeezed]) => window.trial.run(detail, squeezed), [detail, squeezed])])
    assert(told, `There is no whole place at the "${detail}" detail`)
    const { maps: seen, credits, ...rest } = told
    console.log(JSON.stringify(rest))
    console.log(`  ${credits.join('; ')}`)
    for (const map of seen) console.log(`  ${JSON.stringify(map)}`)
    assert.equal(told.before, 'no')
    assert.equal(told.after, 'yes')
    assert.equal(seen.length, FULL_SET)
    assert.equal(told.error, 0, 'The graphics card complained')
    assert(told.buildings > 0 && credits.length > 0)
    for (const { id, colour, slopes, water, land } of seen) {
      assert(colour.some((value) => value > 0) && slopes.every((value) => value > 90 && value < 165), `"${id}" came out wrong`)
      assert(id === 'world' || land[0] > 0, `"${id}" has no heights`)
      assert(water[0] > 0, `"${id}" says nothing of water`)
    }
    assert.equal(told.left, 0, 'Pictures were left on the graphics card')
    if (keep) {
      mkdirSync(resolve(keep), { recursive: true })
      await tab.screenshot({ path: join(resolve(keep), `${detail}-${squeezed ? 'squeezed' : 'plain'}.png`) })
    }
  }
  assert.deepEqual(await tab.evaluate(() => window.trial.broken), [], 'The security policy was broken')
  assert.deepEqual(problems, [], 'The console')
  const others = asked.filter((url) => !url.startsWith(server.url))
  assert.deepEqual(others, [], 'Something was asked of another host')
  console.log('The maps unpack as they should.')
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
