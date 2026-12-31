// Whether our own target shows exactly what the screen would, in a real browser: npm run stage
// The world is drawn into that target (src/scene/stage/likeScreen.ts), which leans on an inner flag of three.js. If an update of three
// changes it, this fails. Drawn without a graphics card, as in CI, unless told which to use: STAGE_ANGLE=d3d11 on Windows, or metal on a Mac.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { frontend, workFolder } from './serve.mjs'

/** Our own sum, and a picture shown larger than it is, may be rounded the other way. */
const ROUNDING = 1
const PATIENCE = 120_000 // drawn without a graphics card, on a machine that may be busy
const ROUNDED = ['the two of them, shown', 'mixed in the copy and by our own sum', 'laid over the canvas and by our own sum']

const { STAGE_ANGLE: angle = 'swiftshader' } = process.env
const work = workFolder('tgw-stage-')
let server
let browser
try {
  const root = join(frontend, 'tools/stage')
  const outDir = join(work.path, 'page')
  await build({ root, configFile: false, publicDir: false, logLevel: 'warn', build: { outDir, emptyOutDir: true, chunkSizeWarningLimit: 2000 } })
  server = await preview({ root, configFile: false, build: { outDir }, preview: { port: 0 } })
  browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage()
  page.setDefaultTimeout(PATIENCE)
  const problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text().slice(0, 300)) })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => window.check)
  const found = await page.evaluate(() => window.check())
  console.log(found)
  if (process.env.STAGE_PICTURE) await page.screenshot({ path: process.env.STAGE_PICTURE, fullPage: true })

  assert(found['dots of the scene that are not its background'] > 50_000, 'The small scene was not drawn')
  assert(found['dots the ball covers'] > 5_000, 'The ball was not drawn')
  for (const [what, difference] of Object.entries(found)) {
    if (typeof difference !== 'object') continue
    assert(difference.most <= (ROUNDED.includes(what) ? ROUNDING : 0), `Not alike: ${what}. ${difference.dots} dots differ, by up to ${difference.most} of 255`)
  }
  assert.equal(found['dots of it that are see-through'], 0, 'The page shows through the picture')
  assert.equal(found['shaders made for the target alone'], 0, 'The target needs shaders of its own, so those prepared for the screen would not serve')
  assert.equal(found['errors of the card'], 0, 'The graphics card complained')
  assert.deepEqual(problems, [], 'The console')
  console.log('The target shows what the screen would.')
} finally {
  await browser?.close()
  await server?.close()
  work.remove()
}
