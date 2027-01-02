// Draws any second of the dinner on the side of a skyscraper by itself, without a game: npm run dinner -- [second ...]
//   --levels low,...   which levels; high unless told
//   --size 1366x768    the window; 390x844 and 844x390 are phones
//   --cover 0,0,26,420 what the page covers at the top, right, bottom and left
//   --from x,y,z --to x,y,z --fov 50   a look from somewhere else
//   --frames 60        how many pictures to time
//   --out <folder>     where the pictures go; .dinner in the folder of the frontend unless told
// Drawn without a graphics card unless told which to use: DINNER_ANGLE=d3d11 on Windows, or metal on a Mac.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { frontend, workFolder } from './serve.mjs'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    levels: { type: 'string', default: 'high' }, size: { type: 'string', default: '1300x731' }, cover: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' },
    fov: { type: 'string', default: '54' }, frames: { type: 'string', default: '2' }, name: { type: 'string', default: '' }, out: { type: 'string', default: join(frontend, '.dinner') },
  },
})
const list = (text) => text?.split(',').map(Number)
const [width, height] = values.size.split('x').map(Number)
const shot = values.from && { eye: list(values.from), at: list(values.to ?? '0,0,-6'), fov: Number(values.fov) }
const out = resolve(values.out)
const work = workFolder('dinner-pictures-')
let [server, browser] = []
try {
  server = await createServer({ root: frontend, logLevel: 'warn', cacheDir: work.path, server: { host: '127.0.0.1', port: 0, hmr: false }, optimizeDeps: { entries: ['tools/skyDinner/index.html'] } })
  await server.listen()
  browser = await chromium.launch({ args: [`--use-angle=${process.env.DINNER_ANGLE ?? 'swiftshader'}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(110_000)
  const failed = new Promise((_, reject) => page.on('pageerror', reject))
  failed.catch(() => {})
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type()) && !/GPU stall|404/.test(message.text())) console.error(message.text().slice(0, 2500)) })
  await page.goto(new URL('tools/skyDinner/index.html', server.resolvedUrls.local[0]).href)
  await page.waitForFunction(() => window.dinner)
  mkdirSync(out, { recursive: true })
  for (const level of values.levels.split(',')) for (const second of positionals.length ? positionals.map(Number) : [13]) {
    const wanted = { level, second, width, height, cover: list(values.cover), shot, frames: Number(values.frames) }
    const { picture, triangles, calls, made, ms } = await Promise.race([failed, page.evaluate((each) => window.dinner(each), wanted)])
    writeFileSync(join(out, `${values.name || second}-${level}${width === 1300 ? '' : `-${values.size}`}.png`), Buffer.from(picture.split(',')[1], 'base64'))
    console.log(`${second} s, ${level}: ${triangles.toLocaleString('en-GB')} triangles in ${calls} calls, ${ms.toFixed(1)} ms each, made in ${Math.round(made)} ms`)
  }
  console.log('Left behind:', await page.evaluate(() => window.leave()))
} finally {
  await browser?.close()
  await server?.close()
  work.remove()
}
