// Draws the house from wherever a player sees it and into each of its rooms, without a graphics card: node tools/house/shoot.mjs [view ...]
//   --levels low,...   which levels; high unless told
//   --hours day,...    dawn, morning, day, afternoon, early (in the evening), dusk or late; dusk unless told
//   --size 1366x768    the window; 390x844 and 844x390 are phones
//   --out <folder>     where the pictures go; .house in the folder of the frontend unless told
//   --quality 0.9      how well the JPEGs are kept
// The views are in views.ts. Without any it draws them all. HOUSE_BROWSER names a Chromium other than Playwright's own.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { frontend, workFolder } from '../serve.mjs'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    levels: { type: 'string', default: 'high' }, hours: { type: 'string', default: 'dusk' }, size: { type: 'string', default: '1366x768' },
    out: { type: 'string', default: join(frontend, '.house') }, quality: { type: 'string', default: '0.9' },
  },
})
const [width, height] = values.size.split('x').map(Number)
const out = resolve(values.out)
const work = workFolder('house-pictures-')
let [server, browser] = []
try {
  server = await createServer({ root: frontend, logLevel: 'warn', cacheDir: work.path, server: { host: '127.0.0.1', port: 0, hmr: false }, optimizeDeps: { entries: ['tools/house/index.html'] } })
  await server.listen()
  browser = await chromium.launch({ executablePath: process.env.HOUSE_BROWSER, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(100_000)
  const failed = new Promise((_, reject) => page.on('pageerror', reject)) // or it would wait for a picture that never comes
  failed.catch(() => {})
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type()) && !/GPU stall|THREE.Clock|parallel_shader|404/.test(message.text())) console.error(message.text().slice(0, 1500)) })
  await page.goto(new URL('tools/house/index.html', server.resolvedUrls.local[0]).href)
  await page.waitForFunction(() => window.house)
  const all = await page.evaluate(() => window.views)
  const unknown = positionals.filter((view) => !all.includes(view))
  if (unknown.length) throw new Error(`There is no view called ${unknown.join(' or ')}. There are ${all.join(', ')}.`)
  const views = positionals.length ? positionals : all
  mkdirSync(out, { recursive: true })
  for (const level of values.levels.split(',')) for (const hour of values.hours.split(',')) for (const view of views) {
    const began = Date.now()
    const { picture, triangles, calls } = await Promise.race([failed, page.evaluate((wanted) => window.house(wanted), { view, level, hour, width, height, quality: Number(values.quality) })])
    const file = Buffer.from(picture.split(',')[1], 'base64')
    writeFileSync(join(out, `${view}-${hour}-${level}${width === 1366 ? '' : `-${values.size}`}.jpg`), file)
    console.log(`${view} ${hour} ${level}: ${triangles.toLocaleString('en-GB')} triangles in ${calls} calls, ${Math.round(file.length / 1024)} KB, ${((Date.now() - began) / 1000).toFixed(1)} s`)
  }
} finally {
  await browser?.close()
  await server?.close()
  work.remove()
}
