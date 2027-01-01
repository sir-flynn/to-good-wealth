// Draws the whole game in the new frame, as it lies over the board, at every size that has it, and measures it as tools/table.mjs does single parts:
// npm run frame [words in a name]. It is apart from that because the game asks which maps there are, which takes a plugin. The settings are the same:
// TABLE_PICTURES, TABLE_SIZES, and -- --keys for the keyboard.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { frontend, workFolder } from './serve.mjs'
import { goThrough } from './table/keys.mjs'
import { wrongs } from './table/measure.mjs'
import { faults, MARK, THUMB } from './touch.mjs'
import { world } from './world/plugin.mjs'

const SIZES = ['1366x768', '1366x650', '1280x720', '1024x768', '960x560', '1920x1080', '390x844', '390x664', '360x740', '320x640', '768x1024', '844x390', '667x375']
const ABREAST = 4

const args = process.argv.slice(2)
const keys = args.includes('--keys')
const wanted = args.filter((arg) => !arg.startsWith('--')).join(' ').toLowerCase()
const pictures = process.env.TABLE_PICTURES ?? (process.env.SMOKE_PICTURES && join(process.env.SMOKE_PICTURES, 'frame'))
if (pictures) mkdirSync(pictures, { recursive: true })

const work = workFolder('tgw-frame-')
let server
let browser
const wrong = []
let drawn = 0

async function look(size) {
  const [width, height] = size.split('x').map(Number)
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: width < 960 })
  const page = await context.newPage()
  const problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) problems.push(message.text().slice(0, 300)) })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => window.moments)
  const moments = (await page.evaluate(() => window.moments)).filter(({ name, at }) => name.toLowerCase().includes(wanted) && (!at || at.includes(size)))
  for (const { name } of moments) {
    await page.evaluate((each) => window.show(each), name)
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))))
    const found = [...await page.evaluate(wrongs), ...await page.evaluate(faults, { thumb: THUMB, mark: MARK }), ...problems.splice(0)]
    const file = `${name}-${size}`.replace(/[^\w]+/g, '-')
    if (pictures) await page.screenshot({ path: join(pictures, `${file}.png`) })
    if (keys) {
      const { order, faults: lost } = await goThrough(page)
      found.push(...lost)
      if (pictures) writeFileSync(join(pictures, `${file}.txt`), `${order.join('\n')}\n`)
    }
    wrong.push(...found.map((fault) => `${name}, ${size}: ${fault}`))
    drawn++
  }
  await context.close()
}

try {
  const root = join(frontend, 'tools/frame')
  const outDir = join(work.path, 'page')
  await build({ root, configFile: false, publicDir: join(frontend, 'public'), plugins: [world()], logLevel: 'warn', build: { outDir, emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 4000 } })
  server = await preview({ root, configFile: false, publicDir: false, build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch()
  const left = process.env.TABLE_SIZES?.split(',') ?? [...SIZES]
  await Promise.all(Array.from({ length: ABREAST }, async () => { while (left.length) await look(left.shift()) }))
  if (!drawn) throw new Error(`No moment has “${wanted}” in its name`)
  for (const words of wrong.sort()) console.error(words)
  console.log(wrong.length ? `${wrong.length} faults in ${drawn} pictures` : `All ${drawn} pictures are as they should be`)
  if (wrong.length) process.exitCode = 1
} finally {
  await browser?.close()
  await server?.close()
  work.remove()
}
